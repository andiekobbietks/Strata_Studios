import type { RasterTraceResult, TracedPlateSummary } from './rasterVectorTracer';
import { estimatePathBoundsFromD } from './vectorCleanup';

export type TracerEngineId = 'vtracer-wasm' | 'potrace-wasm' | 'local-js';

export interface VTracerEngineOptions {
  preset?: 'bw' | 'poster' | 'photo';
  clustering?: 'color-cluster' | 'bw' | 'watershed';
  hierarchical?: 'stacked' | 'cutout';
  mode?: 'pixel' | 'polygon' | 'spline' | 'lineart';
  filterSpeckle?: number;
  colorPrecision?: number;
  layerDifference?: number;
  cornerThreshold?: number;
  lengthThreshold?: number;
  maxIterations?: number;
  spliceThreshold?: number;
  simplify?: number;
  pathPrecision?: number;
  maxColors?: number;
  optimize?: number;
  binaryThreshold?: number;
  adaptive?: boolean;
  adaptiveWindow?: number;
  adaptiveT?: number;
  watershedDetail?: number;
}

export interface VTracerUiSettings {
  clustering: 'color-cluster' | 'bw' | 'watershed';
  hierarchical: 'stacked' | 'cutout';
  mode: 'spline' | 'polygon' | 'lineart' | 'pixel';
  maxColors: number;
  filterSpeckle: number;
  cornerThreshold: number;
  stripBackground: boolean;
  adaptiveThreshold: boolean;
  binaryThreshold: number;
}

export const DEFAULT_VTRACER_UI_SETTINGS: VTracerUiSettings = {
  clustering: 'color-cluster',
  hierarchical: 'stacked',
  mode: 'spline',
  maxColors: 6,
  filterSpeckle: 4,
  cornerThreshold: 60,
  stripBackground: true,
  adaptiveThreshold: false,
  binaryThreshold: 128,
};

export interface PotraceUiSettings {
  scanMode: 'spot-plates' | 'bw';
  turdsize: number;
  alphamax: number;
  opttolerance: number;
  invert: boolean;
}

export const DEFAULT_POTRACE_UI_SETTINGS: PotraceUiSettings = {
  scanMode: 'spot-plates',
  turdsize: 4,
  alphamax: 1.0,
  opttolerance: 0.2,
  invert: false,
};

export interface ParsedVTracerPath {
  d: string;
  fill: string;
  transform?: string;
  fillRule?: string;
  opacity?: string;
}

const PLATE_SLOTS: Array<'ink' | 'green' | 'burgundy' | 'gold'> = [
  'ink',
  'green',
  'burgundy',
  'gold',
];

function clampNum(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return Math.max(min, Math.min(max, n));
}

