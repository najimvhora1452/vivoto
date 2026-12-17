import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Download,
  Play,
  Pause,
  Maximize2,
  Undo2,
  Redo2,
  Brush,
  Scissors,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { DrawCanvasOverlay } from './DrawCanvasOverlay';
import { FullscreenVideoModal } from './FullscreenVideoModal';
import { ResultFileItem, Stroke, TrimCutMarker, UserInfo } from '../types/vivoto';
import { generateMaskAndInpaint, generateSuperResPreview } from '../utils/bitmapUtil';
import { formatProjectTimestamp, stringForTime } from '../utils/trimVideoUtils';

interface VideoEditorViewProps {
  videoUrl: string;
  fileName: string;
  user: UserInfo | null;
  onRequireLogin: () => void;
  onBack: () => void;
  onSaveComplete: (item: ResultFileItem) => void;
}

export const VideoEditorView: React.FC<VideoEditorViewProps> = ({
  videoUrl,
  fileName,
  user,
  onRequireLogin,
  onBack,
  onSaveComplete,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const timelineStripRef = useRef<HTMLDivElement | null>(null);

  const [durationMs, setDurationMs] = useState(0);
  const [currentTimeMs, setCurrentTimeMs] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [thumbnails, setThumbnails] = useState<string[]>([]);

  // Cut / Trim markers (mirrors trimVideoTimeList + stackTrimList)
  const [cutMarkers, setCutMarkers] = useState<TrimCutMarker[]>([]);
  const [redoCutStack, setRedoCutStack] = useState<TrimCutMarker[]>([]);

  // Frame Draw Mask state
  const [drawMode, setDrawMode] = useState(false);
  const [capturedFrameUrl, setCapturedFrameUrl] = useState<string | null>(null);
  const [frameSize, setFrameSize] = useState<{ w: number; h: number }>({ w: 640, h: 360 });
  const [brushSize, setBrushSize] = useState(22);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [redoStrokes, setRedoStrokes] = useState<Stroke[]>([]);

  // Fullscreen & processing
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [processing, setProcessing] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  // Extract timeline frame thumbnails once video metadata is ready
  useEffect(() => {
    let cancelled = false;
    const extractFrames = async () => {
      const tempVideo = document.createElement('video');
      tempVideo.src = videoUrl;
      tempVideo.muted = true;
      tempVideo.playsInline = true;
      tempVideo.crossOrigin = 'anonymous';

      await new Promise<void>((resolve) => {
        tempVideo.onloadedmetadata = () => resolve();
        tempVideo.onerror = () => resolve();
      });

      if (cancelled || !Number.isFinite(tempVideo.duration) || tempVideo.duration <= 0) {
        return;
      }

      const durMs = tempVideo.duration * 1000;
      setDurationMs(durMs);

      const frameCount = Math.min(12, Math.max(6, Math.ceil(tempVideo.duration * 2)));
      const canvas = document.createElement('canvas');
      canvas.width = 120;
      canvas.height = 68;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const list: string[] = [];
      for (let i = 0; i < frameCount; i++) {
        if (cancelled) break;
        const seekSec = (tempVideo.duration * i) / Math.max(1, frameCount - 1);
        tempVideo.currentTime = Math.min(tempVideo.duration - 0.05, Math.max(0, seekSec));
        await new Promise<void>((res) => {
          tempVideo.onseeked = () => res();
          setTimeout(res, 250);
        });
        ctx.drawImage(tempVideo, 0, 0, canvas.width, canvas.height);
        list.push(canvas.toDataURL('image/jpeg', 0.65));
      }
      if (!cancelled) {
        setThumbnails(list);
      }
    };

    extractFrames();
    return () => {
      cancelled = true;
    };
  }, [videoUrl]);

  // Compute sorted cut boundaries [0, ...markers, durationMs] and active segment
  const activeSegment = useMemo<[number, number] | null>(() => {
    if (cutMarkers.length === 0 || durationMs <= 0) return null;
    const sorted = [...cutMarkers].sort((a, b) => a.timeMs - b.timeMs);
    const points = [0, ...sorted.map((m) => m.timeMs), durationMs];
    for (let i = 0; i < points.length - 1; i++) {
      if (currentTimeMs >= points[i] && currentTimeMs <= points[i + 1]) {
        return [points[i], points[i + 1]];
      }
    }
    return [points[0], points[1]];
  }, [cutMarkers, currentTimeMs, durationMs]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (drawMode) {
      setDrawMode(false);
    }
    if (v.paused) {
      v.play();
      setIsPlaying(true);
    } else {
      v.pause();
      setIsPlaying(false);
    }
  };

  const seekToMs = (ms: number) => {
    const v = videoRef.current;
    if (!v || durationMs <= 0) return;
    const clamped = Math.max(0, Math.min(durationMs, ms));
    v.currentTime = clamped / 1000;
    setCurrentTimeMs(clamped);
    if (drawMode) {
      setDrawMode(false);
    }
  };

  const handleTimelineScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const ratio = Number(e.target.value) / 1000;
    seekToMs(ratio * durationMs);
  };

  const handleCut = () => {
    if (durationMs <= 0) return;
    const ratio = currentTimeMs / durationMs;
    const marker: TrimCutMarker = {
      id: `cut-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timeMs: currentTimeMs,
      ratio,
    };
    setCutMarkers((prev) => [...prev, marker]);
    setRedoCutStack([]);
  };

  const handleCutUndo = () => {
    if (cutMarkers.length === 0) return;
    const last = cutMarkers[cutMarkers.length - 1];
    setCutMarkers((prev) => prev.slice(0, -1));
    setRedoCutStack((prev) => [...prev, last]);
  };

  const handleCutRedo = () => {
    if (redoCutStack.length === 0) return;
    const next = redoCutStack[redoCutStack.length - 1];
    setRedoCutStack((prev) => prev.slice(0, -1));
    setCutMarkers((prev) => [...prev, next]);
  };

  const handleResetCut = () => {
    if (cutMarkers.length === 0) {
      showToast('Cut a segment first before resetting.');
      return;
    }
    setCutMarkers([]);
    setRedoCutStack([]);
  };

  const captureCurrentVideoFrame = (): string | null => {
    const v = videoRef.current;
    if (!v) return null;
    const w = v.videoWidth || 640;
    const h = v.videoHeight || 360;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(v, 0, 0, w, h);
    setFrameSize({ w, h });
    return canvas.toDataURL('image/jpeg', 0.92);
  };

  const handleEnterDrawMode = () => {
    if (cutMarkers.length === 0) {
      showToast('Please cut a segment on the timeline first.');
      return;
    }
    const v = videoRef.current;
    if (v && !v.paused) {
      v.pause();
      setIsPlaying(false);
    }
    const frameUrl = captureCurrentVideoFrame();
    if (!frameUrl) {
      showToast('Unable to capture current video frame.');
      return;
    }
    setCapturedFrameUrl(frameUrl);
    setDrawMode(true);
    showToast('Paint over the object you want to remove.');
  };

  const handleClearDraw = () => {
    if (!drawMode) {
      showToast('Enter Draw mode first.');
      return;
    }
    setStrokes([]);
    setRedoStrokes([]);
    const frameUrl = captureCurrentVideoFrame();
    if (frameUrl) setCapturedFrameUrl(frameUrl);
  };

  const handleDrawUndo = () => {
    if (strokes.length === 0) return;
    const last = strokes[strokes.length - 1];
    setStrokes((prev) => prev.slice(0, -1));
    setRedoStrokes((prev) => [...prev, last]);
  };

  const handleDrawRedo = () => {
    if (redoStrokes.length === 0) return;
    const next = redoStrokes[redoStrokes.length - 1];
    setRedoStrokes((prev) => prev.slice(0, -1));
    setStrokes((prev) => [...prev, next]);
  };

  const handleRemoveObject = async () => {
    if (!user) {
      showToast('Please log in first.');
      onRequireLogin();
      return;
    }
    if (!drawMode || !capturedFrameUrl || strokes.length === 0 || !activeSegment) {
      showToast('Please cut a segment and draw a mask first.');
      return;
    }

    setProcessing('Trimming segment & removing masked object...');
    try {
      const { maskDataUrl, resultDataUrl } = await generateMaskAndInpaint(
        capturedFrameUrl,
        strokes,
        frameSize.w,
        frameSize.h
      );

      const now = Date.now();
      const baseName = fileName.replace(/\.[^.]+$/, '') || 'video';
      const item: ResultFileItem = {
        id: `vid-${now}`,
        objectPid: `removed_${baseName}_${now.toString().slice(-4)}.mp4`,
        title: formatProjectTimestamp(now),
        createdDate: now,
        fileType: 'video',
        reqEditType: 'DEL_OBJ',
        url: videoUrl,
        thumbnailUrl: resultDataUrl,
        originalUrl: capturedFrameUrl,
        maskUrl: maskDataUrl,
        frameTimeSec: Number((currentTimeMs / 1000).toFixed(2)),
        trimRange: activeSegment,
      };
      onSaveComplete(item);
    } catch {
      showToast('Failed to process video removal.');
    } finally {
      setProcessing(null);
    }
  };

  const handleImproveVideo = async () => {
    if (!user) {
      showToast('Please log in first.');
      onRequireLogin();
      return;
    }
    if (cutMarkers.length === 0 || !activeSegment) {
      showToast('Please cut a segment on the timeline first.');
      return;
    }

    setProcessing('Running Super-Resolution video enhancement...');
    try {
      const frameUrl = capturedFrameUrl || captureCurrentVideoFrame();
      const enhancedThumb = frameUrl
        ? await generateSuperResPreview(frameUrl)
        : '/assets/main_video.jpg';

      const now = Date.now();
      const baseName = fileName.replace(/\.[^.]+$/, '') || 'video';
      const item: ResultFileItem = {
        id: `vid-sr-${now}`,
        objectPid: `improved_${baseName}_${now.toString().slice(-4)}.mp4`,
        title: formatProjectTimestamp(now),
        createdDate: now,
        fileType: 'video',
        reqEditType: 'SUPER_RESOL',
        url: videoUrl,
        thumbnailUrl: enhancedThumb,
        originalUrl: frameUrl || undefined,
        trimRange: activeSegment,
      };
      onSaveComplete(item);
    } catch {
      showToast('Failed to enhance video.');
    } finally {
      setProcessing(null);
    }
  };

  const progressRatio = durationMs > 0 ? currentTimeMs / durationMs : 0;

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
          onClick={handleRemoveObject}
          aria-label="Send Remove Video"
          title="Save & Remove Object"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-white hover:bg-white/10 transition-colors"
        >
          <Download className="h-5 w-5" />
        </button>
      </header>

      {/* Center Stage: Video Player OR Frame Mask Draw Canvas */}
      <div className="relative flex-1 flex items-center justify-center overflow-hidden p-4">
        <div className="relative flex items-center justify-center max-h-full max-w-full">
          <video
            ref={videoRef}
            src={videoUrl}
            playsInline
            onLoadedMetadata={(e) => {
              const dur = e.currentTarget.duration * 1000;
              if (Number.isFinite(dur)) setDurationMs(dur);
            }}
            onTimeUpdate={(e) => {
              setCurrentTimeMs(e.currentTarget.currentTime * 1000);
            }}
            onEnded={() => {
              setIsPlaying(false);
            }}
            className={`max-h-[calc(100vh-340px)] max-w-full rounded bg-black shadow-lg ${
              drawMode ? 'invisible' : 'visible'
            }`}
          />

          {drawMode && capturedFrameUrl && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="relative inline-block max-h-full max-w-full">
                <img
                  src={capturedFrameUrl}
                  alt="Captured video frame"
                  className="max-h-[calc(100vh-340px)] max-w-full rounded object-contain"
                  draggable={false}
                />
                <DrawCanvasOverlay
                  width={frameSize.w}
                  height={frameSize.h}
                  brushSize={brushSize}
                  strokes={strokes}
                  onStrokeComplete={(stroke) => {
                    setStrokes((prev) => [...prev, stroke]);
                    setRedoStrokes([]);
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {toastMsg && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-lg bg-black/85 px-4 py-2 text-xs font-medium text-white shadow-lg">
            {toastMsg}
          </div>
        )}
      </div>

      {/* Transport Controls (Play/Pause + Fullscreen) */}
      <div className="flex items-center justify-between px-4 py-2 bg-[#202020] shrink-0">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-white hover:bg-white/10 transition-colors"
        >
          {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
        </button>

        {drawMode && (
          <div className="flex items-center gap-3">
            <label htmlFor="video-brush-size" className="text-xs text-white/70">
              Brush ({brushSize}px)
            </label>
            <input
              id="video-brush-size"
              type="range"
              min={8}
              max={48}
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
              className="w-24 accent-[#008577]"
            />
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            if (videoRef.current && !videoRef.current.paused) {
              videoRef.current.pause();
              setIsPlaying(false);
            }
            setIsFullscreen(true);
          }}
          aria-label="Fullscreen"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-white hover:bg-white/10 transition-colors"
        >
          <Maximize2 className="h-5 w-5" />
        </button>
      </div>

      {/* Bottom Timeline & Action Panel matching activity_video_edit.xml (#282828) */}
      <footer className="bg-[#282828] border-t border-white/10 px-4 pt-3 pb-4 shrink-0">
        <div className="mx-auto max-w-5xl space-y-3">
          {/* Timestamps Row */}
          <div className="flex items-center justify-between text-xs font-mono-tabular text-white/90">
            <span className="text-white/60">
              {activeSegment
                ? `Segment: ${stringForTime(activeSegment[0])} – ${stringForTime(activeSegment[1])}`
                : 'No segment cut yet'}
            </span>
            <span>{stringForTime(currentTimeMs)}</span>
            <span>{stringForTime(durationMs)}</span>
          </div>

          {/* Interactive Timeline Filmstrip + Cut Markers + Playhead */}
          <div className="relative h-14 w-full rounded-md bg-[#181818] overflow-hidden border border-white/10">
            <div ref={timelineStripRef} className="flex h-full w-full">
              {thumbnails.length > 0 ? (
                thumbnails.map((thumb, idx) => (
                  <img
                    key={idx}
                    src={thumb}
                    alt={`Frame ${idx + 1}`}
                    className="h-full flex-1 object-cover border-r border-black/30 last:border-r-0 pointer-events-none"
                  />
                ))
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-white/40">
                  Loading video timeline frames...
                </div>
              )}
            </div>

            {/* Active Selected Segment Highlight (selectedTimeLineView) */}
            {activeSegment && durationMs > 0 && (
              <div
                className="pointer-events-none absolute top-0 bottom-0 border-2 border-[#15FF00] bg-[#15FF00]/15"
                style={{
                  left: `${(activeSegment[0] / durationMs) * 100}%`,
                  width: `${Math.max(
                    1,
                    ((activeSegment[1] - activeSegment[0]) / durationMs) * 100
                  )}%`,
                }}
              />
            )}

            {/* Vertical Cut Marker Lines (setGreyLine) */}
            {cutMarkers.map((m) => (
              <div
                key={m.id}
                className="pointer-events-none absolute top-0 bottom-0 w-1 bg-white shadow"
                style={{ left: `${m.ratio * 100}%` }}
              />
            ))}

            {/* Playhead Indicator (handlerTop / seek_line) */}
            <div
              className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-red-500 shadow"
              style={{ left: `${progressRatio * 100}%` }}
            />

            {/* Range Scrubber Overlay */}
            <input
              type="range"
              min={0}
              max={1000}
              value={Math.round(progressRatio * 1000)}
              onChange={handleTimelineScrub}
              aria-label="Scrub video timeline"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </div>

          {/* Cut Trigger Row (centered Scissors button + Cut Undo/Redo) */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDrawUndo}
                disabled={strokes.length === 0}
                aria-label="Undo mask stroke"
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                  strokes.length > 0 ? 'text-white hover:bg-white/10' : 'text-[#595959]'
                }`}
              >
                <Undo2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleDrawRedo}
                disabled={redoStrokes.length === 0}
                aria-label="Redo mask stroke"
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                  redoStrokes.length > 0 ? 'text-white hover:bg-white/10' : 'text-[#595959]'
                }`}
              >
                <Redo2 className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleCut}
              aria-label="Cut video at current timestamp"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold text-white hover:bg-white/25 transition-colors"
            >
              <Scissors className="h-4 w-4" />
              <span>Cut</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCutUndo}
                disabled={cutMarkers.length === 0}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                  cutMarkers.length > 0
                    ? 'text-white hover:bg-white/10'
                    : 'text-[#595959] cursor-not-allowed'
                }`}
              >
                Cut Undo
              </button>
              <button
                type="button"
                onClick={handleCutRedo}
                disabled={redoCutStack.length === 0}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                  redoCutStack.length > 0
                    ? 'text-white hover:bg-white/10'
                    : 'text-[#595959] cursor-not-allowed'
                }`}
              >
                Cut Redo
              </button>
            </div>
          </div>

          {/* Primary Editing Tools Row matching activity_video_edit.xml */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleEnterDrawMode}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  drawMode
                    ? 'bg-white/15 text-white'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Brush className="h-3.5 w-3.5" />
                <span>Draw</span>
              </button>

              <button
                type="button"
                onClick={handleResetCut}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-white/75 hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Cut</span>
              </button>

              <button
                type="button"
                onClick={handleClearDraw}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-white/75 hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Draw</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRemoveObject}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#008577] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#006d61] transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remove</span>
              </button>

              <button
                type="button"
                onClick={handleImproveVideo}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/25 transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Improve</span>
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Fullscreen Video Modal matching VideoViewActivity */}
      <FullscreenVideoModal
        isOpen={isFullscreen}
        videoUrl={videoUrl}
        initialTimeSec={currentTimeMs / 1000}
        onClose={(finalTimeSec) => {
          setIsFullscreen(false);
          if (videoRef.current) {
            videoRef.current.currentTime = finalTimeSec;
            setCurrentTimeMs(finalTimeSec * 1000);
          }
        }}
      />

      {/* Blocking Loading Overlay */}
      {processing && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#333333]/75 backdrop-blur-xs">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-white/25 border-t-[#15FF00]" />
          <p className="mt-4 text-sm font-medium text-white">{processing}</p>
        </div>
      )}
    </div>
  );
};
