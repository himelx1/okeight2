import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { ErrorState } from '../components/ErrorState';
import { HeroCarousel } from '../components/HeroCarousel';
import { QuickPickStrip } from '../components/QuickPickStrip';
import { StorefrontLayout } from '../components/StorefrontLayout';
import { ExploreLandscapeCard } from '../components/cards/ExploreLandscapeCard';
import { FeaturedPosterCard } from '../components/cards/FeaturedPosterCard';
import { useStore } from '../context/StoreContext';
import { sortFeaturedItems, sortHeroItems } from '../lib/validation';
import { FEATURED_MAX_ITEMS, HERO_MAX_ITEMS } from '../types/app';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { items, isLoading, errorTitle, errorDescription, refreshCatalog } = useStore();
  const goToDetail = (item: { id: string }) => navigate(`/app/${encodeURIComponent(item.id)}`);

  const heroItems = useMemo(() => {
    const pinned = sortHeroItems(items).slice(0, HERO_MAX_ITEMS);
    if (pinned.length > 0) return pinned;
    return items.slice(0, HERO_MAX_ITEMS);
  }, [items]);

  const featuredItems = useMemo(() => {
    const pinned = sortFeaturedItems(items).slice(0, FEATURED_MAX_ITEMS);
    if (pinned.length > 0) return pinned;
    return items.slice(0, FEATURED_MAX_ITEMS);
  }, [items]);

  const quickPickItems = useMemo(() => items.slice(0, 12), [items]);
  const exploreItems = useMemo(() => items.slice(0, 12), [items]);

  return (
    <StorefrontLayout transparentOverHero={Boolean(heroItems.length > 0 && !isLoading && !errorTitle)}>
      {isLoading ? (
        <div className="space-y-8" aria-busy="true" aria-label="Loading catalog">
          <div className="min-h-[65dvh] w-full animate-pulse bg-[#08080C]" />
          <div className="mx-auto flex max-w-6xl justify-center gap-3.5 px-5 pt-2 pb-4 sm:px-6">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={`qp-sk-${idx}`}
                className="aspect-square flex-1 max-w-[92px] min-w-[68px] animate-pulse rounded-[22px] bg-[#08080C]"
              />
            ))}
          </div>
          <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6">
            <div className="flex gap-3 overflow-hidden">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="aspect-[3/4] w-[186px] shrink-0 animate-pulse rounded-t-[26px] rounded-b-none bg-[#08080C]"
                />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="aspect-[16/10] animate-pulse rounded-t-[16px] rounded-b-none bg-[#08080C]" />
              ))}
            </div>
          </div>
        </div>
      ) : errorTitle ? (
        <div className="mx-auto max-w-6xl px-4 pt-24 pb-12 sm:px-6">
          <ErrorState
            title={errorTitle}
            description={errorDescription ?? undefined}
            onRetry={() => void refreshCatalog()}
          />
        </div>
      ) : items.length === 0 ? (
        <div className="mx-auto max-w-6xl px-4 pt-24 pb-12 sm:px-6">
          <div className="rounded-2xl border border-[rgba(255,255,255,0.14)] bg-[#08080C] px-6 py-16 text-center">
            <h1 className="text-lg font-bold tracking-tight text-[#FFFFFF]">
              Catalog is empty
            </h1>
            <p className="mt-1.5 text-sm text-[#9CA3AF]">
              Published apps and games will appear here automatically.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-6 pb-10">
          <div className="space-y-2">
            {/* Tall Hero Carousel (max 4 items) */}
            <HeroCarousel items={heroItems} onDetails={goToDetail} />

            {/* Quick-Pick Visual Strip (zero UI text, saved lipColor from Firestore) */}
            <QuickPickStrip items={quickPickItems} />
          </div>

          <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
            {/* Featured Portrait Poster Strip (max 8 items) */}
            {featuredItems.length > 0 && (
              <section aria-labelledby="featured-heading" className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h2
                    id="featured-heading"
                    className="text-2xl font-extrabold tracking-[-0.025em] text-white"
                  >
                    Featured
                  </h2>
                  <Link
                    to="/browse/featured"
                    className="inline-flex min-h-[36px] items-center gap-0.5 text-xs font-semibold text-[#60A5FA] transition-colors hover:text-[#FFFFFF]"
                  >
                    View all
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 no-scrollbar sm:mx-0 sm:px-0">
                  {featuredItems.map((item) => (
                    <FeaturedPosterCard
                      key={`feat-${item.id}`}
                      item={item}
                      onSelect={goToDetail}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Explore Compact Landscape Cards */}
            {exploreItems.length > 0 && (
              <section aria-labelledby="explore-heading" className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h2
                    id="explore-heading"
                    className="text-2xl font-extrabold tracking-[-0.025em] text-white"
                  >
                    Explore
                  </h2>
                  <Link
                    to="/browse/explore"
                    className="inline-flex min-h-[36px] items-center gap-0.5 text-xs font-semibold text-[#60A5FA] transition-colors hover:text-[#FFFFFF]"
                  >
                    View all
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
                  {exploreItems.map((item) => (
                    <ExploreLandscapeCard
                      key={`exp-${item.id}`}
                      item={item}
                      onSelect={goToDetail}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </StorefrontLayout>
  );
};
