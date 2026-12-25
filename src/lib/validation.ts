import type {
  AppCategory,
  AppItem,
  AppStatus,
  CoverObjectPosition,
  SocialPlatform,
  StoreSettings,
} from '../types/app';

export const APP_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const RELEASE_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

export function sanitizeHexColor(raw?: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  if (HEX_COLOR_PATTERN.test(withHash)) return withHash.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(withHash)) {
    return `#${withHash[1]}${withHash[1]}${withHash[2]}${withHash[2]}${withHash[3]}${withHash[3]}`.toUpperCase();
  }
  return undefined;
}

export const FIELD_LIMITS = {
  idMax: 128,
  nameMax: 120,
  urlMax: 2048,
  descriptionMax: 4000,
  versionMax: 40,
  userCountMax: 24,
  tagsMaxCount: 12,
  tagMaxLength: 40,
  screenshotsMaxCount: 10,
  footerTextMax: 160,
  orderMax: 10000,
} as const;

const VALID_CATEGORIES = new Set<AppCategory>(['app', 'game']);
const VALID_STATUSES = new Set<AppStatus>(['live', 'upcoming', 'hidden']);
const VALID_SOCIAL_PLATFORMS = new Set<SocialPlatform>(['none', 'discord', 'x', 'instagram']);
export const COVER_OBJECT_POSITION_OPTIONS: Array<{
  value: CoverObjectPosition;
  label: string;
  shortLabel: string;
  className: string;
}> = [
  { value: 'left top', label: 'Top Left', shortLabel: 'TL', className: 'object-left-top' },
  { value: 'top', label: 'Top', shortLabel: 'T', className: 'object-top' },
  { value: 'right top', label: 'Top Right', shortLabel: 'TR', className: 'object-right-top' },
  { value: 'left', label: 'Left', shortLabel: 'L', className: 'object-left' },
  { value: 'center', label: 'Center', shortLabel: 'C', className: 'object-center' },
  { value: 'right', label: 'Right', shortLabel: 'R', className: 'object-right' },
  { value: 'left bottom', label: 'Bottom Left', shortLabel: 'BL', className: 'object-left-bottom' },
  { value: 'bottom', label: 'Bottom', shortLabel: 'B', className: 'object-bottom' },
  { value: 'right bottom', label: 'Bottom Right', shortLabel: 'BR', className: 'object-right-bottom' },
];
const VALID_OBJECT_POSITIONS = new Set<CoverObjectPosition>(
  COVER_OBJECT_POSITION_OPTIONS.map((opt) => opt.value),
);
const OBJECT_POSITION_CLASS_MAP: Record<CoverObjectPosition, string> = {
  'left top': 'object-left-top',
  top: 'object-top',
  'right top': 'object-right-top',
  left: 'object-left',
  center: 'object-center',
  right: 'object-right',
  'left bottom': 'object-left-bottom',
  bottom: 'object-bottom',
  'right bottom': 'object-right-bottom',
};

export function getObjectPositionClass(
  pos?: CoverObjectPosition,
  fallback: CoverObjectPosition = 'center',
): string {
  if (pos && VALID_OBJECT_POSITIONS.has(pos)) {
    return OBJECT_POSITION_CLASS_MAP[pos];
  }
  return OBJECT_POSITION_CLASS_MAP[fallback];
}

export function resolveItemArtwork(
  item: AppItem,
  slot: 'hero' | 'poster' | 'card' | 'detail',
): { url: string | undefined; objectPositionClass: string } {
  const hero = sanitizeHttpUrl(item.heroUrl);
  const poster = sanitizeHttpUrl(item.posterUrl);
  const card = sanitizeHttpUrl(item.cardUrl);
  const icon = sanitizeHttpUrl(item.iconUrl);

  if (item.autoCropFromCover) {
    const coverUrl = hero || poster || card;
    const url =
      slot === 'poster' || slot === 'card'
        ? coverUrl || icon
        : coverUrl;
    return {
      url,
      objectPositionClass: getObjectPositionClass(item.objectPosition, 'center'),
    };
  }

  if (slot === 'hero') {
    return {
      url: hero || poster || card,
      objectPositionClass: getObjectPositionClass(item.objectPosition, 'top'),
    };
  }
  if (slot === 'poster') {
    return {
      url: poster || hero || card || icon,
      objectPositionClass: getObjectPositionClass(item.objectPosition, 'top'),
    };
  }
  if (slot === 'card') {
    return {
      url: card || poster || hero || icon,
      objectPositionClass: getObjectPositionClass(item.objectPosition, 'center'),
    };
  }
  return {
    url: card || hero || poster,
    objectPositionClass: getObjectPositionClass(item.objectPosition, 'center'),
  };
}

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  socialPlatform: 'none',
  socialUrl: '',
  footerText: 'Personal apps & games crafted by OkEight.',
};

