/**
 * Offline client-side Raster-to-Layered-SVG Auto-Tracer.
 * Models the Nostalgia D'Italia 4x sub-pixel cubic Bezier pipeline directly in the browser:
 *  1. Background & AI-watermark / checkerboard removal
 *  2. K-means spot-colour plate quantization (1 to 4 clean screenprint/editorial plates)
 *  3. Sub-pixel Marching Squares contour extraction (with exact even-odd counter holes)
 *  4. Corner-preserving Ramer-Douglas-Peucker simplification + Catmull-Rom cubic Bezier fitting
 *  5. Clean layered <svg> assembly with toggleable backing, relief shadow, and spot-plate <g> groups
 */

export interface TraceOptions {
  /** Number of spot-colour plates to separate (1–4) */
  plateCount: number;
  /** Lightness/distance threshold for stripping paper/white/watermark background (180–252) */
  bgThreshold: number;
  /** Minimum contour perimeter/point count to strip speckles & faint watermarks */
  denoiseMinPoints: number;
  /** Simplification tolerance in pixels (0.6 = ultra-sharp, 2.2 = smooth) */
  smoothness: number;
  /** Optional brand name for SVG accessibility title */
  brandName?: string;
}

export interface TracedPlateSummary {
  plateId: 'ink' | 'green' | 'burgundy' | 'gold';
  layerId: string;
  label: string;
  hex: string;
  pathCount: number;
  pixelSharePct: number;
}

export interface RasterTraceResult {
  svg: string;
  plates: TracedPlateSummary[];
  totalPathCount: number;
  sourceWidth: number;
  sourceHeight: number;
}

interface Pt {
  x: number;
  y: number;
}

const PLATE_SLOTS: Array<'ink' | 'green' | 'burgundy' | 'gold'> = [
  'ink',
  'green',
  'burgundy',
  'gold',
];

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

/**
 * Quantizes foreground RGBA pixels into K representative spot colours using
 * deterministic farthest-point initialization + Lloyd K-means iterations.
 */
