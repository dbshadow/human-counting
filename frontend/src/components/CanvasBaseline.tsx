import React, { useRef, useState, useEffect } from 'react';
import { RefreshCw, RotateCcw, Play } from 'lucide-react';

interface Point {
  x: number;
  y: number;
}

interface CanvasBaselineProps {
  imageSrc: string;
  imgWidth: number;
  imgHeight: number;
  onConfirmBaseline: (p1: [number, number], p2: [number, number]) => void;
}

export const CanvasBaseline: React.FC<CanvasBaselineProps> = ({
  imageSrc,
  imgWidth,
  imgHeight,
  onConfirmBaseline
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [p1, setP1] = useState<Point | null>(null);
  const [p2, setP2] = useState<Point | null>(null);

  // 繪製第一影格背景與繪製基準線
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.src = imageSrc;
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      if (p1 && p2) {
        // 畫線
        ctx.strokeStyle = '#00f2fe';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        // 畫兩端點
        ctx.fillStyle = '#ff007f';
        ctx.beginPath();
        ctx.arc(p1.x, p1.y, 6, 0, Math.PI * 2);
        ctx.arc(p2.x, p2.y, 6, 0, Math.PI * 2);
        ctx.fill();

        // 繪製垂直法線箭頭 (IN 方向)
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const len = Math.hypot(dx, dy);
        if (len > 0) {
          const nx = -dy / len;
          const ny = dx / len;
          const midX = (p1.x + p2.x) / 2;
          const midY = (p1.y + p2.y) / 2;
          const arrowLen = 45;
          const endX = midX + nx * arrowLen;
          const endY = midY + ny * arrowLen;

          // 箭頭
          ctx.strokeStyle = '#10b981';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(midX, midY);
          ctx.lineTo(endX, endY);
          ctx.stroke();

          // 標籤 text (沿法向量外擴 15px 並加上黑色描邊)
          const textX = endX + nx * 15;
          const textY = endY + ny * 15 + 4;
          ctx.font = 'bold 15px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = 4;
          ctx.strokeText('IN (進)', textX, textY);
          ctx.fillStyle = '#10b981';
          ctx.fillText('IN (進)', textX, textY);
        }
      }
    };
  }, [imageSrc, p1, p2, imgWidth, imgHeight]);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setP1({ x, y });
    setP2({ x, y });
    setIsDrawing(true);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setP2({ x, y });
  };

  const handleMouseUp = () => {
    setIsDrawing(false);
  };

  const handleInvert = () => {
    if (p1 && p2) {
      const temp = { ...p1 };
      setP1(p2);
      setP2(temp);
    }
  };

  const handleReset = () => {
    setP1(null);
    setP2(null);
  };

  const handleConfirm = () => {
    if (p1 && p2) {
      onConfirmBaseline([p1.x, p1.y], [p2.x, p2.y]);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center' }}>
      <div style={{ position: 'relative', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
        <canvas
          ref={canvasRef}
          width={imgWidth || 800}
          height={imgHeight || 450}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          style={{ cursor: 'crosshair', display: 'block', maxWidth: '100%', height: 'auto' }}
        />
        {!p1 && (
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            background: 'rgba(0,0,0,0.6)',
            padding: '8px 16px',
            borderRadius: '20px',
            pointerEvents: 'none',
            color: '#fff',
            fontSize: '14px'
          }}>
            請用滑鼠在畫布上拖曳畫出一條人流基準線
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: '0.75rem' }}>
        <button
          onClick={handleInvert}
          disabled={!p1 || !p2}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '8px 16px',
            borderRadius: '6px',
            background: 'var(--bg-secondary)',
            color: '#fff',
            border: '1px solid var(--border-color)',
            cursor: p1 && p2 ? 'pointer' : 'not-allowed',
            opacity: p1 && p2 ? 1 : 0.5
          }}
        >
          <RotateCcw size={16} /> 反轉方向
        </button>
        <button
          onClick={handleReset}
          disabled={!p1 || !p2}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '8px 16px',
            borderRadius: '6px',
            background: 'var(--bg-secondary)',
            color: '#fff',
            border: '1px solid var(--border-color)',
            cursor: p1 && p2 ? 'pointer' : 'not-allowed',
            opacity: p1 && p2 ? 1 : 0.5
          }}
        >
          <RefreshCw size={16} /> 重置基準線
        </button>
        <button
          onClick={handleConfirm}
          disabled={!p1 || !p2}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '8px 20px',
            borderRadius: '6px',
            background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-blue))',
            color: '#000',
            fontWeight: 600,
            border: 'none',
            cursor: p1 && p2 ? 'pointer' : 'not-allowed',
            opacity: p1 && p2 ? 1 : 0.5
          }}
        >
          <Play size={16} /> 開始分析人流
        </button>
      </div>
    </div>
  );
};
