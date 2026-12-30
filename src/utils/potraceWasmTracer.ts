import { init as initPotraceWasm, potrace } from 'esm-potrace-wasm';
import {
  quantizeSpotColors,
  rgbToHex,
  type RasterTraceResult,
  type TraceOptions,
  type TracedPlateSummary,
} from './rasterVectorTracer';
import {
  DEFAULT_POTRACE_UI_SETTINGS,
  DEFAULT_VTRACER_UI_SETTINGS,
  type PotraceUiSettings,
  type TracerEngineId,
  type VTracerUiSettings,
} from './vtracerLayerAdapter';

export interface EnhancedRasterTraceResult extends RasterTraceResult {
  engine: TracerEngineId;
  engineLabel: string;
  elapsedMs: number;
  strippedBackgroundHex?: string | null;
}

let potraceReadyPromise: Promise<void> | null = null;

function ensurePotraceReady(): Promise<void> {
  if (!potraceReadyPromise) {
    potraceReadyPromise = initPotraceWasm().catch((err) => {
      potraceReadyPromise = null;
      throw err;
    });
  }
  return potraceReadyPromise;
}

function classifyInkLabel(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const luma = 0.299 * r + 0.587 * g + 0.114 * b;
  if (max - min < 26) {
    if (luma < 48) return 'Obsidian Ink';
    if (luma < 120) return 'Charcoal Slate';
    return 'Warm Stone';
  }
  if (r >= g && r >= b) {
    if (g > 150 && b < 110) return 'Heritage Gold';
    if (g > 80) return 'Burnt Sienna';
    return 'Deep Crimson';
  }
  if (g >= r && g >= b) return 'Forest Green';
  return 'Royal Indigo';
}

const PLATE_SLOTS: Array<'ink' | 'green' | 'burgundy' | 'gold'> = [
  'ink',
  'green',
  'burgundy',
  'gold',
];

function mapHexToSlot(
  hex: string,
  idx: number,
  used: Set<'ink' | 'green' | 'burgundy' | 'gold'>
): 'ink' | 'green' | 'burgundy' | 'gold' {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const chroma = Math.max(r, g, b) - Math.min(r, g, b);
  if (chroma < 26 && !used.has('ink')) return 'ink';
  if (r > g + 25 && r > b + 20) {
    if (g > 135 && !used.has('gold')) return 'gold';
    if (!used.has('burgundy')) return 'burgundy';
  }
  if (g >= r && g >= b && chroma >= 20 && !used.has('green')) return 'green';
  const fallback = PLATE_SLOTS[idx % PLATE_SLOTS.length];
  if (!used.has(fallback)) return fallback;
  return PLATE_SLOTS.find((s) => !used.has(s)) ?? fallback;
}

async function loadImageToCanvas(
  imageUrl: string,
  maxDim: number,
  opaqueWhiteBg: boolean
): Promise<{ canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; width: number; height: number }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode uploaded logo image.'));
    el.src = imageUrl;
  });

  const natW = Math.max(16, img.naturalWidth || 256);
  const natH = Math.max(16, img.naturalHeight || 256);
  const natLong = Math.max(natW, natH);
  const ratio = natLong > maxDim ? maxDim / natLong : 1;
  const width = Math.max(24, Math.round(natW * ratio));
  const height = Math.max(24, Math.round(natH * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D context unavailable.');
  if (opaqueWhiteBg) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);
  return { canvas, ctx, width, height };
}

