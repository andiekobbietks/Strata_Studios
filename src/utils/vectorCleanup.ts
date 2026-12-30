/**
 * Pure vector cleanup & live typography replacement utilities.
 * Decoupled from the browser DOM so all calculations can be unit-tested via node:test.
 */

export interface VectorPathBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  area: number;
  centerX: number;
  centerY: number;
  maxDim: number;
}

export interface LiveFontOption {
  id: string;
  label: string;
  family: string;
  defaultWeight: string;
  styleNote: string;
}

export const LIVE_FONT_OPTIONS: LiveFontOption[] = [
  {
    id: 'playfair',
    label: 'Playfair Display',
    family: "'Playfair Display', Georgia, 'Times New Roman', serif",
    defaultWeight: '700',
    styleNote: 'High-contrast editorial display serif',
  },
  {
    id: 'cormorant',
    label: 'Cormorant Garamond',
    family: "'Cormorant Garamond', Georgia, serif",
    defaultWeight: '600',
    styleNote: 'Refined literary serif for luxury marks',
  },
  {
    id: 'inter',
    label: 'Inter',
    family: "'Inter', 'Helvetica Neue', Arial, sans-serif",
    defaultWeight: '600',
    styleNote: 'Clean geometric grotesque for micro copy',
  },
  {
    id: 'georgia',
    label: 'Georgia Serif',
    family: "Georgia, 'Times New Roman', serif",
    defaultWeight: '400',
    styleNote: 'Universal system serif (offline-safe)',
  },
  {
    id: 'mono',
    label: 'JetBrains Mono',
    family: "'JetBrains Mono', ui-monospace, Menlo, monospace",
    defaultWeight: '500',
    styleNote: 'Crisp technical & specimen typography',
  },
];

export interface LiveTextReplacementOptions {
  text: string;
  fontId: string;
  fontWeight?: string;
  fontSize?: number;
  letterSpacing?: number;
  fill?: string;
}

/**
 * Computes an approximate tight bounding box from an SVG path `d` attribute.
 * Handles M/m, L/l, H/h, V/v, C/c, S/s, Q/q, T/t, A/a, Z/z commands cleanly.
 */
export function estimatePathBoundsFromD(d: string): VectorPathBounds | null {
  if (!d || typeof d !== 'string') return null;

  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g);
  if (!tokens || tokens.length === 0) return null;

  let i = 0;
  let cmd = '';
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const include = (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };

  const nextNum = (): number => {
    if (i >= tokens.length) return NaN;
    return parseFloat(tokens[i++]);
  };

  const isCmd = (tok: string) => /^[a-zA-Z]$/.test(tok);

  while (i < tokens.length) {
    if (isCmd(tokens[i])) {
      cmd = tokens[i++];
    }
    if (!cmd) break;

    const rel = cmd === cmd.toLowerCase();
    const upper = cmd.toUpperCase();

    if (upper === 'Z') {
      cx = sx;
      cy = sy;
      cmd = '';
      continue;
    }

    if (upper === 'M') {
      const x = nextNum();
      const y = nextNum();
      if (Number.isNaN(x) || Number.isNaN(y)) break;
      cx = rel ? cx + x : x;
      cy = rel ? cy + y : y;
      sx = cx;
      sy = cy;
      include(cx, cy);
      // Subsequent coordinate pairs after M/m are treated as L/l
      cmd = rel ? 'l' : 'L';
    } else if (upper === 'L' || upper === 'T') {
      const x = nextNum();
      const y = nextNum();
      if (Number.isNaN(x) || Number.isNaN(y)) break;
      cx = rel ? cx + x : x;
      cy = rel ? cy + y : y;
      include(cx, cy);
    } else if (upper === 'H') {
      const x = nextNum();
      if (Number.isNaN(x)) break;
      cx = rel ? cx + x : x;
      include(cx, cy);
    } else if (upper === 'V') {
      const y = nextNum();
      if (Number.isNaN(y)) break;
      cy = rel ? cy + y : y;
      include(cx, cy);
    } else if (upper === 'C') {
      const x1 = nextNum();
      const y1 = nextNum();
      const x2 = nextNum();
      const y2 = nextNum();
      const x = nextNum();
      const y = nextNum();
      if ([x1, y1, x2, y2, x, y].some(Number.isNaN)) break;
      include(rel ? cx + x1 : x1, rel ? cy + y1 : y1);
      include(rel ? cx + x2 : x2, rel ? cy + y2 : y2);
      cx = rel ? cx + x : x;
      cy = rel ? cy + y : y;
      include(cx, cy);
    } else if (upper === 'S' || upper === 'Q') {
      const x1 = nextNum();
      const y1 = nextNum();
      const x = nextNum();
      const y = nextNum();
      if ([x1, y1, x, y].some(Number.isNaN)) break;
      include(rel ? cx + x1 : x1, rel ? cy + y1 : y1);
      cx = rel ? cx + x : x;
      cy = rel ? cy + y : y;
      include(cx, cy);
    } else if (upper === 'A') {
      const rx = nextNum();
      const ry = nextNum();
      const rot = nextNum();
      const large = nextNum();
      const sweep = nextNum();
      const x = nextNum();
      const y = nextNum();
      if ([rx, ry, rot, large, sweep, x, y].some(Number.isNaN)) break;
      cx = rel ? cx + x : x;
      cy = rel ? cy + y : y;
      include(cx, cy);
    } else {
      // Unknown command token safeguard
      i++;
    }
  }

  if (!Number.isFinite(minX) || !Number.isFinite(minY)) return null;
  const width = Math.max(0, maxX - minX);
  const height = Math.max(0, maxY - minY);
  return {
    minX,
    minY,
    maxX,
    maxY,
    width,
    height,
    area: width * height,
    centerX: minX + width / 2,
    centerY: minY + height / 2,
    maxDim: Math.max(width, height),
  };
}

