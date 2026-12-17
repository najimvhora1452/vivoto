import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Download, Undo2, Redo2, Brush, RotateCcw } from 'lucide-react';
import { DrawCanvasOverlay } from './DrawCanvasOverlay';
import { ResultFileItem, Stroke, UserInfo } from '../types/vivoto';
import { generateMaskAndInpaint } from '../utils/bitmapUtil';
import { formatProjectTimestamp } from '../utils/trimVideoUtils';

interface PhotoEditorViewProps {
  photoUrl: string;
  fileName: string;
  user: UserInfo | null;
  onRequireLogin: () => void;
  onBack: () => void;
  onSaveComplete: (item: ResultFileItem) => void;
}

export const PhotoEditorView: React.FC<PhotoEditorViewProps> = ({
  photoUrl,
  fileName,
  user,
  onRequireLogin,
  onBack,
  onSaveComplete,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [drawMode, setDrawMode] = useState(false);
  const [brushSize, setBrushSize] = useState(22);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [redoStack, setRedoStack] = useState<Stroke[]>([]);
  const [imgRect, setImgRect] = useState<{ w: number; h: number }>({ w: 400, h: 300 });
  const [processing, setProcessing] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const syncImageSize = () => {
    if (!imgRef.current) return;
    const rect = imgRef.current.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      setImgRect({ w: rect.width, h: rect.height });
    }
  };

  useEffect(() => {
    window.addEventListener('resize', syncImageSize);
    return () => window.removeEventListener('resize', syncImageSize);
  }, []);

  const handleActivateDraw = () => {
    setDrawMode(true);
    syncImageSize();
  };

  const handleReset = () => {
    setStrokes([]);
    setRedoStack([]);
    setDrawMode(false);
  };

  const handleUndo = () => {
    if (strokes.length === 0) return;
    const last = strokes[strokes.length - 1];
    setStrokes((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev, last]);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setStrokes((prev) => [...prev, next]);
  };

  const handleSave = async () => {
    if (!user) {
      showToast('Please log in first to save your edit.');
      onRequireLogin();
      return;
    }
    if (strokes.length === 0) {
      showToast('Please draw a mask over the object you want to remove.');
      setDrawMode(true);
      return;
    }

    setProcessing(true);
    try {
      const { maskDataUrl, resultDataUrl } = await generateMaskAndInpaint(
        photoUrl,
        strokes,
        imgRect.w,
        imgRect.h
      );

      const now = Date.now();
      const baseName = fileName.replace(/\.[^.]+$/, '') || 'photo';
      const item: ResultFileItem = {
        id: `img-${now}`,
        objectPid: `edited_${baseName}_${now.toString().slice(-4)}.jpg`,
        title: formatProjectTimestamp(now),
        createdDate: now,
        fileType: 'image',
        reqEditType: 'DEL_OBJ',
        url: resultDataUrl,
        thumbnailUrl: resultDataUrl,
        originalUrl: photoUrl,
        maskUrl: maskDataUrl,
      };
      onSaveComplete(item);
    } catch {
      showToast('Failed to process image mask.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="flex h-screen flex-col bg-[#202020] text-white select-none">
      {/* Top Bar */}
      <header className="flex items-center justify-between px-4 py-3 bg-[#202020] border-b border-white/10 shrink-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-white hover:bg-white/10 transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <div className="min-w-0 text-center px-4">
          <p className="truncate text-sm font-medium text-white/90">{fileName}</p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          aria-label="Process and Save"
          title="Process Mask & Save"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-white hover:bg-white/10 transition-colors"
        >
          <Download className="h-5 w-5" />
        </button>
      </header>

      {/* Main Photo Canvas Area */}
      <div
        ref={containerRef}
        className="relative flex-1 flex items-center justify-center overflow-hidden p-4 md:p-8"
      >
        <div className="relative inline-flex items-center justify-center max-h-full max-w-full">
          <img
            ref={imgRef}
            src={photoUrl}
            alt="Photo to edit"
            onLoad={syncImageSize}
            className="max-h-[calc(100vh-200px)] max-w-full object-contain rounded shadow-lg"
            draggable={false}
          />
          {drawMode && (
            <DrawCanvasOverlay
              width={imgRect.w}
              height={imgRect.h}
              brushSize={brushSize}
              strokes={strokes}
              onStrokeComplete={(stroke) => {
                setStrokes((prev) => [...prev, stroke]);
                setRedoStack([]);
              }}
            />
          )}
        </div>

        {toastMsg && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-lg bg-black/85 px-4 py-2 text-xs font-medium text-white shadow-lg">
            {toastMsg}
          </div>
        )}
      </div>

      {/* Bottom Studio Toolbar matching activity_photo_edit.xml (#282828) */}
      <footer className="bg-[#282828] border-t border-white/10 px-6 py-4 shrink-0">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleUndo}
                disabled={strokes.length === 0}
                aria-label="Undo draw"
                className={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${
                  strokes.length > 0
                    ? 'text-white hover:bg-white/10'
                    : 'text-[#595959] cursor-not-allowed'
                }`}
              >
                <Undo2 className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={redoStack.length === 0}
                aria-label="Redo draw"
                className={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${
                  redoStack.length > 0
                    ? 'text-white hover:bg-white/10'
                    : 'text-[#595959] cursor-not-allowed'
                }`}
              >
                <Redo2 className="h-5 w-5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleActivateDraw}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                drawMode
                  ? 'bg-white/15 text-white'
                  : 'text-white/70 hover:text-white hover:bg-white/5'
              }`}
            >
              <Brush className="h-4 w-4" />
              <span>Draw</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium text-white/70 hover:text-white hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset Draw</span>
            </button>
          </div>

          {drawMode && (
            <div className="flex items-center gap-3">
              <label htmlFor="photo-brush-size" className="text-xs text-white/70 whitespace-nowrap">
                Brush ({brushSize}px)
              </label>
              <input
                id="photo-brush-size"
                type="range"
                min={8}
                max={48}
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="w-28 accent-[#008577]"
              />
            </div>
          )}
        </div>
      </footer>

      {/* Blocking Loading Overlay */}
      {processing && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#333333]/75 backdrop-blur-xs">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-white/25 border-t-[#15FF00]" />
          <p className="mt-4 text-sm font-medium text-white">
            Generating binary mask &amp; inpainting...
          </p>
        </div>
      )}
    </div>
  );
};
