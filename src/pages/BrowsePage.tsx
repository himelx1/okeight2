import React, { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { ErrorState } from '../components/ErrorState';
import { StorefrontLayout } from '../components/StorefrontLayout';
import { ExploreLandscapeCard } from '../components/cards/ExploreLandscapeCard';
import { FeaturedPosterCard } from '../components/cards/FeaturedPosterCard';
import { useStore } from '../context/StoreContext';
import { sortFeaturedItems } from '../lib/validation';

interface BrowsePageProps {
  mode: 'scope' | 'tag';
}

export const BrowsePage: React.FC<BrowsePageProps> = ({ mode }) => {
  const navigate = useNavigate();
  const { scope, tag } = useParams<{ scope?: string; tag?: string }>();
  const { items, isLoading, errorTitle, errorDescription, refreshCatalog } = useStore();
  const goToDetail = (item: { id: string }) => navigate(`/app/${encodeURIComponent(item.id)}`);

  const decodedTag = tag ? decodeURIComponent(tag) : '';
  const isFeaturedView = mode === 'scope' && scope === 'featured';

  const title = useMemo(() => {
    if (mode === 'tag') return decodedTag || 'Tag';
    if (scope === 'featured') return 'Featured';
    if (scope === 'recent') return 'Recent';
    if (scope === 'explore') return 'Explore';
    return 'All';
  }, [mode, scope, decodedTag]);

  const filteredItems = useMemo(() => {
    if (mode === 'tag') {
      const target = decodedTag.toLowerCase();
      return items.filter((item) => item.tags.some((t) => t.toLowerCase() === target));
    }
    if (scope === 'featured') {
      return sortFeaturedItems(items);
    }
    return [...items].sort(
      (a, b) => (b.createdAt ?? b.updatedAt ?? 0) - (a.createdAt ?? a.updatedAt ?? 0),
    );
  }, [items, mode, scope, decodedTag]);

  return (
    <StorefrontLayout>
      <div className="mx-auto max-w-6xl px-4 pt-20 pb-12 sm:px-6 space-y-6">
        <div className="space-y-3">
          <Link
            to="/"
            className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-[#60A5FA] transition-colors hover:text-[#FFFFFF]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </Link>

          <div className="flex items-baseline justify-between gap-2">
            <h1 className="truncate text-2xl font-bold tracking-[-0.03em] text-[#FFFFFF] sm:text-3xl">
              {title}
            </h1>
            {!isLoading && !errorTitle && (
              <span className="text-xs font-medium text-[#9CA3AF] tabular-nums">
                {filteredItems.length}
              </span>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3" aria-busy="true">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className={`${isFeaturedView ? 'aspect-[3/4] rounded-t-[26px]' : 'aspect-[16/10] rounded-t-[16px]'} animate-pulse rounded-b-none bg-[#08080C]`}
              />
            ))}
          </div>
        ) : errorTitle ? (
          <ErrorState
            title={errorTitle}
            description={errorDescription ?? undefined}
            onRetry={() => void refreshCatalog()}
          />
        ) : filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-[rgba(255,255,255,0.14)] bg-[#08080C] px-6 py-14 text-center">
            <h2 className="text-base font-bold text-[#FFFFFF]">Nothing here yet</h2>
            <p className="mt-1 text-sm text-[#9CA3AF]">
              No published items match this view.
            </p>
          </div>
        ) : isFeaturedView ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {filteredItems.map((item) => (
              <FeaturedPosterCard
                key={item.id}
                item={item}
                onSelect={goToDetail}
                fullWidth
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {filteredItems.map((item) => (
              <ExploreLandscapeCard key={item.id} item={item} onSelect={goToDetail} />
            ))}
          </div>
        )}
      </div>
    </StorefrontLayout>
  );
};
