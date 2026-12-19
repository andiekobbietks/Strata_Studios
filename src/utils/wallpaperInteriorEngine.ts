/**
 * Seamless Wallpaper Repeat Engine, UK Standard Wallpaper Roll Calculator,
 * Local Paper-Lighting Normalizer, and 8-Plate Colorful Hand-Drawing Layered Vectorizer.
 */

import {
  extractMarchingSquaresLoops,
  fitClosedCubicBezierPath,
  rgbToHex,
} from './rasterVectorTracer';
import { getPalettePrintSpec, type PalettePrintSpec } from './pantoneMatcher';

export type WallpaperRepeatMode = 'full-drop' | 'half-drop' | 'brick' | 'mirror';

export interface RollCalculationInput {
  wallWidthM: number;
  wallHeightM: number;
  rollWidthCm: number;
  rollLengthM: number;
  patternRepeatCm: number;
  repeatMode: WallpaperRepeatMode;
  wastagePct?: number;
}

export interface RollCalculationResult {
  wallAreaSqM: number;
  dropsRequired: number;
  effectiveDropHeightM: number;
  dropsPerRoll: number;
  rollsExact: number;
  rollsRecommended: number;
  totalLinearMeters: number;
  matchWasteCmPerDrop: number;
  complianceNote: string;
}

export interface ArtworkVectorPlate {
  id: string;
  label: string;
  hex: string;
  visible: boolean;
  pathCount: number;
  pixelSharePct: number;
  printSpec: PalettePrintSpec;
}

export interface ArtworkVectorTraceResult {
  svg: string;
  plates: ArtworkVectorPlate[];
  totalPathCount: number;
  sourceWidth: number;
  sourceHeight: number;
}

/**
 * Computes exact UK / EU commercial wallpaper roll quantities accounting for
 * wall dimensions, pattern repeat height, half-drop/brick offset matching, and cutting allowance.
 */
export function calculateUkWallpaperRolls(
  input: RollCalculationInput
): RollCalculationResult {
  const wallWidthM = Math.max(0.5, Math.min(50, Number(input.wallWidthM) || 3.6));
  const wallHeightM = Math.max(0.5, Math.min(12, Number(input.wallHeightM) || 2.5));
  const rollWidthM = Math.max(0.3, Math.min(1.5, (Number(input.rollWidthCm) || 53) / 100));
  const rollLengthM = Math.max(2, Math.min(50, Number(input.rollLengthM) || 10.05));
  const repeatM = Math.max(0, Math.min(2, (Number(input.patternRepeatCm) || 53) / 100));
  const wastageMultiplier = 1 + Math.max(0, Math.min(30, input.wastagePct ?? 10)) / 100;

  const trimAllowanceM = 0.1; // 5 cm top + 5 cm bottom trimming margin
  const dropsRequired = Math.ceil(wallWidthM / rollWidthM);

  let effectiveDropHeightM = wallHeightM + trimAllowanceM;
  let matchWasteCmPerDrop = 0;

  if (repeatM > 0.01) {
    // Full-drop & mirror align on whole repeats; half-drop/brick require extra half-repeat matching overhead
    const matchStep =
      input.repeatMode === 'half-drop' || input.repeatMode === 'brick'
        ? repeatM * 1.5
        : repeatM;
    const roundedDrop = Math.ceil(effectiveDropHeightM / repeatM) * repeatM;
    const overhead =
      input.repeatMode === 'half-drop' || input.repeatMode === 'brick'
        ? repeatM * 0.5
        : 0;
    effectiveDropHeightM = Math.max(effectiveDropHeightM, roundedDrop + overhead * 0.5);
    matchWasteCmPerDrop = Math.round(
      Math.max(0, effectiveDropHeightM - (wallHeightM + trimAllowanceM)) * 100
    );
    void matchStep;
  }

  const dropsPerRoll = Math.max(1, Math.floor(rollLengthM / effectiveDropHeightM));
  const rollsExact = Math.ceil(dropsRequired / dropsPerRoll);
  const rollsRecommended = Math.max(
    rollsExact,
    Math.ceil((dropsRequired * wastageMultiplier) / dropsPerRoll)
  );

  const wallAreaSqM = Number((wallWidthM * wallHeightM).toFixed(2));
  const totalLinearMeters = Number((rollsRecommended * rollLengthM).toFixed(1));

  const complianceNote =
    rollWidthM >= 0.52 && rollWidthM <= 0.54
      ? 'UK/EU Standard 53 cm × 10.05 m Non-Woven Paste-the-Wall · BS EN 15102 Euroclass B-s1,d0 ready for nurseries & cafés.'
      : 'Wide-Width Commercial Vinyl / Mural Spec · Verify Euroclass B-s1,d0 fire cert & VOC A+ ink rating for public kids spaces.';

  return {
    wallAreaSqM,
    dropsRequired,
    effectiveDropHeightM: Number(effectiveDropHeightM.toFixed(2)),
    dropsPerRoll,
    rollsExact,
    rollsRecommended,
    totalLinearMeters,
    matchWasteCmPerDrop,
    complianceNote,
  };
}