export function normalizeHex6(raw: string | undefined): string {
  if (!raw) return '#0B0B0B';
  const clean = raw.trim().toUpperCase();
  if (clean === 'BLACK') return '#000000';
  if (clean === 'WHITE') return '#FFFFFF';
  if (/^#[0-9A-F]{6}$/.test(clean)) return clean;
  if (/^#[0-9A-F]{3}$/.test(clean)) {
    return `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`;
  }
  const rgbMatch = clean.match(/^RGB\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/);
  if (rgbMatch) {
    const toHex = (s: string) =>
      Math.max(0, Math.min(255, Number(s))).toString(16).padStart(2, '0').toUpperCase();
    return `#${toHex(rgbMatch[1])}${toHex(rgbMatch[2])}${toHex(rgbMatch[3])}`;
  }
  return '#0B0B0B';
}

function classifyColorLabel(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const luma = 0.299 * r + 0.587 * g + 0.114 * b;
  if (max - min < 26) {
    if (luma < 48) return 'Obsidian Ink';
    if (luma < 120) return 'Charcoal Slate';
    if (luma > 235) return 'Pure White';
    return 'Warm Stone';
  }
  if (r >= g && r >= b) {
    if (g > 155 && b < 110) return 'Heritage Gold';
    if (g > 80) return 'Burnt Sienna';
    return 'Deep Crimson';
  }
  if (g >= r && g >= b) return 'Forest Green';
  return 'Royal Indigo';
}

function mapHexToPlateSlot(
  hex: string,
  fallbackIndex: number,
  usedSlots: Set<'ink' | 'green' | 'burgundy' | 'gold'>
): 'ink' | 'green' | 'burgundy' | 'gold' {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const chroma = max - min;

  if (chroma < 26 && !usedSlots.has('ink')) return 'ink';
  if (r > g + 25 && r > b + 20) {
    if (g > 135 && !usedSlots.has('gold')) return 'gold';
    if (!usedSlots.has('burgundy')) return 'burgundy';
  }
  if (g >= r && g >= b && chroma >= 20 && !usedSlots.has('green')) return 'green';
  const slot = PLATE_SLOTS[fallbackIndex % PLATE_SLOTS.length];
  if (!usedSlots.has(slot)) return slot;
  return PLATE_SLOTS.find((s) => !usedSlots.has(s)) ?? slot;
}

/**
 * Sanitizes and clamps client-sent options before passing them into @visioncortex/vtracer WASM.
 */
export function buildVTracerOptions(
  input: Partial<VTracerUiSettings & VTracerEngineOptions>
): VTracerEngineOptions {
  const clustering =
    input.clustering === 'bw' || input.clustering === 'watershed'
      ? input.clustering
      : 'color-cluster';
  const hierarchical = input.hierarchical === 'cutout' ? 'cutout' : 'stacked';
  const mode =
    input.mode === 'polygon' || input.mode === 'pixel' || input.mode === 'lineart'
      ? input.mode
      : 'spline';

  const opts: VTracerEngineOptions = {
    clustering,
    hierarchical,
    mode,
    filterSpeckle: Math.round(clampNum(input.filterSpeckle, 0, 128, 4)),
    cornerThreshold: Math.round(clampNum(input.cornerThreshold, 0, 180, 60)),
    lengthThreshold: clampNum(input.lengthThreshold, 1, 20, 4),
    spliceThreshold: Math.round(clampNum(input.spliceThreshold, 0, 180, 45)),
    pathPrecision: Math.round(clampNum(input.pathPrecision, 1, 6, 2)),
    optimize: Math.round(clampNum(input.optimize, 0, 2, 1)),
    ...(typeof input.simplify === 'number' && Number.isFinite(input.simplify)
      ? { simplify: clampNum(input.simplify, 0.2, 4, 1.25) }
      : {}),
  };

  if (clustering === 'bw') {
    if (input.adaptiveThreshold || input.adaptive) {
      opts.adaptive = true;
      opts.adaptiveT = Math.round(clampNum(input.adaptiveT, 2, 40, 15));
    } else {
      opts.binaryThreshold = Math.round(clampNum(input.binaryThreshold, 1, 254, 128));
    }
  } else {
    opts.maxColors = Math.round(clampNum(input.maxColors, 2, 32, 6));
    opts.colorPrecision = Math.round(clampNum(input.colorPrecision, 1, 8, 6));
    opts.layerDifference = Math.round(clampNum(input.layerDifference, 1, 128, 16));
    if (clustering === 'watershed') {
      opts.watershedDetail = Math.round(clampNum(input.watershedDetail, 16, 512, 128));
    }
  }

  return opts;
}

function parseSvgDimensions(rawSvg: string): { width: number; height: number } {
  const svgTag = rawSvg.match(/<svg\b[^>]*>/i)?.[0] ?? '';
  const vb = svgTag.match(/viewBox=["']\s*([-\d.]+)\s+([-\d.]+)\s+([\d.]+)\s+([\d.]+)\s*["']/i);
  if (vb) {
    const w = Number(vb[3]);
    const h = Number(vb[4]);
    if (w > 0 && h > 0) return { width: w, height: h };
  }
  const wMatch = svgTag.match(/\bwidth=["']([\d.]+)(?:px)?["']/i);
  const hMatch = svgTag.match(/\bheight=["']([\d.]+)(?:px)?["']/i);
  const width = wMatch ? Number(wMatch[1]) : 800;
  const height = hMatch ? Number(hMatch[1]) : 640;
  return {
    width: Number.isFinite(width) && width > 0 ? width : 800,
    height: Number.isFinite(height) && height > 0 ? height : 640,
  };
}

function parseSvgPaths(rawSvg: string): ParsedVTracerPath[] {
  const results: ParsedVTracerPath[] = [];
  const regex = /<path\b([^>]*?)\/?\s*>/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(rawSvg)) !== null) {
    const attrs = match[1];
    const d = attrs.match(/\bd=["']([^"']+)["']/i)?.[1]?.trim();
    if (!d) continue;
    const fillAttr = attrs.match(/\bfill=["']([^"']+)["']/i)?.[1];
    const fill = fillAttr && fillAttr.toLowerCase() === 'none' ? 'none' : normalizeHex6(fillAttr);
    const transform = attrs.match(/\btransform=["']([^"']+)["']/i)?.[1]?.trim();
    const fillRule = attrs.match(/\bfill-rule=["']([^"']+)["']/i)?.[1]?.trim();
    const opacity = attrs.match(/\bopacity=["']([^"']+)["']/i)?.[1]?.trim();
    results.push({ d, fill, transform, fillRule, opacity });
  }
  return results;
}

function parseTranslateOffset(transform?: string): { dx: number; dy: number } {
  if (!transform) return { dx: 0, dy: 0 };
  const m = transform.match(/translate\(\s*([-\d.]+)(?:[\s,]+([-\d.]+))?\s*\)/i);
  if (!m) return { dx: 0, dy: 0 };
  return { dx: Number(m[1]) || 0, dy: Number(m[2]) || 0 };
}

function isFullCanvasBackgroundPath(
  path: ParsedVTracerPath,
  srcWidth: number,
  srcHeight: number,
  isFirstPath: boolean
): boolean {
  if (!isFirstPath) return false;
  if (path.fill === 'none') return false;
  const bounds = estimatePathBoundsFromD(path.d);
  if (!bounds) return false;
  const { dx, dy } = parseTranslateOffset(path.transform);
  const bw = bounds.maxX - bounds.minX;
  const bh = bounds.maxY - bounds.minY;
  const coversCanvas =
    bw >= srcWidth * 0.94 &&
    bh >= srcHeight * 0.94 &&
    bounds.minX + dx <= srcWidth * 0.04 &&
    bounds.minY + dy <= srcHeight * 0.04;
  return coversCanvas;
}

function escapeXmlAttr(value: string): string {
  return value.replace(/[<>"&]/g, '');
}

function countSubpaths(d: string): number {
  const hits = d.match(/[Mm]/g);
  return hits ? Math.max(1, hits.length) : 1;
}

/**
 * Normalizes raw @visioncortex/vtracer SVG output into Strata Studio's canonical
 * `viewBox="0 0 800 640"` layered `<g id="layer-...">` SVG document.
 * Pure string-based so it runs identically in Node (`node:test` / Express) and browsers.
 */
export function normalizeVTracerSvgToStrataLayers(
  rawSvg: string,
  options: {
    brandName?: string;
    stripBackground?: boolean;
    sourceWidth?: number;
    sourceHeight?: number;
  } = {}
): RasterTraceResult & { strippedBackgroundHex: string | null } {
  const dims = parseSvgDimensions(rawSvg);
  const srcW = options.sourceWidth && options.sourceWidth > 0 ? options.sourceWidth : dims.width;
  const srcH = options.sourceHeight && options.sourceHeight > 0 ? options.sourceHeight : dims.height;
  const parsedPaths = parseSvgPaths(rawSvg);

  let strippedBackgroundHex: string | null = null;
  const keptPaths: ParsedVTracerPath[] = [];
  parsedPaths.forEach((p, idx) => {
    if (
      options.stripBackground !== false &&
      keptPaths.length === 0 &&
      isFullCanvasBackgroundPath(p, srcW, srcH, idx === 0)
    ) {
      strippedBackgroundHex = p.fill;
      return;
    }
    keptPaths.push(p);
  });

  // Group paths by fill hex while preserving paint order so VTracer stacked layers stay faithful
  const groupMap = new Map<string, ParsedVTracerPath[]>();
  const paintOrder: string[] = [];
  for (const p of keptPaths) {
    const key = p.fill === 'none' ? '#0B0B0B' : p.fill;
    const existing = groupMap.get(key);
    if (existing) {
      existing.push(p);
    } else {
      groupMap.set(key, [p]);
      paintOrder.push(key);
    }
  }

  const vbW = 800;
  const vbH = 640;
  const pad = 48;
  const scale = Math.min((vbW - pad * 2) / srcW, (vbH - pad * 2) / srcH);
  const drawW = srcW * scale;
  const drawH = srcH * scale;
  const offsetX = Math.round(((vbW - drawW) / 2) * 100) / 100;
  const offsetY = Math.round(((vbH - drawH) / 2) * 100) / 100;
  const scaleStr = Number(scale.toFixed(5));
  const innerTransform = `translate(${offsetX} ${offsetY}) scale(${scaleStr})`;

  const totalSubpathsAll = Math.max(
    1,
    keptPaths.reduce((sum, p) => sum + countSubpaths(p.d), 0)
  );
  const plates: TracedPlateSummary[] = [];
  const groupXml: string[] = [];
  const usedSlots = new Set<'ink' | 'green' | 'burgundy' | 'gold'>();
  let totalPathCount = 0;

  paintOrder.forEach((hex, idx) => {
    const items = groupMap.get(hex) ?? [];
    if (items.length === 0) return;
    const plateId = mapHexToPlateSlot(hex, idx, usedSlots);
    usedSlots.add(plateId);
    const colorName = classifyColorLabel(hex);
    const layerId = `layer-vt-${idx + 1}-${plateId}`;
    const label = `VTracer ${idx + 1}: ${colorName}`;
    const subpathCount = items.reduce((sum, p) => sum + countSubpaths(p.d), 0);
    totalPathCount += items.length;

    plates.push({
      plateId,
      layerId,
      label,
      hex,
      pathCount: items.length,
      pixelSharePct: Math.max(1, Math.round((subpathCount / totalSubpathsAll) * 100)),
    });

    const pathLines = items
      .map((p) => {
        const attrs = [
          `d="${escapeXmlAttr(p.d)}"`,
          `fill="${escapeXmlAttr(p.fill)}"`,
        ];
        if (p.fillRule) attrs.push(`fill-rule="${escapeXmlAttr(p.fillRule)}"`);
        if (p.opacity) attrs.push(`opacity="${escapeXmlAttr(p.opacity)}"`);
        if (p.transform) attrs.push(`transform="${escapeXmlAttr(p.transform)}"`);
        return `      <path ${attrs.join(' ')} />`;
      })
      .join('\n');

    groupXml.push(
      [
        `  <g id="${layerId}" data-layer-label="${escapeXmlAttr(label)}" data-plate="${plateId}">`,
        `    <g transform="${innerTransform}">`,
        pathLines,
        '    </g>',
        '  </g>',
      ].join('\n')
    );
  });

  const safeTitle = escapeXmlAttr(options.brandName || 'Custom Client Brand');
  const backingXml =
    '  <g id="layer-crest-backing" data-layer-label="Badge Linen Backing" data-plate="backing" display="none">\n' +
    '    <path d="M 80 44 L 720 44 L 720 596 L 80 596 Z" fill="#FAF7F2" stroke="none" />\n' +
    '  </g>';

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vbW} ${vbH}" width="${vbW}" height="${vbH}" role="img" aria-label="${safeTitle} VTracer WASM Vector">`,
    backingXml,
    ...groupXml,
    '</svg>',
  ].join('\n');

  return {
    svg,
    plates,
    totalPathCount,
    elementGroupCount: groupXml.length,
    sourceWidth: srcW,
    sourceHeight: srcH,
    strippedBackgroundHex,
  };
}
