import React from 'react';
import { Github, Globe } from 'lucide-react';
import { canOpenItemWebsite, sanitizeHttpUrl } from '../lib/validation';
import type { AppItem } from '../types/app';
import { AppIcon } from './AppIcon';
import { FeaturedBurstStar } from './icons/StarIcons';

interface AppRowProps {
  item: AppItem;
  onSelect: (item: AppItem) => void;
  showSourceIndicators?: boolean;
}

export const AppRow: React.FC<AppRowProps> = ({
  item,
  onSelect,
  showSourceIndicators = false,
}) => {
  const visibleTags = item.tags.slice(0, 2);
  const isUpcoming = item.status === 'upcoming';
  const openUrl = canOpenItemWebsite(item);
  const hasSite = Boolean(sanitizeHttpUrl(item.websiteUrl));
  const hasRepo = Boolean(sanitizeHttpUrl(item.githubUrl));

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(item)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(item);
        }
      }}
      className="group flex min-h-[78px] w-full items-center gap-3.5 rounded-2xl border border-[rgba(255,255,255,0.14)] bg-[#08080C] p-3.5 text-left transition-all hover:border-[rgba(255,255,255,0.34)] hover:bg-[#101018] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1D5BFF]"
    >
      <AppIcon
        name={item.name}
        iconUrl={item.iconUrl}
        sizeClass="w-14 h-14"
        radiusClass="rounded-2xl"
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <h3 className="truncate text-[15px] font-bold tracking-[-0.01em] text-[#FFFFFF]">
            {item.name}
          </h3>
          {isUpcoming && (
            <span className="font-display inline-flex shrink-0 items-center rounded-full bg-white px-2 py-0.5 text-[10px] leading-none tracking-[0.04em] text-black">
              SOON
            </span>
          )}
          {item.userCountText && (
            <span className="inline-flex h-[18px] shrink-0 items-center overflow-hidden rounded-full bg-white">
              <span className="flex h-full w-[20px] items-center justify-center bg-[#1D5BFF] text-white">
                <FeaturedBurstStar className="h-[10px] w-[10px]" />
              </span>
              <span className="flex h-full items-center px-1.5 text-[10px] font-extrabold leading-none text-[#1D5BFF] tabular-nums whitespace-nowrap">
                {item.userCountText}
              </span>
            </span>
          )}
        </div>

        <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-[#9CA3AF]">
          {item.version && <span className="shrink-0 tabular-nums whitespace-nowrap">{item.version}</span>}
          {item.version && visibleTags.length > 0 && <span className="shrink-0" aria-hidden="true">·</span>}
          {visibleTags.length > 0 && <span className="min-w-0 truncate">{visibleTags.join(' · ')}</span>}
        </div>

        {showSourceIndicators ? (
          <div className="mt-1.5 flex items-center gap-3 text-[11px] font-medium text-[#9CA3AF]">
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap">
              <Globe className={`h-3 w-3 shrink-0 ${hasSite && !isUpcoming ? 'text-[#60A5FA]' : 'text-[#9CA3AF]/50'}`} aria-hidden="true" />
              {hasSite && !isUpcoming ? 'Web' : 'Soon'}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap">
              <Github className={`h-3 w-3 shrink-0 ${hasRepo ? 'text-[#60A5FA]' : 'text-[#9CA3AF]/50'}`} aria-hidden="true" />
              {hasRepo ? 'GitHub' : 'Soon'}
            </span>
          </div>
        ) : (
          item.description && (
            <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF] line-clamp-2">
              {item.description}
            </p>
          )
        )}
      </div>

      {openUrl ? (
        <a
          href={openUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="accent-btn inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-full px-4 text-xs font-bold transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#60A5FA]"
        >
          Open
        </a>
      ) : (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(item);
          }}
          className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-full border border-[rgba(255,255,255,0.2)] bg-[#101018] px-4 text-xs font-semibold text-[#9CA3AF] transition-colors hover:border-[rgba(255,255,255,0.38)] hover:text-[#FFFFFF] whitespace-nowrap"
        >
          {isUpcoming ? 'Soon' : 'Details'}
        </button>
      )}
    </div>
  );
};
