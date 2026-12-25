import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { DEFAULT_LIP_COLOR, hexToRgba } from '../lib/colorExtract';
import {
  getMonogram,
  resolveItemArtwork,
  sanitizeHexColor,
  sanitizeHttpUrl,
} from '../lib/validation';
import type { AppItem } from '../types/app';

interface QuickPickStripProps {
  items: AppItem[];
}

export const QuickPickStrip: React.FC<QuickPickStripProps> = ({ items }) => {
  const [failedCovers, setFailedCovers] = useState<Record<string, boolean>>({});
  const [failedIcons, setFailedIcons] = useState<Record<string, boolean>>({});

  if (items.length === 0) return null;

  return (
    <section aria-label="Quick picks" className="mx-auto w-full max-w-6xl">
      <div className="flex items-start justify-start gap-3.5 overflow-x-auto px-5 pt-2 pb-7 snap-x scroll-px-5 no-scrollbar sm:px-6 sm:scroll-px-6 after:content-[''] after:w-1.5 after:shrink-0 sm:after:w-2.5">
        {items.map((item) => {
          const lipColor = sanitizeHexColor(item.lipColor) ?? DEFAULT_LIP_COLOR;
          const cover = resolveItemArtwork(item, 'card');
          const safeCoverUrl = cover.url && !failedCovers[item.id] ? cover.url : undefined;
          const safeIconUrl = sanitizeHttpUrl(item.iconUrl);
          const showIcon = Boolean(safeIconUrl && !failedIcons[item.id]);

          return (
            <Link
              key={`qp-${item.id}`}
              to={`/app/${encodeURIComponent(item.id)}`}
              aria-label={item.name}
              className="group relative w-[84px] shrink-0 snap-start rounded-[22px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D5BFF]"
            >
              {/* Thick 3D slab / lip container: thin 2px top/side rim + chunky 22px bottom extrusion */}
              <div
                className="relative rounded-[22px] border-t border-x border-white/15 p-[2px] pb-[22px] transition-transform duration-200 group-hover:-translate-y-0.5 group-active:translate-y-0"
                style={{ backgroundColor: lipColor }}
              >
                {/* Landscape 16:9 cover artwork inside rounded upper face */}
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[20px] border-t border-x border-black/10 bg-[#08080C]">
                  {safeCoverUrl ? (
                    <img
                      src={safeCoverUrl}
                      alt=""
                      referrerPolicy="no-referrer"
                      loading="eager"
                      decoding="async"
                      onError={() =>
                        setFailedCovers((prev) => ({ ...prev, [item.id]: true }))
                      }
                      className={`h-full w-full object-cover ${cover.objectPositionClass}`}
                    />
                  ) : (
                    <div
                      className="flex h-full w-full items-center justify-center"
                      style={{ backgroundColor: hexToRgba(lipColor, 0.22) }}
                    >
                      <span
                        className="text-sm font-bold tracking-tight text-white/85"
                        aria-hidden="true"
                      >
                        {getMonogram(item.name)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Overlapping 1:1 circular icon badge anchored at bottom-center of the lip */}
                <div className="absolute -bottom-3.5 left-1/2 z-10 h-9 w-9 -translate-x-1/2 overflow-hidden rounded-full bg-[#08080C] ring-2 ring-[#000000]">
                  {showIcon ? (
                    <img
                      src={safeIconUrl}
                      alt=""
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      onError={() =>
                        setFailedIcons((prev) => ({ ...prev, [item.id]: true }))
                      }
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div
                      className="flex h-full w-full items-center justify-center text-[11px] font-bold text-white"
                      style={{ backgroundColor: hexToRgba(lipColor, 0.45) }}
                      aria-hidden="true"
                    >
                      {getMonogram(item.name)}
                    </div>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
};