/**
 * Converts a GitHub blob URL into a direct raw.githubusercontent.com URL.
 */
export function normalizeGitHubBlobUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname === 'github.com' || parsed.hostname === 'www.github.com') {
      const segments = parsed.pathname.split('/').filter(Boolean);
      if (segments.length >= 5 && segments[2] === 'blob') {
        const owner = segments[0];
        const repo = segments[1];
        const branchAndPath = segments.slice(3).join('/');
        return `https://raw.githubusercontent.com/${owner}/${repo}/${branchAndPath}`;
      }
    }
    return trimmed;
  } catch {
    return trimmed;
  }
}

/**
 * Accepts strictly http: and https: URLs after normalizing GitHub blob URLs.
 */
export function sanitizeHttpUrl(rawUrl?: unknown): string | undefined {
  if (typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > FIELD_LIMITS.urlMax) return undefined;

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:')
  ) {
    return undefined;
  }

  const normalized = normalizeGitHubBlobUrl(trimmed);
  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return undefined;
    }
    const finalHref = parsed.toString();
    return finalHref.length <= FIELD_LIMITS.urlMax ? finalHref : undefined;
  } catch {
    return undefined;
  }
}

export function validateStoreSettings(raw: unknown): StoreSettings {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return DEFAULT_STORE_SETTINGS;
  }

  const record = raw as Record<string, unknown>;
  const rawPlatform = record.socialPlatform;
  const socialPlatform: SocialPlatform =
    typeof rawPlatform === 'string' && VALID_SOCIAL_PLATFORMS.has(rawPlatform as SocialPlatform)
      ? (rawPlatform as SocialPlatform)
      : 'none';

  const sanitizedUrl = sanitizeHttpUrl(record.socialUrl) ?? '';
  const rawFooter =
    typeof record.footerText === 'string'
      ? record.footerText
      : typeof record.footerTagline === 'string'
        ? record.footerTagline
        : DEFAULT_STORE_SETTINGS.footerText ?? '';
  const footerText = rawFooter.trim().slice(0, FIELD_LIMITS.footerTextMax);

  const updatedAt =
    typeof record.updatedAt === 'number' && Number.isFinite(record.updatedAt) && record.updatedAt >= 0
      ? Math.floor(record.updatedAt)
      : undefined;

  return {
    socialPlatform,
    socialUrl: sanitizedUrl,
    footerText,
    ...(updatedAt !== undefined ? { updatedAt } : {}),
  };
}

export function slugifyAppId(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-_]+|[-_]+$/g, '')
    .slice(0, FIELD_LIMITS.idMax);
}

export function getMonogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'O8';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function parseOptionalOrder(value: unknown): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  const clamped = Math.max(0, Math.min(FIELD_LIMITS.orderMax, Math.floor(value)));
  return clamped;
}

/**
 * Validates and normalizes a single raw Firestore document into an AppItem.
 * Skips only that item if id, name, or category is missing/invalid.
 */
