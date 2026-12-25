import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ErrorState } from '../components/ErrorState';
import { StorefrontLayout } from '../components/StorefrontLayout';
import { ExploreLandscapeCard } from '../components/cards/ExploreLandscapeCard';
import { useStore } from '../context/StoreContext';

export const GamesPage: React.FC = () => {
  const navigate = useNavigate();
  const { items, isLoading, errorTitle, errorDescription, refreshCatalog } = useStore();
  const goToDetail = (item: { id: string }) => navigate(`/app/${encodeURIComponent(item.id)}`);
  const [filter, setFilter] = useState<string>('all');

  const games = useMemo(
    () => items.filter((item) => item.category === 'game' && item.status !== 'hidden'),
    [items],
  );

  const topTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const game of games) {
      for (const tag of game.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 6)
      .map(([tag]) => tag);
  }, [games]);

  const filteredGames = useMemo(() => {
    if (filter === 'all') return games;
    if (filter === 'live') return games.filter((g) => g.status === 'live');
    if (filter === 'upcoming') return games.filter((g) => g.status === 'upcoming');
    return games.filter((g) => g.tags.includes(filter));
  }, [games, filter]);

  const filterOptions = [
    { key: 'all', label: 'All' },
    { key: 'live', label: 'Live' },
    { key: 'upcoming', label: 'Upcoming' },
    ...topTags.map((tag) => ({ key: tag, label: tag })),
  ];

  return (
    <StorefrontLayout>
      <div className="mx-auto max-w-6xl px-4 pt-20 pb-12 sm:px-6 space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-[-0.03em] text-[#FFFFFF] sm:text-3xl">
            Games
          </h1>
          <p className="text-sm text-[#9CA3AF]">Playable games & previews.</p>
        </header>

        <div
          className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 no-scrollbar sm:mx-0 sm:px-0"
          role="tablist"
          aria-label="Filter games"
        >
          {filterOptions.map((opt) => {
            const active = filter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(opt.key)}
                className={`min-h-[38px] shrink-0 rounded-full px-4 text-xs font-semibold transition-all whitespace-nowrap ${
                  active
                    ? 'accent-btn'
                    : 'border border-[rgba(255,255,255,0.16)] bg-[#08080C] text-[#9CA3AF] hover:text-[#FFFFFF]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3" aria-busy="true">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div key={idx} className="aspect-[16/10] animate-pulse rounded-t-[16px] rounded-b-none bg-[#08080C]" />
            ))}
          </div>
        ) : errorTitle ? (
          <ErrorState
            title={errorTitle}
            description={errorDescription ?? undefined}
            onRetry={() => void refreshCatalog()}
          />
        ) : filteredGames.length === 0 ? (
          <div className="rounded-2xl border border-[rgba(255,255,255,0.14)] bg-[#08080C] px-6 py-14 text-center">
            <h2 className="text-base font-bold text-[#FFFFFF]">No games found</h2>
            <p className="mt-1 text-sm text-[#9CA3AF]">
              {filter !== 'all'
                ? 'Try clearing the active filter.'
                : 'Published games will appear here.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {filteredGames.map((game) => (
              <ExploreLandscapeCard key={game.id} item={game} onSelect={goToDetail} />
            ))}
          </div>
        )}
      </div>
    </StorefrontLayout>
  );
};
