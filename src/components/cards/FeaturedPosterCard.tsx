import React, { useEffect, useState } from 'react';
import {
  getFeaturedDisplayTags,
  getMonogram,
  resolveItemArtwork,
} from '../../lib/validation';
import type { AppItem } from '../../types/app';
import { FeaturedBurstStar, FeaturedPinwheelStar } from '../icons/StarIcons';

interface FeaturedPosterCardProps {
  item: AppItem;
  onSelect: (item: AppItem) => void;
  fullWidth?: boolean;
}

export const FeaturedPosterCard: React.FC<FeaturedPosterCardProps> = ({
  item,
  onSelect,
  fullWidth = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const { url: artUrl, objectPositionClass } = resolveItemArtwork(item, 'poster');

  useEffect(() => {
    setImgFailed(false);
  }, [artUrl]);

  const showArt = Boolean(artUrl && !imgFailed);
  const featuredTags = getFeaturedDisplayTags(item);
  const isUpcoming = item.status === 'upcoming';

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className={`featured-frame group relative flex flex-col overflow-hidden rounded-t-[26px] rounded-b-none text-left transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#1D5BFF] ${
        fullWidth ? 'w-full' : 'w-[186px] shrink-0 sm:w-[218px]'
      }`}
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-t-[24.5px] rounded-b-none bg-black">
        {showArt ? (
          <img
            src={artUrl}
            alt={item.name}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgFailed(true)}
            className={`h-full w-full object-cover ${objectPositionClass} transition-transform duration-300 group-hover:scale-[1.03]`}
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center bg-[#08080C]"
            style={{
              backgroundImage:
                'radial-gradient(circle at 50% 35%, rgba(29, 91, 255, 0.25), transparent 70%)',
            }}
          >
            <span className="text-4xl font-bold tracking-tight text-[#1D5BFF]/65" aria-hidden="true">
              {getMonogram(item.name)}
            </span>
          </div>
        )}

        {/* SOON sticker strictly for upcoming */}
        {isUpcoming && (
          <span className="font-display absolute right-3 top-3 inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-[11px] leading-none tracking-[0.04em] text-black">
            SOON
          </span>
        )}

        {/* Strong lower ~55% black fade scrim for razor-sharp white copy */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] bg-gradient-to-t from-black via-black/85 to-transparent"
          aria-hidden="true"
        />

        {/* Strict px-3.5 left gutter aligning Title, Description, and Tag Pill */}
        <div className="absolute inset-x-0 bottom-0 px-3.5 pb-3 pt-4 space-y-1.5">
          {/* Title row: vertical baseline center + truncate so badge never clips */}
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="min-w-0 flex-1 truncate text-[14px] font-extrabold uppercase leading-none tracking-tight text-white sm:text-[15px]">
              {item.name}
            </h3>
            {item.userCountText && (
              <span className="inline-flex h-[20px] shrink-0 items-center overflow-hidden rounded-full bg-white">
                <span className="flex h-full w-[22px] items-center justify-center bg-[#1D5BFF] text-white">
                  <FeaturedBurstStar className="h-[12px] w-[12px]" />
                </span>
                <span className="flex h-full items-center px-2 text-[11px] font-extrabold leading-none text-[#1D5BFF] tabular-nums">
                  {item.userCountText}
                </span>
              </span>
            )}
          </div>

          {item.description && (
            <p className="text-[11px] font-semibold leading-snug text-white/92 line-clamp-2">
              {item.description}
            </p>
          )}

          {/* Bottom Highlight Tag Pill: seamless 24px split pill */}
          {featuredTags.length > 0 && (
            <div className="pt-0.5">
              <span className="inline-flex h-[24px] max-w-full items-center overflow-hidden rounded-full">
                <span className="flex h-full w-[24px] shrink-0 items-center justify-center bg-white text-[#1D5BFF]">
                  <FeaturedPinwheelStar className="h-[13px] w-[13px]" />
                </span>
                <span className="flex h-full min-w-0 items-center bg-[#1D5BFF] px-2.5 text-[11px] font-semibold leading-none text-white">
                  <span className="truncate whitespace-pre">
                    {featuredTags.join('  ')}
                  </span>
                </span>
              </span>
            </div>
          )}
        </div>
      </div>
    </button>
  );
};
