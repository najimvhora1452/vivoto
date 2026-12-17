import React from 'react';
import { CheckCircle2, FolderOpen, Home } from 'lucide-react';
import { MediaType } from '../types/vivoto';

interface SuccessSendViewProps {
  mediaType: MediaType;
  onGoStorage: () => void;
  onGoHome: () => void;
}

export const SuccessSendView: React.FC<SuccessSendViewProps> = ({
  mediaType,
  onGoStorage,
  onGoHome,
}) => {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#202020] px-6 text-center text-white">
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#15FF00]/15 text-[#15FF00]">
        <CheckCircle2 className="h-12 w-12" />
      </div>

      <h1 className="mt-6 text-xl font-semibold">
        {mediaType === 'video' ? 'Video job submitted' : 'Photo edit saved'}
      </h1>
      <p className="mt-2 max-w-sm text-sm text-white/75 leading-relaxed">
        Your processed result and binary mask have been saved. Please check your project storage.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onGoStorage}
          className="inline-flex items-center gap-2 rounded-lg bg-[#008577] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#006d61] transition-colors"
        >
          <FolderOpen className="h-4 w-4" />
          <span>Open Storage</span>
        </button>

        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-5 py-2.5 text-sm font-medium text-white hover:bg-white/20 transition-colors"
        >
          <Home className="h-4 w-4" />
          <span>Back to Home</span>
        </button>
      </div>
    </div>
  );
};
