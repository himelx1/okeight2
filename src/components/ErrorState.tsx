import React from 'react';
import { RefreshCw } from 'lucide-react';

interface ErrorStateProps {
  title: string;
  description?: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({ title, description, onRetry }) => {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[rgba(255,255,255,0.14)] bg-[#08080C] px-6 py-12 text-center">
      <h2 className="text-base font-bold tracking-tight text-[#FFFFFF]">{title}</h2>
      {description && (
        <p className="mt-1.5 max-w-sm text-sm text-[#9CA3AF]">{description}</p>
      )}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="accent-btn mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 text-sm font-bold transition-all focus-visible:outline-2 focus-visible:outline-[#60A5FA]"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Retry
        </button>
      )}
    </div>
  );
};
