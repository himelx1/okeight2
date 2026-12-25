import React, { useEffect, useState } from 'react';
import {
  getExploreDisplayTag,
  getMonogram,
  resolveItemArtwork,
} from '../../lib/validation';
import type { AppItem } from '../../types/app';
import { ExploreHexStar } from '../icons/StarIcons';

interface ExploreLandscapeCardProps {
  item: AppItem;
  onSelect: (item: AppItem) => void;
}

export const ExploreLandscapeCard: React.FC<ExploreLandscapeCardProps> = ({
  item,
  onSelect,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const { url: artUrl, objectPositionClass } = resolveItemArtwork(item, 'card');

  useEffect(() => {
    setImgFailed(false);
  }, [artUrl]);

  const showArt = Boolean(artUrl && !imgFailed);
  const isUpcoming = item.status === 'upcoming';
  const exploreTag = getExploreDisplayTag(item);

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className="group relative flex w-full flex-col overflow-hidden rounded-t-[16px] rounded-b-none bg-[#08080C] text-left focus-visible:outline-2 focus-visible:outline-[#1D5BFF]"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-t-[16px] rounded-b-none bg-black">
        {showArt ? (
          <img
            src={artUrl}
            alt={item.name}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgFailed(true)}
            className={`h-full w-full object-cover ${objectPositionClass} transition-transform duration-300 group-hover:scale-[1.04]`}
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center bg-[#08080C]"
            style={{
              backgroundImage:
                'radial-gradient(circle at 60% 30%, rgba(29, 91, 255, 0.22), transparent 65%)',
            }}
          >
            <span className="text-3xl font-bold tracking-tight text-[#1D5BFF]/60" aria-hidden="true">
              {getMonogram(item.name)}
            </span>
          </div>
        )}

        {isUpcoming && (
          <span className="font-display absolute right-2.5 top-2.5 inline-flex items-center rounded-full bg-white px-2 py-0.5 text-[10px] leading-none tracking-[0.04em] text-black">
            SOON
          </span>
        )}

        {/* Heavy bottom black fade scrim */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-black via-black/75 to-transparent"
          aria-hidden="true"
        />

        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 px-3 pb-2.5">
          <h3 className="min-w-0 truncate text-[15px] font-extrabold uppercase leading-none tracking-tight text-white">
            {item.name}
          </h3>

          {/* White-outlined split Electric Blue pill with ExploreHexStar */}
          <span className="inline-flex h-[24px] max-w-[60%] shrink-0 items-center overflow-hidden rounded-full border border-white/90 bg-[#1D5BFF]">
            <span className="flex h-full w-[24px] shrink-0 items-center justify-center border-r border-white/80 text-white">
              <ExploreHexStar className="h-[12px] w-[12px]" />
            </span>
            <span className="flex h-full min-w-0 items-center px-2 text-[10.5px] font-semibold leading-none text-white">
              <span className="truncate whitespace-nowrap">{exploreTag}</span>
            </span>
          </span>
        </div>
      </div>
    </button>
  );
};
