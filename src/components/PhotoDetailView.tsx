import React, { useState } from 'react';
import { ArrowLeft, Download } from 'lucide-react';
import { ResultFileItem } from '../types/vivoto';

interface PhotoDetailViewProps {
  item: ResultFileItem;
  onBack: () => void;
}

export const PhotoDetailView: React.FC<PhotoDetailViewProps> = ({ item, onBack }) => {
  const [layer, setLayer] = useState<'result' | 'original' | 'mask'>('result');
  const [savedNotice, setSavedNotice] = useState(false);

  const activeSrc =
    layer === 'mask' && item.maskUrl
      ? item.maskUrl
      : layer === 'original' && item.originalUrl
        ? item.originalUrl
        : item.url;

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = activeSrc;
    a.download =
      layer === 'mask'
        ? `mask_${item.objectPid.replace(/\.[^.]+$/, '')}.png`
        : item.objectPid;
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
        {(item.originalUrl || item.maskUrl) && (
          <div className="flex items-center gap-1 rounded-lg bg-[#202020] p-1 border border-white/10">
            <button
              type="button"
              onClick={() => setLayer('result')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                layer === 'result' ? 'bg-white text-[#202020]' : 'text-white/75 hover:text-white'
              }`}
            >
              Inpainted Result
            </button>
            {item.originalUrl && (
              <button
                type="button"
                onClick={() => setLayer('original')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  layer === 'original'
                    ? 'bg-white text-[#202020]'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                Original
              </button>
            )}
            {item.maskUrl && (
              <button
                type="button"
                onClick={() => setLayer('mask')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  layer === 'mask' ? 'bg-white text-[#202020]' : 'text-white/75 hover:text-white'
                }`}
              >
                Binary Mask
              </button>
            )}
          </div>
        )}

        <img
          src={activeSrc}
          alt={item.objectPid}
          className="max-h-[calc(100vh-190px)] max-w-full rounded-lg object-contain shadow-xl"
          referrerPolicy="no-referrer"
        />

        <div className="text-xs text-white/60 font-mono-tabular">
          {item.title} · {item.reqEditType}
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
