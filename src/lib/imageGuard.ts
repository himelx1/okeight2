import { normalizeGitHubBlobUrl, sanitizeHttpUrl } from './validation';

export type ImageSlotType = 'icon' | 'hero' | 'poster' | 'card' | 'cover' | 'screenshot';

export interface ImageCheckResult {
  status: 'idle' | 'ok' | 'warning' | 'error';
  rawUrl: string;
  normalizedUrl: string;
  wasConvertedFromBlob: boolean;
  width?: number;
  height?: number;
  ratio?: number;
  ratioLabel?: string;
  badgeText?: string;
  targetLabel: string;
  message?: string;
}

const LOAD_TIMEOUT_MS = 8000;

const COMMON_RATIOS: Array<{ w: number; h: number; label: string }> = [
  { w: 1, h: 1, label: '1:1' },
  { w: 4, h: 5, label: '4:5' },
  { w: 3, h: 4, label: '3:4' },
  { w: 2, h: 3, label: '2:3' },
  { w: 9, h: 16, label: '9:16' },
  { w: 5, h: 4, label: '5:4' },
  { w: 4, h: 3, label: '4:3' },
  { w: 3, h: 2, label: '3:2' },
  { w: 16, h: 10, label: '16:10' },
  { w: 16, h: 9, label: '16:9' },
  { w: 2, h: 1, label: '2:1' },
  { w: 21, h: 9, label: '21:9' },
];

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function formatAspectRatioLabel(width: number, height: number): string {
  const divisor = gcd(width, height);
  const rw = Math.round(width / divisor);
  const rh = Math.round(height / divisor);
  if (rw <= 21 && rh <= 21) {
    return `${rw}:${rh}`;
  }

  const ratio = width / height;
  let closest: { label: string; diff: number } | null = null;
  for (const preset of COMMON_RATIOS) {
    const target = preset.w / preset.h;
    const diff = Math.abs(ratio - target) / target;
    if (diff <= 0.035 && (!closest || diff < closest.diff)) {
      closest = { label: preset.label, diff };
    }
  }
  if (closest) return closest.label;

  return `${ratio.toFixed(2)}:1`;
}

export function getSlotTargetLabel(slot: ImageSlotType): string {
  if (slot === 'icon') return '1:1';
  if (slot === 'card') return '16:10–2:1';
  if (slot === 'cover') return 'Any (auto-crop)';
  if (slot === 'screenshot') return '9:16–16:9';
  return '3:4–9:16';
}

/**
 * Normalizes GitHub blob URLs, verifies http(s) safety, loads the image in browser
 * to measure dimensions, and formats badges concisely as `<ratio> · <width>×<height>px`.
 */
export async function inspectImageUrl(
  rawUrl: string,
  slot: ImageSlotType,
): Promise<ImageCheckResult> {
  const targetLabel = getSlotTargetLabel(slot);

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      status: 'idle',
      rawUrl,
      normalizedUrl: '',
      wasConvertedFromBlob: false,
      targetLabel,
    };
  }

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:')
  ) {
    return {
      status: 'error',
      rawUrl,
      normalizedUrl: '',
      wasConvertedFromBlob: false,
      targetLabel,
      message: 'Use http:// or https:// image links only.',
    };
  }

  const normalizedUrl = normalizeGitHubBlobUrl(trimmed);
  const safeUrl = sanitizeHttpUrl(normalizedUrl);
  if (!safeUrl) {
    return {
      status: 'error',
      rawUrl,
      normalizedUrl: '',
      wasConvertedFromBlob: false,
      targetLabel,
      message: 'Enter a valid https:// image link.',
    };
  }

  const wasConvertedFromBlob = normalizedUrl !== trimmed;

  return new Promise<ImageCheckResult>((resolve) => {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    let settled = false;

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      img.src = '';
      resolve({
        status: 'error',
        rawUrl,
        normalizedUrl: safeUrl,
        wasConvertedFromBlob,
        targetLabel,
        message: 'Image timed out. Check public access.',
      });
    }, LOAD_TIMEOUT_MS);

    img.onload = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);

      const width = img.naturalWidth;
      const height = img.naturalHeight;

      if (!width || !height) {
        resolve({
          status: 'error',
          rawUrl,
          normalizedUrl: safeUrl,
          wasConvertedFromBlob,
          targetLabel,
          message: 'Invalid image dimensions.',
        });
        return;
      }

      const ratio = width / height;
      const ratioLabel = formatAspectRatioLabel(width, height);
      const badgeText = `${ratioLabel} · ${width}×${height}px`;
      const warnings: string[] = [];

      if (slot === 'icon') {
        if (Math.abs(ratio - 1) > 0.15) {
          warnings.push('Best: 1:1');
        }
        if (width < 128 || height < 128) {
          warnings.push('Low res (<128px)');
        }
      } else if (slot === 'hero' || slot === 'poster') {
        if (ratio < 0.45 || ratio > 0.92) {
          warnings.push('Best: 3:4–9:16');
        }
        const minHeight = slot === 'hero' ? 640 : 400;
        if (height < minHeight) {
          warnings.push(`Low res (<${minHeight}px tall)`);
        }
      } else if (slot === 'card') {
        if (ratio < 1.35 || ratio > 2.25) {
          warnings.push('Best: 16:10–2:1');
        }
        if (width < 480) {
          warnings.push('Low res (<480px wide)');
        }
      } else if (slot === 'screenshot') {
        if (Math.max(width, height) < 480) {
          warnings.push('Low res (<480px)');
        }
      } else {
        // Single-source auto-crop cover: accept any ratio, warn gently only if very low-res.
        if (Math.max(width, height) < 600) {
          warnings.push('Low res (<600px)');
        }
      }

      if (warnings.length > 0) {
        resolve({
          status: 'warning',
          rawUrl,
          normalizedUrl: safeUrl,
          wasConvertedFromBlob,
          width,
          height,
          ratio,
          ratioLabel,
          badgeText,
          targetLabel,
          message: warnings.join(' · '),
        });
        return;
      }

      resolve({
        status: 'ok',
        rawUrl,
        normalizedUrl: safeUrl,
        wasConvertedFromBlob,
        width,
        height,
        ratio,
        ratioLabel,
        badgeText,
        targetLabel,
      });
    };

    img.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve({
        status: 'error',
        rawUrl,
        normalizedUrl: safeUrl,
        wasConvertedFromBlob,
        targetLabel,
        message: 'Could not load image from this link.',
      });
    };

    img.src = safeUrl;
  });
}
