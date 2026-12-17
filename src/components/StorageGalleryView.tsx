import React, { useState } from 'react';
import { ArrowLeft, Video, Trash2 } from 'lucide-react';
import { ResultFileItem } from '../types/vivoto';

interface StorageGalleryViewProps {
  items: ResultFileItem[];
  onBack: () => void;
  onSelectItem: (item: ResultFileItem) => void;
  onDeleteItem: (id: string) => void;
}

export const StorageGalleryView: React.FC<StorageGalleryViewProps> = ({
  items,
  onBack,
  onSelectItem,
  onDeleteItem,
}) => {
  const [filter, setFilter] = useState<'all' | 'image' | 'video'>('all');

  const filtered = items.filter((item) =>
    filter === 'all' ? true : item.fileType === filter
  );

  return (
    <div className="min-h-screen bg-[#282828] text-white flex flex-col">
      {/* Header matching activity_result_storage.xml */}
      <header className="sticky top-0 z-20 flex items-center justify-between bg-[#202020] px-4 py-3 border-b border-white/10">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Home"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-white hover:bg-white/10 transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <h1 className="text-lg font-semibold tracking-wide">MY PROJECT</h1>

        <div className="flex items-center gap-1 rounded-lg bg-white/10 p-1">
          {(['all', 'image', 'video'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                filter === tab
                  ? 'bg-white text-[#202020]'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </header>

      {/* Grid matching StorageActivity (2 columns on mobile, up to 4 on desktop) */}
      <main className="flex-1 mx-auto w-full max-w-6xl p-4 md:p-6">
        {filtered.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center text-center">
            <p className="text-base text-white/70">No results found.</p>
            <p className="mt-1 text-xs text-white/45">
              Edit a photo or video to see saved results here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="group relative flex flex-col overflow-hidden rounded-xl bg-[#595959]/40 border border-white/10 p-2.5 transition-colors hover:border-white/25"
              >
                <button
                  type="button"
                  onClick={() => onSelectItem(item)}
                  className="relative aspect-4/3 w-full overflow-hidden rounded-lg bg-[#202020] text-left"
                >
                  <img
                    src={item.thumbnailUrl}
                    alt={item.objectPid}
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                    referrerPolicy="no-referrer"
                  />
                  {item.fileType === 'video' && (
                    <span className="absolute top-2 right-2 rounded-md bg-black/55 p-1 text-white">
                      <Video className="h-4 w-4" />
                    </span>
                  )}
                </button>

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectItem(item)}
                    className="min-w-0 flex-1 rounded-md bg-[#202020]/70 px-2.5 py-1.5 text-center text-xs font-medium text-white truncate hover:bg-[#202020]"
                  >
                    {item.objectPid}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    aria-label={`Delete ${item.objectPid}`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-white/60 hover:bg-red-500/20 hover:text-red-300 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