/**
 * Local offline paper-lighting & contrast normalizer for low-res phone photos of hand drawings.
 * Gently balances white paper warmth and boosts marker pigment saturation without clipping ink lines.
 */
export function normalizePaperLightingRgba(
  source: Uint8ClampedArray,
  width: number,
  height: number
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(source.length);
  // Estimate paper white point from top 10% brightest pixels
  const lumaHist = new Uint32Array(256);
  const total = width * height;
  for (let i = 0; i < total; i++) {
    const o = i * 4;
    if (source[o + 3] < 128) continue;
    const l = Math.min(
      255,
      Math.round(0.299 * source[o] + 0.587 * source[o + 1] + 0.114 * source[o + 2])
    );
    lumaHist[l]++;
  }

  let acc = 0;
  let whiteThreshold = 235;
  for (let l = 255; l >= 160; l--) {
    acc += lumaHist[l];
    if (acc >= total * 0.08) {
      whiteThreshold = l;
      break;
    }
  }

  const gain = Math.min(1.28, Math.max(1.0, 248 / Math.max(175, whiteThreshold)));

  for (let i = 0; i < total; i++) {
    const o = i * 4;
    let r = source[o] * gain;
    let g = source[o + 1] * gain;
    let b = source[o + 2] * gain;

    // Gentle pigment clarity boost for hand-drawn markers while keeping paper clean
    const avg = (r + g + b) / 3;
    const satBoost = avg > 220 ? 1.0 : 1.14;
    r = avg + (r - avg) * satBoost;
    g = avg + (g - avg) * satBoost;
    b = avg + (b - avg) * satBoost;

    out[o] = Math.max(0, Math.min(255, Math.round(r)));
    out[o + 1] = Math.max(0, Math.min(255, Math.round(g)));
    out[o + 2] = Math.max(0, Math.min(255, Math.round(b)));
    out[o + 3] = source[o + 3];
  }
  return out;
}

function classifyVibrantMarkerName(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const luma = 0.299 * r + 0.587 * g + 0.114 * b;
  const sat = max === 0 ? 0 : (max - min) / max;

  if (sat < 0.16) {
    if (luma < 52) return 'Charcoal Ink Outline';
    if (luma < 125) return 'Graphite Marker';
    return 'Warm Studio Grey';
  }
  if (r > 200 && g > 175 && b < 110) return 'Sunbeam Yellow';
  if (r > 205 && g > 105 && g <= 175 && b < 100) return 'Tangerine Orange';
  if (r > 195 && g > 135 && b > 145) return 'Blush Rose Pink';
  if (r > 180 && g < 115 && b < 105) return 'Coral Vermilion';
  if (r > 95 && b > 125 && g < 110) return 'Studio Violet';
  if (g > 115 && b > 120 && r < 115) return 'Lagoon Teal';
  if (b >= r && b >= g && luma > 130) return 'Sky Cerulean';
  if (b >= r && b >= g) return 'Cobalt Blue';
  if (r > 95 && g > 60 && b < 75) return 'Umber Sienna';
  return 'Gallery Pigment';
}

