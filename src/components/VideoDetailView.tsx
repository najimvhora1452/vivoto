import React, { useState } from 'react';
import { ArrowLeft, Download } from 'lucide-react';
import { ResultFileItem } from '../types/vivoto';
import { stringForTime } from '../utils/trimVideoUtils';

interface VideoDetailViewProps {
  item: ResultFileItem;
  onBack: () => void;
}

export const VideoDetailView: React.FC<VideoDetailViewProps> = ({ item, onBack }) => {
  const [viewMode, setViewMode] = useState<'video' | 'frame' | 'mask'>('video');
  const [savedNotice, setSavedNotice] = useState(false);

  const isActualVideo =
    item.url.startsWith('blob:') ||
    item.url.endsWith('.mp4') ||
    item.url.endsWith('.webm');

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = isActualVideo ? item.url : item.thumbnailUrl;
    a.download = isActualVideo ? item.objectPid : `${item.objectPid}.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2200);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#282828] text-white">
      <header className="flex items-center justify-between bg-[#202020] px-4 py-3 border-b border-white/10">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-white hover:bg-white/10 transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <h1 className="truncate px-4 text-base font-medium">{item.objectPid}</h1>

        <button
          type="button"
          onClick={handleDownload}
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" />
          <span>Save</span>
        </button>
      </header>

      <main className="relative flex-1 flex flex-col items-center justify-center p-4 md:p-8 gap-4">
        {(item.maskUrl || item.thumbnailUrl) && (
          <div className="flex items-center gap-1 rounded-lg bg-[#202020] p-1 border border-white/10">
            <button
              type="button"
              onClick={() => setViewMode('video')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'video' ? 'bg-white text-[#202020]' : 'text-white/75 hover:text-white'
              }`}
            >
              Video Clip
            </button>
            <button
              type="button"
              onClick={() => setViewMode('frame')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'frame' ? 'bg-white text-[#202020]' : 'text-white/75 hover:text-white'
              }`}
            >
              {item.reqEditType === 'SUPER_RESOL' ? 'Enhanced Frame' : 'Inpainted Frame'}
            </button>
            {item.maskUrl && (
              <button
                type="button"
                onClick={() => setViewMode('mask')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === 'mask'
                    ? 'bg-white text-[#202020]'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                Binary Mask
              </button>
            )}
          </div>
        )}

        {viewMode === 'video' && isActualVideo ? (
          <video
            src={item.url}
            controls
            playsInline
            className="max-h-[calc(100vh-200px)] max-w-full rounded-lg bg-black shadow-xl"
          />
        ) : (
          <img
            src={viewMode === 'mask' && item.maskUrl ? item.maskUrl : item.thumbnailUrl}
            alt={item.objectPid}
            className="max-h-[calc(100vh-200px)] max-w-full rounded-lg object-contain shadow-xl"
            referrerPolicy="no-referrer"
          />
        )}

        <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-white/65 font-mono-tabular">
          <span>{item.title}</span>
          <span aria-hidden="true">·</span>
          <span>{item.reqEditType}</span>
          {item.trimRange && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                Trim {stringForTime(item.trimRange[0])} – {stringForTime(item.trimRange[1])}
              </span>
            </>
          )}
          {typeof item.frameTimeSec === 'number' && (
            <>
              <span aria-hidden="true">·</span>
              <span>Frame @ {item.frameTimeSec}s</span>
            </>
          )}
        </div>

        {savedNotice && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-lg bg-black/85 px-4 py-2 text-xs font-medium text-white shadow-lg">
            Saved to your downloads
          </div>
        )}
      </main>
    </div>
  );
};
