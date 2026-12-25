import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  canOpenItemWebsite,
  getHeroDisplayTag,
  getMonogram,
  resolveItemArtwork,
} from '../lib/validation';
import type { AppItem } from '../types/app';
import { HeroCategoryStar } from './icons/StarIcons';

interface HeroCarouselProps {
  items: AppItem[];
  onDetails: (item: AppItem) => void;
}

const AUTO_ADVANCE_MS = 6000;
const SLIDE_DURATION_MS = 820;
const SLIDE_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';
const DRAG_LOCK_PX = 8;

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

export const HeroCarousel: React.FC<HeroCarouselProps> = ({ items, onDetails }) => {
  const slides = useMemo(() => items.slice(0, 4), [items]);
  const slideCount = slides.length;
  const hasLoop = slideCount > 1;
  const prefersReducedMotion = usePrefersReducedMotion();

  const trackSlides = useMemo(() => {
    if (!hasLoop) return slides;
    return [slides[slideCount - 1], ...slides, slides[0]];
  }, [hasLoop, slideCount, slides]);

  const [trackIndex, setTrackIndex] = useState(hasLoop ? 1 : 0);
  const [isTransitionEnabled, setIsTransitionEnabled] = useState(true);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const [isInteracting, setIsInteracting] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(
    () => typeof document !== 'undefined' && document.hidden,
  );
  const [timerResetKey, setTimerResetKey] = useState(0);

  const sectionRef = useRef<HTMLElement | null>(null);
  const pointerStartX = useRef<number | null>(null);
  const pointerStartY = useRef<number | null>(null);
  const pointerDeltaX = useRef(0);
  const dragAxisRef = useRef<'horizontal' | 'vertical' | null>(null);
  const isMouseDraggingRef = useRef(false);
  const suppressClickRef = useRef(false);
  const snapFallbackTimerRef = useRef<number | null>(null);
  const isPaused = isInteracting || isHovered || isFocused || isTabHidden;

  const activeIndex = useMemo(() => {
    if (!hasLoop) return 0;
    if (trackIndex <= 0) return slideCount - 1;
    if (trackIndex >= slideCount + 1) return 0;
    return trackIndex - 1;
  }, [hasLoop, slideCount, trackIndex]);

  useEffect(() => {
    setIsTransitionEnabled(false);
    setDragOffsetPx(0);
    setTrackIndex(hasLoop ? 1 : 0);
  }, [hasLoop, slideCount]);

  useEffect(() => {
    if (isTransitionEnabled || isInteracting) return;
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setIsTransitionEnabled(true);
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [isTransitionEnabled, isInteracting]);

  useEffect(() => {
    const handleVisibility = () => {
      setIsTabHidden(document.hidden);
      if (!document.hidden) {
        setTimerResetKey((k) => k + 1);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  const clearSnapFallback = useCallback(() => {
    if (snapFallbackTimerRef.current !== null) {
      window.clearTimeout(snapFallbackTimerRef.current);
      snapFallbackTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearSnapFallback(), [clearSnapFallback]);

  const snapIfOnClone = useCallback(
    (indexToCheck: number) => {
      if (!hasLoop || prefersReducedMotion) return;
      clearSnapFallback();
      if (indexToCheck === slideCount + 1) {
        setIsTransitionEnabled(false);
        setTrackIndex(1);
      } else if (indexToCheck === 0) {
        setIsTransitionEnabled(false);
        setTrackIndex(slideCount);
      }
    },
    [clearSnapFallback, hasLoop, prefersReducedMotion, slideCount],
  );

  useEffect(() => {
    if (!hasLoop || prefersReducedMotion) return;
    if (trackIndex === 0 || trackIndex === slideCount + 1) {
      clearSnapFallback();
      snapFallbackTimerRef.current = window.setTimeout(() => {
        snapIfOnClone(trackIndex);
      }, SLIDE_DURATION_MS + 110);
    }
    return () => clearSnapFallback();
  }, [clearSnapFallback, hasLoop, prefersReducedMotion, slideCount, snapIfOnClone, trackIndex]);

  const stepSlide = useCallback(
    (direction: 1 | -1, manual = false) => {
      if (!hasLoop) return;
      if (manual) {
        setTimerResetKey((k) => k + 1);
      }
      setDragOffsetPx(0);
      if (prefersReducedMotion) {
        setTrackIndex((prev) => {
          const currentReal = prev <= 0 ? slideCount - 1 : prev >= slideCount + 1 ? 0 : prev - 1;
          const nextReal = (currentReal + direction + slideCount) % slideCount;
          return nextReal + 1;
        });
        return;
      }

      setIsTransitionEnabled(true);
      setTrackIndex((prev) => {
        const next = prev + direction;
        if (next > slideCount + 1) return 1;
        if (next < 0) return slideCount;
        return next;
      });
    },
    [hasLoop, prefersReducedMotion, slideCount],
  );

  const goToSlide = useCallback(
    (index: number) => {
      if (!hasLoop) return;
      setTimerResetKey((k) => k + 1);
      setDragOffsetPx(0);
      setIsTransitionEnabled(!prefersReducedMotion);
      setTrackIndex(index + 1);
    },
    [hasLoop, prefersReducedMotion],
  );

  useEffect(() => {
    if (!hasLoop || isPaused) return;
    const timeout = window.setTimeout(() => {
      stepSlide(1, false);
    }, AUTO_ADVANCE_MS);
    return () => window.clearTimeout(timeout);
  }, [activeIndex, hasLoop, isPaused, stepSlide, timerResetKey]);

  const handleTrackTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || e.propertyName !== 'transform') return;
    snapIfOnClone(trackIndex);
  };

  const beginDrag = (clientX: number, clientY: number) => {
    if (hasLoop && !prefersReducedMotion) {
      if (trackIndex === slideCount + 1) {
        clearSnapFallback();
        setIsTransitionEnabled(false);
        setTrackIndex(1);
      } else if (trackIndex === 0) {
        clearSnapFallback();
        setIsTransitionEnabled(false);
        setTrackIndex(slideCount);
      }
    }
    pointerStartX.current = clientX;
    pointerStartY.current = clientY;
    pointerDeltaX.current = 0;
    dragAxisRef.current = null;
    suppressClickRef.current = false;
    setIsInteracting(true);
    setTimerResetKey((k) => k + 1);
  };

  const moveDrag = (clientX: number, clientY: number) => {
    if (!hasLoop || pointerStartX.current === null || pointerStartY.current === null) return;
    const dx = clientX - pointerStartX.current;
    const dy = clientY - pointerStartY.current;

    if (dragAxisRef.current === null) {
      if (Math.abs(dx) < DRAG_LOCK_PX && Math.abs(dy) < DRAG_LOCK_PX) return;
      dragAxisRef.current = Math.abs(dx) >= Math.abs(dy) ? 'horizontal' : 'vertical';
    }

    if (dragAxisRef.current !== 'horizontal') return;

    pointerDeltaX.current = dx;
    suppressClickRef.current = true;
    if (!prefersReducedMotion) {
      const width = sectionRef.current?.clientWidth || 360;
      const softLimit = width * 0.85;
      const absDx = Math.abs(dx);
      const resistedDx =
        absDx <= softLimit
          ? dx
          : Math.sign(dx) * (softLimit + (absDx - softLimit) * 0.28);
      setIsTransitionEnabled(false);
      setDragOffsetPx(resistedDx);
    }
  };

  const endDrag = () => {
    if (pointerStartX.current === null) return;
    const dx = pointerDeltaX.current;
    const axis = dragAxisRef.current;

    pointerStartX.current = null;
    pointerStartY.current = null;
    pointerDeltaX.current = 0;
    dragAxisRef.current = null;
    isMouseDraggingRef.current = false;
    setIsInteracting(false);
    setTimerResetKey((k) => k + 1);

    if (axis === 'horizontal' && hasLoop) {
      const width = sectionRef.current?.clientWidth || 360;
      const threshold = Math.min(56, Math.max(36, width * 0.14));
      setIsTransitionEnabled(!prefersReducedMotion);
      if (dx <= -threshold) {
        stepSlide(1, true);
      } else if (dx >= threshold) {
        stepSlide(-1, true);
      } else {
        setDragOffsetPx(0);
      }
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 120);
    } else {
      setDragOffsetPx(0);
      suppressClickRef.current = false;
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    beginDrag(touch.clientX, touch.clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    moveDrag(touch.clientX, touch.clientY);
  };

  const handleMousePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('a, button')) return;
    isMouseDraggingRef.current = true;
    beginDrag(e.clientX, e.clientY);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleMousePointerMove = (e: React.PointerEvent) => {
    if (!isMouseDraggingRef.current || e.pointerType !== 'mouse') return;
    moveDrag(e.clientX, e.clientY);
  };

  const handleMousePointerUp = (e: React.PointerEvent) => {
    if (!isMouseDraggingRef.current || e.pointerType !== 'mouse') return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    endDrag();
  };

  const handleClickCapture = (e: React.MouseEvent) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  if (slideCount === 0) return null;

  const renderSlideContent = (
    slide: AppItem,
    isInteractive: boolean,
    keySuffix: string,
  ) => {
    const { url: heroArt, objectPositionClass } = resolveItemArtwork(slide, 'hero');
    const showArt = Boolean(heroArt && !failedImages[slide.id]);
    const openUrl = canOpenItemWebsite(slide);
    const isUpcoming = slide.status === 'upcoming';
    const categoryPillText = getHeroDisplayTag(slide);

    return (
      <div
        key={`${slide.id}-${keySuffix}`}
        aria-hidden={!isInteractive}
        className="relative w-full shrink-0 min-h-[66dvh] sm:min-h-[68dvh] lg:max-h-[720px] flex items-end overflow-hidden bg-[#000000]"
      >
        {showArt ? (
          <img
            src={heroArt}
            alt={`${slide.name} hero artwork`}
            referrerPolicy="no-referrer"
            loading="eager"
            decoding="async"
            draggable={false}
            onError={() => setFailedImages((prev) => ({ ...prev, [slide.id]: true }))}
            className={`absolute inset-0 h-full w-full object-cover ${objectPositionClass}`}
          />
        ) : (
          <div
            className="absolute inset-0 flex items-center justify-center bg-[#08080C]"
            style={{
              backgroundImage:
                'radial-gradient(circle at 65% 25%, rgba(29, 91, 255, 0.25), transparent 55%)',
            }}
          >
            <span
              className="text-7xl font-bold tracking-tight text-[#1D5BFF]/25 sm:text-9xl"
              aria-hidden="true"
            >
              {getMonogram(slide.name)}
            </span>
          </div>
        )}

        {/* Very soft, tall, seamless top fade & heavy bottom fade into pure black #000000 */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-52 sm:h-60 bg-gradient-to-b from-black/35 via-black/10 to-transparent"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#000000] via-[#000000]/70 to-transparent"
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto w-full max-w-6xl px-5 pb-6 pt-28 sm:px-6 sm:pb-10">
          <div className={`max-w-xl ${hasLoop ? 'pr-24 sm:pr-28' : ''}`}>
            {/* Anton category pill + HeroCategoryStar */}
            <div className="flex items-center gap-2.5">
              <span className="font-display inline-flex items-center rounded-full border-[1.5px] border-[#1D5BFF] bg-black/75 px-3.5 py-1 text-[13px] leading-none tracking-[0.04em] text-white backdrop-blur-sm whitespace-nowrap">
                {categoryPillText}
              </span>
              <HeroCategoryStar className="h-7 w-7" />
            </div>

            {/* Poppins bold title + white Anton SOON sticker (strictly upcoming only) */}
            <div className="mt-2.5 flex items-center gap-3 min-w-0">
              {isInteractive ? (
                <h1 className="truncate text-[34px] font-bold leading-[1.08] tracking-[-0.025em] text-white sm:text-5xl">
                  {slide.name}
                </h1>
              ) : (
                <p className="truncate text-[34px] font-bold leading-[1.08] tracking-[-0.025em] text-white sm:text-5xl">
                  {slide.name}
                </p>
              )}
              {isUpcoming && (
                <span className="font-display inline-flex shrink-0 items-center rounded-full bg-white px-3 py-1 text-[12px] leading-none tracking-[0.04em] text-black">
                  SOON
                </span>
              )}
            </div>

            {/* 2-line description */}
            {slide.description && (
              <p className="mt-2 text-sm leading-snug text-white/88 line-clamp-2 sm:text-base">
                {slide.description}
              </p>
            )}

            {/* Anton OPEN (white outline) + DETAILS (solid Electric Royal Blue) */}
            <div className="mt-5 flex items-center gap-2.5">
              {openUrl ? (
                <a
                  href={openUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  tabIndex={isInteractive ? 0 : -1}
                  className="font-display inline-flex min-h-[42px] items-center justify-center rounded-full border-[1.5px] border-white bg-black/50 px-5 text-[15px] leading-none tracking-[0.04em] text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-black whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#1D5BFF]"
                >
                  OPEN
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  tabIndex={-1}
                  className="font-display inline-flex min-h-[42px] items-center justify-center rounded-full border-[1.5px] border-white/30 bg-black/45 px-5 text-[15px] leading-none tracking-[0.04em] text-white/50 cursor-not-allowed whitespace-nowrap"
                >
                  {isUpcoming ? 'SOON' : 'NOT PUBLIC'}
                </button>
              )}

              <button
                type="button"
                tabIndex={isInteractive ? 0 : -1}
                onClick={() => onDetails(slide)}
                className="font-display accent-btn inline-flex min-h-[42px] items-center justify-center rounded-full px-5 text-[15px] leading-none tracking-[0.04em] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
              >
                DETAILS
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      ref={sectionRef}
      aria-label="Featured showcase"
      aria-roledescription="carousel"
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setIsHovered(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') setIsHovered(false);
      }}
      onFocusCapture={(e) => {
        if (e.target instanceof HTMLElement && e.target.matches(':focus-visible')) {
          setIsFocused(true);
        }
      }}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsFocused(false);
        }
      }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={endDrag}
      onTouchCancel={endDrag}
      onPointerDown={handleMousePointerDown}
      onPointerMove={handleMousePointerMove}
      onPointerUp={handleMousePointerUp}
      onPointerCancel={handleMousePointerUp}
      onClickCapture={handleClickCapture}
      className="relative w-full overflow-hidden bg-[#000000] min-h-[66dvh] sm:min-h-[68dvh] lg:max-h-[720px] select-none touch-pan-y"
    >
      {prefersReducedMotion ? (
        <div className="relative w-full min-h-[66dvh] sm:min-h-[68dvh] lg:max-h-[720px]">
          {slides.map((slide, idx) => {
            const isCurrent = idx === activeIndex;
            return (
              <div
                key={slide.id}
                className={`${
                  isCurrent ? 'relative z-10 opacity-100' : 'pointer-events-none absolute inset-0 z-0 opacity-0'
                } transition-opacity duration-200 ease-out`}
              >
                {renderSlideContent(slide, isCurrent, `fade-${idx}`)}
              </div>
            );
          })}
        </div>
      ) : (
        <div
          onTransitionEnd={handleTrackTransitionEnd}
          className="flex w-full will-change-transform"
          style={{
            transform: `translate3d(calc(-${trackIndex * 100}% + ${dragOffsetPx}px), 0, 0)`,
            transition: isTransitionEnabled
              ? `transform ${SLIDE_DURATION_MS}ms ${SLIDE_EASING}`
              : 'none',
          }}
        >
          {trackSlides.map((slide, idx) => {
            const isInteractive = hasLoop ? idx === trackIndex : idx === 0;
            const cloneTag =
              hasLoop && idx === 0
                ? 'clone-lead'
                : hasLoop && idx === trackSlides.length - 1
                  ? 'clone-trail'
                  : `real-${idx}`;
            return renderSlideContent(slide, isInteractive, cloneTag);
          })}
        </div>
      )}

      {/* Crisp circular dots: Electric Royal Blue active dot, Pure White inactive dots */}
      {hasLoop && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 mx-auto flex max-w-6xl justify-end px-5 pb-[38px] sm:px-6 sm:pb-[54px]">
          <div
            className="pointer-events-auto flex items-center gap-2"
            role="tablist"
            aria-label="Hero slides"
          >
            {slides.map((slide, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`Show ${slide.name}`}
                  onClick={() => goToSlide(idx)}
                  className={`h-2.5 w-2.5 rounded-full transition-transform duration-200 ${
                    isCurrent
                      ? 'scale-110 bg-[#1D5BFF]'
                      : 'bg-white hover:opacity-80'
                  }`}
                />
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