function escapeXml(val: string): string {
  return val.replace(/[<>"&]/g, '');
}

/**
 * Parses the full valid SVG document returned by esm-potrace-wasm (`pathonly: false`)
 * so Potrace's exact `<g transform="translate(...) scale(0.1,-0.1)">` Y-flip and
 * optimal cubic Bezier `<path d="...">` strings are preserved losslessly.
 */
function extractPotraceInnerMarkup(
  rawSvg: string,
  fillHex: string
): { innerMarkup: string; pathCount: number } {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawSvg, 'image/svg+xml');
  const svgEl = doc.querySelector('svg');
  if (!svgEl) return { innerMarkup: '', pathCount: 0 };

  const gTransform = svgEl.querySelector('g')?.getAttribute('transform')?.trim() || '';
  const pathEls = Array.from(svgEl.querySelectorAll('path'));
  const validLines: string[] = [];

  for (const el of pathEls) {
    const d = el.getAttribute('d')?.trim();
    if (!d) continue;
    const pTransform = el.getAttribute('transform')?.trim();
    const attrs = [`d="${escapeXml(d)}"`, `fill="${escapeXml(fillHex)}"`, 'fill-rule="evenodd"'];
    if (pTransform) attrs.push(`transform="${escapeXml(pTransform)}"`);
    validLines.push(`        <path ${attrs.join(' ')} />`);
  }

  if (validLines.length === 0) return { innerMarkup: '', pathCount: 0 };

  if (gTransform) {
    return {
      innerMarkup: [
        `      <g transform="${escapeXml(gTransform)}">`,
        ...validLines,
        '      </g>',
      ].join('\n'),
      pathCount: validLines.length,
    };
  }
  return {
    innerMarkup: validLines.join('\n'),
    pathCount: validLines.length,
  };
}

/**
 * Traces any raster logo using real Inkscape Potrace compiled to WebAssembly (esm-potrace-wasm).
 * Uses `extractcolors: false` + `pathonly: false` for fast, lossless Potrace Bezier output.
 */
export async function traceImageUrlWithPotraceWasm(
  imageUrl: string,
  traceOpts: TraceOptions,
  potraceSettings: PotraceUiSettings = DEFAULT_POTRACE_UI_SETTINGS
): Promise<EnhancedRasterTraceResult> {
  const started = performance.now();
  await ensurePotraceReady();

  // 1024px gives Inkscape-sharp curves in ~150-450ms per scan inside browser WASM
  const maxDim = Math.max(320, Math.min(1024, traceOpts.targetMaxDim ?? 1024));
  const { width, height, ctx } = await loadImageToCanvas(
    imageUrl,
    maxDim,
    potraceSettings.scanMode === 'bw'
  );
  const imageData = ctx.getImageData(0, 0, width, height);
  const vbW = 800;
  const vbH = 640;
  const pad = 48;
  const scale = Math.min((vbW - pad * 2) / width, (vbH - pad * 2) / height);
  const offsetX = Math.round(((vbW - width * scale) / 2) * 100) / 100;
  const offsetY = Math.round(((vbH - height * scale) / 2) * 100) / 100;
  const fitTransform = `translate(${offsetX} ${offsetY}) scale(${Number(scale.toFixed(5))})`;

  const commonPotraceOpts = {
    turdsize: Math.max(0, Math.min(100, Math.round(potraceSettings.turdsize))),
    turnpolicy: 4,
    alphamax: Math.max(0, Math.min(1.334, potraceSettings.alphamax)),
    opticurve: 1,
    opttolerance: Math.max(0.05, Math.min(2, potraceSettings.opttolerance)),
    extractcolors: false,
    posterizelevel: 2,
    pathonly: false as const,
  };

  const plates: TracedPlateSummary[] = [];
  const groupXml: string[] = [];
  let totalPathCount = 0;

  if (potraceSettings.scanMode === 'bw') {
    const bwCanvas = document.createElement('canvas');
    bwCanvas.width = width;
    bwCanvas.height = height;
    const bwCtx = bwCanvas.getContext('2d');
    if (!bwCtx) throw new Error('Canvas 2D context unavailable.');
    const bwData = bwCtx.createImageData(width, height);
    const src = imageData.data;
    const dst = bwData.data;
    const thresh = Math.max(20, Math.min(250, traceOpts.bgThreshold - 30));

    for (let i = 0; i < width * height; i++) {
      const o = i * 4;
      const alpha = src[o + 3] / 255;
      const luma = 0.299 * src[o] + 0.587 * src[o + 1] + 0.114 * src[o + 2];
      const effLuma = alpha * luma + (1 - alpha) * 255;
      const isInk = potraceSettings.invert ? effLuma >= thresh : effLuma < thresh;
      const v = isInk ? 0 : 255;
      dst[o] = v;
      dst[o + 1] = v;
      dst[o + 2] = v;
      dst[o + 3] = 255;
    }
    bwCtx.putImageData(bwData, 0, 0);

    const rawSvg = await potrace(bwCanvas, commonPotraceOpts);
    const hex = '#0B0B0B';
    const { innerMarkup, pathCount } = extractPotraceInnerMarkup(rawSvg, hex);
    totalPathCount = pathCount;

    if (innerMarkup) {
      const layerId = 'layer-potrace-1-ink';
      plates.push({
        plateId: 'ink',
        layerId,
        label: 'Potrace B&W Master',
        hex,
        pathCount,
        pixelSharePct: 100,
      });

      groupXml.push(
        [
          `  <g id="${layerId}" data-layer-label="Potrace B&amp;W Master" data-plate="ink">`,
          `    <g transform="${fitTransform}">`,
          innerMarkup,
          '    </g>',
          '  </g>',
        ].join('\n')
      );
    }
  } else {
    // Multi-Plate Spot-Color Potrace: separate Color-to-Alpha plates, then trace each with real Potrace WASM
    const { palette, labelMap, counts } = quantizeSpotColors(
      imageData.data,
      width,
      height,
      Math.max(1, Math.min(6, traceOpts.plateCount)),
      traceOpts.bgThreshold,
      traceOpts.colorToAlpha !== false
    );

    const totalFg = counts.reduce((sum, c) => sum + c, 0) || 1;
    const usedSlots = new Set<'ink' | 'green' | 'burgundy' | 'gold'>();
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = width;
    maskCanvas.height = height;
    const maskCtx = maskCanvas.getContext('2d');
    if (!maskCtx) throw new Error('Canvas 2D context unavailable.');
    const maskImage = maskCtx.createImageData(width, height);
    const dst = maskImage.data;

    for (let idx = 0; idx < palette.length; idx++) {
      const rgb = palette[idx];
      const hex = rgbToHex(rgb[0], rgb[1], rgb[2]);

      for (let i = 0; i < width * height; i++) {
        const isPlate = labelMap[i] === idx;
        const v = isPlate ? 0 : 255;
        const o = i * 4;
        dst[o] = v;
        dst[o + 1] = v;
        dst[o + 2] = v;
        dst[o + 3] = 255;
      }
      maskCtx.putImageData(maskImage, 0, 0);

      const rawSvg = await potrace(maskCanvas, commonPotraceOpts);
      const { innerMarkup, pathCount } = extractPotraceInnerMarkup(rawSvg, hex);
      if (!innerMarkup || pathCount === 0) continue;

      const plateId = mapHexToSlot(hex, idx, usedSlots);
      usedSlots.add(plateId);
      const label = `Potrace ${idx + 1}: ${classifyInkLabel(hex)}`;
      const layerId = `layer-potrace-${idx + 1}-${plateId}`;
      totalPathCount += pathCount;

      plates.push({
        plateId,
        layerId,
        label,
        hex,
        pathCount,
        pixelSharePct: Math.max(1, Math.round((counts[idx] / totalFg) * 100)),
      });

      groupXml.push(
        [
          `  <g id="${layerId}" data-layer-label="${escapeXml(label)}" data-plate="${plateId}">`,
          `    <g transform="${fitTransform}">`,
          innerMarkup,
          '    </g>',
          '  </g>',
        ].join('\n')
      );
    }
  }

  const safeTitle = escapeXml(traceOpts.brandName || 'Custom Client Brand');
  const backingXml =
    '  <g id="layer-crest-backing" data-layer-label="Badge Linen Backing" data-plate="backing" display="none">\n' +
    '    <path d="M 80 44 L 720 44 L 720 596 L 80 596 Z" fill="#FAF7F2" stroke="none" />\n' +
    '  </g>';

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vbW} ${vbH}" width="${vbW}" height="${vbH}" role="img" aria-label="${safeTitle} Potrace WASM Vector">`,
    backingXml,
    ...groupXml,
    '</svg>',
  ].join('\n');

  return {
    svg,
    plates,
    totalPathCount,
    elementGroupCount: groupXml.length,
    sourceWidth: width,
    sourceHeight: height,
    engine: 'potrace-wasm',
    engineLabel: 'Potrace WASM (Inkscape)',
    elapsedMs: Math.round(performance.now() - started),
  };
}

