## 1. Project Initialization & Environment Setup

- [x] 1.1 Setup backend project structure with FastAPI and uv virtual environment
- [x] 1.2 Install OpenCV, Ultralytics YOLOv8, ByteTrack, and FastAPI dependencies
- [x] 1.3 Initialize Vite + React + TypeScript frontend app

## 2. Backend Ingestion & Core Tracking Algorithm

- [x] 2.1 Implement video upload endpoint (`/api/upload`) and RTSP stream connection validation
- [x] 2.2 Implement YOLOv8 + ByteTrack person detection and ID tracking module
- [x] 2.3 Implement vector cross-product line crossing calculation & debounce buffer logic
- [x] 2.4 Implement annotated frame drawer using OpenCV (bounding box, IDs, trajectory, baseline, OSD text)

## 3. WebSocket Realtime Communication

- [x] 3.1 Implement FastAPI WebSocket endpoint for streaming JPEG frames & metrics
- [x] 3.2 Implement background worker thread for frame processing loop & frame dropping strategy

## 4. Frontend UI & Canvas Interactive Baseline

- [x] 4.1 Build Video/Stream player container and Control Toolbar
- [x] 4.2 Build HTML5 Canvas overlay for interactive line drawing (Start/End points, direction arrow)
- [x] 4.3 Implement WebSocket client for receiving Base64/Binary annotated frames
- [x] 4.4 Build statistics panel (IN, OUT, Present counters) and event history Log table
- [x] 4.5 Integrate real-time time-series chart for human traffic trends

## 5. End-to-End Testing & Verification

- [x] 5.1 Test video file upload and baseline configuration flow
- [x] 5.2 Verify line crossing accuracy (IN/OUT counts) and debouncing with sample video
- [x] 5.3 Verify WebSocket streaming stability and UI responsiveness
