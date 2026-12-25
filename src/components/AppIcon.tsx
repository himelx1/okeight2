import React, { useState } from 'react';
import { getMonogram, sanitizeHttpUrl } from '../lib/validation';

interface AppIconProps {
  name: string;
  iconUrl?: string;
  sizeClass?: string;
  radiusClass?: string;
  textClass?: string;
}

export const AppIcon: React.FC<AppIconProps> = ({
  name,
  iconUrl,
  sizeClass = 'w-14 h-14',
  radiusClass = 'rounded-2xl',
  textClass = 'text-base',
}) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const safeUrl = sanitizeHttpUrl(iconUrl);
  const showImage = Boolean(safeUrl && failedUrl !== safeUrl);

  return (
    <div
      className={`${sizeClass} ${radiusClass} relative shrink-0 overflow-hidden border border-[rgba(255,255,255,0.16)] bg-[#101018] aspect-square flex items-center justify-center select-none`}
    >
      {showImage ? (
        <img
          src={safeUrl}
          alt={`${name} icon`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailedUrl(safeUrl ?? '')}
          className="h-full w-full object-cover"
        />
      ) : (
        <span
          className={`${textClass} font-bold tracking-tight text-[#60A5FA]`}
          aria-hidden="true"
        >
          {getMonogram(name)}
        </span>
      )}
    </div>
  );
};