export function validateAppItem(raw: unknown): AppItem | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    if (import.meta.env.DEV) {
      console.warn('[OkEight] Skipped non-object catalog item:', raw);
    }
    return null;
  }

  const record = raw as Record<string, unknown>;
  const rawId = typeof record.id === 'string' ? record.id.trim() : '';
  const rawName = typeof record.name === 'string' ? record.name.trim() : '';
  const rawCategory = record.category;

  if (
    !rawId ||
    rawId.length > FIELD_LIMITS.idMax ||
    !APP_ID_PATTERN.test(rawId) ||
    !rawName ||
    rawName.length > FIELD_LIMITS.nameMax ||
    typeof rawCategory !== 'string' ||
    !VALID_CATEGORIES.has(rawCategory as AppCategory)
  ) {
    if (import.meta.env.DEV) {
      console.warn('[OkEight] Skipped invalid catalog item:', {
        id: rawId || '(missing)',
        name: rawName || '(missing)',
        category: rawCategory,
      });
    }
    return null;
  }

  const rawStatus = record.status;
  const status: AppStatus =
    typeof rawStatus === 'string' && VALID_STATUSES.has(rawStatus as AppStatus)
      ? (rawStatus as AppStatus)
      : 'upcoming';

  const iconUrl = sanitizeHttpUrl(record.iconUrl) ?? '';
  // Fallback gracefully if an older document still holds bannerUrl
  const legacyBanner = sanitizeHttpUrl(record.bannerUrl);
  const heroUrl = sanitizeHttpUrl(record.heroUrl) ?? legacyBanner;
  const posterUrl = sanitizeHttpUrl(record.posterUrl) ?? legacyBanner;
  const cardUrl = sanitizeHttpUrl(record.cardUrl) ?? legacyBanner;
  const websiteUrl = sanitizeHttpUrl(record.websiteUrl);
  const githubUrl = sanitizeHttpUrl(record.githubUrl);

  const screenshots = Array.isArray(record.screenshots)
    ? record.screenshots
        .map((entry) => sanitizeHttpUrl(entry))
        .filter((url): url is string => Boolean(url))
        .slice(0, FIELD_LIMITS.screenshotsMaxCount)
    : undefined;

  const description =
    typeof record.description === 'string'
      ? record.description.trim().slice(0, FIELD_LIMITS.descriptionMax)
      : '';

  const releaseDateRaw =
    typeof record.releaseDate === 'string' ? record.releaseDate.trim() : '';
  const releaseDate =
    releaseDateRaw && RELEASE_DATE_PATTERN.test(releaseDateRaw)
      ? releaseDateRaw
      : undefined;

  const versionRaw =
    typeof record.version === 'string' ? record.version.trim() : '';
  const version = versionRaw ? versionRaw.slice(0, FIELD_LIMITS.versionMax) : undefined;

  const userCountRaw =
    typeof record.userCountText === 'string' ? record.userCountText.trim() : '';
  const userCountText = userCountRaw
    ? userCountRaw.slice(0, FIELD_LIMITS.userCountMax)
    : undefined;

  const tags = Array.isArray(record.tags)
    ? record.tags
        .filter((t): t is string => typeof t === 'string')
        .map((t) => t.trim().slice(0, FIELD_LIMITS.tagMaxLength))
        .filter(Boolean)
        .slice(0, FIELD_LIMITS.tagsMaxCount)
    : [];

  const heroTagRaw = typeof record.heroTag === 'string' ? record.heroTag.trim() : '';
  const heroTag = heroTagRaw ? heroTagRaw.slice(0, FIELD_LIMITS.tagMaxLength) : undefined;

  const featuredTags = Array.isArray(record.featuredTags)
    ? record.featuredTags
        .filter((t): t is string => typeof t === 'string')
        .map((t) => t.trim().slice(0, FIELD_LIMITS.tagMaxLength))
        .filter(Boolean)
        .slice(0, 3)
    : undefined;

  const exploreTagRaw = typeof record.exploreTag === 'string' ? record.exploreTag.trim() : '';
  const exploreTag = exploreTagRaw ? exploreTagRaw.slice(0, FIELD_LIMITS.tagMaxLength) : undefined;

  const autoCropFromCover = Boolean(record.autoCropFromCover);
  const rawObjectPos = record.objectPosition;
  const objectPosition: CoverObjectPosition | undefined =
    typeof rawObjectPos === 'string' && VALID_OBJECT_POSITIONS.has(rawObjectPos as CoverObjectPosition)
      ? (rawObjectPos as CoverObjectPosition)
      : undefined;
  const lipColor = sanitizeHexColor(record.lipColor);

  const inHero = Boolean(record.inHero);
  const isFeatured = Boolean(record.isFeatured);
  const heroOrder = parseOptionalOrder(record.heroOrder);
  const featuredOrder = parseOptionalOrder(record.featuredOrder);

  const createdAt =
    typeof record.createdAt === 'number' && Number.isFinite(record.createdAt) && record.createdAt >= 0
      ? Math.floor(record.createdAt)
      : undefined;

  const updatedAt =
    typeof record.updatedAt === 'number' && Number.isFinite(record.updatedAt) && record.updatedAt >= 0
      ? Math.floor(record.updatedAt)
      : undefined;

  return {
    id: rawId,
    name: rawName,
    category: rawCategory as AppCategory,
    status,
    description,
    ...(version ? { version } : {}),
    ...(releaseDate ? { releaseDate } : {}),
    tags,
    ...(heroTag ? { heroTag } : {}),
    ...(featuredTags && featuredTags.length > 0 ? { featuredTags } : {}),
    ...(exploreTag ? { exploreTag } : {}),
    ...(websiteUrl ? { websiteUrl } : {}),
    ...(githubUrl ? { githubUrl } : {}),
    ...(userCountText ? { userCountText } : {}),
    iconUrl,
    ...(heroUrl ? { heroUrl } : {}),
    ...(posterUrl ? { posterUrl } : {}),
    ...(cardUrl ? { cardUrl } : {}),
    ...(screenshots && screenshots.length > 0 ? { screenshots } : {}),
    ...(autoCropFromCover ? { autoCropFromCover } : {}),
    ...(objectPosition ? { objectPosition } : {}),
    ...(lipColor ? { lipColor } : {}),
    inHero,
    ...(heroOrder !== undefined ? { heroOrder } : {}),
    isFeatured,
    ...(featuredOrder !== undefined ? { featuredOrder } : {}),
    ...(createdAt !== undefined ? { createdAt } : {}),
    ...(updatedAt !== undefined ? { updatedAt } : {}),
  };
}