/**
 * Calls the server-side official @visioncortex/vtracer 1.1.0 WASM endpoint.
 * Normalizes any browser image URL/WebP into a clean PNG data URL before sending.
 */
export async function traceImageUrlWithVTracerWasm(
  imageUrl: string,
  traceOpts: TraceOptions,
  vtracerSettings: VTracerUiSettings = DEFAULT_VTRACER_UI_SETTINGS
): Promise<EnhancedRasterTraceResult> {
  const maxDim = Math.max(320, Math.min(1800, traceOpts.targetMaxDim ?? 1440));
  const { canvas } = await loadImageToCanvas(imageUrl, maxDim, false);
  const pngDataUrl = canvas.toDataURL('image/png');

  const response = await fetch('/api/trace/vtracer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      imageBase64: pngDataUrl,
      brandName: traceOpts.brandName || 'Client Brand',
      stripBackground: vtracerSettings.stripBackground,
      options: {
        clustering: vtracerSettings.clustering,
        hierarchical: vtracerSettings.hierarchical,
        mode: vtracerSettings.mode,
        maxColors: vtracerSettings.maxColors,
        filterSpeckle: vtracerSettings.filterSpeckle,
        cornerThreshold: vtracerSettings.cornerThreshold,
        adaptiveThreshold: vtracerSettings.adaptiveThreshold,
        binaryThreshold: vtracerSettings.binaryThreshold,
        optimize: 1,
      },
    }),
  });

  if (!response.ok) {
    const errPayload = await response.json().catch(() => null);
    throw new Error(
      errPayload?.error || `VTracer WASM request failed (${response.status}).`
    );
  }

  return (await response.json()) as EnhancedRasterTraceResult;
}
