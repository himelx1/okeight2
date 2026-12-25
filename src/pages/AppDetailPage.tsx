import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ExternalLink, Github, ImageOff, X } from 'lucide-react';
import { AppIcon } from '../components/AppIcon';
import { ErrorState } from '../components/ErrorState';
import { Footer } from '../components/Footer';
import { OfflineBanner } from '../components/OfflineBanner';
import { FeaturedBurstStar } from '../components/icons/StarIcons';
import { useStore } from '../context/StoreContext';
import {
  canOpenItemWebsite,
  getMonogram,
  resolveItemArtwork,
  sanitizeHttpUrl,
} from '../lib/validation';

export const AppDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const navigate = useNavigate();
  const { items, isLoading, errorTitle, errorDescription, refreshCatalog } = useStore();
  const [isScrolled, setIsScrolled] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);
  const [failedShots, setFailedShots] = useState<Record<string, boolean>>({});
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const decodedSlug = slug ? decodeURIComponent(slug) : '';

  const item = useMemo(
    () => items.find((entry) => entry.id === decodedSlug) ?? null,
    [items, decodedSlug],
  );

  const validScreenshots = useMemo(
    () =>
      (item?.screenshots ?? [])
        .map((url) => sanitizeHttpUrl(url))
        .filter((url): url is string => Boolean(url)),
    [item?.screenshots],
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setCoverFailed(false);
    setFailedShots({});
    setLightboxIndex(null);
  }, [decodedSlug]);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY >= 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!item) return;
    const prevTitle = document.title;
    document.title = `${item.name} — OkEight`;
    return () => {
      document.title = prevTitle;
    };
  }, [item]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowRight' && validScreenshots.length > 1) {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % validScreenshots.length,
        );
      } else if (e.key === 'ArrowLeft' && validScreenshots.length > 1) {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + validScreenshots.length) % validScreenshots.length,
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxIndex, validScreenshots.length]);

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const renderTopBar = (overCover: boolean) => (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-200 pt-safe ${
        isScrolled || !overCover
          ? 'header-glass'
          : 'bg-transparent border-b-0 shadow-none backdrop-blur-none'
      }`}
    >
      <div className="mx-auto flex h-14 max-w-4xl items-center px-4 sm:px-6">
        <button
          type="button"
          onClick={handleBack}
          className={`inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-full px-3 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#1D5BFF] ${
            isScrolled || !overCover
              ? 'text-white hover:bg-white/10'
              : 'bg-black/45 text-white backdrop-blur-md hover:bg-black/65'
          }`}
        >
          <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          Back
        </button>
      </div>
    </header>
  );

  if (isLoading) {
    return (
      <div className="flex min-h-dvh flex-col overflow-x-hidden bg-[#000000] text-[#FFFFFF]">
        {renderTopBar(false)}
        <main className="flex-1 pb-16" aria-busy="true">
          <div className="h-[40dvh] max-h-[460px] w-full animate-pulse bg-[#08080C]" />
          <div className="mx-auto max-w-3xl space-y-5 px-4 pt-6 sm:px-6">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 shrink-0 animate-pulse rounded-2xl bg-[#08080C]" />
              <div className="flex-1 space-y-2">
                <div className="h-7 w-44 animate-pulse rounded-lg bg-[#08080C]" />
                <div className="h-4 w-32 animate-pulse rounded bg-[#08080C]" />
              </div>
            </div>
            <div className="h-20 w-full animate-pulse rounded-2xl bg-[#08080C]" />
          </div>
        </main>
        <OfflineBanner />
      </div>
    );
  }

  if (errorTitle) {
    return (
      <div className="flex min-h-dvh flex-col overflow-x-hidden bg-[#000000] text-[#FFFFFF]">
        {renderTopBar(false)}
        <main className="mx-auto flex w-full max-w-3xl flex-1 items-center px-4 pt-20 pb-16 sm:px-6">
          <ErrorState
            title={errorTitle}
            description={errorDescription ?? undefined}
            onRetry={() => void refreshCatalog()}
          />
        </main>
        <Footer />
        <OfflineBanner />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="flex min-h-dvh flex-col overflow-x-hidden bg-[#000000] text-[#FFFFFF]">
        {renderTopBar(false)}
        <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-4 pt-20 pb-16 sm:px-6">
          <div className="w-full rounded-2xl border border-white/14 bg-[#08080C] px-6 py-14 text-center">
            <h1 className="text-xl font-bold text-white">Not found</h1>
            <p className="mt-1.5 text-sm text-[#9CA3AF]">
              This app or game is unavailable.
            </p>
            <Link
              to="/"
              className="accent-btn mt-5 inline-flex min-h-[44px] items-center justify-center rounded-full px-6 text-sm font-bold whitespace-nowrap"
            >
              Back to Home
            </Link>
          </div>
        </main>
        <Footer />
        <OfflineBanner />
      </div>
    );
  }

  const isUpcoming = item.status === 'upcoming';
  const openUrl = canOpenItemWebsite(item);
  const githubUrl = sanitizeHttpUrl(item.githubUrl);
  const { url: coverUrl, objectPositionClass } = resolveItemArtwork(item, 'detail');
  const showCover = Boolean(coverUrl && !coverFailed);
  const hasMeta = Boolean(item.version || item.releaseDate || item.userCountText);

  return (
    <div className="flex min-h-dvh flex-col overflow-x-hidden bg-[#000000] text-[#FFFFFF]">
      {renderTopBar(true)}

      <main className="page-enter flex-1 pb-12">
        {/* Full-bleed hero/cover header */}
        <div className="relative h-[42dvh] min-h-[280px] max-h-[500px] w-full overflow-hidden bg-[#08080C]">
          {showCover ? (
            <img
              src={coverUrl}
              alt={`${item.name} cover`}
              referrerPolicy="no-referrer"
              onError={() => setCoverFailed(true)}
              className={`h-full w-full object-cover ${objectPositionClass}`}
            />
          ) : (
            <div
              className="flex h-full w-full items-center justify-center bg-[#08080C]"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 60% 30%, rgba(29, 91, 255, 0.28), transparent 60%)',
              }}
            >
              <span
                className="text-7xl font-bold tracking-tight text-[#1D5BFF]/30 sm:text-8xl"
                aria-hidden="true"
              >
                {getMonogram(item.name)}
              </span>
            </div>
          )}

          {/* Soft top fade for Back button legibility + deep bottom fade into #000000 */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/45 via-black/15 to-transparent"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-[#000000] via-[#000000]/75 to-transparent"
            aria-hidden="true"
          />
        </div>

        {/* Main details content */}
        <div className="relative z-10 mx-auto -mt-12 max-w-3xl space-y-6 px-4 sm:px-6">
          <div className="flex items-start gap-4 min-w-0">
            <AppIcon
              name={item.name}
              iconUrl={item.iconUrl}
              sizeClass="w-16 h-16 sm:w-20 sm:h-20"
              radiusClass="rounded-2xl"
              textClass="text-xl"
            />

            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <h1 className="min-w-0 truncate text-2xl font-extrabold leading-tight tracking-[-0.025em] text-white sm:text-3xl">
                  {item.name}
                </h1>
                {isUpcoming && (
                  <span className="font-display inline-flex shrink-0 items-center rounded-full bg-white px-2.5 py-0.5 text-[11px] leading-none tracking-[0.04em] text-black whitespace-nowrap">
                    SOON
                  </span>
                )}
              </div>

              {hasMeta && (
                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs font-medium text-[#9CA3AF]">
                  {item.version && (
                    <span className="tabular-nums whitespace-nowrap">{item.version}</span>
                  )}
                  {item.version && item.releaseDate && <span aria-hidden="true">·</span>}
                  {item.releaseDate && (
                    <span className="tabular-nums whitespace-nowrap">{item.releaseDate}</span>
                  )}
                  {item.userCountText && (
                    <span className="inline-flex h-[20px] shrink-0 items-center overflow-hidden rounded-full bg-white">
                      <span className="flex h-full w-[22px] items-center justify-center bg-[#1D5BFF] text-white">
                        <FeaturedBurstStar className="h-[11px] w-[11px]" />
                      </span>
                      <span className="flex h-full items-center px-2 text-[11px] font-extrabold leading-none text-[#1D5BFF] tabular-nums whitespace-nowrap">
                        {item.userCountText}
                      </span>
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Primary actions */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {openUrl ? (
              <a
                href={openUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="accent-btn inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-6 text-sm font-bold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#60A5FA]"
              >
                Open Site
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
            ) : isUpcoming ? (
              <button
                type="button"
                disabled
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-white/14 bg-[#08080C] px-6 text-sm font-semibold text-[#9CA3AF] cursor-not-allowed whitespace-nowrap"
              >
                Soon
              </button>
            ) : null}

            {githubUrl ? (
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-white/22 bg-[#08080C] px-6 text-sm font-semibold text-white transition-colors hover:border-white/45 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#60A5FA] ${
                  !openUrl && !isUpcoming ? 'sm:col-span-2' : ''
                }`}
              >
                <Github className="h-4 w-4 shrink-0" aria-hidden="true" />
                GitHub
              </a>
            ) : (
              <button
                type="button"
                disabled
                className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-white/14 bg-[#08080C] px-6 text-sm font-semibold text-[#9CA3AF] cursor-not-allowed whitespace-nowrap ${
                  !openUrl && !isUpcoming ? 'sm:col-span-2' : ''
                }`}
              >
                <Github className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
                Soon
              </button>
            )}
          </div>

          {/* Summary */}
          {item.description && (
            <section className="space-y-2">
              <h2 className="text-xs font-semibold text-[#9CA3AF]">About</h2>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-white/90 sm:text-[15px]">
                {item.description}
              </p>
            </section>
          )}

          {/* Tags */}
          {item.tags.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-xs font-semibold text-[#9CA3AF]">Tags</h2>
              <div className="flex flex-wrap gap-2">
                {item.tags.map((tag) => (
                  <Link
                    key={tag}
                    to={`/tag/${encodeURIComponent(tag)}`}
                    className="inline-flex min-h-[34px] shrink-0 items-center rounded-full border border-[#1D5BFF]/45 bg-[#1D5BFF]/18 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#1D5BFF] whitespace-nowrap"
                  >
                    {tag}
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Play Store-style Screenshots Gallery */}
          {validScreenshots.length > 0 && (
            <section aria-labelledby="screenshots-heading" className="space-y-3 pt-1">
              <h2 id="screenshots-heading" className="text-xs font-semibold text-[#9CA3AF]">
                Screenshots
              </h2>
              <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 no-scrollbar sm:mx-0 sm:px-0">
                {validScreenshots.map((shotUrl, idx) => {
                  const failed = Boolean(failedShots[shotUrl]);
                  return (
                    <button
                      key={`${shotUrl}-${idx}`}
                      type="button"
                      onClick={() => {
                        if (!failed) setLightboxIndex(idx);
                      }}
                      aria-label={`View screenshot ${idx + 1}`}
                      className="group relative h-[320px] shrink-0 snap-start aspect-[9/16] overflow-hidden rounded-2xl border border-white/14 bg-[#08080C] transition-transform duration-200 hover:border-white/35 focus-visible:outline-2 focus-visible:outline-[#1D5BFF]"
                    >
                      {failed ? (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#9CA3AF]">
                          <ImageOff className="h-6 w-6 opacity-60" aria-hidden="true" />
                          <span className="text-[11px]">Unavailable</span>
                        </div>
                      ) : (
                        <img
                          src={shotUrl}
                          alt={`${item.name} screenshot ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          onError={() =>
                            setFailedShots((prev) => ({ ...prev, [shotUrl]: true }))
                          }
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </main>

      <Footer />
      <OfflineBanner />

      {/* Minimal full-screen screenshot preview */}
      {lightboxIndex !== null && validScreenshots[lightboxIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Screenshot preview"
          onClick={() => setLightboxIndex(null)}
          className="backdrop-enter fixed inset-0 z-[60] flex items-center justify-center bg-black/94 p-4 backdrop-blur-md"
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close preview"
            className="absolute right-4 top-4 z-10 flex min-h-[42px] min-w-[42px] items-center justify-center rounded-full border border-white/20 bg-black/75 text-white transition-colors hover:bg-white/15 pt-safe"
          >
            <X className="h-5 w-5" />
          </button>

          {validScreenshots.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex(
                    (lightboxIndex - 1 + validScreenshots.length) % validScreenshots.length,
                  );
                }}
                aria-label="Previous screenshot"
                className="absolute left-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white hover:bg-white/15"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((lightboxIndex + 1) % validScreenshots.length);
                }}
                aria-label="Next screenshot"
                className="absolute right-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white hover:bg-white/15"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          <img
            src={validScreenshots[lightboxIndex]}
            alt={`${item.name} screenshot ${lightboxIndex + 1}`}
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88dvh] max-w-[92vw] rounded-2xl object-contain"
          />

          {validScreenshots.length > 1 && (
            <span className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-black/70 px-3 py-1 text-xs font-semibold text-white/85 tabular-nums pb-safe">
              {lightboxIndex + 1} / {validScreenshots.length}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
