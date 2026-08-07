import math
import os
from typing import Dict, List, Tuple, Optional
import numpy as np
from ultralytics import YOLO

class PersonTracker:
    def __init__(self, model_path: str = None, device: str = "GPU"):
        # Resolve absolute path for yolov8n.pt if not specified
        if model_path is None:
            current_dir = os.path.dirname(os.path.abspath(__file__))
            backend_dir = os.path.dirname(os.path.dirname(current_dir))
            model_path = os.path.join(backend_dir, "yolov8n.pt")
            
        # Map device to intel:device for OpenVINO execution
        device_mapping = {
            "CPU": "intel:cpu",
            "GPU": "intel:gpu",
            "NPU": "intel:npu"
        }
        self.device = device_mapping.get(device.upper(), "intel:gpu")
        
        # OpenVINO handles "CPU", "GPU", and "NPU"
        # We need to export to OpenVINO if we are using OpenVINO device targets
        base_dir = os.path.dirname(model_path)
        model_filename = os.path.basename(model_path)
        name_without_ext = os.path.splitext(model_filename)[0]
        openvino_model_path = os.path.join(base_dir, f"{name_without_ext}_openvino_model")
        
        # If openvino model doesn't exist, we load .pt and export it
        if not os.path.exists(openvino_model_path):
            print(f"Exporting PyTorch model to OpenVINO format at {openvino_model_path}...")
            # If the .pt file is not found at the absolute path, load by filename
            # which will trigger YOLO to download it to the current working directory
            if not os.path.exists(model_path):
                print(f"{model_path} not found. Downloading via Ultralytics to current working directory...")
                pt_model = YOLO(model_filename)
            else:
                pt_model = YOLO(model_path)
            pt_model.export(format="openvino")
            
        print(f"Loading OpenVINO model from {openvino_model_path} for device {self.device}...")
        self.model = YOLO(openvino_model_path)
        
        # Track ID -> 歷史軌跡點 deque/list (x, y)
        self.track_history: Dict[int, List[Tuple[float, float]]] = {}
        
        # Track ID -> 跨線觸發狀態去抖動紀錄: True 代表已計數過
        self.counted_ids: Dict[int, str] = {} # 'IN' or 'OUT'
        
        # 統計計數
        self.in_count: int = 0
        self.out_count: int = 0
        
        # 基準線座標: (x1, y1), (x2, y2) (歸一化 0.0~1.0 或 像素)
        self.line_p1: Optional[Tuple[float, float]] = None
        self.line_p2: Optional[Tuple[float, float]] = None

    def set_line(self, p1: Tuple[float, float], p2: Tuple[float, float]):
        self.line_p1 = p1
        self.line_p2 = p2

    def reset_counts(self):
        self.in_count = 0
        self.out_count = 0
        self.track_history.clear()
        self.counted_ids.clear()

    @staticmethod
    def _cross_product(p1: Tuple[float, float], p2: Tuple[float, float], q: Tuple[float, float]) -> float:
        """計算點 Q 對於線段 P1->P2 的向量外積 (Cross Product)"""
        return (p2[0] - p1[0]) * (q[1] - p1[1]) - (p2[1] - p1[1]) * (q[0] - p1[0])

    @staticmethod
    def _point_to_line_distance(p1: Tuple[float, float], p2: Tuple[float, float], q: Tuple[float, float]) -> float:
        """計算點 Q 到直線 P1-P2 的垂直距離"""
        line_len = math.hypot(p2[0] - p1[0], p2[1] - p1[1])
        if line_len == 0:
            return math.hypot(q[0] - p1[0], q[1] - p1[1])
        return abs((p2[0] - p1[0]) * (p1[1] - q[1]) - (p1[0] - q[0]) * (p2[1] - p1[1])) / line_len

    def process_frame(self, frame: np.ndarray) -> Tuple[List[dict], List[dict]]:
        """
        對 single frame 進行 YOLOv8 + ByteTrack 人員偵測與軌跡追蹤
        Returns:
            tracks: List of dict {track_id, bbox: [x1, y1, x2, y2], center: (cx, cy)}
            events: List of triggered crossing events [{track_id, direction, timestamp}]
        """
        h, w = frame.shape[:2]
        events = []
        
        # 執行 YOLO 追蹤 (person class = 0, conf = 0.15 降低信心度門檻提升涵蓋率)
        results = self.model.track(frame, persist=True, classes=[0], conf=0.15, verbose=False, device=self.device)
        
        current_tracks = []
        if results and len(results) > 0 and results[0].boxes is not None:
            boxes = results[0].boxes
            if boxes.id is not None:
                track_ids = boxes.id.int().cpu().tolist()
                xyxy = boxes.xyxy.cpu().numpy()
                
                for track_id, box in zip(track_ids, xyxy):
                    x1, y1, x2, y2 = box
                    cx = (x1 + x2) / 2.0
                    cy = (y1 + y2) / 2.0
                    current_center = (cx, cy)
                    
                    current_tracks.append({
                        "track_id": track_id,
                        "bbox": [float(x1), float(y1), float(x2), float(y2)],
                        "center": current_center
                    })
                    
                    # 更新歷史軌跡
                    if track_id not in self.track_history:
                        self.track_history[track_id] = []
                    self.track_history[track_id].append(current_center)
                    if len(self.track_history[track_id]) > 30:
                        self.track_history[track_id].pop(0)

                    # 進行跨線判定
                    if self.line_p1 and self.line_p2:
                        p1, p2 = self.line_p1, self.line_p2
                        history = self.track_history[track_id]
                        
                        if len(history) >= 2:
                            prev_center = history[-2]
                            cp_prev = self._cross_product(p1, p2, prev_center)
                            cp_curr = self._cross_product(p1, p2, current_center)
                            dist = self._point_to_line_distance(p1, p2, current_center)
                            
                            buffer_distance = 15.0 # 像素緩衝區
                            
                            # 若已觸發過，且距離超過緩衝區則解鎖
                            if track_id in self.counted_ids:
                                if dist > buffer_distance * 2.0:
                                    del self.counted_ids[track_id]
                            else:
                                # 外積符號改變 -> 發生穿越
                                if cp_prev * cp_curr < 0:
                                    if cp_prev < 0 and cp_curr > 0:
                                        direction = "IN"
                                        self.in_count += 1
                                    else:
                                        direction = "OUT"
                                        self.out_count += 1
                                    
                                    self.counted_ids[track_id] = direction
                                    events.append({
                                        "track_id": track_id,
                                        "direction": direction,
                                        "in_count": self.in_count,
                                        "out_count": self.out_count
                                    })
        return current_tracks, events