export interface CatalogParseResult {
  items: AppItem[];
  skippedCount: number;
  formatError: string | null;
}

export function parseAndValidateCatalog(
  payload: unknown,
  options?: { includeHidden?: boolean },
): CatalogParseResult {
  if (!Array.isArray(payload)) {
    return {
      items: [],
      skippedCount: 0,
      formatError: 'Format mismatch',
    };
  }

  const items: AppItem[] = [];
  let skippedCount = 0;

  for (const entry of payload) {
    const validated = validateAppItem(entry);
    if (!validated) {
      skippedCount += 1;
      continue;
    }
    if (!options?.includeHidden && validated.status === 'hidden') {
      continue;
    }
    items.push(validated);
  }

  items.sort((a, b) => {
    const timeA = a.updatedAt ?? a.createdAt ?? 0;
    const timeB = b.updatedAt ?? b.createdAt ?? 0;
    if (timeB !== timeA) return timeB - timeA;
    return a.name.localeCompare(b.name);
  });

  return { items, skippedCount, formatError: null };
}

export function validateAppFormInput(input: {
  id: string;
  name: string;
  category: AppCategory;
  status: AppStatus;
  description: string;
  version: string;
  releaseDate: string;
  tagsText: string;
  heroTag?: string;
  featuredTags?: string[];
  exploreTag?: string;
  websiteUrl: string;
  githubUrl: string;
  userCountText: string;
  iconUrl: string;
  heroUrl: string;
  posterUrl: string;
  cardUrl: string;
  screenshots?: string[];
  autoCropFromCover: boolean;
  objectPosition: CoverObjectPosition;
  lipColor?: string;
  inHero: boolean;
  heroOrder?: number;
  isFeatured: boolean;
  featuredOrder?: number;
}): {
  errors: Record<string, string>;
  sanitized: Omit<AppItem, 'createdAt' | 'updatedAt'> | null;
} {
  const errors: Record<string, string> = {};

  const id = slugifyAppId(input.id);
  if (!id || !APP_ID_PATTERN.test(id)) {
    errors.id = 'Use letters, numbers, hyphens, or underscores only.';
  }

  const name = input.name.trim();
  if (!name) {
    errors.name = 'Name is required.';
  } else if (name.length > FIELD_LIMITS.nameMax) {
    errors.name = `Name must be ${FIELD_LIMITS.nameMax} characters or fewer.`;
  }

  const description = input.description.trim();
  if (description.length > FIELD_LIMITS.descriptionMax) {
    errors.description = `Description must be ${FIELD_LIMITS.descriptionMax} characters or fewer.`;
  }

  const checkUrlField = (raw: string, key: string, label: string): string | undefined => {
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    const cleaned = sanitizeHttpUrl(trimmed);
    if (!cleaned) {
      errors[key] = `${label} must be a valid http:// or https:// link.`;
      return undefined;
    }
    return cleaned;
  };

  const iconUrl = checkUrlField(input.iconUrl, 'iconUrl', 'Icon link') ?? '';
  if (!iconUrl && !errors.iconUrl) {
    errors.iconUrl = 'Icon link is required.';
  }
  const heroUrl = checkUrlField(
    input.heroUrl,
    'heroUrl',
    input.autoCropFromCover ? 'Cover image link' : 'Hero image link',
  );
  if (!heroUrl && !errors.heroUrl) {
    errors.heroUrl = input.autoCropFromCover
      ? 'Cover image link is required.'
      : 'Hero image link is required.';
  }
  const posterUrl = input.autoCropFromCover
    ? undefined
    : checkUrlField(input.posterUrl, 'posterUrl', 'Poster image link');
  const cardUrl = input.autoCropFromCover
    ? undefined
    : checkUrlField(input.cardUrl, 'cardUrl', 'Card image link');
  const websiteUrl = checkUrlField(input.websiteUrl, 'websiteUrl', 'Website link');
  const githubUrl = checkUrlField(input.githubUrl, 'githubUrl', 'GitHub link');

  const screenshots: string[] = [];
  if (Array.isArray(input.screenshots)) {
    const trimmedList = input.screenshots.map((s) => s.trim()).filter(Boolean);
    if (trimmedList.length > FIELD_LIMITS.screenshotsMaxCount) {
      errors.screenshots = `Max ${FIELD_LIMITS.screenshotsMaxCount} screenshots.`;
    } else {
      for (const rawShot of trimmedList) {
        const cleaned = sanitizeHttpUrl(rawShot);
        if (!cleaned) {
          errors.screenshots = 'Each screenshot must be a valid http:// or https:// link.';
          break;
        }
        screenshots.push(cleaned);
      }
    }
  }

  const releaseDate = input.releaseDate.trim();
  if (releaseDate && !RELEASE_DATE_PATTERN.test(releaseDate)) {
    errors.releaseDate = 'Use YYYY-MM-DD format.';
  }

  const version = input.version.trim();
  if (version.length > FIELD_LIMITS.versionMax) {
    errors.version = `Version must be ${FIELD_LIMITS.versionMax} characters or fewer.`;
  }

  const userCountText = input.userCountText.trim();
  if (userCountText.length > FIELD_LIMITS.userCountMax) {
    errors.userCountText = `User count label must be ${FIELD_LIMITS.userCountMax} characters or fewer.`;
  }

  const rawTags = input.tagsText
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  if (rawTags.length > FIELD_LIMITS.tagsMaxCount) {
    errors.tags = `Maximum ${FIELD_LIMITS.tagsMaxCount} tags allowed.`;
  } else if (rawTags.some((t) => t.length > FIELD_LIMITS.tagMaxLength)) {
    errors.tags = `Each tag must be ${FIELD_LIMITS.tagMaxLength} characters or fewer.`;
  }

  if (Object.keys(errors).length > 0) {
    return { errors, sanitized: null };
  }

  const safeObjectPosition: CoverObjectPosition = VALID_OBJECT_POSITIONS.has(input.objectPosition)
    ? input.objectPosition
    : 'center';

  const rawLipColor = (input.lipColor ?? '').trim();
  const lipColorClean = rawLipColor ? sanitizeHexColor(rawLipColor) : undefined;
  if (rawLipColor && !lipColorClean) {
    errors.lipColor = 'Use a valid 6-digit hex color (e.g. #1D5BFF).';
    return { errors, sanitized: null };
  }

  const heroTagClean = (input.heroTag ?? '').trim().slice(0, FIELD_LIMITS.tagMaxLength);
  const featuredTagsClean = (input.featuredTags ?? [])
    .map((t) => t.trim().slice(0, FIELD_LIMITS.tagMaxLength))
    .filter(Boolean)
    .slice(0, 3);
  const exploreTagClean = (input.exploreTag ?? '').trim().slice(0, FIELD_LIMITS.tagMaxLength);

  const sanitized: Omit<AppItem, 'createdAt' | 'updatedAt'> = {
    id,
    name,
    category: input.category,
    status: input.status,
    description,
    ...(version ? { version } : {}),
    ...(releaseDate ? { releaseDate } : {}),
    tags: rawTags.slice(0, FIELD_LIMITS.tagsMaxCount),
    ...(heroTagClean ? { heroTag: heroTagClean } : {}),
    ...(featuredTagsClean.length > 0 ? { featuredTags: featuredTagsClean } : {}),
    ...(exploreTagClean ? { exploreTag: exploreTagClean } : {}),
    ...(websiteUrl ? { websiteUrl } : {}),
    ...(githubUrl ? { githubUrl } : {}),
    ...(userCountText ? { userCountText } : {}),
    iconUrl,
    ...(heroUrl ? { heroUrl } : {}),
    ...(posterUrl ? { posterUrl } : {}),
    ...(cardUrl ? { cardUrl } : {}),
    ...(screenshots.length > 0 ? { screenshots } : {}),
    autoCropFromCover: Boolean(input.autoCropFromCover),
    ...(input.autoCropFromCover ? { objectPosition: safeObjectPosition } : {}),
    ...(lipColorClean ? { lipColor: lipColorClean } : {}),
    inHero: input.inHero,
    ...(input.inHero && input.heroOrder !== undefined ? { heroOrder: Math.max(0, Math.floor(input.heroOrder)) } : {}),
    isFeatured: input.isFeatured,
    ...(input.isFeatured && input.featuredOrder !== undefined
      ? { featuredOrder: Math.max(0, Math.floor(input.featuredOrder)) }
      : {}),
  };

  return { errors: {}, sanitized };
}

