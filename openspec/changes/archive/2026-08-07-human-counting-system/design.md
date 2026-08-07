## Context

現有場域人流監控需求日益增加。本專案將建構一套離線影片與 RTSP 串流兼具的人流雙向計數系統，採用前後端分離架構（FastAPI + React/Vite）。

## Goals / Non-Goals

**Goals:**
- 提供直覺的 HTML5 Canvas 前端繪線介面，能讓使用者畫出具備方向性（A->B IN / B->A OUT）的向量基準線。
- 支援上傳 MP4 影片或連結 RTSP/Webcam 即時串流。
- 後端使用 YOLOv8 + ByteTrack 對人員進行跨影格 ID 追蹤。
- 實作向量外積 (Cross Product) 穿越演算法，準確統計進出人數，並具備來回徘徊去抖動 (Debounce Buffer Zone) 機制。
- 透過 WebSocket 傳送 OpenCV 繪製完成的 JPEG 影格與即時統計數據至前端，並於前端呈現時間折線圖與事件 Log。

**Non-Goals:**
- 人臉特徵辨識或個體身分追蹤。
- 雲端多租戶 (Multi-tenant) 權限管理。

## Decisions

### Decision 1: 後端串流渲染 (Backend Frame Annotation over WebSocket)
- **選擇**: 後端使用 OpenCV 在影格上繪製 Tracking Box、ID、軌跡、基準線與統計文字，並壓縮為 JPEG 經由 WebSocket 發送到前端顯示。
- **替代方案**: 前端 Canvas 繪圖（傳送原始影片串流 + JSON 座標）。
- **理由**: 保證在影格播放過程中，Bounding box、軌跡與影像 100% 同步無位移錯位，大幅簡化前端組件渲染複雜度。

### Decision 2: 向量外積 (Vector Cross Product) 跨線判定
- **選擇**: 計算基準線向量 $\vec{L} = P_2 - P_1$ 與人員最近兩影格位置形成的移動向量 $\vec{M} = Q_{now} - Q_{prev}$ 的外積符號變化。
- **替代方案**: 幾何線段交會點判斷 (Bounding Box Intersection)。
- **理由**: 外積能明確得知軌跡是由 Left->Right (IN) 還是 Right->Left (OUT)，搭配距離閥值緩衝區可精準消除雜訊。

### Decision 3: 多執行緒影像擷取 (Threaded Video Ingestion)
- **選擇**: 建立獨立背景 Worker Thread 執行 OpenCV `VideoCapture.read()` 與 `ultralytics.YOLO.track()`。
- **替代方案**: 在 FastAPI async router 直接迴圈讀取。
- **理由**: 避免耗時的模型推理與解碼阻塞 FastAPI 的主 asyncio Event Loop。

## Risks / Trade-offs

- **[Risk] 高解析度串流導致 WebSocket 頻寬過高**
  - *Mitigation*: 後端在轉碼 JPEG 時設置品質參數 `cv2.IMWRITE_JPEG_QUALITY = 70`，並依據前端螢幕自動調整縮放解析度。
- **[Risk] 人員於基準線附近持續踱步造成重複計數**
  - *Mitigation*: 設計 Tracking State Machine，每個 Track ID 跨線後需移動離開基準線 $D_{buffer}$ 距離以外才解除鎖定狀態。