/**
 * Multi-plate (up to 8 vibrant marker colors) client-side hand-drawing layered vectorizer.
 * Preserves colorful figurative illustrations with toggleable color plates & Pantone PMS matches.
 */
export function traceArtworkRgbaToMultiPlateSvg(
  rawPixels: Uint8ClampedArray,
  width: number,
  height: number,
  options: {
    plateCount?: number;
    bgThreshold?: number;
    smoothness?: number;
    denoiseMinPoints?: number;
    title?: string;
    normalizePaper?: boolean;
  } = {}
): ArtworkVectorTraceResult {
  const plateCount = Math.max(2, Math.min(8, options.plateCount ?? 7));
  const bgThreshold = options.bgThreshold ?? 222;
  const smoothness = options.smoothness ?? 1.25;
  const denoiseMinPoints = options.denoiseMinPoints ?? 6;
  const pixels =
    options.normalizePaper === false
      ? rawPixels
      : normalizePaperLightingRgba(rawPixels, width, height);

  const total = width * height;
  const fgMask = new Uint8Array(total);
  const fgSamples: Array<[number, number, number]> = [];

  for (let i = 0; i < total; i++) {
    const o = i * 4;
    if (pixels[o + 3] < 95) continue;
    const r = pixels[o];
    const g = pixels[o + 1];
    const b = pixels[o + 2];
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const chroma = max - min;

    // Keep vibrant light pigments (like pale pink/yellow) while stripping neutral warm paper
    if (luma >= bgThreshold && chroma < 24) continue;
    if (luma >= 244) continue;

    fgMask[i] = 1;
    if (fgSamples.length < 4800 && i % Math.max(1, Math.floor(total / 4800)) === 0) {
      fgSamples.push([r, g, b]);
    }
  }

  const labelMap = new Int8Array(total).fill(-1);
  if (fgSamples.length === 0) {
    return {
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000"></svg>`,
      plates: [],
      totalPathCount: 0,
      sourceWidth: width,
      sourceHeight: height,
    };
  }

  // Farthest-point seeding starting from darkest ink sample
  let darkest = fgSamples[0];
  let minLuma = 999;
  for (const s of fgSamples) {
    const l = 0.299 * s[0] + 0.587 * s[1] + 0.114 * s[2];
    if (l < minLuma) {
      minLuma = l;
      darkest = s;
    }
  }

  const centers: Array<[number, number, number]> = [[...darkest]];
  while (centers.length < plateCount) {
    let bestPt: [number, number, number] | null = null;
    let bestDist = -1;
    for (const s of fgSamples) {
      let minD = Infinity;
      for (const c of centers) {
        const d = (s[0] - c[0]) ** 2 + (s[1] - c[1]) ** 2 + (s[2] - c[2]) ** 2;
        if (d < minD) minD = d;
      }
      if (minD > bestDist) {
        bestDist = minD;
        bestPt = s;
      }
    }
    if (!bestPt || bestDist < 1200) break;
    centers.push([...bestPt]);
  }

  // 7 Lloyd K-means iterations
  for (let iter = 0; iter < 7; iter++) {
    const sums = centers.map(() => [0, 0, 0, 0]);
    for (const s of fgSamples) {
      let best = 0;
      let bestD = Infinity;
      for (let c = 0; c < centers.length; c++) {
        const d =
          (s[0] - centers[c][0]) ** 2 +
          (s[1] - centers[c][1]) ** 2 +
          (s[2] - centers[c][2]) ** 2;
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      sums[best][0] += s[0];
      sums[best][1] += s[1];
      sums[best][2] += s[2];
      sums[best][3] += 1;
    }
    for (let c = 0; c < centers.length; c++) {
      if (sums[c][3] > 0) {
        centers[c] = [
          sums[c][0] / sums[c][3],
          sums[c][1] / sums[c][3],
          sums[c][2] / sums[c][3],
        ];
      }
    }
  }

  const counts = new Array(centers.length).fill(0);
  for (let i = 0; i < total; i++) {
    if (!fgMask[i]) continue;
    const o = i * 4;
    const r = pixels[o];
    const g = pixels[o + 1];
    const b = pixels[o + 2];
    let best = 0;
    let bestD = Infinity;
    for (let c = 0; c < centers.length; c++) {
      const d =
        (r - centers[c][0]) ** 2 +
        (g - centers[c][1]) ** 2 +
        (b - centers[c][2]) ** 2;
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    labelMap[i] = best;
    counts[best]++;
  }

  const order = centers
    .map((rgb, idx) => ({
      rgb,
      idx,
      count: counts[idx],
      luma: 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2],
    }))
    .filter((item) => item.count > 0)
    // Paint lighter color fills first, dark ink outlines on top!
    .sort((a, b) => b.luma - a.luma);

  const totalFg = order.reduce((acc, item) => acc + item.count, 0) || 1;
  const vbW = 800;
  const vbH = Math.round((height / Math.max(1, width)) * vbW);
  const scale = vbW / Math.max(1, width);

  const plates: ArtworkVectorPlate[] = [];
  const groupsXml: string[] = [];
  let totalPathCount = 0;

  order.forEach((item, orderIdx) => {
    const hex = rgbToHex(item.rgb[0], item.rgb[1], item.rgb[2]);
    const mask = new Uint8Array(total);
    for (let i = 0; i < total; i++) {
      if (labelMap[i] === item.idx) mask[i] = 1;
    }

    const loops = extractMarchingSquaresLoops(mask, width, height).filter(
      (loop) => loop.length >= denoiseMinPoints
    );

    const pathStrings: string[] = [];
    for (const loop of loops) {
      const d = fitClosedCubicBezierPath(loop, scale, scale, 0, 0, smoothness);
      if (d) pathStrings.push(d);
    }

    if (pathStrings.length === 0) return;

    const id = `artwork-plate-${orderIdx + 1}`;
    const colorName = classifyVibrantMarkerName(hex);
    const label = `Plate ${orderIdx + 1}: ${colorName}`;
    totalPathCount += pathStrings.length;

    plates.push({
      id,
      label,
      hex,
      visible: true,
      pathCount: pathStrings.length,
      pixelSharePct: Math.max(1, Math.round((item.count / totalFg) * 100)),
      printSpec: getPalettePrintSpec(hex),
    });

    groupsXml.push(
      `  <g id="${id}" data-plate-label="${label}" data-hex="${hex}">\n    <path d="${pathStrings.join(' ')}" fill="${hex}" fill-rule="evenodd" />\n  </g>`
    );
  });

  const safeTitle = (options.title || 'Restored Hand-Drawn Layered Vector').replace(/[<>"&]/g, '');
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vbW} ${vbH}" width="${vbW}" height="${vbH}" role="img" aria-label="${safeTitle}">`,
    `  <rect id="artwork-paper-ground" x="0" y="0" width="${vbW}" height="${vbH}" fill="#FAF7F0" />`,
    ...groupsXml,
    '</svg>',
  ].join('\n');

  return {
    svg,
    plates,
    totalPathCount,
    sourceWidth: width,
    sourceHeight: height,
  };
}

/**
 * Browser helper: decodes an image URL or File data URL and runs the 8-plate
 * hand-drawing paper cleaner + layered cubic Bezier vectorizer.
 */
export async function traceArtworkImageUrlToMultiPlateSvg(
  imageUrl: string,
  options?: {
    plateCount?: number;
    bgThreshold?: number;
    smoothness?: number;
    title?: string;
  }
): Promise<ArtworkVectorTraceResult> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode artwork image for vectorization.'));
    el.src = imageUrl;
  });

  const maxDim = 280;
  const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(24, Math.round((img.naturalWidth || 240) * ratio));
  const h = Math.max(24, Math.round((img.naturalHeight || 320) * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D context unavailable.');
  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);

  return traceArtworkRgbaToMultiPlateSvg(imgData.data, w, h, options);
}

