import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ImageOff,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEFAULT_LIP_COLOR,
  extractLipColorFromCover,
  hexToRgba,
  normalizeHexInput,
} from '../../lib/colorExtract';
import { formatFirestoreErrorMessage } from '../../lib/firebase';
import {
  getSlotTargetLabel,
  inspectImageUrl,
  type ImageCheckResult,
  type ImageSlotType,
} from '../../lib/imageGuard';
import {
  APP_ID_PATTERN,
  COVER_OBJECT_POSITION_OPTIONS,
  FIELD_LIMITS,
  getHeroDisplayTag,
  getMonogram,
  normalizeGitHubBlobUrl,
  resolveItemArtwork,
  sanitizeHexColor,
  sanitizeHttpUrl,
  slugifyAppId,
  validateAppFormInput,
} from '../../lib/validation';
import {
  FEATURED_MAX_ITEMS,
  HERO_MAX_ITEMS,
  SCREENSHOTS_MAX_ITEMS,
  type AppCategory,
  type AppItem,
  type AppItemInput,
  type AppStatus,
  type CoverObjectPosition,
} from '../../types/app';
import { AppRow } from '../AppRow';
import { ExploreLandscapeCard } from '../cards/ExploreLandscapeCard';
import { FeaturedPosterCard } from '../cards/FeaturedPosterCard';
import { HeroCategoryStar } from '../icons/StarIcons';
import { CustomDatePicker } from '../ui/CustomDatePicker';
import { SegmentedPills } from '../ui/SegmentedPills';
import { ToggleSwitch } from '../ui/ToggleSwitch';
import { useToast } from '../ui/ToastProvider';

type EditorTab = 'basics' | 'tags' | 'media' | 'links' | 'preview';

const EDITOR_TABS: Array<{ key: EditorTab; label: string }> = [
  { key: 'basics', label: 'Basics' },
  { key: 'tags', label: 'Tags' },
  { key: 'media', label: 'Media' },
  { key: 'links', label: 'Links & Home' },
  { key: 'preview', label: 'Preview' },
];

interface AdminEditorViewProps {
  editingItem: AppItem | null;
  allItems: AppItem[];
  onBack: () => void;
  onSave: (item: AppItemInput, isEdit: boolean) => Promise<void>;
}

const EMPTY_CHECK = (slot: ImageSlotType): ImageCheckResult => ({
  status: 'idle',
  rawUrl: '',
  normalizedUrl: '',
  wasConvertedFromBlob: false,
  targetLabel: getSlotTargetLabel(slot),
});

