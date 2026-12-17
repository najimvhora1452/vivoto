import React, { useRef, useState } from 'react';
import { ChevronRight, UserCircle2, Video, Image as ImageIcon, Sparkles } from 'lucide-react';
import { ResultFileItem, UserInfo } from '../types/vivoto';
import { createSampleVideoUrl } from '../utils/bitmapUtil';

interface MainHomeViewProps {
  user: UserInfo | null;
  recentResults: ResultFileItem[];
  onOpenLogin: () => void;
  onSelectVideo: (url: string, fileName: string) => void;
  onSelectPhoto: (url: string, fileName: string) => void;
  onOpenMoreStorage: () => void;
  onOpenDetail: (item: ResultFileItem) => void;
}

export const MainHomeView: React.FC<MainHomeViewProps> = ({
  user,
  recentResults,
  onOpenLogin,
  onSelectVideo,
  onSelectPhoto,
  onOpenMoreStorage,
  onOpenDetail,
}) => {
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [generatingSample, setGeneratingSample] = useState(false);

  const handleVideoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    onSelectVideo(url, file.name);
    e.target.value = '';
  };

  const handlePhotoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onSelectPhoto(reader.result, file.name);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleUseSampleVideo = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (generatingSample) return;
    setGeneratingSample(true);
    try {
      const sampleUrl = await createSampleVideoUrl();
      onSelectVideo(sampleUrl, 'sample_clip.webm');
    } finally {
      setGeneratingSample(false);
    }
  };

  const handleUseSamplePhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelectPhoto('/assets/main_photo.jpg', 'sample_photo.jpg');
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#282828]">
      {/* Hidden File Pickers matching Android ACTION_OPEN_DOCUMENT */}
      <input
        ref={videoInputRef}
        type="file"
        accept="video/mp4,video/webm,video/*"
        onChange={handleVideoFile}
        className="hidden"
      />
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoFile}
        className="hidden"
      />

      {/* Top Hero Banner matching activity_main.xml */}
      <header className="relative w-full h-[260px] md:h-[320px] overflow-hidden bg-[#202020]">
        <img
          src="/assets/main_view.jpg"
          alt="VIVOTO Smart Editing Studio"
          className="h-full w-full object-cover"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/25" />

        {/* Top Bar Inside Hero */}
        <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-6 py-4 max-w-6xl mx-auto">
          <div className="flex items-center gap-3">
            <span className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
              VIVOTO
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenLogin}
            aria-label={user ? `Logged in as ${user.userName}` : 'Sign in'}
            className="flex items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-white transition-transform hover:scale-105"
          >
            {user ? (
              <img
                src={user.avatarUrl}
                alt={user.userName}
                className="h-10 w-10 rounded-full object-cover border border-white shadow-md"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-black/35 text-white backdrop-blur-xs">
                <UserCircle2 className="h-6 w-6" />
              </div>
            )}
          </button>
        </div>

        {/* Hero Headline */}
        <div className="absolute bottom-6 left-0 right-0 px-6 max-w-6xl mx-auto">
          <h1
            className="text-3xl md:text-4xl font-bold text-white leading-tight max-w-xl"
            style={{ textWrap: 'balance' }}
          >
            Smart editing
            <br />
            for your wonderful life
          </h1>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-6xl px-6 py-8 space-y-10">
        {/* NEW PROJECT Section */}
        <section aria-labelledby="new-project-heading">
          <div className="flex items-center justify-between mb-5">
            <h2
              id="new-project-heading"
              className="text-sm font-bold tracking-wider text-[#282828]"
            >
              NEW PROJECT
            </h2>
            <span className="text-xs text-slate-500">
              Select a file or launch with a sample clip
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* + VIDEO Card */}
            <div
              onClick={() => videoInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') videoInputRef.current?.click();
              }}
              className="group relative h-[200px] md:h-[220px] w-full cursor-pointer overflow-hidden rounded-xl bg-[#202020] shadow-sm transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#008577]"
            >
              <img
                src="/assets/main_video.jpg"
                alt="Video Inpainting & Trimmer"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

              <div className="absolute top-4 left-4">
                <button
                  type="button"
                  onClick={handleUseSampleVideo}
                  disabled={generatingSample}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-black/55 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-xs transition-colors hover:bg-black/80"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{generatingSample ? 'Preparing Sample...' : 'Try Sample Video'}</span>
                </button>
              </div>

              <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
                <span className="text-xs text-white/80">
                  Timeline trim, frame mask &amp; enhance
                </span>
                <span className="text-lg font-bold tracking-wide text-white">+ VIDEO</span>
              </div>
            </div>

            {/* + PHOTO Card */}
            <div
              onClick={() => photoInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') photoInputRef.current?.click();
              }}
              className="group relative h-[200px] md:h-[220px] w-full cursor-pointer overflow-hidden rounded-xl bg-[#202020] shadow-sm transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#008577]"
            >
              <img
                src="/assets/main_photo.jpg"
                alt="Photo Object Removal"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

              <div className="absolute top-4 left-4">
                <button
                  type="button"
                  onClick={handleUseSamplePhoto}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-black/55 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-xs transition-colors hover:bg-black/80"
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  <span>Try Sample Photo</span>
                </button>
              </div>

              <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
                <span className="text-xs text-white/80">
                  Brush mask &amp; object inpainting
                </span>
                <span className="text-lg font-bold tracking-wide text-white">+ PHOTO</span>
              </div>
            </div>
          </div>
        </section>

        {/* MY PROJECT Section */}
        <section aria-labelledby="my-project-heading" className="pt-2 border-t border-slate-200">
          <div className="flex items-center justify-between mb-5 pt-4">
            <h2
              id="my-project-heading"
              className="text-sm font-bold tracking-wider text-[#282828]"
            >
              MY PROJECT
            </h2>
            <button
              type="button"
              onClick={onOpenMoreStorage}
              className="inline-flex items-center gap-1 text-sm font-medium text-[#282828] hover:text-[#008577] transition-colors whitespace-nowrap shrink-0"
            >
              <span>More</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {!user ? (
            <div className="rounded-xl border border-slate-200 bg-white px-6 py-8 text-center">
              <p className="text-sm text-slate-600 mb-4">
                Sign in to view your saved edits and result storage.
              </p>
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex items-center justify-center rounded-lg bg-[#202020] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-black"
              >
                Sign In to View Projects
              </button>
            </div>
          ) : recentResults.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-6 py-8 text-center text-sm text-slate-500">
              No saved results yet. Start a new video or photo project above.
            </div>
          ) : (
            <div className="flex gap-4 overflow-x-auto pb-2">
              {recentResults.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenDetail(item)}
                  className="group relative h-[140px] w-[140px] shrink-0 overflow-hidden rounded-lg bg-[#202020] text-left shadow-sm transition-transform hover:scale-[1.02]"
                >
                  <img
                    src={item.thumbnailUrl}
                    alt={item.objectPid}
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  {item.fileType === 'video' && (
                    <span className="absolute top-2 right-2 text-white drop-shadow">
                      <Video className="h-5 w-5" />
                    </span>
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-[#282828]/75 px-2 py-1.5 backdrop-blur-xs">
                    <p className="truncate text-xs text-white font-medium">{item.objectPid}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
