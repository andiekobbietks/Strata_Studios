/**
 * Inkscape-Exact Multicolor Stacked Potrace Engine.
 *
 * Implements Inkscape's `Trace Bitmap → Multicolor (Colors + Stack + Smooth + Optimize)`
 * algorithm in pure TypeScript + WebAssembly (`esm-potrace-wasm`):
 *   1. Edge-preserving bilateral de-grain + Lanczos supersampling (`denoiseBilateralRgba`, `upscaleRgbaLanczos3`)
 *   2. Median-Cut RGB quantization into `N` representative colors
 *   3. Area-descending cumulative stacking (`mask_k[p] = (label[p] >= k)`) so every scan overlaps
 *      the layers beneath it — mathematically eliminating white hairline seams
 *   4. Per-scan `libpotrace` cubic Bezier tracing (`alphamax`, `opttolerance`, `turdsize`)
 */

export type RgbTriplet = [number, number, number];

export interface QuantizedStackPlan {
  width: number;
  height: number;
  /** Palette sorted area-descending (index 0 = full canvas base fill) */
  palette: RgbTriplet[];
  paletteHex: string[];
  /** Per-pixel remapped palette index in [0, palette.length - 1] */
  labels: Uint8Array;
  /** Exact pixel count owned by each remapped color */
  counts: Int32Array;
}

export interface PotraceScanLayerInput {
  hex: string;
  transform: string;
  pathsD: string[];
}

export function rgbTripletToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

/**
 * Deterministic Median-Cut RGB color quantizer that preserves both broad
 * skin/backdrop tonal gradients and saturated foreground highlights.
 */
export function quantizeMedianCutPalette(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  maxColors: number
): RgbTriplet[] {
  const safeMax = Math.max(2, Math.min(64, Math.round(maxColors)));
  const totalPx = Math.max(1, width * height);
  const step = Math.max(1, Math.floor(totalPx / 32_000));
  const buckets = new Map<number, { r: number; g: number; b: number; weight: number }>();

  for (let i = 0; i < totalPx; i += step) {
    const o = i * 4;
    if (rgba[o + 3] < 16) continue;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    const key = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
    const existing = buckets.get(key);
    if (existing) {
      existing.r += r;
      existing.g += g;
      existing.b += b;
      existing.weight++;
    } else {
      buckets.set(key, { r, g, b, weight: 1 });
    }
  }

  if (buckets.size === 0) {
    return [
      [255, 255, 255],
      [11, 11, 11],
    ];
  }

  interface WeightedPt {
    rgb: RgbTriplet;
    weight: number;
  }

  const allPts: WeightedPt[] = Array.from(buckets.values(), (b) => ({
    rgb: [Math.round(b.r / b.weight), Math.round(b.g / b.weight), Math.round(b.b / b.weight)],
    weight: b.weight,
  }));

  const boxes: Array<{ pts: WeightedPt[] }> = [{ pts: allPts }];

  while (boxes.length < safeMax) {
    let bestIdx = -1;
    let bestRange = 0;
    let bestChan = 0;
    let bestMin = 0;
    let bestMax = 0;

    for (let b = 0; b < boxes.length; b++) {
      const pts = boxes[b].pts;
      if (pts.length < 2) continue;
      for (let c = 0; c < 3; c++) {
        let min = 255;
        let max = 0;
        for (let k = 0; k < pts.length; k++) {
          const v = pts[k].rgb[c];
          if (v < min) min = v;
          if (v > max) max = v;
        }
        const range = max - min;
        if (range > bestRange) {
          bestRange = range;
          bestIdx = b;
          bestChan = c;
          bestMin = min;
          bestMax = max;
        }
      }
    }

    if (bestIdx < 0 || bestRange < 4) break;
    const chosen = boxes.splice(bestIdx, 1)[0];
    const pivot = (bestMin + bestMax) * 0.5;
    const left: WeightedPt[] = [];
    const right: WeightedPt[] = [];
    for (let i = 0; i < chosen.pts.length; i++) {
      if (chosen.pts[i].rgb[bestChan] <= pivot) {
        left.push(chosen.pts[i]);
      } else {
        right.push(chosen.pts[i]);
      }
    }
    if (left.length === 0 || right.length === 0) {
      chosen.pts.sort((a, b) => a.rgb[bestChan] - b.rgb[bestChan]);
      const mid = Math.floor(chosen.pts.length / 2);
      boxes.push({ pts: chosen.pts.slice(0, mid) }, { pts: chosen.pts.slice(mid) });
    } else {
      boxes.push({ pts: left }, { pts: right });
    }
  }

  return boxes.map((box) => {
    let sr = 0;
    let sg = 0;
    let sb = 0;
    let sw = 0;
    for (let i = 0; i < box.pts.length; i++) {
      const wgt = box.pts[i].weight;
      sr += box.pts[i].rgb[0] * wgt;
      sg += box.pts[i].rgb[1] * wgt;
      sb += box.pts[i].rgb[2] * wgt;
      sw += wgt;
    }
    const denom = Math.max(1, sw);
    return [Math.round(sr / denom), Math.round(sg / denom), Math.round(sb / denom)];
  });
}

