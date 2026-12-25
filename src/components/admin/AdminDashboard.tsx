import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { signOut } from 'firebase/auth';
import {
  Layers,
  LayoutDashboard,
  Link2,
  List,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Trash2,
} from 'lucide-react';
import {
  auth,
  createAppItem,
  deleteAppItem,
  fetchAllAppsAdmin,
  formatFirestoreErrorMessage,
  patchAppItem,
  updateAppItem,
} from '../../lib/firebase';
import {
  FEATURED_MAX_ITEMS,
  HERO_MAX_ITEMS,
  type AppItem,
  type AppItemInput,
  type AppStatus,
} from '../../types/app';
import { AppIcon } from '../AppIcon';
import { ErrorState } from '../ErrorState';
import { CustomSelect } from '../ui/CustomSelect';
import { SegmentedPills } from '../ui/SegmentedPills';
import { useToast } from '../ui/ToastProvider';
import { AdminEditorView } from './AdminEditorView';
import { AdminPlacementView } from './AdminPlacementView';
import { AdminSettingsView } from './AdminSettingsView';

type AdminSection = 'overview' | 'items' | 'placement' | 'editor' | 'settings';
type AdminFilter = 'all' | 'app' | 'game' | 'hidden';

const STATUS_SELECT_OPTIONS: Array<{ value: AppStatus; label: string; dotColor: string }> = [
  { value: 'live', label: 'Live', dotColor: '#34D399' },
  { value: 'upcoming', label: 'Upcoming', dotColor: '#60A5FA' },
  { value: 'hidden', label: 'Hidden', dotColor: '#6B7280' },
];