export function mergePathBounds(list: Array<VectorPathBounds | null>): VectorPathBounds | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const b of list) {
    if (!b) continue;
    if (b.minX < minX) minX = b.minX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.maxY > maxY) maxY = b.maxY;
  }

  if (!Number.isFinite(minX) || !Number.isFinite(minY)) return null;
  const width = Math.max(0, maxX - minX);
  const height = Math.max(0, maxY - minY);
  return {
    minX,
    minY,
    maxX,
    maxY,
    width,
    height,
    area: width * height,
    centerX: minX + width / 2,
    centerY: minY + height / 2,
    maxDim: Math.max(width, height),
  };
}

/**
 * Identifies indices of stray dust/speck paths whose largest bounding-box
 * dimension is <= `minSizePx`. Always protects the single largest path so a
 * layer is never accidentally wiped blank.
 */
export function computeStrayFleckIndices(
  boundsList: Array<VectorPathBounds | null>,
  minSizePx = 12
): number[] {
  if (boundsList.length <= 1) return [];

  let largestIdx = 0;
  let largestArea = -1;
  boundsList.forEach((b, idx) => {
    const area = b?.area ?? 0;
    if (area > largestArea) {
      largestArea = area;
      largestIdx = idx;
    }
  });

  const safeThreshold = Math.max(1, minSizePx);
  const fleckIndices: number[] = [];

  boundsList.forEach((b, idx) => {
    if (idx === largestIdx) return;
    if (!b || b.maxDim <= safeThreshold) {
      fleckIndices.push(idx);
    }
  });

  return fleckIndices;
}

/**
 * Suggests crisp replacement text copy from a layer's human label
 * (e.g. "Wordmark: THE" -> "THE", "Wordmark: HOUSE OF US" -> "HOUSE OF US").
 */
export function suggestLiveTextForLayerLabel(label: string): string {
  const cleaned = label.replace(/^wordmark:\s*/i, '').trim();
  if (!cleaned) return 'STRATA';
  return cleaned.length > 36 ? cleaned.slice(0, 36).trim() : cleaned;
}

/**
 * Computes SVG `<text>` placement and typography attributes anchored precisely
 * inside the bounding box of the fragmented paths being replaced.
 */
export function computeLiveTextPlacement(
  groupBounds: VectorPathBounds | null,
  options: LiveTextReplacementOptions,
  fallbackFill = '#070606'
): {
  x: number;
  y: number;
  fontSize: number;
  letterSpacing: number;
  fontFamily: string;
  fontWeight: string;
  fill: string;
  text: string;
} {
  const font =
    LIVE_FONT_OPTIONS.find((f) => f.id === options.fontId) ?? LIVE_FONT_OPTIONS[0];
  const text = options.text.trim() || 'TEXT';

  const boxCenterX = groupBounds ? groupBounds.centerX : 400;
  const boxCenterY = groupBounds ? groupBounds.centerY : 320;
  const boxHeight = groupBounds ? Math.max(14, groupBounds.height) : 34;

  const computedSize = Math.round(
    Math.max(10, Math.min(180, options.fontSize ?? boxHeight * 1.05))
  );
  // Optical baseline nudge (~0.34 * fontSize below visual center)
  const baselineY = Math.round((boxCenterY + computedSize * 0.34) * 100) / 100;

  return {
    x: Math.round(boxCenterX * 100) / 100,
    y: baselineY,
    fontSize: computedSize,
    letterSpacing: Math.round((options.letterSpacing ?? 0) * 10) / 10,
    fontFamily: font.family,
    fontWeight: options.fontWeight || font.defaultWeight,
    fill: options.fill || fallbackFill,
    text,
  };
}
