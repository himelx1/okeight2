import { normalizeGitHubBlobUrl, sanitizeHttpUrl } from './validation';

export const DEFAULT_LIP_COLOR = '#1D5BFF';

export interface LipColorExtractResult {
  color: string;
  ok: boolean;
  reason?: 'cors' | 'monochrome' | 'invalid';
}

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

interface BucketStats {
  rSum: number;
  gSum: number;
  bSum: number;
  sSum: number;
  lSum: number;
  count: number;
}

function componentToHex(channel: number): string {
  const clamped = Math.max(0, Math.min(255, Math.round(channel)));
  return clamped.toString(16).padStart(2, '0').toUpperCase();
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  return `#${componentToHex(r)}${componentToHex(g)}${componentToHex(b)}`;
}

export function hexToRgb(hex: string): RgbColor | null {
  const normalized = normalizeHexInput(hex);
  if (!normalized) return null;
  const raw = normalized.slice(1);
  return {
    r: Number.parseInt(raw.slice(0, 2), 16),
    g: Number.parseInt(raw.slice(2, 4), 16),
    b: Number.parseInt(raw.slice(4, 6), 16),
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const rgb = hexToRgb(hex) ?? hexToRgb(DEFAULT_LIP_COLOR)!;
  const safeAlpha = Math.max(0, Math.min(1, alpha));
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${safeAlpha})`;
}

export function normalizeHexInput(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  if (/^#[0-9a-fA-F]{6}$/.test(withHash)) {
    return withHash.toUpperCase();
  }
  if (/^#[0-9a-fA-F]{3}$/.test(withHash)) {
    const r = withHash[1];
    const g = withHash[2];
    const b = withHash[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return undefined;
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));
    if (max === rn) {
      h = ((gn - bn) / delta) % 6;
    } else if (max === gn) {
      h = (bn - rn) / delta + 2;
    } else {
      h = (rn - gn) / delta + 4;
    }
    h *= 60;
    if (h < 0) h += 360;
  }

  return { h, s, l };
}

function hslToRgb(h: number, s: number, l: number): RgbColor {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;

  let rn = 0;
  let gn = 0;
  let bn = 0;

  if (h < 60) {
    rn = c;
    gn = x;
  } else if (h < 120) {
    rn = x;
    gn = c;
  } else if (h < 180) {
    gn = c;
    bn = x;
  } else if (h < 240) {
    gn = x;
    bn = c;
  } else if (h < 300) {
    rn = x;
    bn = c;
  } else {
    rn = c;
    bn = x;
  }

  return {
    r: (rn + m) * 255,
    g: (gn + m) * 255,
    b: (bn + m) * 255,
  };
}

function relativeLuminance(r: number, g: number, b: number): number {
  const toLinear = (c: number) => {
    const n = c / 255;
    return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastOnBlack(r: number, g: number, b: number): number {
  return (relativeLuminance(r, g, b) + 0.05) / 0.05;
}

function tuneForDarkStorefront(rgb: RgbColor): string {
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  let { h, s, l } = hsl;

  // Keep vivid enough to read as a deliberate accent lip against #000000.
  s = Math.max(0.55, Math.min(0.96, s * 1.1));
  // Clamp extreme lightness so the lip never washes out white or melts into black.
  l = Math.max(0.42, Math.min(0.64, l));

  let candidate = hslToRgb(h, s, l);
  let safety = 0;
  while (contrastOnBlack(candidate.r, candidate.g, candidate.b) < 3.6 && l < 0.72 && safety < 12) {
    l += 0.025;
    candidate = hslToRgb(h, s, l);
    safety += 1;
  }

  return rgbToHex(candidate);
}

function loadImageWithCors(url: string, timeoutMs = 7000): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';

    const timer = window.setTimeout(() => {
      img.onload = null;
      img.onerror = null;
      reject(new Error('timeout'));
    }, timeoutMs);

    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error('load-error'));
    };

    img.src = url;
  });
}

/**
 * Extracts a vivid, high-contrast lip color from a cover image URL.
 * Runs strictly in Admin on cover change / save / re-pick. Never run on the public storefront.
 */
export async function extractLipColorFromCover(rawUrl: string): Promise<LipColorExtractResult> {
  const safeUrl = sanitizeHttpUrl(normalizeGitHubBlobUrl(rawUrl));
  if (!safeUrl) {
    return { color: DEFAULT_LIP_COLOR, ok: false, reason: 'invalid' };
  }

  let img: HTMLImageElement;
  try {
    img = await loadImageWithCors(safeUrl);
  } catch {
    return { color: DEFAULT_LIP_COLOR, ok: false, reason: 'cors' };
  }

  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { color: DEFAULT_LIP_COLOR, ok: false, reason: 'cors' };
  }

  let pixels: Uint8ClampedArray;
  try {
    ctx.drawImage(img, 0, 0, size, size);
    pixels = ctx.getImageData(0, 0, size, size).data;
  } catch {
    // Tainted canvas caused by missing CORS headers.
    return { color: DEFAULT_LIP_COLOR, ok: false, reason: 'cors' };
  }

  const BUCKET_COUNT = 24; // 15-degree hue slices
  const buckets = new Map<number, BucketStats>();
  let opaqueCount = 0;
  let chromaticCount = 0;

  for (let i = 0; i < pixels.length; i += 4) {
    const a = pixels[i + 3];
    if (a < 180) continue;
    opaqueCount += 1;

    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const { h, s, l } = rgbToHsl(r, g, b);

    // Reject near-black, washed-out white, and muddy desaturated grays.
    if (l < 0.14 || l > 0.88 || s < 0.22) continue;
    if (contrastOnBlack(r, g, b) < 2.2) continue;

    chromaticCount += 1;
    const bucketIdx = Math.floor(h / (360 / BUCKET_COUNT)) % BUCKET_COUNT;
    const existing = buckets.get(bucketIdx);
    if (existing) {
      existing.rSum += r;
      existing.gSum += g;
      existing.bSum += b;
      existing.sSum += s;
      existing.lSum += l;
      existing.count += 1;
    } else {
      buckets.set(bucketIdx, { rSum: r, gSum: g, bSum: b, sSum: s, lSum: l, count: 1 });
    }
  }

  if (opaqueCount === 0 || chromaticCount / opaqueCount < 0.015 || buckets.size === 0) {
    return { color: DEFAULT_LIP_COLOR, ok: false, reason: 'monochrome' };
  }

  let bestScore = -1;
  let bestRgb: RgbColor | null = null;

  for (const stats of buckets.values()) {
    const r = stats.rSum / stats.count;
    const g = stats.gSum / stats.count;
    const b = stats.bSum / stats.count;
    const avgS = stats.sSum / stats.count;
    const avgL = stats.lSum / stats.count;
    const contrast = contrastOnBlack(r, g, b);

    const frequencyScore = Math.sqrt(stats.count / chromaticCount);
    const vibrancyScore = 0.45 + avgS * 0.9;
    const lightnessScore = Math.max(0.2, 1 - Math.abs(avgL - 0.54) * 1.15);
    const contrastScore = contrast >= 3.5 && contrast <= 13 ? 1.15 : contrast > 13 ? 0.9 : 0.72;

    const score = frequencyScore * vibrancyScore * lightnessScore * contrastScore;
    if (score > bestScore) {
      bestScore = score;
      bestRgb = { r, g, b };
    }
  }

  if (!bestRgb) {
    return { color: DEFAULT_LIP_COLOR, ok: false, reason: 'monochrome' };
  }

  return {
    color: tuneForDarkStorefront(bestRgb),
    ok: true,
  };
}
