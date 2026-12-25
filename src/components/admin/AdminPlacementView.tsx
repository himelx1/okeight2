import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react';
import { formatFirestoreErrorMessage, patchAppItem, savePlacementOrder } from '../../lib/firebase';
import { FEATURED_MAX_ITEMS, HERO_MAX_ITEMS, type AppItem } from '../../types/app';
import { AppIcon } from '../AppIcon';
import { useToast } from '../ui/ToastProvider';

interface AdminPlacementViewProps {
  items: AppItem[];
  onRefresh: () => Promise<void>;
}

export const AdminPlacementView: React.FC<AdminPlacementViewProps> = ({
  items,
  onRefresh,
}) => {
  const { showToast } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);

  const heroItems = useMemo(
    () =>
      items
        .filter((i) => i.inHero)
        .sort(
          (a, b) =>
            (a.heroOrder ?? 9999) - (b.heroOrder ?? 9999) || a.name.localeCompare(b.name),
        ),
    [items],
  );

  const featuredItems = useMemo(
    () =>
      items
        .filter((i) => i.isFeatured)
        .sort(
          (a, b) =>
            (a.featuredOrder ?? 9999) - (b.featuredOrder ?? 9999) || a.name.localeCompare(b.name),
        ),
    [items],
  );

  const availableForHero = useMemo(
    () => items.filter((i) => !i.inHero && i.status !== 'hidden'),
    [items],
  );

  const availableForFeatured = useMemo(
    () => items.filter((i) => !i.isFeatured && i.status !== 'hidden'),
    [items],
  );

  const isHeroFull = heroItems.length >= HERO_MAX_ITEMS;
  const isFeaturedFull = featuredItems.length >= FEATURED_MAX_ITEMS;

  const handleAddHero = async (item: AppItem) => {
    if (isHeroFull) {
      showToast(`Hero is full (${HERO_MAX_ITEMS}/${HERO_MAX_ITEMS}). Remove one first.`, 'error');
      return;
    }
    setBusyId(`hero-add-${item.id}`);
    try {
      await patchAppItem(item.id, { inHero: true, heroOrder: heroItems.length });
      await onRefresh();
      showToast(`${item.name} added to Hero.`, 'success');
    } catch (error) {
      showToast(formatFirestoreErrorMessage(error, `Could not add ${item.name} to Hero.`), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveHero = async (item: AppItem) => {
    setBusyId(`hero-rm-${item.id}`);
    try {
      await patchAppItem(item.id, { inHero: false });
      await onRefresh();
      showToast(`${item.name} removed from Hero.`, 'success');
    } catch (error) {
      showToast(
        formatFirestoreErrorMessage(error, `Could not remove ${item.name} from Hero.`),
        'error',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleMoveHero = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= heroItems.length) return;
    const next = [...heroItems];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);

    setBusyId(`hero-move-${moved.id}`);
    try {
      await savePlacementOrder(next.map((item, idx) => ({ id: item.id, heroOrder: idx })));
      await onRefresh();
      showToast('Hero order updated.', 'success');
    } catch (error) {
      showToast(formatFirestoreErrorMessage(error, 'Could not update Hero order.'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddFeatured = async (item: AppItem) => {
    if (isFeaturedFull) {
      showToast(
        `Featured is full (${FEATURED_MAX_ITEMS}/${FEATURED_MAX_ITEMS}). Remove one first.`,
        'error',
      );
      return;
    }
    setBusyId(`feat-add-${item.id}`);
    try {
      await patchAppItem(item.id, { isFeatured: true, featuredOrder: featuredItems.length });
      await onRefresh();
      showToast(`${item.name} added to Featured.`, 'success');
    } catch (error) {
      showToast(
        formatFirestoreErrorMessage(error, `Could not add ${item.name} to Featured.`),
        'error',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveFeatured = async (item: AppItem) => {
    setBusyId(`feat-rm-${item.id}`);
    try {
      await patchAppItem(item.id, { isFeatured: false });
      await onRefresh();
      showToast(`${item.name} removed from Featured.`, 'success');
    } catch (error) {
      showToast(
        formatFirestoreErrorMessage(error, `Could not remove ${item.name} from Featured.`),
        'error',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleMoveFeatured = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= featuredItems.length) return;
    const next = [...featuredItems];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);

    setBusyId(`feat-move-${moved.id}`);
    try {
      await savePlacementOrder(next.map((item, idx) => ({ id: item.id, featuredOrder: idx })));
      await onRefresh();
      showToast('Featured order updated.', 'success');
    } catch (error) {
      showToast(formatFirestoreErrorMessage(error, 'Could not update Featured order.'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="page-enter grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Hero Carousel Manager (Max 4) */}
      <section className="space-y-4 rounded-2xl border border-[rgba(255,255,255,0.16)] bg-[#08080C] p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#FFFFFF]">Hero</h2>
            <p className="mt-0.5 text-xs text-[#9CA3AF]">Top Home slides.</p>
          </div>
          <span
            className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-bold tabular-nums ${
              isHeroFull
                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                : 'bg-[#1D5BFF]/20 text-[#60A5FA] border border-[rgba(255,255,255,0.25)]'
            }`}
          >
            {heroItems.length}/{HERO_MAX_ITEMS}
          </span>
        </div>

        {isHeroFull && (
          <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
            Hero is full ({HERO_MAX_ITEMS}/{HERO_MAX_ITEMS}). Remove one first.
          </p>
        )}

        {heroItems.length === 0 ? (
          <p className="rounded-xl border border-[rgba(255,255,255,0.12)] bg-[#000000] px-4 py-6 text-center text-xs text-[#9CA3AF]">
            No items pinned to Hero yet.
          </p>
        ) : (
          <div className="space-y-2">
            {heroItems.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#000000] p-2.5"
              >
                <span className="w-5 text-center text-xs font-bold text-[#60A5FA] tabular-nums">
                  {idx + 1}
                </span>
                <AppIcon
                  name={item.name}
                  iconUrl={item.iconUrl}
                  sizeClass="w-10 h-10"
                  radiusClass="rounded-xl"
                  textClass="text-xs"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#FFFFFF]">{item.name}</p>
                  <p className="text-[11px] text-[#9CA3AF] capitalize">{item.status}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0 || Boolean(busyId)}
                    onClick={() => void handleMoveHero(idx, -1)}
                    aria-label={`Move ${item.name} up`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[rgba(255,255,255,0.14)] bg-[#08080C] text-[#9CA3AF] hover:text-[#FFFFFF] disabled:opacity-35"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === heroItems.length - 1 || Boolean(busyId)}
                    onClick={() => void handleMoveHero(idx, 1)}
                    aria-label={`Move ${item.name} down`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[rgba(255,255,255,0.14)] bg-[#08080C] text-[#9CA3AF] hover:text-[#FFFFFF] disabled:opacity-35"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(busyId)}
                    onClick={() => void handleRemoveHero(item)}
                    aria-label={`Remove ${item.name} from Hero`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[rgba(255,255,255,0.14)] bg-[#08080C] text-[#9CA3AF] hover:text-red-400"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {availableForHero.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-[rgba(255,255,255,0.12)]">
            <p className="text-xs font-semibold text-[#9CA3AF]">Add to Hero</p>
            <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
              {availableForHero.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={isHeroFull || Boolean(busyId)}
                  onClick={() => void handleAddHero(item)}
                  className="flex min-h-[42px] w-full items-center justify-between gap-2 rounded-xl border border-[rgba(255,255,255,0.12)] bg-[#000000]/70 px-3 py-2 text-left text-xs font-medium text-[#FFFFFF] transition-colors hover:border-[#1D5BFF] disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <span className="truncate">{item.name}</span>
                  <Plus className="h-4 w-4 shrink-0 text-[#60A5FA]" />
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Featured Strip Manager (Max 8) */}
      <section className="space-y-4 rounded-2xl border border-[rgba(255,255,255,0.16)] bg-[#08080C] p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#FFFFFF]">Featured</h2>
            <p className="mt-0.5 text-xs text-[#9CA3AF]">Poster row on Home.</p>
          </div>
          <span
            className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-bold tabular-nums ${
              isFeaturedFull
                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                : 'bg-[#1D5BFF]/20 text-[#60A5FA] border border-[rgba(255,255,255,0.25)]'
            }`}
          >
            {featuredItems.length}/{FEATURED_MAX_ITEMS}
          </span>
        </div>

        {isFeaturedFull && (
          <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
            Featured is full ({FEATURED_MAX_ITEMS}/{FEATURED_MAX_ITEMS}). Remove one first.
          </p>
        )}

        {featuredItems.length === 0 ? (
          <p className="rounded-xl border border-[rgba(255,255,255,0.12)] bg-[#000000] px-4 py-6 text-center text-xs text-[#9CA3AF]">
            No items pinned to Featured yet.
          </p>
        ) : (
          <div className="space-y-2">
            {featuredItems.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#000000] p-2.5"
              >
                <span className="w-5 text-center text-xs font-bold text-[#60A5FA] tabular-nums">
                  {idx + 1}
                </span>
                <AppIcon
                  name={item.name}
                  iconUrl={item.iconUrl}
                  sizeClass="w-10 h-10"
                  radiusClass="rounded-xl"
                  textClass="text-xs"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#FFFFFF]">{item.name}</p>
                  <p className="text-[11px] text-[#9CA3AF] capitalize">{item.status}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0 || Boolean(busyId)}
                    onClick={() => void handleMoveFeatured(idx, -1)}
                    aria-label={`Move ${item.name} up`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[rgba(255,255,255,0.14)] bg-[#08080C] text-[#9CA3AF] hover:text-[#FFFFFF] disabled:opacity-35"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === featuredItems.length - 1 || Boolean(busyId)}
                    onClick={() => void handleMoveFeatured(idx, 1)}
                    aria-label={`Move ${item.name} down`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[rgba(255,255,255,0.14)] bg-[#08080C] text-[#9CA3AF] hover:text-[#FFFFFF] disabled:opacity-35"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(busyId)}
                    onClick={() => void handleRemoveFeatured(item)}
                    aria-label={`Remove ${item.name} from Featured`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[rgba(255,255,255,0.14)] bg-[#08080C] text-[#9CA3AF] hover:text-red-400"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {availableForFeatured.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-[rgba(255,255,255,0.12)]">
            <p className="text-xs font-semibold text-[#9CA3AF]">Add to Featured</p>
            <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
              {availableForFeatured.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={isFeaturedFull || Boolean(busyId)}
                  onClick={() => void handleAddFeatured(item)}
                  className="flex min-h-[42px] w-full items-center justify-between gap-2 rounded-xl border border-[rgba(255,255,255,0.12)] bg-[#000000]/70 px-3 py-2 text-left text-xs font-medium text-[#FFFFFF] transition-colors hover:border-[#1D5BFF] disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <span className="truncate">{item.name}</span>
                  <Plus className="h-4 w-4 shrink-0 text-[#60A5FA]" />
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
