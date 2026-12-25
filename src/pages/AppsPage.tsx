import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppRow } from '../components/AppRow';
import { ErrorState } from '../components/ErrorState';
import { StorefrontLayout } from '../components/StorefrontLayout';
import { useStore } from '../context/StoreContext';

export const AppsPage: React.FC = () => {
  const navigate = useNavigate();
  const { items, isLoading, errorTitle, errorDescription, refreshCatalog } = useStore();
  const goToDetail = (item: { id: string }) => navigate(`/app/${encodeURIComponent(item.id)}`);
  const [selectedTag, setSelectedTag] = useState<string>('all');

  const apps = useMemo(
    () => items.filter((item) => item.category === 'app' && item.status !== 'hidden'),
    [items],
  );

  const availableTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const app of apps) {
      for (const tag of app.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8)
      .map(([tag]) => tag);
  }, [apps]);

  const filteredApps = useMemo(() => {
    if (selectedTag === 'all') return apps;
    return apps.filter((app) => app.tags.includes(selectedTag));
  }, [apps, selectedTag]);

  return (
    <StorefrontLayout>
      <div className="mx-auto max-w-4xl px-4 pt-20 pb-12 sm:px-6 space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-[-0.03em] text-[#FFFFFF] sm:text-3xl">
            Apps
          </h1>
          <p className="text-sm text-[#9CA3AF]">Tools & web apps.</p>
        </header>

        {availableTags.length > 0 && (
          <div
            className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 no-scrollbar sm:mx-0 sm:px-0"
            role="tablist"
            aria-label="Filter apps by tag"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedTag === 'all'}
              onClick={() => setSelectedTag('all')}
              className={`min-h-[38px] shrink-0 rounded-full px-4 text-xs font-semibold transition-all whitespace-nowrap ${
                selectedTag === 'all'
                  ? 'accent-btn'
                  : 'border border-[rgba(255,255,255,0.16)] bg-[#08080C] text-[#9CA3AF] hover:text-[#FFFFFF]'
              }`}
            >
              All
            </button>
            {availableTags.map((tag) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedTag(tag)}
                  className={`min-h-[38px] shrink-0 rounded-full px-4 text-xs font-semibold transition-all whitespace-nowrap ${
                    active
                      ? 'accent-btn'
                      : 'border border-[rgba(255,255,255,0.16)] bg-[#08080C] text-[#9CA3AF] hover:text-[#FFFFFF]'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        )}

        {isLoading ? (
          <div className="space-y-3" aria-busy="true">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="h-22 animate-pulse rounded-2xl bg-[#08080C]" />
            ))}
          </div>
        ) : errorTitle ? (
          <ErrorState
            title={errorTitle}
            description={errorDescription ?? undefined}
            onRetry={() => void refreshCatalog()}
          />
        ) : filteredApps.length === 0 ? (
          <div className="rounded-2xl border border-[rgba(255,255,255,0.14)] bg-[#08080C] px-6 py-14 text-center">
            <h2 className="text-base font-bold text-[#FFFFFF]">No apps yet</h2>
            <p className="mt-1 text-sm text-[#9CA3AF]">
              {selectedTag !== 'all'
                ? `No apps tagged "${selectedTag}".`
                : 'Published apps will appear here.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredApps.map((app) => (
              <AppRow
                key={app.id}
                item={app}
                onSelect={goToDetail}
                showSourceIndicators
              />
            ))}
          </div>
        )}
      </div>
    </StorefrontLayout>
  );
};