export const AdminDashboard: React.FC = () => {
  const { showToast } = useToast();
  const [section, setSection] = useState<AdminSection>('overview');
  const [items, setItems] = useState<AppItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<AdminFilter>('all');

  const [editingItem, setEditingItem] = useState<AppItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await fetchAllAppsAdmin();
      if (result.formatError) {
        setLoadError('Could not read catalog.');
        return;
      }
      setItems(result.items);
    } catch (error) {
      setLoadError(formatFirestoreErrorMessage(error, 'Could not load items.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const counts = useMemo(() => {
    let live = 0;
    let upcoming = 0;
    let hidden = 0;
    let hero = 0;
    let featured = 0;
    for (const item of items) {
      if (item.status === 'live') live += 1;
      else if (item.status === 'upcoming') upcoming += 1;
      else if (item.status === 'hidden') hidden += 1;
      if (item.inHero) hero += 1;
      if (item.isFeatured) featured += 1;
    }
    return { live, upcoming, hidden, hero, featured };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === 'app' && item.category !== 'app') return false;
      if (filter === 'game' && item.category !== 'game') return false;
      if (filter === 'hidden' && item.status !== 'hidden') return false;
      if (!q) return true;
      const haystack = [
        item.id,
        item.name,
        item.description,
        item.version ?? '',
        item.status,
        ...item.tags,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [items, filter, searchQuery]);

  const openNewEditor = () => {
    setEditingItem(null);
    setSection('editor');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const openEditEditor = (item: AppItem) => {
    setEditingItem(item);
    setSection('editor');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleSave = async (input: AppItemInput, isEdit: boolean) => {
    if (isEdit) {
      await updateAppItem(input);
    } else {
      await createAppItem(input);
    }
    await loadAll();
  };

  const handleQuickStatus = async (item: AppItem, nextStatus: AppStatus) => {
    if (item.status === nextStatus) return;
    setBusyId(item.id);
    try {
      await patchAppItem(item.id, { status: nextStatus });
      setItems((prev) =>
        prev.map((row) =>
          row.id === item.id ? { ...row, status: nextStatus, updatedAt: Date.now() } : row,
        ),
      );
      showToast(`${item.name}: ${nextStatus}`, 'success');
    } catch (error) {
      showToast(formatFirestoreErrorMessage(error, `Could not update ${item.name}.`), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyLink = async (item: AppItem) => {
    const url = `${window.location.origin}/app/${encodeURIComponent(item.id)}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Link copied for ${item.name}.`, 'success');
    } catch {
      showToast('Could not copy link.', 'error');
    }
  };

  const handleUndoDelete = async (snapshot: AppItem) => {
    setBusyId(snapshot.id);
    try {
      const restored = await createAppItem({
        id: snapshot.id,
        name: snapshot.name,
        category: snapshot.category,
        status: snapshot.status,
        description: snapshot.description,
        version: snapshot.version,
        releaseDate: snapshot.releaseDate,
        tags: snapshot.tags,
        heroTag: snapshot.heroTag,
        featuredTags: snapshot.featuredTags,
        exploreTag: snapshot.exploreTag,
        websiteUrl: snapshot.websiteUrl,
        githubUrl: snapshot.githubUrl,
        userCountText: snapshot.userCountText,
        iconUrl: snapshot.iconUrl,
        heroUrl: snapshot.heroUrl,
        posterUrl: snapshot.posterUrl,
        cardUrl: snapshot.cardUrl,
        screenshots: snapshot.screenshots,
        autoCropFromCover: snapshot.autoCropFromCover,
        objectPosition: snapshot.objectPosition,
        lipColor: snapshot.lipColor,
        inHero: snapshot.inHero,
        heroOrder: snapshot.heroOrder,
        isFeatured: snapshot.isFeatured,
        featuredOrder: snapshot.featuredOrder,
      });
      setItems((prev) => [restored, ...prev.filter((row) => row.id !== restored.id)]);
      showToast(`Restored ${snapshot.name}.`, 'success');
    } catch (error) {
      showToast(formatFirestoreErrorMessage(error, `Could not restore ${snapshot.name}.`), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const executeDelete = async (item: AppItem) => {
    setBusyId(item.id);
    try {
      await deleteAppItem(item.id);
      setItems((prev) => prev.filter((row) => row.id !== item.id));
      showToast(`Deleted ${item.name}.`, {
        kind: 'info',
        durationMs: 7000,
        action: {
          label: 'Undo',
          variant: 'primary',
          onClick: () => void handleUndoDelete(item),
        },
      });
    } catch (error) {
      showToast(formatFirestoreErrorMessage(error, `Could not delete ${item.name}.`), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const requestDelete = (item: AppItem) => {
    showToast(`Delete "${item.name}"?`, {
      key: `delete-${item.id}`,
      kind: 'warning',
      durationMs: 0,
      cancelLabel: 'Cancel',
      action: {
        label: 'Delete',
        variant: 'danger',
        onClick: () => void executeDelete(item),
      },
    });
  };

  const navItems: Array<{
    key: Exclude<AdminSection, 'editor'>;
    label: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'items', label: 'Manage Items', icon: List },
    { key: 'placement', label: 'Hero & Featured', icon: Layers },
    { key: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-dvh overflow-x-clip bg-[#000000] text-[#FFFFFF]">
      {/* Minimal fixed top bar: OkEight Admin + Refresh / single + Add / Exit */}
      <header className="header-glass fixed inset-x-0 top-0 z-40 pt-safe">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex min-w-0 items-baseline gap-2.5">
            <h1 className="truncate text-base font-bold tracking-[-0.02em] text-[#FFFFFF] whitespace-nowrap">
              OkEight Admin
            </h1>
            <span className="hidden truncate text-xs text-[#9CA3AF] sm:inline">
              {auth.currentUser?.email}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => void loadAll()}
              aria-label="Refresh items"
              className="flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-xl border border-[rgba(255,255,255,0.16)] bg-[#08080C] text-[#9CA3AF] hover:text-[#FFFFFF]"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={openNewEditor}
              className="accent-btn inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold whitespace-nowrap"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              Add
            </button>

            <button
              type="button"
              onClick={() => void signOut(auth)}
              aria-label="Sign out"
              className="flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-xl border border-[rgba(255,255,255,0.16)] bg-[#08080C] text-[#9CA3AF] hover:text-[#FFFFFF]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl min-w-0 px-4 pt-[calc(3.5rem+env(safe-area-inset-top))] pb-[calc(5.75rem+env(safe-area-inset-bottom))] sm:px-6">
        {section === 'overview' && (
          <div className="page-enter space-y-6 pt-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <div className="rounded-2xl border border-[rgba(255,255,255,0.16)] bg-[#08080C] p-4 sm:p-5">
                <p className="text-xs font-semibold text-[#9CA3AF]">Live</p>
                <p className="mt-2 text-3xl font-bold tabular-nums text-[#34D399]">
                  {counts.live}
                </p>
              </div>
              <div className="rounded-2xl border border-[rgba(255,255,255,0.16)] bg-[#08080C] p-4 sm:p-5">
                <p className="text-xs font-semibold text-[#9CA3AF]">Upcoming</p>
                <p className="mt-2 text-3xl font-bold tabular-nums text-[#60A5FA]">
                  {counts.upcoming}
                </p>
              </div>
              <div className="rounded-2xl border border-[rgba(255,255,255,0.16)] bg-[#08080C] p-4 sm:p-5">
                <p className="text-xs font-semibold text-[#9CA3AF]">Hidden</p>
                <p className="mt-2 text-3xl font-bold tabular-nums text-[#FFFFFF]">
                  {counts.hidden}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSection('placement')}
                className="rounded-2xl border border-[rgba(255,255,255,0.16)] bg-[#08080C] p-4 sm:p-5 text-left transition-colors hover:border-[#1D5BFF]"
              >
                <p className="text-xs font-semibold text-[#9CA3AF]">Hero</p>
                <p className="mt-2 text-3xl font-bold tabular-nums text-[#FFFFFF]">
                  {counts.hero}
                  <span className="text-lg font-medium text-[#9CA3AF]">/{HERO_MAX_ITEMS}</span>
                </p>
              </button>
              <button
                type="button"
                onClick={() => setSection('placement')}
                className="rounded-2xl border border-[rgba(255,255,255,0.16)] bg-[#08080C] p-4 sm:p-5 text-left transition-colors hover:border-[#1D5BFF]"
              >
                <p className="text-xs font-semibold text-[#9CA3AF]">Featured</p>
                <p className="mt-2 text-3xl font-bold tabular-nums text-[#FFFFFF]">
                  {counts.featured}
                  <span className="text-lg font-medium text-[#9CA3AF]">/{FEATURED_MAX_ITEMS}</span>
                </p>
              </button>
            </div>

            {items.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[#FFFFFF]">Recent</h2>
                  <button
                    type="button"
                    onClick={() => setSection('items')}
                    className="shrink-0 text-xs font-semibold text-[#60A5FA] hover:text-[#FFFFFF] whitespace-nowrap"
                  >
                    View all
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {items.slice(0, 6).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openEditEditor(item)}
                      className="flex min-w-0 items-center gap-3.5 rounded-2xl border border-[rgba(255,255,255,0.14)] bg-[#08080C] p-3.5 text-left transition-colors hover:border-[rgba(255,255,255,0.34)]"
                    >
                      <AppIcon
                        name={item.name}
                        iconUrl={item.iconUrl}
                        sizeClass="w-12 h-12"
                        radiusClass="rounded-xl"
                        textClass="text-sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-[#FFFFFF]">{item.name}</p>
                        <p className="mt-0.5 text-xs capitalize text-[#9CA3AF]">
                          {item.status} · {item.category}
                        </p>
                      </div>
                      <Pencil className="h-4 w-4 shrink-0 text-[#9CA3AF]" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {section === 'items' && (
          <div className="page-enter space-y-5 pt-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-[rgba(255,255,255,0.16)] bg-[#08080C] px-3.5 min-h-[44px] focus-within:border-[#1D5BFF]">
                <Search className="h-4 w-4 shrink-0 text-[#60A5FA]" aria-hidden="true" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search items..."
                  className="w-full min-w-0 bg-transparent text-sm text-[#FFFFFF] placeholder-[#9CA3AF] focus:outline-none"
                />
              </div>

              <div className="shrink-0 overflow-x-auto no-scrollbar">
                <SegmentedPills<AdminFilter>
                  ariaLabel="Filter items"
                  value={filter}
                  onChange={setFilter}
                  options={[
                    { value: 'all', label: 'All' },
                    { value: 'app', label: 'Apps' },
                    { value: 'game', label: 'Games' },
                    { value: 'hidden', label: 'Hidden' },
                  ]}
                />
              </div>
            </div>

            {isLoading ? (
              <div className="space-y-3" aria-busy="true">
                {[0, 1, 2].map((idx) => (
                  <div key={idx} className="h-24 animate-pulse rounded-2xl bg-[#08080C]" />
                ))}
              </div>
            ) : loadError ? (
              <ErrorState
                title="Could not load items"
                description={loadError}
                onRetry={() => void loadAll()}
              />
            ) : filteredItems.length === 0 ? (
              <div className="rounded-2xl border border-[rgba(255,255,255,0.14)] bg-[#08080C] px-6 py-14 text-center">
                <h2 className="text-base font-bold text-[#FFFFFF]">No items</h2>
                <p className="mt-1 text-sm text-[#9CA3AF]">
                  {items.length === 0 ? 'Tap + Add to create your first item.' : 'No matches.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredItems.map((item) => {
                  const isBusy = busyId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col gap-3 rounded-2xl border border-[rgba(255,255,255,0.14)] bg-[#08080C] p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <AppIcon
                          name={item.name}
                          iconUrl={item.iconUrl}
                          sizeClass="w-12 h-12"
                          radiusClass="rounded-xl"
                          textClass="text-sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex min-w-0 items-center gap-2">
                            <h3 className="truncate text-sm font-bold text-[#FFFFFF]">
                              {item.name}
                            </h3>
                            {item.inHero && (
                              <span className="shrink-0 rounded-full bg-[#1D5BFF]/25 px-2 py-0.5 text-[10px] font-semibold text-[#60A5FA] whitespace-nowrap">
                                Hero
                              </span>
                            )}
                            {item.isFeatured && (
                              <span className="shrink-0 rounded-full bg-[#2563EB]/25 px-2 py-0.5 text-[10px] font-semibold text-[#FFFFFF] whitespace-nowrap">
                                Featured
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-[#9CA3AF]">
                            <span className="shrink-0 capitalize">{item.category}</span>
                            {item.version && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="shrink-0 tabular-nums">{item.version}</span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="min-w-0 truncate">{item.id}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <div className="w-[122px]">
                          <CustomSelect<AppStatus>
                            compact
                            disabled={isBusy}
                            ariaLabel={`Status for ${item.name}`}
                            value={item.status}
                            options={STATUS_SELECT_OPTIONS}
                            onChange={(next) => void handleQuickStatus(item, next)}
                          />
                        </div>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleCopyLink(item)}
                          aria-label={`Copy link for ${item.name}`}
                          className="flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-xl border border-[rgba(255,255,255,0.16)] bg-[#000000] text-[#9CA3AF] hover:text-[#FFFFFF]"
                        >
                          <Link2 className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => openEditEditor(item)}
                          aria-label={`Edit ${item.name}`}
                          className="flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-xl border border-[rgba(255,255,255,0.16)] bg-[#000000] text-[#9CA3AF] hover:text-[#FFFFFF]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => requestDelete(item)}
                          aria-label={`Delete ${item.name}`}
                          className="flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-xl border border-[rgba(255,255,255,0.16)] bg-[#000000] text-[#9CA3AF] hover:border-red-500/40 hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {section === 'placement' && (
          <div className="pt-5">
            <AdminPlacementView items={items} onRefresh={loadAll} />
          </div>
        )}

        {section === 'editor' && (
          <AdminEditorView
            editingItem={editingItem}
            allItems={items}
            onBack={() => {
              setEditingItem(null);
              setSection('items');
            }}
            onSave={handleSave}
          />
        )}

        {section === 'settings' && (
          <div className="pt-5">
            <AdminSettingsView />
          </div>
        )}
      </main>

      {/* Fixed Bottom Admin Navigation Dock */}
      <nav
        aria-label="Admin navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/12 bg-[#08080C]/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto grid h-16 max-w-2xl grid-cols-4 items-center px-1 sm:px-4">
          {navItems.map(({ key, label, icon: Icon }) => {
            const active = section === key || (section === 'editor' && key === 'items');
            return (
              <button
                key={key}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  setSection(key);
                  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
                }}
                className={`flex h-full min-w-0 flex-col items-center justify-center gap-1 px-1 transition-colors focus-visible:outline-2 focus-visible:outline-[#1D5BFF] ${
                  active ? 'text-[#60A5FA]' : 'text-[#9CA3AF] hover:text-white'
                }`}
              >
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                    active ? 'bg-[#1D5BFF] text-white' : ''
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                </span>
                <span className="max-w-full truncate text-[10px] font-semibold leading-none whitespace-nowrap sm:text-[11px]">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