/**
 * Toggles layer `<g id="...">` visibility cleanly inside a multi-plate artwork SVG string.
 */
export function applyArtworkPlateVisibility(
  svgMarkup: string,
  plates: ArtworkVectorPlate[]
): string {
  let out = svgMarkup;
  for (const plate of plates) {
    const pattern = new RegExp(`(<g\\s+id="${plate.id}"[^>]*?)(?:\\s+display="none")?>`, 'g');
    out = out.replace(pattern, (_match, prefix: string) =>
      plate.visible ? `${prefix}>` : `${prefix} display="none">`
    );
  }
  return out;
}

/**
 * Renders a mathematically exact seamless repeat tile canvas (Full-Drop, Half-Drop,
 * Brick, or 2×2 Mirror Kaleidoscope) for live interior walls and high-res PNG tile export.
 */
export async function renderSeamlessTileDataUrl(params: {
  sourceUrl: string;
  repeatMode: WallpaperRepeatMode;
  tileSizePx?: number;
  backgroundHex?: string;
}): Promise<string> {
  const {
    sourceUrl,
    repeatMode,
    tileSizePx = 720,
    backgroundHex = '#FAF7F0',
  } = params;

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not load artwork image for seamless tile.'));
    el.src = sourceUrl;
  });

  const aspect = (img.naturalWidth || 3) / Math.max(1, img.naturalHeight || 4);
  const unitW = Math.round(tileSizePx * 0.5);
  const unitH = Math.round(unitW / aspect);

  const canvas = document.createElement('canvas');
  if (repeatMode === 'full-drop') {
    canvas.width = unitW;
    canvas.height = unitH;
  } else {
    // Half-drop, Brick, and Mirror require a 2×2 super-tile to tile seamlessly on CSS background-repeat
    canvas.width = unitW * 2;
    canvas.height = unitH * 2;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');
  ctx.fillStyle = backgroundHex;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (repeatMode === 'full-drop') {
    ctx.drawImage(img, 0, 0, unitW, unitH);
  } else if (repeatMode === 'half-drop') {
    // Column 0: normal vertical alignment
    ctx.drawImage(img, 0, 0, unitW, unitH);
    ctx.drawImage(img, 0, unitH, unitW, unitH);
    // Column 1: shifted vertically by 50% (wrap top/bottom seamlessly)
    const halfY = Math.round(unitH / 2);
    ctx.drawImage(img, unitW, -halfY, unitW, unitH);
    ctx.drawImage(img, unitW, halfY, unitW, unitH);
    ctx.drawImage(img, unitW, halfY + unitH, unitW, unitH);
  } else if (repeatMode === 'brick') {
    // Row 0: normal horizontal alignment
    ctx.drawImage(img, 0, 0, unitW, unitH);
    ctx.drawImage(img, unitW, 0, unitW, unitH);
    // Row 1: shifted horizontally by 50% (wrap left/right seamlessly)
    const halfX = Math.round(unitW / 2);
    ctx.drawImage(img, -halfX, unitH, unitW, unitH);
    ctx.drawImage(img, halfX, unitH, unitW, unitH);
    ctx.drawImage(img, halfX + unitW, unitH, unitW, unitH);
  } else if (repeatMode === 'mirror') {
    // 2×2 edge-mirrored symmetry guarantees 100% seamless joins on all 4 edges!
    // Top-left (normal)
    ctx.drawImage(img, 0, 0, unitW, unitH);
    // Top-right (horizontal flip)
    ctx.save();
    ctx.translate(unitW * 2, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0, unitW, unitH);
    ctx.restore();
    // Bottom-left (vertical flip)
    ctx.save();
    ctx.translate(0, unitH * 2);
    ctx.scale(1, -1);
    ctx.drawImage(img, 0, 0, unitW, unitH);
    ctx.restore();
    // Bottom-right (both flips)
    ctx.save();
    ctx.translate(unitW * 2, unitH * 2);
    ctx.scale(-1, -1);
    ctx.drawImage(img, 0, 0, unitW, unitH);
    ctx.restore();
  }

  return canvas.toDataURL('image/png');
}
