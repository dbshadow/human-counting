## Why

現有場域（如零售門市、展覽會場、公共空間）缺乏輕量且靈活的人流計數與進出統計工具。透過結合 YOLOv8 與 ByteTrack 動態追蹤技術，配合 Web 端自訂向量基準線，能以低成本實現高精準度的人流進出雙向統計與數據圖表化。

## What Changes

- 提供前端 Web 介面，支援使用者上傳離線影片 (MP4) 或輸入 RTSP/Webcam 串流網址。
- 繪製自訂雙向基準線：前端 HTML5 Canvas 讓使用者拖曳繪製基準線，設定 A->B (IN) 與 B->A (OUT) 計算方向。
- 整合後端模型：後端基於 FastAPI + YOLOv8 + ByteTrack 進行多目標人員追蹤與軌跡穿越線判定。
- 即時 WebSocket 傳輸：經由 WebSocket 將標記影格 (Annotated frames) 與即時人數數據 (IN / OUT / Present) 即時串流至前端呈現。
- 人流量歷史圖表與紀錄：即時面板與時間折線圖，並記錄跨越事件 Logs。

## Capabilities

### New Capabilities

- `video-and-stream-ingestion`: 支援離線影片檔案上傳與串流來源存取。
- `canvas-line-roi`: 前端 Canvas 向量基準線與方向箭頭互動繪製介面。
- `human-detection-and-tracking`: YOLOv8 與 ByteTrack 多人員 ID 軌跡追蹤與跨線向量外積判定邏輯。
- `realtime-websocket-streaming`: WebSocket 傳輸繪圖標記影格及人數數據與控制指令。

### Modified Capabilities

(None)

## Impact

- **前端**：React/Vite 配合 HTML5 Canvas 畫布與 WebSocket 客戶端。
- **後端**：Python (FastAPI, OpenCV, Ultralytics YOLOv8, ByteTrack)。
- **依賴套件**：`ultralytics`, `opencv-python`, `fastapi`, `uvicorn`, `websockets`, `numpy`。
