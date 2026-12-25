import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Search, X } from 'lucide-react';
import { AppRow } from '../components/AppRow';
import { ErrorState } from '../components/ErrorState';
import { useStore } from '../context/StoreContext';

export const SearchPage: React.FC = () => {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const { items, isLoading, errorTitle, errorDescription, refreshCatalog } = useStore();
  const goToDetail = (item: { id: string }) => navigate(`/app/${encodeURIComponent(item.id)}`);

  const [query, setQuery] = useState('');

  useEffect(() => {
    const id = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(id);
  }, []);

  const popularTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      for (const tag of item.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 10)
      .map(([tag]) => tag);
  }, [items]);

  const normalized = query.trim().toLowerCase();

  const results = useMemo(() => {
    if (!normalized) return [];
    return items.filter((item) => {
      const haystack = [
        item.name,
        item.description,
        item.category,
        item.version ?? '',
        ...item.tags,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalized);
    });
  }, [items, normalized]);

  return (
    <div className="min-h-dvh overflow-x-hidden bg-[#000000] text-[#FFFFFF]">
      <header className="header-glass sticky top-0 z-30 pt-safe">
        <div className="mx-auto flex h-16 max-w-4xl items-center gap-2.5 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[#9CA3AF] transition-colors hover:bg-white/5 hover:text-[#FFFFFF]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl border border-[rgba(255,255,255,0.2)] bg-[#08080C] px-3.5 min-h-[46px] focus-within:border-[#1D5BFF]">
            <Search className="h-4 w-4 shrink-0 text-[#60A5FA]" aria-hidden="true" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search apps, games, tags..."
              aria-label="Search apps and games"
              className="w-full bg-transparent text-sm text-[#FFFFFF] placeholder-[#9CA3AF] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#9CA3AF] hover:bg-white/5 hover:text-[#FFFFFF]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="page-enter mx-auto max-w-4xl px-4 py-6 pb-16 sm:px-6 space-y-6">
        {isLoading ? (
          <div className="space-y-3" aria-busy="true">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="h-20 animate-pulse rounded-2xl bg-[#08080C]" />
            ))}
          </div>
        ) : errorTitle ? (
          <ErrorState
            title={errorTitle}
            description={errorDescription ?? undefined}
            onRetry={() => void refreshCatalog()}
          />
        ) : !normalized ? (
          <div className="space-y-4">
            {popularTags.length > 0 ? (
              <>
                <h1 className="text-xs font-semibold text-[#9CA3AF]">Popular Tags</h1>
                <div className="flex flex-wrap gap-2">
                  {popularTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setQuery(tag)}
                      className="min-h-[40px] rounded-full border border-[rgba(255,255,255,0.18)] bg-[#08080C] px-4 text-xs font-semibold text-[#FFFFFF] transition-colors hover:border-[#1D5BFF] hover:text-[#60A5FA]"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-[rgba(255,255,255,0.14)] bg-[#08080C] px-6 py-14 text-center">
                <h1 className="text-base font-bold text-[#FFFFFF]">Search OkEight</h1>
                <p className="mt-1 text-sm text-[#9CA3AF]">
                  Start typing to find apps and games.
                </p>
              </div>
            )}
          </div>
        ) : results.length === 0 ? (
          <div className="rounded-2xl border border-[rgba(255,255,255,0.14)] bg-[#08080C] px-6 py-14 text-center">
            <h1 className="text-base font-bold text-[#FFFFFF]">No matches found</h1>
            <p className="mt-1.5 text-sm text-[#9CA3AF]">
              Nothing matches "{query.trim()}".
            </p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="accent-btn mt-5 min-h-[44px] rounded-full px-5 text-sm font-bold"
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs font-medium text-[#9CA3AF] tabular-nums">
              {results.length} {results.length === 1 ? 'result' : 'results'}
            </p>
            <div className="space-y-3">
              {results.map((item) => (
                <AppRow key={item.id} item={item} onSelect={goToDetail} />
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
