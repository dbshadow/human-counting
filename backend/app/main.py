import os
import uuid
import time
import cv2
import base64
import asyncio
import numpy as np
from fastapi import FastAPI, UploadFile, File, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, Dict

from app.services.tracker import PersonTracker
from app.services.drawer import FrameDrawer

app = FastAPI(title="Human Counting Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# 儲存串流/影片 Session 資訊
active_sessions: Dict[str, dict] = {}

class StreamConfigRequest(BaseModel):
    rtsp_url: Optional[str] = None

class BaselineRequest(BaseModel):
    p1: list # [x1, y1]
    p2: list # [x2, y2]

def frame_to_base64(frame: np.ndarray, quality: int = 70) -> str:
    _, buffer = cv2.imencode('.jpg', frame, [int(cv2.IMWRITE_JPEG_QUALITY), quality])
    return base64.b64encode(buffer).decode('utf-8')

@app.post("/api/upload")
async def upload_video(file: UploadFile = File(...)):
    """上傳 MP4 影片，提取第一影格並回傳 stream_id 與元資料"""
    if not file.filename.endswith(('.mp4', '.avi', '.mov', '.mkv')):
        raise HTTPException(status_code=400, detail="Unsupported video format")

    stream_id = str(uuid.uuid4())
    file_path = os.path.join(UPLOAD_DIR, f"{stream_id}_{file.filename}")
    
    with open(file_path, "wb") as f:
        content = await file.read()
        f.write(content)

    cap = cv2.VideoCapture(file_path)
    if not cap.isOpened():
        raise HTTPException(status_code=400, detail="Could not open video file")

    ret, first_frame = cap.read()
    height, width = first_frame.shape[:2] if ret else (0, 0)
    cap.release()

    first_frame_b64 = frame_to_base64(first_frame) if ret else ""

    active_sessions[stream_id] = {
        "type": "file",
        "path": file_path,
        "width": width,
        "height": height,
        "first_frame": first_frame_b64
    }

    return {
        "stream_id": stream_id,
        "width": width,
        "height": height,
        "first_frame": f"data:image/jpeg;base64,{first_frame_b64}"
    }

@app.post("/api/connect-stream")
async def connect_stream(config: StreamConfigRequest):
    """連接 RTSP/Webcam 串流"""
    if not config.rtsp_url:
        raise HTTPException(status_code=400, detail="RTSP URL required")

    cap = cv2.VideoCapture(config.rtsp_url)
    if not cap.isOpened():
        raise HTTPException(status_code=400, detail="Could not connect to RTSP stream")

    ret, first_frame = cap.read()
    height, width = first_frame.shape[:2] if ret else (0, 0)
    cap.release()

    stream_id = str(uuid.uuid4())
    first_frame_b64 = frame_to_base64(first_frame) if ret else ""

    active_sessions[stream_id] = {
        "type": "rtsp",
        "path": config.rtsp_url,
        "width": width,
        "height": height,
        "first_frame": first_frame_b64
    }

    return {
        "stream_id": stream_id,
        "width": width,
        "height": height,
        "first_frame": f"data:image/jpeg;base64,{first_frame_b64}"
    }

@app.websocket("/ws/stream/{stream_id}")
async def websocket_stream(websocket: WebSocket, stream_id: str):
    """WebSocket 即時影格與計數數據傳輸"""
    await websocket.accept()

    if stream_id not in active_sessions:
        await websocket.send_json({"error": "Session not found"})
        await websocket.close()
        return

    session = active_sessions[stream_id]
    video_source = session["path"]
    
    try:
        # 等待客戶端傳送基準線與設定消息
        data = await websocket.receive_json()
        device = data.get("device", "GPU")
        model_name = data.get("model", "nano")  # "nano", "small", "medium"
        frame_interval = int(data.get("interval", 1))  # 偵測間隔 (預設為每 1 影格都偵測)
        
        # 決定載入之 YOLO 模型檔案路徑
        model_filename_map = {
            "nano": "yolov8n.pt",
            "small": "yolov8s.pt",
            "medium": "yolov8m.pt"
        }
        filename = model_filename_map.get(model_name.lower(), "yolov8n.pt")
        
        app_dir = os.path.dirname(os.path.abspath(__file__))
        backend_dir = os.path.dirname(app_dir)
        model_path = os.path.join(backend_dir, filename)
        
        tracker = PersonTracker(model_path=model_path, device=device)
        if "p1" in data and "p2" in data:
            tracker.set_line(tuple(data["p1"]), tuple(data["p2"]))

        cap = cv2.VideoCapture(video_source)
        if not cap.isOpened():
            await websocket.send_json({"error": "Failed to open video source"})
            return

        # 讀取影片原生的 FPS 來動態決定播放延遲 (加上防禦性邊界檢查防止不合理的 FPS)
        fps = cap.get(cv2.CAP_PROP_FPS)
        if not fps or fps < 10 or fps > 120:
            fps = 30.0
        frame_delay = 1.0 / fps

        frame_count = 0
        tracks = []
        events = []

        while cap.isOpened():
            t_start = time.perf_counter()
            ret, frame = cap.read()
            t_read = time.perf_counter() - t_start
            
            if not ret:
                # 若為離線影片檔則重頭播放或結束
                if session["type"] == "file":
                    cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                    tracker.reset_counts()
                    frame_count = 0  # 重設影格計數
                    continue
                else:
                    break

            frame_count += 1

            # 根據間隔決定是否進行 YOLO 推理與追蹤
            if frame_count == 1 or frame_count % frame_interval == 0:
                t_infer_start = time.perf_counter()
                tracks, events = tracker.process_frame(frame)
                t_infer = time.perf_counter() - t_infer_start
            else:
                # 複用上一影格的追蹤軌跡，但不觸發新的跨線事件 (避免重複計數或在非偵測格發生抖動)
                t_infer = 0.0
                events = []

            # 繪製影格與 OSD
            t_draw_start = time.perf_counter()
            annotated_frame = FrameDrawer.draw_annotations(
                frame=frame,
                tracks=tracks,
                track_history=tracker.track_history,
                line_p1=tracker.line_p1,
                line_p2=tracker.line_p2,
                in_count=tracker.in_count,
                out_count=tracker.out_count
            )

            # 壓縮尺寸以提升傳輸效能與降低編碼延遲 (最高寬度 960px)
            h_orig, w_orig = annotated_frame.shape[:2]
            max_w = 960
            if w_orig > max_w:
                scale = max_w / w_orig
                new_h = int(h_orig * scale)
                annotated_frame_resized = cv2.resize(annotated_frame, (max_w, new_h), interpolation=cv2.INTER_AREA)
            else:
                annotated_frame_resized = annotated_frame

            # 轉成 Base64 傳送
            frame_b64 = frame_to_base64(annotated_frame_resized, quality=65)
            t_draw = time.perf_counter() - t_draw_start

            payload = {
                "frame": f"data:image/jpeg;base64,{frame_b64}",
                "in_count": tracker.in_count,
                "out_count": tracker.out_count,
                "present_count": max(tracker.in_count - tracker.out_count, 0),
                "events": events
            }

            t_send_start = time.perf_counter()
            await websocket.send_json(payload)
            t_send = time.perf_counter() - t_send_start
            
            total_elapsed = time.perf_counter() - t_start
            print(f"[Timer] Read: {t_read*1000:.1f}ms | Infer: {t_infer*1000:.1f}ms | Draw: {t_draw*1000:.1f}ms | Send: {t_send*1000:.1f}ms | Total: {total_elapsed*1000:.1f}ms")
            
            # 計算該影格的處理耗時，並扣除之，確保維持原生的播放速度
            elapsed = time.perf_counter() - t_start
            sleep_time = max(0.001, frame_delay - elapsed)
            await asyncio.sleep(sleep_time)

    except WebSocketDisconnect:
        print(f"Client disconnected for stream {stream_id}")
    except Exception as e:
        print(f"Error in websocket loop: {e}")
    finally:
        if 'cap' in locals() and cap.isOpened():
            cap.release()
