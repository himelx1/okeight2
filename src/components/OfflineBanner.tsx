import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../lib/usePWAInstall';

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-20 z-40 flex justify-center px-4 pointer-events-none"
    >
      <div className="inline-flex items-center gap-2 rounded-full border border-[rgba(255,255,255,0.22)] bg-[#101018] px-4 py-2 text-xs font-medium text-[#FFFFFF] shadow-lg">
        <WifiOff className="h-3.5 w-3.5 text-[#60A5FA]" aria-hidden="true" />
        Offline — showing saved shell
      </div>
    </div>
  );
};