/**
 * Assigns each pixel to its nearest quantized color and sorts palette colors
 * by descending pixel area so cumulative stacking (`label >= k`) paints broad
 * bases underneath and fine accents on top with zero seam gaps.
 */
export function buildCumulativeStackedMasks(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  maxColors: number
): QuantizedStackPlan {
  const rawPalette = quantizeMedianCutPalette(rgba, width, height, maxColors);
  const n = rawPalette.length;
  const totalPx = width * height;
  const rawLabels = new Uint8Array(totalPx);
  const rawCounts = new Int32Array(n);

  for (let i = 0; i < totalPx; i++) {
    const o = i * 4;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    let bestD = Infinity;
    let bestJ = 0;
    for (let j = 0; j < n; j++) {
      const dr = r - rawPalette[j][0];
      const dg = g - rawPalette[j][1];
      const db = b - rawPalette[j][2];
      const d = dr * dr + dg * dg + db * db;
      if (d < bestD) {
        bestD = d;
        bestJ = j;
      }
    }
    rawLabels[i] = bestJ;
    rawCounts[bestJ]++;
  }

  const order = Array.from({ length: n }, (_, i) => i).sort(
    (a, b) => rawCounts[b] - rawCounts[a]
  );
  const remap = new Uint8Array(n);
  const palette: RgbTriplet[] = [];
  const counts = new Int32Array(n);

  order.forEach((origIdx, newIdx) => {
    remap[origIdx] = newIdx;
    palette.push(rawPalette[origIdx]);
    counts[newIdx] = rawCounts[origIdx];
  });

  const labels = new Uint8Array(totalPx);
  for (let i = 0; i < totalPx; i++) {
    labels[i] = remap[rawLabels[i]];
  }

  const paletteHex = palette.map(([r, g, b]) => rgbTripletToHex(r, g, b));
  return { width, height, palette, paletteHex, labels, counts };
}

/** Writes cumulative binary scan mask `labels[i] >= layerIdx` into a pre-allocated RGBA buffer. */
export function fillCumulativePotraceMask(
  labels: Uint8Array,
  layerIdx: number,
  outRgba: Uint8ClampedArray
): number {
  let fgCount = 0;
  for (let i = 0; i < labels.length; i++) {
    const isFg = labels[i] >= layerIdx;
    if (isFg) fgCount++;
    const v = isFg ? 0 : 255;
    const o = i * 4;
    outRgba[o] = v;
    outRgba[o + 1] = v;
    outRgba[o + 2] = v;
    outRgba[o + 3] = 255;
  }
  return fgCount;
}

/** Extracts `<g transform="...">` and `<path d="...">` data from a single Potrace SVG string. */
export function extractPotraceScanPaths(rawSvg: string): {
  transform: string;
  pathsD: string[];
} {
  const gMatch = rawSvg.match(/<g\b[^>]*transform="([^"]+)"[^>]*>([\s\S]*?)<\/g>/i);
  const transform = gMatch?.[1]?.trim() || '';
  const body = gMatch?.[2] ?? rawSvg;
  const pathsD: string[] = [];
  const regex = /\bd="([^"]+)"/gi;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(body)) !== null) {
    const d = m[1].trim();
    if (d) pathsD.push(d);
  }
  return { transform, pathsD };
}

/** Assembles stacked Potrace vector groups and optional analytical text/oval overlay into a standalone SVG. */
export function assemblePotraceStackedSvg(params: {
  width: number;
  height: number;
  baseHex: string;
  layers: PotraceScanLayerInput[];
  overlayInnerMarkup?: string;
  overlayScaleX?: number;
  overlayScaleY?: number;
}): { svg: string; pathCount: number } {
  const { width, height, baseHex, layers, overlayInnerMarkup, overlayScaleX, overlayScaleY } =
    params;
  let pathCount = 0;
  const groupBlocks: string[] = [
    `  <rect width="${width}" height="${height}" fill="${baseHex}" />`,
  ];

  for (let i = 0; i < layers.length; i++) {
    const layer = layers[i];
    if (layer.pathsD.length === 0) continue;
    pathCount += layer.pathsD.length;
    const tAttr = layer.transform ? ` transform="${layer.transform}"` : '';
    groupBlocks.push(
      [
        `  <g id="potrace-scan-${i + 1}"${tAttr} fill="${layer.hex}" fill-rule="evenodd" stroke="none">`,
        ...layer.pathsD.map((d) => `    <path d="${d}" />`),
        '  </g>',
      ].join('\n')
    );
  }

  if (overlayInnerMarkup && overlayInnerMarkup.trim()) {
    const sx = (overlayScaleX ?? 1).toFixed(6);
    const sy = (overlayScaleY ?? 1).toFixed(6);
    const overlayPaths = (overlayInnerMarkup.match(/<path\b|<line\b/gi) || []).length;
    pathCount += overlayPaths;
    groupBlocks.push(
      `  <g id="analytical-oval-script-overlay" transform="scale(${sx} ${sy})">\n${overlayInnerMarkup}\n  </g>`
    );
  }

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`,
    ...groupBlocks,
    '</svg>',
  ].join('\n');

  return { svg, pathCount };
}
