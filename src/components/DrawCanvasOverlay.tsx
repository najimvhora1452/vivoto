import React, { useEffect, useRef, useState } from 'react';
import { Point, Stroke } from '../types/vivoto';

interface DrawCanvasOverlayProps {
  width: number;
  height: number;
  brushSize: number;
  strokes: Stroke[];
  onStrokeComplete: (stroke: Stroke) => void;
  disabled?: boolean;
}

export const DrawCanvasOverlay: React.FC<DrawCanvasOverlayProps> = ({
  width,
  height,
  brushSize,
  strokes,
  onStrokeComplete,
  disabled = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activePoints, setActivePoints] = useState<Point[] | null>(null);

  // Redraw whenever strokes or activePoints change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const drawStroke = (pts: Point[], lineWidth: number) => {
      if (pts.length === 0) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 144, 99, 0.72)';
      ctx.fillStyle = 'rgba(255, 144, 99, 0.72)';
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (pts.length === 1) {
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, lineWidth / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i].x, pts[i].y);
        }
        ctx.stroke();
      }
      ctx.restore();
    };

    for (const s of strokes) {
      drawStroke(s.points, s.lineWidth);
    }
    if (activePoints) {
      drawStroke(activePoints, brushSize);
    }
  }, [strokes, activePoints, brushSize, width, height]);

  const getLocalPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getLocalPoint(e);
    setActivePoints([pt]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled || !activePoints) return;
    const pt = getLocalPoint(e);
    setActivePoints((prev) => (prev ? [...prev, pt] : [pt]));
  };

  const finishStroke = () => {
    if (!activePoints || activePoints.length === 0) {
      setActivePoints(null);
      return;
    }
    onStrokeComplete({
      points: activePoints,
      lineWidth: brushSize,
    });
    setActivePoints(null);
  };

  return (
    <canvas
      ref={canvasRef}
      width={Math.max(1, Math.round(width))}
      height={Math.max(1, Math.round(height))}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishStroke}
      onPointerCancel={finishStroke}
      className={`absolute inset-0 h-full w-full touch-none ${
        disabled ? 'pointer-events-none' : 'cursor-crosshair'
      }`}
    />
  );
};