/**
 * Checks if an item should render an active OPEN button.
 * Never renders active OPEN if status === 'upcoming' or websiteUrl is missing/invalid.
 */
export function canOpenItemWebsite(item: AppItem): string | null {
  if (item.status !== 'live') return null;
  return sanitizeHttpUrl(item.websiteUrl) ?? null;
}

export function sortHeroItems(items: AppItem[]): AppItem[] {
  return items
    .filter((i) => i.inHero && i.status !== 'hidden')
    .sort((a, b) => (a.heroOrder ?? 9999) - (b.heroOrder ?? 9999) || (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
}

export function sortFeaturedItems(items: AppItem[]): AppItem[] {
  return items
    .filter((i) => i.isFeatured && i.status !== 'hidden')
    .sort(
      (a, b) =>
        (a.featuredOrder ?? 9999) - (b.featuredOrder ?? 9999) ||
        (b.updatedAt ?? 0) - (a.updatedAt ?? 0),
    );
}

export function getHeroDisplayTag(item: AppItem): string {
  return (item.heroTag?.trim() || item.tags[0] || item.category).toUpperCase();
}

export function getFeaturedDisplayTags(item: AppItem): string[] {
  const source =
    item.featuredTags && item.featuredTags.length > 0 ? item.featuredTags : item.tags;

  const seenStems = new Set<string>();
  const result: string[] = [];

  for (const rawTag of source) {
    const words = rawTag
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    for (const word of words) {
      const normalized = word.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!normalized) continue;
      // Basic singular/plural stem match so "tool" and "Tools" never repeat together
      const stem = normalized.length > 3 && normalized.endsWith('s')
        ? normalized.slice(0, -1)
        : normalized;
      if (seenStems.has(stem)) continue;
      seenStems.add(stem);
      result.push(word);
      if (result.length >= 3) return result;
    }
  }

  return result;
}

export function getExploreDisplayTag(item: AppItem): string {
  return item.exploreTag?.trim() || item.tags[0] || (item.category === 'game' ? 'Game' : 'App');
}