function useImageInspector(rawUrl: string, slot: ImageSlotType, enabled = true) {
  const [check, setCheck] = useState<ImageCheckResult>(() => EMPTY_CHECK(slot));
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    const trimmed = rawUrl.trim();
    if (!enabled || !trimmed) {
      setCheck(EMPTY_CHECK(slot));
      setChecking(false);
      return;
    }

    let cancelled = false;
    setChecking(true);
    const timer = window.setTimeout(() => {
      void inspectImageUrl(trimmed, slot).then((result) => {
        if (cancelled) return;
        setCheck(result);
        setChecking(false);
      });
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [rawUrl, slot, enabled]);

  return { check, checking };
}

export const AdminEditorView: React.FC<AdminEditorViewProps> = ({
  editingItem,
  allItems,
  onBack,
  onSave,
}) => {
  const { showToast } = useToast();
  const isEdit = Boolean(editingItem);

  const [activeTab, setActiveTab] = useState<EditorTab>('basics');

  const [id, setId] = useState(editingItem?.id ?? '');
  const [idTouched, setIdTouched] = useState(Boolean(editingItem));
  const [name, setName] = useState(editingItem?.name ?? '');
  const [category, setCategory] = useState<AppCategory>(editingItem?.category ?? 'app');
  const [status, setStatus] = useState<AppStatus>(editingItem?.status ?? 'upcoming');
  const [description, setDescription] = useState(editingItem?.description ?? '');
  const [version, setVersion] = useState(editingItem?.version ?? '');
  const [releaseDate, setReleaseDate] = useState(editingItem?.releaseDate ?? '');

  // Tags & slot pills
  const [tags, setTags] = useState<string[]>(editingItem?.tags ?? []);
  const [tagDraft, setTagDraft] = useState('');
  const [heroTag, setHeroTag] = useState<string>(editingItem?.heroTag ?? '');
  const [featuredTags, setFeaturedTags] = useState<string[]>(
    editingItem?.featuredTags?.slice(0, 3) ?? [],
  );
  const [exploreTag, setExploreTag] = useState<string>(editingItem?.exploreTag ?? '');

  // Links & placement
  const [userCountText, setUserCountText] = useState(editingItem?.userCountText ?? '');
  const [websiteUrl, setWebsiteUrl] = useState(editingItem?.websiteUrl ?? '');
  const [githubUrl, setGithubUrl] = useState(editingItem?.githubUrl ?? '');
  const [inHero, setInHero] = useState(Boolean(editingItem?.inHero));
  const [isFeatured, setIsFeatured] = useState(Boolean(editingItem?.isFeatured));

  // Media
  const [iconUrl, setIconUrl] = useState(editingItem?.iconUrl ?? '');
  const [heroUrl, setHeroUrl] = useState(editingItem?.heroUrl ?? '');
  const [posterUrl, setPosterUrl] = useState(editingItem?.posterUrl ?? '');
  const [cardUrl, setCardUrl] = useState(editingItem?.cardUrl ?? '');
  const [autoCropFromCover, setAutoCropFromCover] = useState(
    Boolean(editingItem?.autoCropFromCover),
  );
  const [objectPosition, setObjectPosition] = useState<CoverObjectPosition>(
    editingItem?.objectPosition ?? 'center',
  );
  const initialLipColor =
    sanitizeHexColor(editingItem?.lipColor) ?? DEFAULT_LIP_COLOR;
  const [lipColor, setLipColor] = useState<string>(initialLipColor);
  const [lipColorDraft, setLipColorDraft] = useState<string>(initialLipColor);
  const [isExtractingLipColor, setIsExtractingLipColor] = useState(false);
  const lipColorManualRef = useRef(false);
  const lipColorSourceUrlRef = useRef<string>(
    editingItem?.lipColor
      ? sanitizeHttpUrl(
          editingItem.autoCropFromCover
            ? editingItem.heroUrl
            : editingItem.cardUrl || editingItem.heroUrl,
        ) ?? ''
      : '',
  );
  const [confirmWarnings, setConfirmWarnings] = useState(false);

  // Screenshots manager
  const [screenshots, setScreenshots] = useState<string[]>(editingItem?.screenshots ?? []);
  const [screenshotDraft, setScreenshotDraft] = useState('');
  const [screenshotChecks, setScreenshotChecks] = useState<Record<string, ImageCheckResult>>({});
  const [failedShots, setFailedShots] = useState<Record<string, boolean>>({});

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);

  const iconGuard = useImageInspector(iconUrl, 'icon', true);
  const heroGuard = useImageInspector(heroUrl, autoCropFromCover ? 'cover' : 'hero', true);
  const posterGuard = useImageInspector(posterUrl, 'poster', !autoCropFromCover);
  const cardGuard = useImageInspector(cardUrl, 'card', !autoCropFromCover);

  // Inspect newly added screenshots in background
  useEffect(() => {
    let cancelled = false;
    for (const url of screenshots) {
      if (screenshotChecks[url]) continue;
      void inspectImageUrl(url, 'screenshot').then((result) => {
        if (cancelled) return;
        setScreenshotChecks((prev) => ({ ...prev, [url]: result }));
      });
    }
    return () => {
      cancelled = true;
    };
  }, [screenshots, screenshotChecks]);

  const otherHeroCount = useMemo(
    () => allItems.filter((i) => i.inHero && i.id !== editingItem?.id).length,
    [allItems, editingItem?.id],
  );
  const otherFeaturedCount = useMemo(
    () => allItems.filter((i) => i.isFeatured && i.id !== editingItem?.id).length,
    [allItems, editingItem?.id],
  );

  const heroAtCap = otherHeroCount >= HERO_MAX_ITEMS;
  const featuredAtCap = otherFeaturedCount >= FEATURED_MAX_ITEMS;

  const resolvedUrl = (guard: { check: ImageCheckResult }, raw: string) =>
    guard.check.normalizedUrl && guard.check.status !== 'error'
      ? guard.check.normalizedUrl
      : raw.trim();

  const previewItem: AppItem = useMemo(
    () => ({
      id: id || 'preview',
      name: name.trim() || 'Untitled item',
      category,
      status,
      description: description.trim() || 'Short summary appears on cards.',
      version: version.trim() || undefined,
      releaseDate: releaseDate || undefined,
      tags,
      heroTag: heroTag || undefined,
      featuredTags: featuredTags.length > 0 ? featuredTags : undefined,
      exploreTag: exploreTag || undefined,
      websiteUrl: websiteUrl.trim() || undefined,
      githubUrl: githubUrl.trim() || undefined,
      userCountText: userCountText.trim() || undefined,
      iconUrl: resolvedUrl(iconGuard, iconUrl),
      heroUrl: resolvedUrl(heroGuard, heroUrl) || undefined,
      posterUrl: autoCropFromCover ? undefined : resolvedUrl(posterGuard, posterUrl) || undefined,
      cardUrl: autoCropFromCover ? undefined : resolvedUrl(cardGuard, cardUrl) || undefined,
      screenshots: screenshots.length > 0 ? screenshots : undefined,
      autoCropFromCover,
      objectPosition: autoCropFromCover ? objectPosition : undefined,
      lipColor,
      inHero,
      isFeatured,
    }),
    [
      id,
      name,
      category,
      status,
      description,
      version,
      releaseDate,
      tags,
      heroTag,
      featuredTags,
      exploreTag,
      websiteUrl,
      githubUrl,
      userCountText,
      iconGuard,
      iconUrl,
      heroGuard,
      heroUrl,
      posterGuard,
      posterUrl,
      cardGuard,
      cardUrl,
      screenshots,
      autoCropFromCover,
      objectPosition,
      lipColor,
      inHero,
      isFeatured,
    ],
  );

  const heroPreview = useMemo(() => resolveItemArtwork(previewItem, 'hero'), [previewItem]);
  const heroPreviewTag = useMemo(() => getHeroDisplayTag(previewItem), [previewItem]);

  const anyChecking =
    iconGuard.checking ||
    heroGuard.checking ||
    (!autoCropFromCover && (posterGuard.checking || cardGuard.checking));
  const anyWarning =
    iconGuard.check.status === 'warning' ||
    heroGuard.check.status === 'warning' ||
    (!autoCropFromCover &&
      (posterGuard.check.status === 'warning' || cardGuard.check.status === 'warning'));
  const anyImageError =
    iconGuard.check.status === 'error' ||
    heroGuard.check.status === 'error' ||
    (!autoCropFromCover &&
      (posterGuard.check.status === 'error' || cardGuard.check.status === 'error'));

  // Strict required-field gating (optional metadata is never required).
  const missingRequirement = useMemo((): { message: string; tab: EditorTab } | null => {
    if (!name.trim()) return { message: 'Enter a name first.', tab: 'basics' };
    const cleanSlug = slugifyAppId(id);
    if (!cleanSlug || !APP_ID_PATTERN.test(cleanSlug)) {
      return { message: 'Enter a valid web link name.', tab: 'basics' };
    }
    if (category !== 'app' && category !== 'game') {
      return { message: 'Select a category.', tab: 'basics' };
    }
    if (status !== 'live' && status !== 'upcoming' && status !== 'hidden') {
      return { message: 'Select a status.', tab: 'basics' };
    }
    if (!sanitizeHttpUrl(resolvedUrl(iconGuard, iconUrl))) {
      return { message: 'Add a valid Icon URL (1:1).', tab: 'media' };
    }
    if (!sanitizeHttpUrl(resolvedUrl(heroGuard, heroUrl))) {
      return {
        message: autoCropFromCover ? 'Add a valid Cover Image URL.' : 'Add a valid Hero Image URL.',
        tab: 'media',
      };
    }
    if (anyImageError) {
      return { message: 'Fix the broken image link.', tab: 'media' };
    }
    return null;
  }, [name, id, category, status, iconGuard, iconUrl, heroGuard, heroUrl, autoCropFromCover, anyImageError]);

  const canSave = !missingRequirement && !isSaving && !anyChecking;

  const tabErrors = useMemo(() => {
    const basics = Boolean(
      errors.name || errors.id || errors.description || errors.version || errors.releaseDate,
    );
    const tagsTab = Boolean(errors.tags);
    const media = Boolean(
      errors.iconUrl ||
        errors.heroUrl ||
        errors.posterUrl ||
        errors.cardUrl ||
        errors.lipColor ||
        errors.screenshots ||
        anyImageError,
    );
    const links = Boolean(errors.websiteUrl || errors.githubUrl || errors.userCountText);
    return { basics, tags: tagsTab, media, links, preview: false };
  }, [errors, anyImageError]);

  const quickPickCoverUrl = useMemo(() => {
    const raw = autoCropFromCover
      ? resolvedUrl(heroGuard, heroUrl)
      : resolvedUrl(cardGuard, cardUrl) || resolvedUrl(heroGuard, heroUrl);
    return sanitizeHttpUrl(raw) ?? '';
  }, [autoCropFromCover, heroGuard, heroUrl, cardGuard, cardUrl]);

  // Bake lipColor strictly inside Admin when cover URL changes (never on the public storefront).
  useEffect(() => {
    if (!quickPickCoverUrl) return;
    if (quickPickCoverUrl === lipColorSourceUrlRef.current) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      setIsExtractingLipColor(true);
      void extractLipColorFromCover(quickPickCoverUrl).then((result) => {
        if (cancelled) return;
        lipColorSourceUrlRef.current = quickPickCoverUrl;
        lipColorManualRef.current = false;
        setLipColor(result.color);
        setLipColorDraft(result.color);
        setErrors((prev) => ({ ...prev, lipColor: '' }));
        setIsExtractingLipColor(false);
      });
    }, 500);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [quickPickCoverUrl]);

  const handleRepickLipColor = async () => {
    if (!quickPickCoverUrl) {
      showToast('Add a cover image URL first.', 'warning');
      return;
    }
    setIsExtractingLipColor(true);
    try {
      const result = await extractLipColorFromCover(quickPickCoverUrl);
      lipColorSourceUrlRef.current = quickPickCoverUrl;
      lipColorManualRef.current = false;
      setLipColor(result.color);
      setLipColorDraft(result.color);
      setErrors((prev) => ({ ...prev, lipColor: '' }));
      if (result.ok) {
        showToast(`Lip color picked (${result.color}).`, 'success');
      } else if (result.reason === 'cors') {
        showToast(`Cover blocks color read. Using ${DEFAULT_LIP_COLOR}.`, 'warning');
      } else if (result.reason === 'monochrome') {
        showToast(`Cover is dark/neutral. Using ${DEFAULT_LIP_COLOR}.`, 'info');
      } else {
        showToast('Add a valid cover image URL.', 'warning');
      }
    } finally {
      setIsExtractingLipColor(false);
    }
  };

  const handleLipColorDraftChange = (raw: string) => {
    setLipColorDraft(raw);
    const normalized = normalizeHexInput(raw);
    if (normalized) {
      lipColorManualRef.current = true;
      setLipColor(normalized);
      setErrors((prev) => ({ ...prev, lipColor: '' }));
    }
  };

  const handleNameChange = (value: string) => {
    setName(value);
    if (!isEdit && !idTouched) {
      setId(slugifyAppId(value));
    }
  };

  const handleAddTags = () => {
    const incoming = tagDraft
      .split(',')
      .map((t) => t.trim().slice(0, FIELD_LIMITS.tagMaxLength))
      .filter(Boolean);
    if (incoming.length === 0) return;

    const merged = [...tags];
    for (const candidate of incoming) {
      if (merged.length >= FIELD_LIMITS.tagsMaxCount) {
        showToast(`Max ${FIELD_LIMITS.tagsMaxCount} tags.`, 'warning');
        break;
      }
      if (!merged.some((existing) => existing.toLowerCase() === candidate.toLowerCase())) {
        merged.push(candidate);
      }
    }
    setTags(merged);
    setTagDraft('');
    setErrors((prev) => ({ ...prev, tags: '' }));
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
    if (heroTag === tagToRemove) setHeroTag('');
    setFeaturedTags((prev) => prev.filter((t) => t !== tagToRemove));
    if (exploreTag === tagToRemove) setExploreTag('');
  };

  const handleToggleFeaturedTag = (tag: string) => {
    setFeaturedTags((prev) => {
      if (prev.includes(tag)) return prev.filter((t) => t !== tag);
      if (prev.length >= 3) {
        showToast('Pick up to 3 Featured tags.', 'warning');
        return prev;
      }
      return [...prev, tag];
    });
  };

  const handleAddScreenshot = () => {
    const trimmed = screenshotDraft.trim();
    if (!trimmed) return;
    if (screenshots.length >= SCREENSHOTS_MAX_ITEMS) {
      showToast(`Max ${SCREENSHOTS_MAX_ITEMS} screenshots.`, 'warning');
      return;
    }
    const normalized = normalizeGitHubBlobUrl(trimmed);
    const safe = sanitizeHttpUrl(normalized);
    if (!safe) {
      setErrors((prev) => ({ ...prev, screenshots: 'Enter a valid https:// image link.' }));
      showToast('Invalid screenshot link.', 'error');
      return;
    }
    if (screenshots.includes(safe)) {
      showToast('Screenshot already added.', 'info');
      setScreenshotDraft('');
      return;
    }
    setScreenshots((prev) => [...prev, safe]);
    setScreenshotDraft('');
    setErrors((prev) => ({ ...prev, screenshots: '' }));
  };

  const handleRemoveScreenshot = (url: string) => {
    setScreenshots((prev) => prev.filter((s) => s !== url));
    setFailedShots((prev) => {
      const next = { ...prev };
      delete next[url];
      return next;
    });
  };

  const handleMoveScreenshot = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= screenshots.length) return;
    setScreenshots((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleToggleAutoCrop = (next: boolean) => {
    setAutoCropFromCover(next);
    setConfirmWarnings(false);
    if (next && !heroUrl.trim()) {
      const fallback = posterUrl.trim() || cardUrl.trim();
      if (fallback) setHeroUrl(fallback);
    }
  };

  const handleToggleHero = (next: boolean) => {
    if (next && heroAtCap) {
      showToast(`Hero is full (${HERO_MAX_ITEMS}/${HERO_MAX_ITEMS}).`, 'warning');
      return;
    }
    setInHero(next);
  };

  const handleToggleFeatured = (next: boolean) => {
    if (next && featuredAtCap) {
      showToast(`Featured is full (${FEATURED_MAX_ITEMS}/${FEATURED_MAX_ITEMS}).`, 'warning');
      return;
    }
    setIsFeatured(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    if (anyChecking) {
      showToast('Checking images, please wait.', 'info');
      return;
    }

    if (missingRequirement) {
      setActiveTab(missingRequirement.tab);
      showToast(missingRequirement.message, 'warning');
      return;
    }

    let effectiveTags = [...tags];
    if (tagDraft.trim()) {
      const draftItems = tagDraft
        .split(',')
        .map((t) => t.trim().slice(0, FIELD_LIMITS.tagMaxLength))
        .filter(Boolean);
      for (const d of draftItems) {
        if (
          effectiveTags.length < FIELD_LIMITS.tagsMaxCount &&
          !effectiveTags.some((t) => t.toLowerCase() === d.toLowerCase())
        ) {
          effectiveTags.push(d);
        }
      }
    }

    let effectiveLipColor = lipColorDraft.trim();
    const parsedLipColor = effectiveLipColor ? sanitizeHexColor(effectiveLipColor) : undefined;
    if (effectiveLipColor && !parsedLipColor) {
      setErrors((prev) => ({
        ...prev,
        lipColor: 'Use a valid 6-digit hex color (e.g. #1D5BFF).',
      }));
      setActiveTab('media');
      showToast('Enter a valid hex lip color.', 'error');
      return;
    }

    let finalLipColor = parsedLipColor ?? DEFAULT_LIP_COLOR;
    if (
      quickPickCoverUrl &&
      !lipColorManualRef.current &&
      lipColorSourceUrlRef.current !== quickPickCoverUrl
    ) {
      const baked = await extractLipColorFromCover(quickPickCoverUrl);
      lipColorSourceUrlRef.current = quickPickCoverUrl;
      finalLipColor = baked.color;
      setLipColor(baked.color);
      setLipColorDraft(baked.color);
    }

    const { errors: validationErrors, sanitized } = validateAppFormInput({
      id,
      name,
      category,
      status,
      description,
      version,
      releaseDate,
      tagsText: effectiveTags.join(', '),
      heroTag,
      featuredTags,
      exploreTag,
      websiteUrl,
      githubUrl,
      userCountText,
      iconUrl: resolvedUrl(iconGuard, iconUrl),
      heroUrl: resolvedUrl(heroGuard, heroUrl),
      posterUrl: autoCropFromCover ? '' : resolvedUrl(posterGuard, posterUrl),
      cardUrl: autoCropFromCover ? '' : resolvedUrl(cardGuard, cardUrl),
      screenshots,
      autoCropFromCover,
      objectPosition,
      lipColor: finalLipColor,
      inHero,
      heroOrder: inHero ? editingItem?.heroOrder ?? otherHeroCount : undefined,
      isFeatured,
      featuredOrder: isFeatured ? editingItem?.featuredOrder ?? otherFeaturedCount : undefined,
    });

    setErrors(validationErrors);
    if (!sanitized) {
      if (
        validationErrors.name ||
        validationErrors.id ||
        validationErrors.description ||
        validationErrors.version ||
        validationErrors.releaseDate
      ) {
        setActiveTab('basics');
      } else if (validationErrors.tags) {
        setActiveTab('tags');
      } else if (
        validationErrors.iconUrl ||
        validationErrors.heroUrl ||
        validationErrors.posterUrl ||
        validationErrors.cardUrl ||
        validationErrors.lipColor ||
        validationErrors.screenshots
      ) {
        setActiveTab('media');
      } else {
        setActiveTab('links');
      }
      showToast('Fix the highlighted fields.', 'error');
      return;
    }

    if (anyWarning && !confirmWarnings) {
      setActiveTab('media');
      showToast('Turn on "Keep anyway" for image warnings.', 'warning');
      return;
    }

    setIsSaving(true);
    try {
      await onSave(sanitized, isEdit);
      showToast(isEdit ? 'Saved.' : 'Added.', 'success');
      onBack();
    } catch (err) {
      showToast(formatFirestoreErrorMessage(err, 'Could not save.'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const renderImageFeedback = (
    guard: { check: ImageCheckResult; checking: boolean },
    fieldError?: string,
  ) => (
    <>
      {fieldError && <p className="text-xs text-red-400">{fieldError}</p>}
      {guard.checking && (
        <p className="flex items-center gap-1.5 text-xs text-[#9CA3AF]">
          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
          Checking...
        </p>
      )}
      {!guard.checking && guard.check.status !== 'idle' && (
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          {guard.check.badgeText && (
            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums whitespace-nowrap ${
                guard.check.status === 'ok'
                  ? 'border-[#34D399]/35 bg-[#34D399]/10 text-[#34D399]'
                  : 'border-amber-400/35 bg-amber-400/10 text-amber-300'
              }`}
            >
              {guard.check.status === 'ok' ? (
                <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
              )}
              {guard.check.badgeText}
            </span>
          )}

          {guard.check.message && (
            <span
              className={`flex min-w-0 items-center gap-1 text-[11px] ${
                guard.check.status === 'error' ? 'text-red-400' : 'text-amber-300/90'
              }`}
            >
              {guard.check.status === 'error' && (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              {guard.check.message}
            </span>
          )}
        </div>
      )}
      {!guard.checking && guard.check.wasConvertedFromBlob && guard.check.normalizedUrl && (
        <p className="truncate text-[11px] text-[#9CA3AF]">
          Raw: {guard.check.normalizedUrl}
        </p>
      )}
    </>
  );

  return (
    <div className="page-enter mx-auto max-w-3xl pt-14">
      {/* Single Fixed Switch Bar directly below the fixed h-14 Admin top header */}
      <div className="fixed inset-x-0 top-[calc(3.5rem+env(safe-area-inset-top))] z-30 border-b border-white/10 bg-black/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-2 px-4 sm:px-6">
          <div
            role="tablist"
            aria-label="Editor sections"
            className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar"
          >
            {EDITOR_TABS.map((tab) => {
              const active = activeTab === tab.key;
              const hasErr = tabErrors[tab.key];
              const hasWarn = tab.key === 'media' && anyWarning && !confirmWarnings && !hasErr;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#1D5BFF] bg-[#1D5BFF] text-white'
                      : 'border-white/14 bg-[#08080C] text-[#9CA3AF] hover:border-white/30 hover:text-white'
                  }`}
                >
                  {tab.label}
                  {hasErr && (
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-red-400"
                      aria-label="Has error"
                    />
                  )}
                  {hasWarn && (
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300"
                      aria-label="Has warning"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="submit"
            form="admin-item-editor-form"
            aria-disabled={!canSave}
            className={`min-h-[36px] shrink-0 rounded-full px-4 text-xs font-bold whitespace-nowrap transition-all ${
              canSave
                ? 'accent-btn'
                : 'cursor-not-allowed border border-white/14 bg-white/10 text-white/45'
            }`}
          >
            {isSaving ? 'Saving...' : isEdit ? 'Save' : 'Add'}
          </button>
        </div>
      </div>

      {/* Compact back/title row scrolling beneath the fixed switch bar */}
      <div className="flex items-center justify-between gap-2 pb-3 pt-3">
        <button
          type="button"
          onClick={onBack}
          disabled={isSaving}
          className="inline-flex min-h-[34px] shrink-0 items-center gap-1 text-xs font-semibold text-[#60A5FA] hover:text-white whitespace-nowrap"
        >
          <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          Back
        </button>
        <h2 className="min-w-0 truncate text-sm font-bold tracking-[-0.02em] text-white sm:text-base">
          {isEdit ? `Edit ${editingItem?.name}` : 'Add Item'}
        </h2>
      </div>

      <form
        id="admin-item-editor-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-5"
        noValidate
      >
        {/* TAB 1: BASICS */}
        {activeTab === 'basics' && (
          <section className="space-y-4 rounded-2xl border border-white/12 bg-[#08080C] p-4 sm:p-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="min-w-0 space-y-1.5">
                <label htmlFor="editor-name" className="block text-xs font-semibold text-[#9CA3AF]">
                  Name *
                </label>
                <input
                  id="editor-name"
                  type="text"
                  maxLength={FIELD_LIMITS.nameMax}
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="min-h-[44px] w-full min-w-0 rounded-xl border border-white/14 bg-black px-3.5 text-sm text-white focus:border-[#1D5BFF] focus:outline-none"
                  placeholder="PixelCore"
                />
                {errors.name && <p className="text-xs text-red-400">{errors.name}</p>}
              </div>

              <div className="min-w-0 space-y-1.5">
                <label
                  htmlFor="editor-web-link"
                  className="block text-xs font-semibold text-[#9CA3AF]"
                >
                  Web Link * {isEdit && '(locked)'}
                </label>
                <input
                  id="editor-web-link"
                  type="text"
                  disabled={isEdit}
                  maxLength={FIELD_LIMITS.idMax}
                  value={id}
                  onChange={(e) => {
                    setIdTouched(true);
                    setId(e.target.value);
                  }}
                  className="min-h-[44px] w-full min-w-0 rounded-xl border border-white/14 bg-black px-3.5 text-sm text-white disabled:opacity-55 focus:border-[#1D5BFF] focus:outline-none"
                  placeholder="pixel-core"
                />
                {errors.id && <p className="text-xs text-red-400">{errors.id}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="min-w-0 space-y-1.5">
                <span className="block text-xs font-semibold text-[#9CA3AF]">Category *</span>
                <SegmentedPills<AppCategory>
                  ariaLabel="Category"
                  fullWidth
                  value={category}
                  onChange={setCategory}
                  options={[
                    { value: 'app', label: 'App' },
                    { value: 'game', label: 'Game' },
                  ]}
                />
              </div>

              <div className="min-w-0 space-y-1.5">
                <span className="block text-xs font-semibold text-[#9CA3AF]">Status *</span>
                <SegmentedPills<AppStatus>
                  ariaLabel="Status"
                  fullWidth
                  value={status}
                  onChange={setStatus}
                  options={[
                    { value: 'live', label: 'Live' },
                    { value: 'upcoming', label: 'Upcoming' },
                    { value: 'hidden', label: 'Hidden' },
                  ]}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="editor-description"
                className="block text-xs font-semibold text-[#9CA3AF]"
              >
                Description
              </label>
              <textarea
                id="editor-description"
                rows={3}
                maxLength={FIELD_LIMITS.descriptionMax}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full min-w-0 rounded-xl border border-white/14 bg-black px-3.5 py-2.5 text-sm text-white focus:border-[#1D5BFF] focus:outline-none"
                placeholder="Short summary for cards."
              />
              {errors.description && <p className="text-xs text-red-400">{errors.description}</p>}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="min-w-0 space-y-1.5">
                <label
                  htmlFor="editor-version"
                  className="block text-xs font-semibold text-[#9CA3AF]"
                >
                  Version
                </label>
                <input
                  id="editor-version"
                  type="text"
                  maxLength={FIELD_LIMITS.versionMax}
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  className="min-h-[44px] w-full min-w-0 rounded-xl border border-white/14 bg-black px-3.5 text-sm text-white focus:border-[#1D5BFF] focus:outline-none"
                  placeholder="v1.0"
                />
                {errors.version && <p className="text-xs text-red-400">{errors.version}</p>}
              </div>

              <div className="min-w-0 space-y-1.5">
                <label
                  htmlFor="editor-release"
                  className="block text-xs font-semibold text-[#9CA3AF]"
                >
                  Date
                </label>
                <CustomDatePicker
                  id="editor-release"
                  value={releaseDate}
                  onChange={setReleaseDate}
                />
                {errors.releaseDate && <p className="text-xs text-red-400">{errors.releaseDate}</p>}
              </div>
            </div>
          </section>
        )}

        {/* TAB 2: TAGS */}
        {activeTab === 'tags' && (
          <section className="space-y-4 overflow-hidden rounded-2xl border border-white/12 bg-[#08080C] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white">Tag Pool</h3>
              <span className="shrink-0 text-xs font-semibold tabular-nums text-[#9CA3AF]">
                {tags.length}/{FIELD_LIMITS.tagsMaxCount}
              </span>
            </div>

            <div className="flex min-w-0 items-center gap-2">
              <input
                id="editor-tags"
                type="text"
                value={tagDraft}
                onChange={(e) => setTagDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTags();
                  }
                }}
                className="min-h-[42px] min-w-0 flex-1 rounded-xl border border-white/14 bg-black px-3.5 text-sm text-white focus:border-[#1D5BFF] focus:outline-none"
                placeholder="Easy, Fast, Free"
              />
              <button
                type="button"
                onClick={handleAddTags}
                className="inline-flex min-h-[42px] shrink-0 items-center gap-1 rounded-xl bg-[#1D5BFF] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#2563EB] whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Add
              </button>
            </div>
            {errors.tags && <p className="text-xs text-red-400">{errors.tags}</p>}

            {tags.length > 0 ? (
              <>
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/16 bg-black px-3 py-1 text-xs font-medium text-white"
                    >
                      <span className="truncate">{tag}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        aria-label={`Remove ${tag}`}
                        className="shrink-0 text-[#9CA3AF] hover:text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>

                <div className="space-y-2 rounded-xl border border-white/10 bg-black p-3.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-white">Hero Tag (1)</span>
                    <span className="truncate text-[11px] text-[#9CA3AF]">
                      {heroTag || `Auto: ${tags[0]}`}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {tags.map((tag) => {
                      const selected = heroTag === tag;
                      return (
                        <button
                          key={`hero-tag-${tag}`}
                          type="button"
                          onClick={() => setHeroTag(selected ? '' : tag)}
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                            selected
                              ? 'border-[#1D5BFF] bg-[#1D5BFF] text-white'
                              : 'border-white/14 bg-[#08080C] text-[#9CA3AF] hover:border-white/35 hover:text-white'
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 rounded-xl border border-white/10 bg-black p-3.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-white">Featured Tags (max 3)</span>
                    <span className="shrink-0 text-[11px] tabular-nums text-[#9CA3AF]">
                      {featuredTags.length}/3
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {tags.map((tag) => {
                      const selected = featuredTags.includes(tag);
                      return (
                        <button
                          key={`feat-tag-${tag}`}
                          type="button"
                          onClick={() => handleToggleFeaturedTag(tag)}
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                            selected
                              ? 'border-[#1D5BFF] bg-[#1D5BFF] text-white'
                              : 'border-white/14 bg-[#08080C] text-[#9CA3AF] hover:border-white/35 hover:text-white'
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 rounded-xl border border-white/10 bg-black p-3.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-white">Explore Tag (1)</span>
                    <span className="truncate text-[11px] text-[#9CA3AF]">
                      {exploreTag || `Auto: ${tags[0]}`}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {tags.map((tag) => {
                      const selected = exploreTag === tag;
                      return (
                        <button
                          key={`explore-tag-${tag}`}
                          type="button"
                          onClick={() => setExploreTag(selected ? '' : tag)}
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                            selected
                              ? 'border-[#1D5BFF] bg-[#1D5BFF] text-white'
                              : 'border-white/14 bg-[#08080C] text-[#9CA3AF] hover:border-white/35 hover:text-white'
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              <p className="rounded-xl border border-white/10 bg-black px-3.5 py-3 text-xs text-[#9CA3AF]">
                Add tags above to pick pills for Hero, Featured, and Explore.
              </p>
            )}
          </section>
        )}

        {/* TAB 3: MEDIA (Icon, Cover/Hero/Poster/Card + Screenshots Manager) */}
        {activeTab === 'media' && (
          <section className="space-y-4 rounded-2xl border border-white/12 bg-[#08080C] p-4 sm:p-5">
            <div className="space-y-1.5 rounded-xl border border-white/10 bg-black p-3.5">
              <label
                htmlFor="editor-icon-url"
                className="block text-xs font-semibold text-[#9CA3AF]"
              >
                Icon * (1:1)
              </label>
              <input
                id="editor-icon-url"
                type="url"
                value={iconUrl}
                onChange={(e) => {
                  setIconUrl(e.target.value);
                  setConfirmWarnings(false);
                }}
                className="min-h-[42px] w-full min-w-0 rounded-xl border border-white/14 bg-[#08080C] px-3 text-xs text-white focus:border-[#1D5BFF] focus:outline-none"
                placeholder="https://raw.githubusercontent.com/.../icon.png"
              />
              {renderImageFeedback(iconGuard, errors.iconUrl)}
            </div>

            <ToggleSwitch
              checked={autoCropFromCover}
              onChange={handleToggleAutoCrop}
              label="Auto-crop from Cover"
              description="One cover image for Hero, Featured & Explore."
            />

            <div className="space-y-1.5 rounded-xl border border-white/10 bg-black p-3.5">
              <label
                htmlFor="editor-hero-url"
                className="block text-xs font-semibold text-[#9CA3AF]"
              >
                {autoCropFromCover ? 'Cover Image *' : 'Hero Image * (3:4–9:16)'}
              </label>
              <input
                id="editor-hero-url"
                type="url"
                value={heroUrl}
                onChange={(e) => {
                  setHeroUrl(e.target.value);
                  setConfirmWarnings(false);
                }}
                className="min-h-[42px] w-full min-w-0 rounded-xl border border-white/14 bg-[#08080C] px-3 text-xs text-white focus:border-[#1D5BFF] focus:outline-none"
                placeholder="https://raw.githubusercontent.com/.../cover.jpg"
              />
              {renderImageFeedback(heroGuard, errors.heroUrl)}
            </div>

            {autoCropFromCover ? (
              <div className="space-y-2.5 rounded-xl border border-white/10 bg-black p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#9CA3AF]">Focal Point</span>
                  <span className="text-[11px] font-medium text-[#60A5FA]">
                    {COVER_OBJECT_POSITION_OPTIONS.find((opt) => opt.value === objectPosition)
                      ?.label ?? 'Center'}
                  </span>
                </div>
                <div
                  role="radiogroup"
                  aria-label="Focal point"
                  className="grid max-w-[240px] grid-cols-3 gap-1.5"
                >
                  {COVER_OBJECT_POSITION_OPTIONS.map((opt) => {
                    const active = objectPosition === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        aria-label={opt.label}
                        title={opt.label}
                        onClick={() => setObjectPosition(opt.value)}
                        className={`flex min-h-[38px] items-center justify-center rounded-lg border text-[11px] font-semibold transition-colors ${
                          active
                            ? 'border-[#1D5BFF] bg-[#1D5BFF] text-white'
                            : 'border-white/14 bg-[#08080C] text-[#9CA3AF] hover:border-[#1D5BFF]/60 hover:text-white'
                        }`}
                      >
                        {opt.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <>
                <div className="space-y-1.5 rounded-xl border border-white/10 bg-black p-3.5">
                  <label
                    htmlFor="editor-poster-url"
                    className="block text-xs font-semibold text-[#9CA3AF]"
                  >
                    Featured Poster (3:4–9:16)
                  </label>
                  <input
                    id="editor-poster-url"
                    type="url"
                    value={posterUrl}
                    onChange={(e) => {
                      setPosterUrl(e.target.value);
                      setConfirmWarnings(false);
                    }}
                    className="min-h-[42px] w-full min-w-0 rounded-xl border border-white/14 bg-[#08080C] px-3 text-xs text-white focus:border-[#1D5BFF] focus:outline-none"
                    placeholder="https://raw.githubusercontent.com/.../poster.jpg"
                  />
                  {renderImageFeedback(posterGuard, errors.posterUrl)}
                </div>

                <div className="space-y-1.5 rounded-xl border border-white/10 bg-black p-3.5">
                  <label
                    htmlFor="editor-card-url"
                    className="block text-xs font-semibold text-[#9CA3AF]"
                  >
                    Explore Card (16:10–2:1)
                  </label>
                  <input
                    id="editor-card-url"
                    type="url"
                    value={cardUrl}
                    onChange={(e) => {
                      setCardUrl(e.target.value);
                      setConfirmWarnings(false);
                    }}
                    className="min-h-[42px] w-full min-w-0 rounded-xl border border-white/14 bg-[#08080C] px-3 text-xs text-white focus:border-[#1D5BFF] focus:outline-none"
                    placeholder="https://raw.githubusercontent.com/.../card.jpg"
                  />
                  {renderImageFeedback(cardGuard, errors.cardUrl)}
                </div>
              </>
            )}

            {/* Quick-Pick Card Lip Color (baked on save / cover change, never on storefront) */}
            <div className="space-y-3 rounded-xl border border-white/10 bg-black p-3.5">
              <div>
                <label
                  htmlFor="editor-lip-color"
                  className="block text-xs font-semibold text-white"
                >
                  Quick-Pick Lip Color
                </label>
                <p className="text-[11px] text-[#9CA3AF]">
                  Saved from cover for the Home icon strip.
                </p>
              </div>

              {/* Row 1: Mini Quick-Pick preview + color swatch trigger */}
              <div className="flex items-center gap-3.5">
                <div className="shrink-0 pb-2">
                  <div
                    className="relative w-14 rounded-[15px] border-t border-x border-white/15 p-[1.5px] pb-[13px]"
                    style={{ backgroundColor: lipColor }}
                    aria-hidden="true"
                  >
                    <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[13px] border-t border-x border-black/10 bg-[#08080C]">
                      {quickPickCoverUrl ? (
                        <img
                          src={quickPickCoverUrl}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div
                          className="flex h-full w-full items-center justify-center text-[10px] font-bold text-white/80"
                          style={{ backgroundColor: hexToRgba(lipColor, 0.25) }}
                        >
                          {getMonogram(name || 'O8')}
                        </div>
                      )}
                    </div>
                    <div className="absolute -bottom-2.5 left-1/2 h-6 w-6 -translate-x-1/2 overflow-hidden rounded-full bg-[#08080C] ring-2 ring-black">
                      {sanitizeHttpUrl(resolvedUrl(iconGuard, iconUrl)) ? (
                        <img
                          src={sanitizeHttpUrl(resolvedUrl(iconGuard, iconUrl))}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div
                          className="flex h-full w-full items-center justify-center text-[8px] font-bold text-white"
                          style={{ backgroundColor: hexToRgba(lipColor, 0.45) }}
                        >
                          {getMonogram(name || 'O8')}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <label
                  className="relative h-11 w-11 shrink-0 cursor-pointer overflow-hidden rounded-xl border border-white/20"
                  style={{ backgroundColor: lipColor }}
                  title="Pick lip color"
                >
                  <input
                    type="color"
                    aria-label="Choose lip color"
                    value={lipColor}
                    onChange={(e) => handleLipColorDraftChange(e.target.value)}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                </label>
              </div>

              {/* Row 2: Full-width hex input + Re-pick button */}
              <div className="flex min-w-0 items-center gap-2.5">
                <input
                  id="editor-lip-color"
                  type="text"
                  maxLength={7}
                  value={lipColorDraft}
                  onChange={(e) => handleLipColorDraftChange(e.target.value)}
                  placeholder="#1D5BFF"
                  className="min-h-[42px] min-w-0 flex-1 rounded-xl border border-white/14 bg-[#08080C] px-3 text-xs font-semibold uppercase tabular-nums tracking-wide text-white focus:border-[#1D5BFF] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={isExtractingLipColor}
                  onClick={() => void handleRepickLipColor()}
                  className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl border border-white/16 bg-[#08080C] px-3.5 text-xs font-semibold text-white transition-colors hover:border-[#1D5BFF] disabled:opacity-50 whitespace-nowrap"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 shrink-0 ${isExtractingLipColor ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  {isExtractingLipColor ? 'Picking...' : 'Re-pick'}
                </button>
              </div>
              {errors.lipColor && <p className="text-xs text-red-400">{errors.lipColor}</p>}
            </div>

            {/* Screenshots Manager (optional, Play Store gallery) */}
            <div className="space-y-3 rounded-xl border border-white/10 bg-black p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <label
                    htmlFor="editor-screenshot-url"
                    className="block text-xs font-semibold text-white"
                  >
                    Screenshots
                  </label>
                  <p className="text-[11px] text-[#9CA3AF]">Optional gallery on Details page.</p>
                </div>
                <span className="shrink-0 text-xs font-semibold tabular-nums text-[#9CA3AF]">
                  {screenshots.length}/{SCREENSHOTS_MAX_ITEMS}
                </span>
              </div>

              <div className="flex min-w-0 items-center gap-2">
                <input
                  id="editor-screenshot-url"
                  type="url"
                  value={screenshotDraft}
                  onChange={(e) => {
                    setScreenshotDraft(e.target.value);
                    setErrors((prev) => ({ ...prev, screenshots: '' }));
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddScreenshot();
                    }
                  }}
                  className="min-h-[40px] min-w-0 flex-1 rounded-xl border border-white/14 bg-[#08080C] px-3 text-xs text-white focus:border-[#1D5BFF] focus:outline-none"
                  placeholder="https://github.com/.../shot.png"
                />
                <button
                  type="button"
                  onClick={handleAddScreenshot}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl bg-[#1D5BFF] px-3 text-xs font-bold text-white hover:bg-[#2563EB] whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Add
                </button>
              </div>
              {errors.screenshots && <p className="text-xs text-red-400">{errors.screenshots}</p>}

              {screenshots.length > 0 && (
                <div className="space-y-2.5 pt-1">
                  {screenshots.map((shotUrl, idx) => {
                    const check = screenshotChecks[shotUrl];
                    const failed = Boolean(failedShots[shotUrl]);
                    return (
                      <div
                        key={`${shotUrl}-${idx}`}
                        className="flex items-center gap-3 rounded-xl border border-white/12 bg-[#08080C] p-2"
                      >
                        <div className="h-16 w-10 shrink-0 overflow-hidden rounded-lg bg-black">
                          {failed ? (
                            <div className="flex h-full w-full items-center justify-center text-[#9CA3AF]">
                              <ImageOff className="h-4 w-4 opacity-60" aria-hidden="true" />
                            </div>
                          ) : (
                            <img
                              src={shotUrl}
                              alt={`Screenshot ${idx + 1}`}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setFailedShots((prev) => ({ ...prev, [shotUrl]: true }))
                              }
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="truncate text-[11px] font-medium text-white/90">
                            {shotUrl}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {!check ? (
                              <span className="inline-flex items-center gap-1 text-[10px] text-[#9CA3AF]">
                                <Loader2 className="h-3 w-3 animate-spin" />
                                Checking...
                              </span>
                            ) : check.badgeText ? (
                              <span
                                className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold tabular-nums whitespace-nowrap ${
                                  check.status === 'ok'
                                    ? 'border-[#34D399]/35 bg-[#34D399]/10 text-[#34D399]'
                                    : 'border-amber-400/35 bg-amber-400/10 text-amber-300'
                                }`}
                              >
                                {check.badgeText}
                              </span>
                            ) : null}
                            {check?.message && (
                              <span
                                className={`text-[10px] ${
                                  check.status === 'error' ? 'text-red-400' : 'text-amber-300/90'
                                }`}
                              >
                                {check.message}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveScreenshot(idx, -1)}
                            aria-label={`Move screenshot ${idx + 1} left`}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/14 bg-black text-[#9CA3AF] hover:text-white disabled:opacity-35"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === screenshots.length - 1}
                            onClick={() => handleMoveScreenshot(idx, 1)}
                            aria-label={`Move screenshot ${idx + 1} right`}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/14 bg-black text-[#9CA3AF] hover:text-white disabled:opacity-35"
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveScreenshot(shotUrl)}
                            aria-label={`Remove screenshot ${idx + 1}`}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/14 bg-black text-[#9CA3AF] hover:border-red-500/40 hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {anyWarning && (
              <ToggleSwitch
                checked={confirmWarnings}
                onChange={setConfirmWarnings}
                label="Keep anyway"
                description="Save even with image ratio warnings."
              />
            )}
          </section>
        )}

        {/* TAB 4: LINKS & HOME */}
        {activeTab === 'links' && (
          <section className="space-y-4 rounded-2xl border border-white/12 bg-[#08080C] p-4 sm:p-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="min-w-0 space-y-1.5">
                <label
                  htmlFor="editor-website"
                  className="block text-xs font-semibold text-[#9CA3AF]"
                >
                  Website URL
                </label>
                <input
                  id="editor-website"
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  className="min-h-[44px] w-full min-w-0 rounded-xl border border-white/14 bg-black px-3.5 text-sm text-white focus:border-[#1D5BFF] focus:outline-none"
                  placeholder="https://example.com"
                />
                {errors.websiteUrl && <p className="text-xs text-red-400">{errors.websiteUrl}</p>}
              </div>

              <div className="min-w-0 space-y-1.5">
                <label
                  htmlFor="editor-github"
                  className="block text-xs font-semibold text-[#9CA3AF]"
                >
                  GitHub URL
                </label>
                <input
                  id="editor-github"
                  type="url"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  className="min-h-[44px] w-full min-w-0 rounded-xl border border-white/14 bg-black px-3.5 text-sm text-white focus:border-[#1D5BFF] focus:outline-none"
                  placeholder="https://github.com/user/repo"
                />
                {errors.githubUrl && <p className="text-xs text-red-400">{errors.githubUrl}</p>}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="editor-user-count"
                className="block text-xs font-semibold text-[#9CA3AF]"
              >
                User Count Label
              </label>
              <input
                id="editor-user-count"
                type="text"
                maxLength={FIELD_LIMITS.userCountMax}
                value={userCountText}
                onChange={(e) => setUserCountText(e.target.value)}
                className="min-h-[44px] w-full min-w-0 rounded-xl border border-white/14 bg-black px-3.5 text-sm text-white focus:border-[#1D5BFF] focus:outline-none"
                placeholder="e.g. 20M or 1.4K"
              />
              {errors.userCountText && (
                <p className="text-xs text-red-400">{errors.userCountText}</p>
              )}
            </div>

            <ToggleSwitch
              checked={inHero}
              onChange={handleToggleHero}
              disabled={!inHero && heroAtCap}
              label={`Show in Hero (${otherHeroCount + (inHero ? 1 : 0)}/${HERO_MAX_ITEMS})`}
              description={!inHero && heroAtCap ? 'Hero is full.' : 'Pin to top banner.'}
            />

            <ToggleSwitch
              checked={isFeatured}
              onChange={handleToggleFeatured}
              disabled={!isFeatured && featuredAtCap}
              label={`Show in Featured (${otherFeaturedCount + (isFeatured ? 1 : 0)}/${FEATURED_MAX_ITEMS})`}
              description={!isFeatured && featuredAtCap ? 'Featured is full.' : 'Pin to Featured row.'}
            />
          </section>
        )}

        {/* TAB 5: PREVIEW */}
        {activeTab === 'preview' && (
          <section className="space-y-5 rounded-2xl border border-white/12 bg-[#08080C] p-4 sm:p-5">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#9CA3AF]">Hero</p>
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-white/12 bg-black">
                {heroPreview.url ? (
                  <img
                    src={heroPreview.url}
                    alt={`${previewItem.name} hero preview`}
                    referrerPolicy="no-referrer"
                    className={`h-full w-full object-cover ${heroPreview.objectPositionClass}`}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-[#9CA3AF]">
                    Add a cover image
                  </div>
                )}
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/55 to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute inset-x-0 bottom-0 space-y-1.5 p-3.5">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display inline-flex items-center rounded-full border border-[#1D5BFF] bg-black/75 px-2.5 py-0.5 text-[10px] leading-none text-white whitespace-nowrap">
                      {heroPreviewTag}
                    </span>
                    <HeroCategoryStar className="h-5 w-5 shrink-0" />
                  </div>
                  <div className="flex min-w-0 items-center gap-2">
                    <p className="truncate text-sm font-bold text-white">{previewItem.name}</p>
                    {previewItem.status === 'upcoming' && (
                      <span className="font-display shrink-0 rounded-full bg-white px-2 py-0.5 text-[9px] leading-none text-black whitespace-nowrap">
                        SOON
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#9CA3AF]">Featured</p>
                <div className="max-w-[220px]">
                  <FeaturedPosterCard item={previewItem} onSelect={() => undefined} fullWidth />
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#9CA3AF]">Explore</p>
                <ExploreLandscapeCard item={previewItem} onSelect={() => undefined} />
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#9CA3AF]">List Row</p>
              <AppRow item={previewItem} onSelect={() => undefined} showSourceIndicators />
            </div>
          </section>
        )}

      </form>
    </div>
  );
};
