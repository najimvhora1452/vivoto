import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface FullscreenVideoModalProps {
  isOpen: boolean;
  videoUrl: string;
  initialTimeSec: number;
  onClose: (finalTimeSec: number) => void;
}

export const FullscreenVideoModal: React.FC<FullscreenVideoModalProps> = ({
  isOpen,
  videoUrl,
  initialTimeSec,
  onClose,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!isOpen || !videoRef.current) return;
    const v = videoRef.current;
    const setStart = () => {
      v.currentTime = initialTimeSec;
      v.play().catch(() => {});
    };
    if (v.readyState >= 1) {
      setStart();
    } else {
      v.onloadedmetadata = setStart;
    }
  }, [isOpen, initialTimeSec]);

  if (!isOpen) return null;

  const handleClose = () => {
    const finalTime = videoRef.current?.currentTime ?? initialTimeSec;
    videoRef.current?.pause();
    onClose(finalTime);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black"
      role="dialog"
      aria-modal="true"
      aria-label="Fullscreen video player"
    >
      <div className="flex justify-end p-4">
        <button
          type="button"
          onClick={handleClose}
          aria-label="Exit fullscreen"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center p-4">
        <video
          ref={videoRef}
          src={videoUrl}
          controls
          playsInline
          className="max-h-full max-w-full rounded"
        />
      </div>
    </div>
  );
};