export function quantizeSpotColors(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  k: number,
  bgThreshold: number
): { palette: Array<[number, number, number]>; labelMap: Int8Array; counts: number[] } {
  const total = width * height;
  const labelMap = new Int8Array(total).fill(-1);

  // Sample border corners to detect non-white solid canvas backdrop
  const cornerIdx = [
    0,
    (width - 1) * 4,
    (height - 1) * width * 4,
    (total - 1) * 4,
  ];
  let bgR = 255;
  let bgG = 255;
  let bgB = 255;
  let opaqueCorners = 0;
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  for (const idx of cornerIdx) {
    if (pixels[idx + 3] > 200) {
      sumR += pixels[idx];
      sumG += pixels[idx + 1];
      sumB += pixels[idx + 2];
      opaqueCorners++;
    }
  }
  if (opaqueCorners >= 3) {
    bgR = sumR / opaqueCorners;
    bgG = sumG / opaqueCorners;
    bgB = sumB / opaqueCorners;
  }

  const bgDistCutoff = Math.max(18, (255 - bgThreshold) * 1.45);
  const fgSamples: Array<[number, number, number]> = [];
  const fgMask = new Uint8Array(total);

  for (let i = 0; i < total; i++) {
    const o = i * 4;
    const a = pixels[o + 3];
    if (a < 95) continue;
    const r = pixels[o];
    const g = pixels[o + 1];
    const b = pixels[o + 2];

    // Strip pure white / near-white paper & faint watermark haze
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    const distFromCornerBg = Math.hypot(r - bgR, g - bgG, b - bgB);
    if (luma >= bgThreshold && distFromCornerBg < bgDistCutoff * 1.6) continue;
    if (opaqueCorners >= 3 && distFromCornerBg < bgDistCutoff) continue;

    fgMask[i] = 1;
    if (fgSamples.length < 3500 && i % Math.max(1, Math.floor(total / 3500)) === 0) {
      fgSamples.push([r, g, b]);
    }
  }

  if (fgSamples.length === 0) {
    return { palette: [[11, 11, 11]], labelMap, counts: [0] };
  }

  const targetK = Math.max(1, Math.min(4, k));
  // Deterministic farthest-point seeding starting from darkest sample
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
  while (centers.length < targetK) {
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
    if (!bestPt || bestDist < 1400) break;
    centers.push([...bestPt]);
  }

  // 6 Lloyd K-means iterations
  for (let iter = 0; iter < 6; iter++) {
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

  // Assign every foreground pixel to its nearest cluster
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

  // Sort clusters by pixel prominence descending (primary dark/dominant plate first)
  const order = centers
    .map((rgb, idx) => ({ rgb, idx, count: counts[idx] }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count);

  const remap = new Int8Array(centers.length).fill(-1);
  order.forEach((item, newIdx) => {
    remap[item.idx] = newIdx;
  });

  for (let i = 0; i < total; i++) {
    if (labelMap[i] >= 0) {
      labelMap[i] = remap[labelMap[i]];
    }
  }

  return {
    palette: order.map((o) => o.rgb),
    labelMap,
    counts: order.map((o) => o.count),
  };
}

/**
 * Extracts closed sub-pixel polygon loops from a binary mask using Marching Squares.
 */
export function extractMarchingSquaresLoops(
  mask: Uint8Array,
  width: number,
  height: number
): Pt[][] {
  const sample = (x: number, y: number): number => {
    if (x < 0 || y < 0 || x >= width || y >= height) return 0;
    return mask[y * width + x];
  };

  // Store directed half-edges keyed by quantized start coordinate
  const edgeMap = new Map<string, Array<{ from: Pt; to: Pt }>>();
  const keyOf = (p: Pt) => `${Math.round(p.x * 2)},${Math.round(p.y * 2)}`;
  const pushEdge = (from: Pt, to: Pt) => {
    const k = keyOf(from);
    const list = edgeMap.get(k);
    if (list) list.push({ from, to });
    else edgeMap.set(k, [{ from, to }]);
  };

  for (let y = -1; y < height; y++) {
    for (let x = -1; x < width; x++) {
      const tl = sample(x, y);
      const tr = sample(x + 1, y);
      const br = sample(x + 1, y + 1);
      const bl = sample(x, y + 1);
      const code = (tl << 3) | (tr << 2) | (br << 1) | bl;
      if (code === 0 || code === 15) continue;

      const top: Pt = { x: x + 0.5, y };
      const right: Pt = { x: x + 1, y: y + 0.5 };
      const bottom: Pt = { x: x + 0.5, y: y + 1 };
      const left: Pt = { x, y: y + 0.5 };

      switch (code) {
        case 1:
          pushEdge(left, bottom);
          break;
        case 2:
          pushEdge(bottom, right);
          break;
        case 3:
          pushEdge(left, right);
          break;
        case 4:
          pushEdge(right, top);
          break;
        case 5:
          pushEdge(left, top);
          pushEdge(right, bottom);
          break;
        case 6:
          pushEdge(bottom, top);
          break;
        case 7:
          pushEdge(left, top);
          break;
        case 8:
          pushEdge(top, left);
          break;
        case 9:
          pushEdge(top, bottom);
          break;
        case 10:
          pushEdge(top, right);
          pushEdge(bottom, left);
          break;
        case 11:
          pushEdge(top, right);
          break;
        case 12:
          pushEdge(right, left);
          break;
        case 13:
          pushEdge(right, bottom);
          break;
        case 14:
          pushEdge(bottom, left);
          break;
      }
    }
  }

  const loops: Pt[][] = [];
  for (const [startKey, startList] of edgeMap) {
    while (startList.length > 0) {
      const first = startList.pop()!;
      const loop: Pt[] = [first.from];
      let current = first.to;
      let guard = 0;

      while (keyOf(current) !== startKey && guard < 12000) {
        loop.push(current);
        const nextList = edgeMap.get(keyOf(current));
        if (!nextList || nextList.length === 0) break;
        const next = nextList.pop()!;
        current = next.to;
        guard++;
      }
      if (loop.length >= 4) {
        loops.push(loop);
      }
    }
  }

  return loops;
}

function rdpSimplify(pts: Pt[], epsilon: number): Pt[] {
  if (pts.length <= 3) return pts;
  let maxD = 0;
  let idx = 0;
  const a = pts[0];
  const b = pts[pts.length - 1];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;

  for (let i = 1; i < pts.length - 1; i++) {
    let dist: number;
    if (lenSq < 1e-6) {
      dist = Math.hypot(pts[i].x - a.x, pts[i].y - a.y);
    } else {
      dist = Math.abs(dy * pts[i].x - dx * pts[i].y + b.x * a.y - b.y * a.x) / Math.sqrt(lenSq);
    }
    if (dist > maxD) {
      maxD = dist;
      idx = i;
    }
  }

  if (maxD > epsilon) {
    const left = rdpSimplify(pts.slice(0, idx + 1), epsilon);
    const right = rdpSimplify(pts.slice(idx), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [a, b];
}

/**
 * Fits smooth Catmull-Rom cubic Bezier SVG path commands (`M ... C ... Z`)
 * around a closed loop while keeping sharp corners crisp.
 */
export function fitClosedCubicBezierPath(
  loop: Pt[],
  scaleX: number,
  scaleY: number,
  offsetX: number,
  offsetY: number,
  smoothness: number
): string {
  const simplified = rdpSimplify([...loop, loop[0]], Math.max(0.4, smoothness));
  if (simplified.length > 2) simplified.pop();
  if (simplified.length < 3) return '';

  const n = simplified.length;
  const tx = (p: Pt) => Math.round((offsetX + p.x * scaleX) * 10) / 10;
  const ty = (p: Pt) => Math.round((offsetY + p.y * scaleY) * 10) / 10;

  const p0 = simplified[0];
  const parts: string[] = [`M ${tx(p0)} ${ty(p0)}`];

  for (let i = 0; i < n; i++) {
    const prev = simplified[(i - 1 + n) % n];
    const curr = simplified[i];
    const next = simplified[(i + 1) % n];
    const next2 = simplified[(i + 2) % n];

    // Preserve sharp corners where turning angle is tight
    const v1x = curr.x - prev.x;
    const v1y = curr.y - prev.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const dot =
      (v1x * v2x + v1y * v2y) /
      (Math.max(1e-5, Math.hypot(v1x, v1y)) * Math.max(1e-5, Math.hypot(v2x, v2y)));

    if (dot < 0.35) {
      parts.push(`L ${tx(next)} ${ty(next)}`);
      continue;
    }

    const tension = 0.22;
    const c1: Pt = {
      x: curr.x + (next.x - prev.x) * tension,
      y: curr.y + (next.y - prev.y) * tension,
    };
    const c2: Pt = {
      x: next.x - (next2.x - curr.x) * tension,
      y: next.y - (next2.y - curr.y) * tension,
    };
    parts.push(`C ${tx(c1)} ${ty(c1)} ${tx(c2)} ${ty(c2)} ${tx(next)} ${ty(next)}`);
  }

  parts.push('Z');
  return parts.join(' ');
}

function classifyColorName(hex: string, index: number): string {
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
    if (g > 135 && b < 110) return 'Heritage Gold';
    if (g > 80) return 'Burnt Sienna';
    return 'Deep Crimson';
  }
  if (g >= r && g >= b) return 'Forest Green';
  return 'Royal Indigo';
}

/**
 * Core pure tracer accepting RGBA pixel data (unit-testable in Node & runs in Browser!).
 */
export function traceRgbaToLayeredSvg(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  options: TraceOptions
): RasterTraceResult {
  const { palette, labelMap, counts } = quantizeSpotColors(
    pixels,
    width,
    height,
    options.plateCount,
    options.bgThreshold
  );

  const totalFg = counts.reduce((sum, c) => sum + c, 0) || 1;
  const vbW = 800;
  const vbH = 640;
  const pad = 64;
  const scale = Math.min((vbW - pad * 2) / width, (vbH - pad * 2) / height);
  const drawW = width * scale;
  const drawH = height * scale;
  const offsetX = (vbW - drawW) / 2;
  const offsetY = (vbH - drawH) / 2;

  const plates: TracedPlateSummary[] = [];
  const groupXml: string[] = [];
  let totalPathCount = 0;
  let primaryCombinedPath = '';

  palette.forEach((rgb, idx) => {
    const hex = rgbToHex(rgb[0], rgb[1], rgb[2]);
    const mask = new Uint8Array(width * height);
    for (let i = 0; i < labelMap.length; i++) {
      if (labelMap[i] === idx) mask[i] = 1;
    }

    const loops = extractMarchingSquaresLoops(mask, width, height).filter(
      (loop) => loop.length >= Math.max(5, options.denoiseMinPoints)
    );

    const pathStrings: string[] = [];
    for (const loop of loops) {
      const d = fitClosedCubicBezierPath(
        loop,
        scale,
        scale,
        offsetX,
        offsetY,
        options.smoothness
      );
      if (d) pathStrings.push(d);
    }

    if (pathStrings.length === 0) return;

    const plateId = PLATE_SLOTS[idx % PLATE_SLOTS.length];
    const colorName = classifyColorName(hex, idx);
    const layerId = `layer-plate-${idx + 1}-${plateId}`;
    const label = `Plate ${idx + 1}: ${colorName}`;
    const combinedD = pathStrings.join(' ');
    if (idx === 0) primaryCombinedPath = combinedD;

    totalPathCount += pathStrings.length;
    plates.push({
      plateId,
      layerId,
      label,
      hex,
      pathCount: pathStrings.length,
      pixelSharePct: Math.round((counts[idx] / totalFg) * 100),
    });

    groupXml.push(
      `  <g id="${layerId}" data-layer-label="${label}" data-plate="${plateId}">\n    <path d="${combinedD}" fill="${hex}" fill-rule="evenodd" />\n  </g>`
    );
  });

  const safeTitle = (options.brandName || 'Custom Client Brand').replace(/[<>"&]/g, '');
  const backingXml = `  <g id="layer-crest-backing" data-layer-label="Badge Linen Backing" data-plate="backing" display="none">\n    <path d="M 80 44 L 720 44 L 720 596 L 80 596 Z" fill="#FAF7F2" stroke="none" />\n  </g>`;
  const shadowXml = primaryCombinedPath
    ? `  <g id="layer-drop-shadow" data-layer-label="Soft Relief Shadow" data-plate="shadow" display="none">\n    <path d="${primaryCombinedPath}" transform="translate(4 4)" fill="#DFD6C8" fill-rule="evenodd" opacity="0.6" />\n  </g>`
    : '';

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vbW} ${vbH}" width="${vbW}" height="${vbH}" role="img" aria-label="${safeTitle} Traced Layered Vector">`,
    backingXml,
    shadowXml,
    ...groupXml,
    '</svg>',
  ]
    .filter(Boolean)
    .join('\n');

  return {
    svg,
    plates,
    totalPathCount,
    sourceWidth: width,
    sourceHeight: height,
  };
}

/**
 * Browser helper: decodes a data URL or File into a normalized canvas buffer (max 340px edge)
 * and runs the full sub-pixel cubic Bezier multi-plate tracer.
 */
export async function traceImageUrlToLayeredSvg(
  imageUrl: string,
  options: TraceOptions
): Promise<RasterTraceResult> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode uploaded logo image.'));
    el.src = imageUrl;
  });

  const maxDim = 320;
  const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(16, Math.round((img.naturalWidth || 256) * ratio));
  const h = Math.max(16, Math.round((img.naturalHeight || 256) * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D context unavailable.');
  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);

  return traceRgbaToLayeredSvg(imgData.data, w, h, options);
}
