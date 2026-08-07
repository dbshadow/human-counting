import React, { useState, useRef } from 'react';
import { Upload, Video, Radio, StopCircle } from 'lucide-react';
import { CanvasBaseline } from './components/CanvasBaseline';
import { MetricsCards } from './components/MetricsCards';
import { TrafficChart, type DataPoint } from './components/TrafficChart';
import { EventLogs, type CrossingEvent } from './components/EventLogs';

export const App: React.FC = () => {
  const [mode, setMode] = useState<'upload' | 'rtsp'>('upload');
  const [device, setDevice] = useState<'CPU' | 'GPU' | 'NPU'>('GPU');
  const [model, setModel] = useState<'nano' | 'small' | 'medium'>('nano');
  const [frameInterval, setFrameInterval] = useState<number>(2);
  const [rtspUrl, setRtspUrl] = useState('');
  const [streamId, setStreamId] = useState<string | null>(null);
  const [firstFrame, setFirstFrame] = useState<string | null>(null);
  const [imgDims, setImgDims] = useState<{ w: number; h: number }>({ w: 800, h: 450 });

  // 串流播放狀態
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentFrame, setCurrentFrame] = useState<string | null>(null);
  const [inCount, setInCount] = useState(0);
  const [outCount, setOutCount] = useState(0);
  const [presentCount, setPresentCount] = useState(0);
  const [chartData, setChartData] = useState<DataPoint[]>([]);
  const [eventLogs, setEventLogs] = useState<CrossingEvent[]>([]);

  const wsRef = useRef<WebSocket | null>(null);

  // 上傳 MP4 影片處理
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('http://localhost:8000/api/upload', {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) throw new Error('Upload failed');
      const data = await res.json();
      setStreamId(data.stream_id);
      setFirstFrame(data.first_frame);
      setImgDims({ w: data.width, h: data.height });
    } catch (err) {
      alert('影片上傳失敗，請確認後端服務是否已啟動');
    }
  };

  // 連接 RTSP 串流處理
  const handleRtspConnect = async () => {
    if (!rtspUrl) return;
    try {
      const res = await fetch('http://localhost:8000/api/connect-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rtsp_url: rtspUrl }),
      });
      if (!res.ok) throw new Error('Stream connect failed');
      const data = await res.json();
      setStreamId(data.stream_id);
      setFirstFrame(data.first_frame);
      setImgDims({ w: data.width, h: data.height });
    } catch (err) {
      alert('RTSP 串流連接失敗');
    }
  };

  // 開始 WebSocket 分析與接收串流
  const handleConfirmBaseline = (p1: [number, number], p2: [number, number]) => {
    if (!streamId) return;

    // 計算前端 Canvas 到真實影片解析度的縮放比例
    const canvasW = imgDims.w > 1000 ? 960 : imgDims.w;
    const canvasH = imgDims.w > 1000 ? 540 : imgDims.h;
    const scaleX = imgDims.w / canvasW;
    const scaleY = imgDims.h / canvasH;

    const scaledP1: [number, number] = [p1[0] * scaleX, p1[1] * scaleY];
    const scaledP2: [number, number] = [p2[0] * scaleX, p2[1] * scaleY];

    const wsUrl = `ws://localhost:8000/ws/stream/${streamId}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setIsStreaming(true);
      // 發送按比例換算後的基準線座標與指定的推論設備、模型大小以及偵測間隔
      ws.send(JSON.stringify({ p1: scaledP1, p2: scaledP2, device, model, interval: frameInterval }));
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.error) {
        alert(data.error);
        setIsStreaming(false);
        return;
      }

      setCurrentFrame(data.frame);
      setInCount(data.in_count);
      setOutCount(data.out_count);
      setPresentCount(data.present_count);

      // 更新時間折線圖數據
      const nowTime = new Date().toLocaleTimeString();
      setChartData((prev) => [
        ...prev.slice(-20),
        {
          time: nowTime,
          inCount: data.in_count,
          outCount: data.out_count,
          presentCount: data.present_count,
        },
      ]);

      // 更新事件 Log
      if (data.events && data.events.length > 0) {
        const newEvents: CrossingEvent[] = data.events.map((ev: any) => ({
          timestamp: nowTime,
          trackId: ev.track_id,
          direction: ev.direction,
        }));
        setEventLogs((prev) => [...prev, ...newEvents]);
      }
    };

    ws.onclose = () => {
      setIsStreaming(false);
    };
  };

  const handleStopStream = () => {
    if (wsRef.current) {
      wsRef.current.close();
    }
    setIsStreaming(false);
  };

  const handleResetAll = () => {
    handleStopStream();
    setStreamId(null);
    setFirstFrame(null);
    setCurrentFrame(null);
    setInCount(0);
    setOutCount(0);
    setPresentCount(0);
    setChartData([]);
    setEventLogs([]);
  };

  return (
    <div style={{ padding: '1.5rem', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header Bar */}
      <header className="glass-panel" style={{ padding: '1rem 1.5rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Video size={28} color="var(--accent-cyan)" />
          <div>
            <h1 style={{ fontSize: '20px', fontWeight: 700 }} className="gradient-text">
              AI 雙向人流量監控與追蹤系統
            </h1>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              YOLOv8 + ByteTrack + WebSocket 即時向量跨線計算
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          {/* 設備選擇器 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>推論設備:</span>
            <select
              value={device}
              onChange={(e) => setDevice(e.target.value as any)}
              disabled={isStreaming}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                background: 'var(--bg-secondary)',
                color: '#fff',
                border: '1px solid var(--border-color)',
                fontSize: '14px',
                fontWeight: 500,
                cursor: isStreaming ? 'not-allowed' : 'pointer',
                outline: 'none'
              }}
            >
              <option value="GPU">Intel GPU (Arc)</option>
              <option value="NPU">Intel NPU (AI Boost)</option>
              <option value="CPU">Intel CPU (OpenVINO)</option>
            </select>
          </div>

          {/* 模型選擇器 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>模型大小:</span>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value as any)}
              disabled={isStreaming}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                background: 'var(--bg-secondary)',
                color: '#fff',
                border: '1px solid var(--border-color)',
                fontSize: '14px',
                fontWeight: 500,
                cursor: isStreaming ? 'not-allowed' : 'pointer',
                outline: 'none'
              }}
            >
              <option value="nano">YOLOv8 Nano (極速)</option>
              <option value="small">YOLOv8 Small (平衡)</option>
              <option value="medium">YOLOv8 Medium (高精度)</option>
            </select>
          </div>

          {/* 偵測頻率選擇器 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>偵測間隔:</span>
            <select
              value={frameInterval}
              onChange={(e) => setFrameInterval(Number(e.target.value))}
              disabled={isStreaming}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                background: 'var(--bg-secondary)',
                color: '#fff',
                border: '1px solid var(--border-color)',
                fontSize: '14px',
                fontWeight: 500,
                cursor: isStreaming ? 'not-allowed' : 'pointer',
                outline: 'none'
              }}
            >
              <option value={1}>每一影格 (高精度)</option>
              <option value={2}>每 2 影格 (平衡 - 推薦)</option>
              <option value={3}>每 3 影格 (高速)</option>
              <option value={5}>每 5 影格 (極速)</option>
            </select>
          </div>

          {isStreaming && (
            <button
              onClick={handleStopStream}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 16px',
                borderRadius: '6px',
                background: '#ef4444',
                color: '#fff',
                border: 'none',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <StopCircle size={16} /> 停止串流
            </button>
          )}
        </div>
      </header>

      {/* 階段 1: 來源選擇與載入 */}
      {!firstFrame && !isStreaming && (
        <div className="glass-panel" style={{ padding: '2.5rem', textAlign: 'center', maxWidth: '600px', margin: '3rem auto' }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
            <button
              onClick={() => setMode('upload')}
              style={{
                padding: '8px 16px',
                borderRadius: '6px',
                background: mode === 'upload' ? 'var(--accent-cyan)' : 'var(--bg-secondary)',
                color: mode === 'upload' ? '#000' : '#fff',
                fontWeight: 600,
                border: 'none',
                cursor: 'pointer'
              }}
            >
              <Upload size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
              上傳影片檔 (MP4)
            </button>
            <button
              onClick={() => setMode('rtsp')}
              style={{
                padding: '8px 16px',
                borderRadius: '6px',
                background: mode === 'rtsp' ? 'var(--accent-cyan)' : 'var(--bg-secondary)',
                color: mode === 'rtsp' ? '#000' : '#fff',
                fontWeight: 600,
                border: 'none',
                cursor: 'pointer'
              }}
            >
              <Radio size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
              RTSP 即時串流
            </button>
          </div>

          {mode === 'upload' ? (
            <label style={{
              display: 'inline-flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px',
              padding: '2rem',
              border: '2px dashed var(--border-color)',
              borderRadius: '12px',
              cursor: 'pointer',
              width: '100%'
            }}>
              <Upload size={40} color="var(--accent-cyan)" />
              <div>點擊上傳 MP4 影片檔案</div>
              <input type="file" accept="video/mp4,video/avi" onChange={handleFileUpload} style={{ display: 'none' }} />
            </label>
          ) : (
            <div style={{ display: 'flex', gap: '0.5rem', width: '100%' }}>
              <input
                type="text"
                placeholder="rtsp://admin:password@192.168.1.100:554/stream"
                value={rtspUrl}
                onChange={(e) => setRtspUrl(e.target.value)}
                style={{
                  flex: 1,
                  padding: '10px 14px',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color)',
                  background: 'var(--bg-secondary)',
                  color: '#fff'
                }}
              />
              <button
                onClick={handleRtspConnect}
                style={{
                  padding: '10px 20px',
                  borderRadius: '6px',
                  background: 'var(--accent-cyan)',
                  color: '#000',
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                連接
              </button>
            </div>
          )}
        </div>
      )}

      {/* 階段 2: CanvasBaseline 劃線階段 */}
      {firstFrame && !isStreaming && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
          <CanvasBaseline
            imageSrc={firstFrame}
            imgWidth={imgDims.w > 1000 ? 960 : imgDims.w}
            imgHeight={imgDims.w > 1000 ? 540 : imgDims.h}
            onConfirmBaseline={handleConfirmBaseline}
          />
          <button onClick={handleResetAll} style={{ background: 'transparent', color: 'var(--text-secondary)', border: 'none', cursor: 'pointer' }}>
            重新選擇影片
          </button>
        </div>
      )}

      {/* 階段 3: 即時串流播放與數據 Dashboard */}
      {isStreaming && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* 上半部: 串流播放與側邊面板 */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '1.5rem' }}>
            <div className="glass-panel" style={{ padding: '0.75rem', borderRadius: '12px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              {currentFrame ? (
                <img
                  src={currentFrame}
                  alt="Live Annotated Stream"
                  style={{ width: '100%', height: 'auto', borderRadius: '8px', display: 'block' }}
                />
              ) : (
                <div style={{ padding: '4rem', color: 'var(--text-secondary)' }}>解碼並啟動 AI 串流中...</div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <MetricsCards inCount={inCount} outCount={outCount} presentCount={presentCount} />
              <EventLogs events={eventLogs} />
            </div>
          </div>

          {/* 下半部: 歷史時間折線圖 */}
          <TrafficChart data={chartData} />
        </div>
      )}
    </div>
  );
};

export default App;
