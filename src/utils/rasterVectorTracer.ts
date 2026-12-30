/**
 * Offline client-side High-Resolution Raster-to-Layered-SVG Auto-Tracer.
 * Models Inkscape Trace Bitmap + Color-to-Alpha + Nostalgia 4x sub-pixel cubic Bezier pipeline:
 *  1. Adaptive 2-pass high-resolution bitmap resampling (default 1120px long edge)
 *  2. Color-to-Alpha background unmixing & anti-aliased halo recovery (alpha matte cleanup)
 *  3. Gradient-masked perceptual spot-colour plate quantization (1–6 clean plates, zero grey edge confetti)
 *  4. Sub-pixel interpolated Marching Squares contour extraction (integer edge-ID topology, exact even-odd holes)
 *  5. Corner-aware contour smoothing + RDP simplification + Catmull-Rom cubic Bezier fitting
 *  6. Semantic spatial element grouping so individual shapes/motifs/artifacts can be edited or deleted
 */

export interface TraceOptions {
  /** Number of spot-colour plates to separate (1–6) */
  plateCount: number;
  /** Lightness/distance threshold for stripping paper/white/watermark background (175–252) */
  bgThreshold: number;
  /** Minimum speckle size threshold (maps to physical contour area in high-res mode) */
  denoiseMinPoints: number;
  /** Simplification tolerance in SVG-space pixels (0.5 = ultra-sharp, 2.2 = smooth) */
  smoothness: number;
  /** Optional brand name for SVG accessibility title */
  brandName?: string;
  /** Target longest edge in pixels for high-resolution tracing (default 1120) */
  targetMaxDim?: number;
  /** Unmix paper/background colour from anti-aliased edges via Color-to-Alpha (default true) */
  colorToAlpha?: boolean;
  /** 'elements' splits each plate into editable spatial groups; 'plates' creates 1 <g> per colour */
  separationMode?: 'elements' | 'plates';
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
  elementGroupCount?: number;
  sourceWidth: number;
  sourceHeight: number;
}

interface Pt {
  x: number;
  y: number;
}

interface LoopBbox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

interface AnalyzedLoop {
  pts: Pt[];
  signedArea: number;
  absArea: number;
  bbox: LoopBbox;
}

interface CompoundShape {
  outer: AnalyzedLoop;
  holes: AnalyzedLoop[];
  bbox: LoopBbox;
  area: number;
  pathD: string;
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

function perceptualDistSq(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return 2.0 * dr * dr + 4.0 * dg * dg + 3.0 * db * db;
}

function medianOf(values: number[]): number {
  if (values.length === 0) return 255;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

interface ForegroundExtraction {
  fgMask: Uint8Array;
  coverage: Float32Array;
  unmixedRgb: Uint8ClampedArray;
  coreSamplePixels: Uint8Array;
  isDarkBackdrop: boolean;
}

/**
 * Estimates border backdrop via robust median sampling and applies true Color-to-Alpha
 * background unmixing + boundary halo detection so anti-aliased pixels around thin
 * typography recover their true ink pigment and never spawn grey edge triangles.
 */
function extractColorToAlphaForeground(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  bgThreshold: number,
  useColorToAlpha: boolean
): ForegroundExtraction {
  const total = width * height;
  const fgMask = new Uint8Array(total);
  const coverage = new Float32Array(total);
  const unmixedRgb = new Uint8ClampedArray(total * 3);
  const coreSamplePixels = new Uint8Array(total);

  // Sample border perimeter strips cleanly using median (outlier-resistant)
  const borderR: number[] = [];
  const borderG: number[] = [];
  const borderB: number[] = [];
  let opaqueBorder = 0;

  const sampleBorderAt = (x: number, y: number) => {
    const o = (y * width + x) * 4;
    if (pixels[o + 3] > 200) {
      borderR.push(pixels[o]);
      borderG.push(pixels[o + 1]);
      borderB.push(pixels[o + 2]);
      opaqueBorder++;
    }
  };

  const stepX = Math.max(1, Math.floor(width / 12));
  const stepY = Math.max(1, Math.floor(height / 12));
  for (let x = 0; x < width; x += stepX) {
    sampleBorderAt(x, 0);
    sampleBorderAt(x, height - 1);
  }
  for (let y = 0; y < height; y += stepY) {
    sampleBorderAt(0, y);
    sampleBorderAt(width - 1, y);
  }

  const hasOpaqueBackdrop = opaqueBorder >= Math.max(4, Math.floor((borderR.length || 1) * 0.6));
  const bgR = hasOpaqueBackdrop ? medianOf(borderR) : 255;
  const bgG = hasOpaqueBackdrop ? medianOf(borderG) : 255;
  const bgB = hasOpaqueBackdrop ? medianOf(borderB) : 255;
  const bgLuma = 0.299 * bgR + 0.587 * bgG + 0.114 * bgB;
  const bgChroma = Math.max(bgR, bgG, bgB) - Math.min(bgR, bgG, bgB);
  const isDarkBackdrop = hasOpaqueBackdrop && bgLuma < 56 && bgChroma < 34;

  let matchingBorder = 0;
  for (let i = 0; i < borderR.length; i++) {
    if (Math.hypot(borderR[i] - bgR, borderG[i] - bgG, borderB[i] - bgB) < 28) {
      matchingBorder++;
    }
  }
  const hasConsistentBorder =
    borderR.length > 0 && matchingBorder / borderR.length >= 0.62;

  const bgDistCutoff = Math.max(18, (255 - bgThreshold) * 1.35);
  const softSpan = useColorToAlpha ? Math.max(24, bgDistCutoff * 1.15) : 4;

  // Compute raw paper/background separation and true Color-to-Alpha opacity first
  const rawC2aAlpha = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const o = i * 4;
    const rawAlpha = pixels[o + 3] / 255;
    if (rawAlpha < 0.12) continue;

    const r = pixels[o];
    const g = pixels[o + 1];
    const b = pixels[o + 2];
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);
    const distFromBg = Math.hypot(r - bgR, g - bgG, b - bgB);

    let matteCov = 1;
    if (hasConsistentBorder) {
      if (isDarkBackdrop) {
        if (distFromBg <= bgDistCutoff) continue;
        if (distFromBg < bgDistCutoff + softSpan) {
          matteCov = (distFromBg - bgDistCutoff) / softSpan;
        }
      } else {
        const neutralPaper = chroma < 28 && luma >= bgThreshold;
        if (neutralPaper && distFromBg < bgDistCutoff * 1.9) continue;
        if (distFromBg <= bgDistCutoff) continue;

        if (useColorToAlpha && chroma < 32 && luma > bgThreshold - 42 && bgLuma > 180) {
          matteCov = Math.max(0, Math.min(1, (bgThreshold - luma) / 42));
        } else if (distFromBg < bgDistCutoff + softSpan) {
          matteCov = Math.max(0, Math.min(1, (distFromBg - bgDistCutoff) / softSpan));
        }
      }
    } else if (!isDarkBackdrop && chroma < 24 && luma >= bgThreshold) {
      continue;
    }

    const effCov = Math.max(0, Math.min(1, rawAlpha * matteCov));
    if (effCov < 0.15) continue;

    fgMask[i] = 1;
    coverage[i] = effCov;

    // Store true Color-to-Alpha opacity against backdrop for edge fringe unmixing
    if (hasOpaqueBackdrop) {
      const aR = r < bgR ? (bgR - r) / Math.max(1, bgR) : (r - bgR) / Math.max(1, 255 - bgR);
      const aG = g < bgG ? (bgG - g) / Math.max(1, bgG) : (g - bgG) / Math.max(1, 255 - bgG);
      const aB = b < bgB ? (bgB - b) / Math.max(1, bgB) : (b - bgB) / Math.max(1, 255 - bgB);
      rawC2aAlpha[i] = Math.max(0.05, Math.min(1, Math.max(aR, aG, aB)));
    } else {
      rawC2aAlpha[i] = rawAlpha;
    }

    const uo = i * 3;
    unmixedRgb[uo] = r;
    unmixedRgb[uo + 1] = g;
    unmixedRgb[uo + 2] = b;
  }

  // Detect interior solid core pixels (flat colour, surrounded by foreground) BEFORE unmixing halos
  for (let y = 1; y < height - 1; y++) {
    const row = y * width;
    for (let x = 1; x < width - 1; x++) {
      const i = row + x;
      if (!fgMask[i] || coverage[i] < 0.88) continue;
      if (!fgMask[i - 1] || !fgMask[i + 1] || !fgMask[i - width] || !fgMask[i + width]) {
        continue;
      }
      const oL = (i - 1) * 3;
      const oR = (i + 1) * 3;
      const oU = (i - width) * 3;
      const oD = (i + width) * 3;
      const grad =
        Math.abs(unmixedRgb[oR] - unmixedRgb[oL]) +
        Math.abs(unmixedRgb[oR + 1] - unmixedRgb[oL + 1]) +
        Math.abs(unmixedRgb[oR + 2] - unmixedRgb[oL + 2]) +
        Math.abs(unmixedRgb[oD] - unmixedRgb[oU]) +
        Math.abs(unmixedRgb[oD + 1] - unmixedRgb[oU + 1]) +
        Math.abs(unmixedRgb[oD + 2] - unmixedRgb[oU + 2]);
      if (grad < 68) {
        coreSamplePixels[i] = 1;
      }
    }
  }

  // Second pass: unmix anti-aliased edge/halo pixels (including mid-grey luma 95..205 fringes!)
  // via GIMP/Inkscape Color-to-Alpha while keeping solid flat core fills untouched.
  if (useColorToAlpha && hasOpaqueBackdrop && !isDarkBackdrop && bgLuma > 180) {
    for (let y = 0; y < height; y++) {
      const row = y * width;
      for (let x = 0; x < width; x++) {
        const i = row + x;
        if (!fgMask[i] || coreSamplePixels[i]) continue;

        const uo = i * 3;
        const r = unmixedRgb[uo];
        const g = unmixedRgb[uo + 1];
        const b = unmixedRgb[uo + 2];
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        const chroma = Math.max(r, g, b) - Math.min(r, g, b);

        // Check if this non-core pixel sits on a transition next to paper or darker/richer ink
        let touchesPaper = x === 0 || y === 0 || x === width - 1 || y === height - 1;
        let hasDarkerOrRicherNeighbor = false;
        const rMin = Math.max(0, y - 1);
        const rMax = Math.min(height - 1, y + 1);
        const cMin = Math.max(0, x - 1);
        const cMax = Math.min(width - 1, x + 1);
        for (let ny = rMin; ny <= rMax; ny++) {
          for (let nx = cMin; nx <= cMax; nx++) {
            const ni = ny * width + nx;
            if (!fgMask[ni]) {
              touchesPaper = true;
            } else {
              const no = ni * 3;
              const nLuma = 0.299 * unmixedRgb[no] + 0.587 * unmixedRgb[no + 1] + 0.114 * unmixedRgb[no + 2];
              const nChroma =
                Math.max(unmixedRgb[no], unmixedRgb[no + 1], unmixedRgb[no + 2]) -
                Math.min(unmixedRgb[no], unmixedRgb[no + 1], unmixedRgb[no + 2]);
              if (nLuma + 28 < luma || nChroma > chroma + 28) {
                hasDarkerOrRicherNeighbor = true;
              }
            }
          }
        }

        const isEdgeFringe =
          coverage[i] < 0.96 || (touchesPaper && luma > 85) || (hasDarkerOrRicherNeighbor && luma > 95);

        if (isEdgeFringe) {
          const alpha = Math.max(0.24, Math.min(0.95, rawC2aAlpha[i]));
          unmixedRgb[uo] = Math.max(0, Math.min(255, Math.round((r - (1 - alpha) * bgR) / alpha)));
          unmixedRgb[uo + 1] = Math.max(0, Math.min(255, Math.round((g - (1 - alpha) * bgG) / alpha)));
          unmixedRgb[uo + 2] = Math.max(0, Math.min(255, Math.round((b - (1 - alpha) * bgB) / alpha)));

          // Keep thin anti-aliased dark/ink typography hairlines >= 0.52 so 1px stems never break!
          if (rawC2aAlpha[i] >= 0.28) {
            coverage[i] = Math.max(coverage[i], Math.min(0.86, 0.44 + rawC2aAlpha[i] * 0.55));
          } else {
            coverage[i] = Math.min(coverage[i], rawC2aAlpha[i] * 1.45);
          }
        }
      }
    }
  } else if (useColorToAlpha && hasOpaqueBackdrop) {
    for (let i = 0; i < total; i++) {
      if (!fgMask[i] || coverage[i] >= 0.96) continue;
      const denom = Math.max(0.26, coverage[i]);
      const uo = i * 3;
      unmixedRgb[uo] = Math.max(0, Math.min(255, Math.round((unmixedRgb[uo] - (1 - coverage[i]) * bgR) / denom)));
      unmixedRgb[uo + 1] = Math.max(0, Math.min(255, Math.round((unmixedRgb[uo + 1] - (1 - coverage[i]) * bgG) / denom)));
      unmixedRgb[uo + 2] = Math.max(0, Math.min(255, Math.round((unmixedRgb[uo + 2] - (1 - coverage[i]) * bgB) / denom)));
    }
  }

  return { fgMask, coverage, unmixedRgb, coreSamplePixels, isDarkBackdrop };
}

/**
 * Quantizes foreground RGBA pixels into K representative spot colours using
 * Color-to-Alpha unmixing, interior gradient masking, farthest-point seeding,
 * and topological edge-halo plate merging so no grey fringe plates survive.
 */
export function quantizeSpotColors(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  k: number,
  bgThreshold: number,
  colorToAlpha = true
): {
  palette: Array<[number, number, number]>;
  labelMap: Int8Array;
  counts: number[];
  coverage: Float32Array;
} {
  const total = width * height;
  const labelMap = new Int8Array(total).fill(-1);
  const { fgMask, coverage, unmixedRgb, coreSamplePixels } = extractColorToAlphaForeground(
    pixels,
    width,
    height,
    bgThreshold,
    colorToAlpha
  );

  const coreIndices: number[] = [];
  const allFgIndices: number[] = [];
  for (let i = 0; i < total; i++) {
    if (!fgMask[i]) continue;
    allFgIndices.push(i);
    if (coreSamplePixels[i]) coreIndices.push(i);
  }

  if (allFgIndices.length === 0) {
    return { palette: [[11, 11, 11]], labelMap, counts: [0], coverage };
  }

  const pool = coreIndices.length >= Math.min(60, allFgIndices.length * 0.12) ? coreIndices : allFgIndices;
  const maxSamples = 7000;
  const stride = Math.max(1, Math.floor(pool.length / maxSamples));
  const fgSamples: Array<[number, number, number]> = [];
  for (let idx = 0; idx < pool.length && fgSamples.length < maxSamples; idx += stride) {
    const p = pool[idx] * 3;
    fgSamples.push([unmixedRgb[p], unmixedRgb[p + 1], unmixedRgb[p + 2]]);
  }

  const targetK = Math.max(1, Math.min(6, k));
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
    let bestScore = -1;
    for (const s of fgSamples) {
      let minD = Infinity;
      for (const c of centers) {
        const d = perceptualDistSq(s[0], s[1], s[2], c[0], c[1], c[2]);
        if (d < minD) minD = d;
      }
      const sChroma = Math.max(s[0], s[1], s[2]) - Math.min(s[0], s[1], s[2]);
      const weighted = minD * (1 + sChroma / 220);
      if (weighted > bestScore) {
        bestScore = weighted;
        bestPt = s;
      }
    }
    if (!bestPt || bestScore < 4200) break;
    centers.push([...bestPt]);
  }

  for (let iter = 0; iter < 8; iter++) {
    const sums = centers.map(() => [0, 0, 0, 0]);
    for (const s of fgSamples) {
      let best = 0;
      let bestD = Infinity;
      for (let c = 0; c < centers.length; c++) {
        const d = perceptualDistSq(s[0], s[1], s[2], centers[c][0], centers[c][1], centers[c][2]);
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
    const o = i * 3;
    const r = unmixedRgb[o];
    const g = unmixedRgb[o + 1];
    const b = unmixedRgb[o + 2];
    let best = 0;
    let bestD = Infinity;
    for (let c = 0; c < centers.length; c++) {
      const d = perceptualDistSq(r, g, b, centers[c][0], centers[c][1], centers[c][2]);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    labelMap[i] = best;
    counts[best]++;
  }

  // Merge spurious neutral edge-halo clusters:
  // Any small neutral lighter cluster whose pixels mostly sit directly touching another core plate is anti-aliased fringe.
  const totalFgCount = allFgIndices.length || 1;
  const adjacentPlateCounts = Array.from({ length: centers.length }, () => new Array(centers.length).fill(0));
  const boundaryTotals = new Array(centers.length).fill(0);

  if (centers.length > 1) {
    for (let y = 1; y < height - 1; y++) {
      const row = y * width;
      for (let x = 1; x < width - 1; x++) {
        const i = row + x;
        const lbl = labelMap[i];
        if (lbl < 0) continue;
        const nbs = [labelMap[i - 1], labelMap[i + 1], labelMap[i - width], labelMap[i + width]];
        let touchesOther = false;
        for (const nLbl of nbs) {
          if (nLbl >= 0 && nLbl !== lbl) {
            adjacentPlateCounts[lbl][nLbl]++;
            touchesOther = true;
          }
        }
        if (touchesOther) boundaryTotals[lbl]++;
      }
    }
  }

  const activeCenters = centers.map((rgb, idx) => ({
    rgb,
    idx,
    count: counts[idx],
    luma: 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2],
    chroma: Math.max(...rgb) - Math.min(...rgb),
  }));

  const mergedInto = new Map<number, number>();
  for (let i = 0; i < activeCenters.length; i++) {
    const c = activeCenters[i];
    if (c.count === 0) continue;
    const share = c.count / totalFgCount;
    const boundaryShare = boundaryTotals[i] / Math.max(1, c.count);
    const isLightNeutralHalo =
      c.chroma < 28 &&
      c.luma > 95 &&
      ((share < 0.015) || (share < 0.14 && boundaryShare > 0.36));

    if (isLightNeutralHalo) {
      let bestTarget = -1;
      let bestAdj = -1;
      for (let j = 0; j < activeCenters.length; j++) {
        if (i === j || activeCenters[j].count <= c.count) continue;
        if (adjacentPlateCounts[i][j] > bestAdj) {
          bestAdj = adjacentPlateCounts[i][j];
          bestTarget = j;
        }
      }
      if (bestTarget >= 0 && (bestAdj > 0 || share < 0.015)) {
        mergedInto.set(i, bestTarget);
      }
    }
  }

  if (mergedInto.size > 0) {
    counts.fill(0);
    for (let i = 0; i < total; i++) {
      const lbl = labelMap[i];
      if (lbl < 0) continue;
      let target = lbl;
      let guard = 0;
      while (mergedInto.has(target) && guard++ < 6) {
        target = mergedInto.get(target)!;
      }
      labelMap[i] = target;
      counts[target]++;
    }
  }

  // Clean 2-pass anti-alias fringe snapping so edge pixels inherit adjacent solid plate colour
  if (centers.length > 1) {
    for (let pass = 0; pass < 2; pass++) {
      const nextLabels = new Int8Array(labelMap);
      for (let y = 1; y < height - 1; y++) {
        const row = y * width;
        for (let x = 1; x < width - 1; x++) {
          const i = row + x;
          if (!fgMask[i] || coreSamplePixels[i]) continue;
          let topIdx = -1;
          let topScore = 0;
          const tally: Record<number, number> = {};
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const ni = (y + dy) * width + (x + dx);
              const nl = labelMap[ni];
              if (nl >= 0 && (coreSamplePixels[ni] || coverage[ni] >= 0.85)) {
                tally[nl] = (tally[nl] || 0) + (coreSamplePixels[ni] ? 2 : 1);
                if (tally[nl] > topScore) {
                  topScore = tally[nl];
                  topIdx = nl;
                }
              }
            }
          }
          if (topIdx >= 0 && topIdx !== labelMap[i] && topScore >= 3) {
            nextLabels[i] = topIdx;
          }
        }
      }
      labelMap.set(nextLabels);
    }
    counts.fill(0);
    for (let i = 0; i < total; i++) {
      if (labelMap[i] >= 0) counts[labelMap[i]]++;
    }
  }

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
    coverage,
  };
}

function interpIso(v0: number, v1: number, iso = 0.5): number {
  const denom = v1 - v0;
  if (Math.abs(denom) < 1e-4) return 0.5;
  const t = (iso - v0) / denom;
  return Math.max(0.06, Math.min(0.94, t));
}

/**
 * Extracts closed sub-pixel polygon loops from either a binary Uint8Array mask or a
 * continuous Float32Array coverage field using exact integer grid-edge ID Marching Squares.
 */
export function extractMarchingSquaresLoops(
  mask: Uint8Array | Float32Array,
  width: number,
  height: number
): Pt[][] {
  const sample = (x: number, y: number): number => {
    if (x < 0 || y < 0 || x >= width || y >= height) return 0;
    return mask[y * width + x];
  };

  const stride = width + 2;
  // Grid edge IDs: horizontal top edge of cell (x,y) is ((y+1)*stride+(x+1))*2;
  // vertical left edge of cell (x,y) is ((y+1)*stride+(x+1))*2 + 1
  const hId = (x: number, y: number) => ((y + 1) * stride + (x + 1)) * 2;
  const vId = (x: number, y: number) => ((y + 1) * stride + (x + 1)) * 2 + 1;

  interface HalfEdge {
    fromId: number;
    toId: number;
    fromPt: Pt;
    toPt: Pt;
  }

  const edgeMap = new Map<number, HalfEdge[]>();
  const pushEdge = (fromId: number, toId: number, fromPt: Pt, toPt: Pt) => {
    const list = edgeMap.get(fromId);
    const edge: HalfEdge = { fromId, toId, fromPt, toPt };
    if (list) list.push(edge);
    else edgeMap.set(fromId, [edge]);
  };

  const isBinary = mask instanceof Uint8Array;

  for (let y = -1; y < height; y++) {
    for (let x = -1; x < width; x++) {
      const tlV = sample(x, y);
      const trV = sample(x + 1, y);
      const brV = sample(x + 1, y + 1);
      const blV = sample(x, y + 1);

      const tl = tlV >= 0.5 ? 1 : 0;
      const tr = trV >= 0.5 ? 1 : 0;
      const br = brV >= 0.5 ? 1 : 0;
      const bl = blV >= 0.5 ? 1 : 0;
      const code = (tl << 3) | (tr << 2) | (br << 1) | bl;
      if (code === 0 || code === 15) continue;

      const top: Pt = { x: x + (isBinary ? 0.5 : interpIso(tlV, trV)), y };
      const right: Pt = { x: x + 1, y: y + (isBinary ? 0.5 : interpIso(trV, brV)) };
      const bottom: Pt = { x: x + (isBinary ? 0.5 : interpIso(blV, brV)), y: y + 1 };
      const left: Pt = { x, y: y + (isBinary ? 0.5 : interpIso(tlV, blV)) };

      const idTop = hId(x, y);
      const idRight = vId(x + 1, y);
      const idBottom = hId(x, y + 1);
      const idLeft = vId(x, y);

      switch (code) {
        case 1:
          pushEdge(idLeft, idBottom, left, bottom);
          break;
        case 2:
          pushEdge(idBottom, idRight, bottom, right);
          break;
        case 3:
          pushEdge(idLeft, idRight, left, right);
          break;
        case 4:
          pushEdge(idRight, idTop, right, top);
          break;
        case 5: {
          const center = 0.25 * (tlV + trV + brV + blV);
          if (center >= 0.5) {
            pushEdge(idLeft, idBottom, left, bottom);
            pushEdge(idRight, idTop, right, top);
          } else {
            pushEdge(idLeft, idTop, left, top);
            pushEdge(idRight, idBottom, right, bottom);
          }
          break;
        }
        case 6:
          pushEdge(idBottom, idTop, bottom, top);
          break;
        case 7:
          pushEdge(idLeft, idTop, left, top);
          break;
        case 8:
          pushEdge(idTop, idLeft, top, left);
          break;
        case 9:
          pushEdge(idTop, idBottom, top, bottom);
          break;
        case 10: {
          const center = 0.25 * (tlV + trV + brV + blV);
          if (center >= 0.5) {
            pushEdge(idBottom, idRight, bottom, right);
            pushEdge(idTop, idLeft, top, left);
          } else {
            pushEdge(idTop, idRight, top, right);
            pushEdge(idBottom, idLeft, bottom, left);
          }
          break;
        }
        case 11:
          pushEdge(idTop, idRight, top, right);
          break;
        case 12:
          pushEdge(idRight, idLeft, right, left);
          break;
        case 13:
          pushEdge(idRight, idBottom, right, bottom);
          break;
        case 14:
          pushEdge(idBottom, idLeft, bottom, left);
          break;
      }
    }
  }

  const loops: Pt[][] = [];
  for (const [startId, startList] of edgeMap) {
    while (startList.length > 0) {
      const first = startList.pop()!;
      const loop: Pt[] = [first.fromPt];
      let currentId = first.toId;
      let currentPt = first.toPt;
      let guard = 0;

      while (currentId !== startId && guard < 250000) {
        loop.push(currentPt);
        const nextList = edgeMap.get(currentId);
        if (!nextList || nextList.length === 0) break;
        const next = nextList.pop()!;
        currentId = next.toId;
        currentPt = next.toPt;
        guard++;
      }

      if (loop.length >= 4) {
        loops.push(loop);
      }
    }
  }

  return loops;
}

/**
 * Shrinkage-free Taubin contour fairing (lambda + mu passes) that removes
 * pixel-grid stair-steps along glyph bowls while keeping geometric corners sharp.
 */
function smoothContourPoints(pts: Pt[]): Pt[] {
  const n = pts.length;
  if (n < 14) return pts;

  const step = Math.min(4, Math.max(2, Math.floor(n / 14)));
  const isCorner = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const pPrev = pts[(i - step + n) % n];
    const pCurr = pts[i];
    const pNext = pts[(i + step) % n];
    const v1x = pCurr.x - pPrev.x;
    const v1y = pCurr.y - pPrev.y;
    const v2x = pNext.x - pCurr.x;
    const v2y = pNext.y - pCurr.y;
    const dot =
      (v1x * v2x + v1y * v2y) /
      (Math.max(1e-5, Math.hypot(v1x, v1y)) * Math.max(1e-5, Math.hypot(v2x, v2y)));
    if (dot < 0.56) {
      isCorner[i] = 1;
    }
  }

  let curr = pts;
  const weights = [0.46, -0.32, 0.42, -0.28];
  for (const w of weights) {
    const next = new Array<Pt>(n);
    for (let i = 0; i < n; i++) {
      if (isCorner[i]) {
        next[i] = curr[i];
      } else {
        const pPrev = curr[(i - 1 + n) % n];
        const pCurr = curr[i];
        const pNext = curr[(i + 1) % n];
        const avgX = 0.5 * (pPrev.x + pNext.x);
        const avgY = 0.5 * (pPrev.y + pNext.y);
        next[i] = {
          x: pCurr.x + w * (avgX - pCurr.x),
          y: pCurr.y + w * (avgY - pCurr.y),
        };
      }
    }
    curr = next;
  }

  return curr;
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

function maxSpanDeviation(pts: Pt[]): number {
  if (pts.length <= 2) return 0;
  const a = pts[0];
  const b = pts[pts.length - 1];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  let maxD = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d =
      lenSq < 1e-6
        ? Math.hypot(pts[i].x - a.x, pts[i].y - a.y)
        : Math.abs(dy * pts[i].x - dx * pts[i].y + b.x * a.y - b.y * a.x) / Math.sqrt(lenSq);
    if (d > maxD) maxD = d;
  }
  return maxD;
}

/**
 * Finds true geometric corner vertices (e.g. serif tips, apexes, stem junctions)
 * over a chord-distance window while ignoring tiny 1px sub-pixel jitter.
 */
function findSharpCornerIndices(pts: Pt[], minWindowPx = 2.2): number[] {
  const n = pts.length;
  if (n < 6) return [];

  const dots = new Float64Array(n).fill(1);
  for (let i = 0; i < n; i++) {
    const c = pts[i];
    let backDist = 0;
    let bi = i;
    for (let s = 1; s <= 7 && s < n - 1; s++) {
      bi = (i - s + n) % n;
      backDist = Math.hypot(c.x - pts[bi].x, c.y - pts[bi].y);
      if (backDist >= minWindowPx) break;
    }

    let fwdDist = 0;
    let fi = i;
    for (let s = 1; s <= 7 && s < n - 1; s++) {
      fi = (i + s) % n;
      fwdDist = Math.hypot(pts[fi].x - c.x, pts[fi].y - c.y);
      if (fwdDist >= minWindowPx) break;
    }

    const v1x = c.x - pts[bi].x;
    const v1y = c.y - pts[bi].y;
    const v2x = pts[fi].x - c.x;
    const v2y = pts[fi].y - c.y;
    const l1 = Math.hypot(v1x, v1y);
    const l2 = Math.hypot(v2x, v2y);
    if (l1 > 1e-4 && l2 > 1e-4) {
      dots[i] = (v1x * v2x + v1y * v2y) / (l1 * l2);
    }
  }

  const corners: number[] = [];
  for (let i = 0; i < n; i++) {
    if (dots[i] < 0.64) {
      // Only keep the sharpest vertex inside a 2-step neighborhood
      const dM2 = dots[(i - 2 + n) % n];
      const dM1 = dots[(i - 1 + n) % n];
      const dP1 = dots[(i + 1) % n];
      const dP2 = dots[(i + 2) % n];
      if (dots[i] <= dM1 && dots[i] <= dP1 && dots[i] <= dM2 && dots[i] <= dP2) {
        if (corners.length === 0 || i - corners[corners.length - 1] >= 2) {
          corners.push(i);
        }
      }
    }
  }

  // Handle wrap-around proximity between last and first corner
  if (corners.length > 1 && n - corners[corners.length - 1] + corners[0] < 2) {
    corners.pop();
  }

  return corners;
}

function unitVec(dx: number, dy: number): Pt {
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return { x: 1, y: 0 };
  return { x: dx / len, y: dy / len };
}

/**
 * TTF-Font-Sharp Curve & Corner Fitter:
 *  - Detects crisp serif/stem corners (`C0` cusps)
 *  - Emits exact straight `L` lines for flat stems, serifs & diagonals
 *  - Fits chord-length-scaled `G1`-smooth cubic Beziers (`C`) for bowls & curves
 *    with zero uniform Catmull-Rom overshoot or straight chords cutting through ovals.
 */
export function fitClosedCubicBezierPath(
  loop: Pt[],
  scaleX: number,
  scaleY: number,
  offsetX: number,
  offsetY: number,
  smoothness: number
): string {
  const isDetailed = loop.length >= 14;
  const faired = isDetailed ? smoothContourPoints(loop) : loop;

  // Compute source-space curve tolerance (much tighter than legacy polygon eps so small TTF bowls stay round!)
  const normScale = Math.max(0.55, Math.min(2.2, scaleX));
  const curveEps = isDetailed
    ? Math.max(0.18, Math.min(0.46, (smoothness * 0.42) / normScale))
    : Math.max(0.32, smoothness / normScale);
  const straightTol = Math.max(0.24, Math.min(0.55, curveEps * 1.15));

  const tx = (p: Pt) => Math.round((offsetX + p.x * scaleX) * 100) / 100;
  const ty = (p: Pt) => Math.round((offsetY + p.y * scaleY) * 100) / 100;

  const corners = findSharpCornerIndices(faired, isDetailed ? 2.2 : 1.0);

  // Case 1: Smooth closed contour with 0 corners (e.g. 'O', 'C', 'S', dot, inner counter hole)
  if (corners.length < 2) {
    const simplified = rdpSimplify([...faired, faired[0]], curveEps);
    if (simplified.length > 2) simplified.pop();
    if (simplified.length < 3) return '';

    const n = simplified.length;
    const parts: string[] = [`M ${tx(simplified[0])} ${ty(simplified[0])}`];
    for (let i = 0; i < n; i++) {
      const prev = simplified[(i - 1 + n) % n];
      const curr = simplified[i];
      const next = simplified[(i + 1) % n];
      const next2 = simplified[(i + 2) % n];

      const segLen = Math.hypot(next.x - curr.x, next.y - curr.y);
      const t1 = unitVec(next.x - prev.x, next.y - prev.y);
      const t2 = unitVec(next2.x - curr.x, next2.y - curr.y);
      const h = segLen * 0.34;
      const c1: Pt = { x: curr.x + t1.x * h, y: curr.y + t1.y * h };
      const c2: Pt = { x: next.x - t2.x * h, y: next.y - t2.y * h };
      parts.push(`C ${tx(c1)} ${ty(c1)} ${tx(c2)} ${ty(c2)} ${tx(next)} ${ty(next)}`);
    }
    parts.push('Z');
    return parts.join(' ');
  }

  // Case 2: Corner-anchored font glyph spans (crisp cusps + straight `L` stems + smooth `C` arches)
  const n = faired.length;
  const parts: string[] = [`M ${tx(faired[corners[0]])} ${ty(faired[corners[0]])}`];

  for (let cIdx = 0; cIdx < corners.length; cIdx++) {
    const startIdx = corners[cIdx];
    const endIdx = corners[(cIdx + 1) % corners.length];
    const spanPts: Pt[] = [faired[startIdx]];
    let k = startIdx;
    let guard = 0;
    while (k !== endIdx && guard++ <= n) {
      k = (k + 1) % n;
      spanPts.push(faired[k]);
    }

    if (spanPts.length < 2) continue;
    const endPt = spanPts[spanPts.length - 1];

    // If span lies cleanly along a straight line, emit exact straight `L` (ruler-sharp stems/serifs)
    if (spanPts.length <= 2 || maxSpanDeviation(spanPts) <= straightTol) {
      parts.push(`L ${tx(endPt)} ${ty(endPt)}`);
      continue;
    }

    const sub = rdpSimplify(spanPts, curveEps);
    if (sub.length <= 2) {
      parts.push(`L ${tx(endPt)} ${ty(endPt)}`);
      continue;
    }

    const m = sub.length;
    for (let j = 0; j < m - 1; j++) {
      const curr = sub[j];
      const next = sub[j + 1];
      const segLen = Math.hypot(next.x - curr.x, next.y - curr.y);
      const h = segLen * 0.34;

      const t1 =
        j === 0
          ? unitVec(next.x - curr.x, next.y - curr.y)
          : unitVec(next.x - sub[j - 1].x, next.y - sub[j - 1].y);

      const t2 =
        j + 1 === m - 1
          ? unitVec(next.x - curr.x, next.y - curr.y)
          : unitVec(sub[j + 2].x - curr.x, sub[j + 2].y - curr.y);

      const c1: Pt = { x: curr.x + t1.x * h, y: curr.y + t1.y * h };
      const c2: Pt = { x: next.x - t2.x * h, y: next.y - t2.y * h };
      parts.push(`C ${tx(c1)} ${ty(c1)} ${tx(c2)} ${ty(c2)} ${tx(next)} ${ty(next)}`);
    }
  }

  parts.push('Z');
  return parts.join(' ');
}

function classifyColorName(hex: string): string {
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

function mapColorToSpotPlateSlot(
  hex: string,
  fallbackIndex: number,
  usedPrimarySlots: Set<'ink' | 'green' | 'burgundy' | 'gold'>
): 'ink' | 'green' | 'burgundy' | 'gold' {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const chroma = max - min;

  if (chroma < 26 && !usedPrimarySlots.has('ink')) {
    return 'ink';
  }
  if (r > g + 25 && r > b + 20) {
    if (g > 135 && !usedPrimarySlots.has('gold')) return 'gold';
    if (!usedPrimarySlots.has('burgundy')) return 'burgundy';
  }
  if (g >= r && g >= b && chroma >= 20 && !usedPrimarySlots.has('green')) {
    return 'green';
  }
  const slot = PLATE_SLOTS[fallbackIndex % PLATE_SLOTS.length];
  if (!usedPrimarySlots.has(slot)) return slot;
  return PLATE_SLOTS.find((s) => !usedPrimarySlots.has(s)) ?? slot;
}

function polygonSignedArea(pts: Pt[]): number {
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return sum * 0.5;
}

function computeLoopBbox(pts: Pt[]): LoopBbox {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY };
}

function pointInLoop(pt: Pt, pts: Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].x;
    const yi = pts[i].y;
    const xj = pts[j].x;
    const yj = pts[j].y;
    const intersect =
      yi > pt.y !== yj > pt.y &&
      pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Binds outer loops and their enclosed counter-holes into self-contained
 * compound shapes so letters (`O`, `U`, windows, loops) never lose their holes
 * when individual elements are moved, hidden, or deleted.
 */
function buildCompoundShapes(
  loops: Pt[][],
  scale: number,
  offsetX: number,
  offsetY: number,
  smoothness: number,
  minAreaPx2: number
): CompoundShape[] {
  const analyzed: AnalyzedLoop[] = [];
  for (const pts of loops) {
    const signedArea = polygonSignedArea(pts);
    const absArea = Math.abs(signedArea);
    if (absArea < minAreaPx2) continue;
    analyzed.push({
      pts,
      signedArea,
      absArea,
      bbox: computeLoopBbox(pts),
    });
  }

  // Sort largest area first so containers always precede nested holes
  analyzed.sort((a, b) => b.absArea - a.absArea);

  const depth = new Array(analyzed.length).fill(0);
  const parentIdx = new Array(analyzed.length).fill(-1);

  for (let i = 0; i < analyzed.length; i++) {
    const child = analyzed[i];
    const probe = child.pts[0];
    let bestParent = -1;
    let nesting = 0;
    for (let j = i - 1; j >= 0; j--) {
      const cand = analyzed[j];
      if (
        probe.x >= cand.bbox.minX &&
        probe.x <= cand.bbox.maxX &&
        probe.y >= cand.bbox.minY &&
        probe.y <= cand.bbox.maxY &&
        pointInLoop(probe, cand.pts)
      ) {
        nesting++;
        if (bestParent === -1) bestParent = j;
      }
    }
    depth[i] = nesting;
    parentIdx[i] = bestParent;
  }

  const shapeByOuterIdx = new Map<number, { outer: AnalyzedLoop; holes: AnalyzedLoop[] }>();
  for (let i = 0; i < analyzed.length; i++) {
    if (depth[i] % 2 === 0) {
      shapeByOuterIdx.set(i, { outer: analyzed[i], holes: [] });
    } else if (parentIdx[i] >= 0) {
      // Attach odd-depth hole to its immediate enclosing even-depth outer shell
      let p = parentIdx[i];
      while (p >= 0 && depth[p] % 2 !== 0) {
        p = parentIdx[p];
      }
      const host = shapeByOuterIdx.get(p);
      if (host) {
        host.holes.push(analyzed[i]);
      }
    }
  }

  const result: CompoundShape[] = [];
  for (const { outer, holes } of shapeByOuterIdx.values()) {
    const outerD = fitClosedCubicBezierPath(outer.pts, scale, scale, offsetX, offsetY, smoothness);
    if (!outerD) continue;
    const dParts = [outerD];
    for (const h of holes) {
      const hd = fitClosedCubicBezierPath(h.pts, scale, scale, offsetX, offsetY, smoothness);
      if (hd) dParts.push(hd);
    }
    result.push({
      outer,
      holes,
      bbox: outer.bbox,
      area: outer.absArea,
      pathD: dParts.join(' '),
    });
  }

  return result;
}

function boxesOverlapWithPad(a: LoopBbox, b: LoopBbox, pad: number): boolean {
  return !(
    a.maxX + pad < b.minX ||
    a.minX - pad > b.maxX ||
    a.maxY + pad < b.minY ||
    a.minY - pad > b.maxY
  );
}

function describeSpatialZone(box: LoopBbox, width: number, height: number): string {
  const cx = (box.minX + box.maxX) / 2 / Math.max(1, width);
  const cy = (box.minY + box.maxY) / 2 / Math.max(1, height);
  const v = cy < 0.34 ? 'Upper' : cy > 0.66 ? 'Lower' : 'Center';
  const h = cx < 0.33 ? 'Left' : cx > 0.67 ? 'Right' : '';
  return h ? `${v} ${h}` : v;
}

/**
 * Clusters compound shapes within a plate by spatial proximity so separate words,
 * motifs, icons, or stray edge artifacts become individually editable/deletable <g> layers.
 */
function clusterShapesSpatially(
  shapes: CompoundShape[],
  width: number,
  height: number,
  maxClustersPerPlate = 7
): Array<{ shapes: CompoundShape[]; bbox: LoopBbox; area: number }> {
  if (shapes.length <= 1) {
    return shapes.map((s) => ({ shapes: [s], bbox: { ...s.bbox }, area: s.area }));
  }

  const gapX = Math.max(6, width * 0.022);
  const gapY = Math.max(5, height * 0.018);
  const pad = Math.min(gapX, gapY);

  const visited = new Uint8Array(shapes.length);
  const clusters: Array<{ shapes: CompoundShape[]; bbox: LoopBbox; area: number }> = [];

  for (let i = 0; i < shapes.length; i++) {
    if (visited[i]) continue;
    visited[i] = 1;
    const queue = [i];
    const group: CompoundShape[] = [];
    const bbox: LoopBbox = { ...shapes[i].bbox };
    let area = 0;

    while (queue.length > 0) {
      const currIdx = queue.pop()!;
      const curr = shapes[currIdx];
      group.push(curr);
      area += curr.area;
      if (curr.bbox.minX < bbox.minX) bbox.minX = curr.bbox.minX;
      if (curr.bbox.minY < bbox.minY) bbox.minY = curr.bbox.minY;
      if (curr.bbox.maxX > bbox.maxX) bbox.maxX = curr.bbox.maxX;
      if (curr.bbox.maxY > bbox.maxY) bbox.maxY = curr.bbox.maxY;

      for (let j = 0; j < shapes.length; j++) {
        if (visited[j]) continue;
        if (boxesOverlapWithPad(curr.bbox, shapes[j].bbox, pad)) {
          visited[j] = 1;
          queue.push(j);
        }
      }
    }

    clusters.push({ shapes: group, bbox, area });
  }

  // Sort by visual area descending so major motifs stand out, while merging excess micro-speckles into nearest neighbor
  clusters.sort((a, b) => b.area - a.area);
  while (clusters.length > maxClustersPerPlate) {
    const tail = clusters.pop()!;
    const cx = (tail.bbox.minX + tail.bbox.maxX) / 2;
    const cy = (tail.bbox.minY + tail.bbox.maxY) / 2;
    let nearestIdx = 0;
    let nearestDist = Infinity;
    for (let i = 0; i < clusters.length; i++) {
      const b = clusters[i].bbox;
      const bx = (b.minX + b.maxX) / 2;
      const by = (b.minY + b.maxY) / 2;
      const d = Math.hypot(cx - bx, cy - by);
      if (d < nearestDist) {
        nearestDist = d;
        nearestIdx = i;
      }
    }
    const host = clusters[nearestIdx];
    host.shapes.push(...tail.shapes);
    host.area += tail.area;
    host.bbox.minX = Math.min(host.bbox.minX, tail.bbox.minX);
    host.bbox.minY = Math.min(host.bbox.minY, tail.bbox.minY);
    host.bbox.maxX = Math.max(host.bbox.maxX, tail.bbox.maxX);
    host.bbox.maxY = Math.max(host.bbox.maxY, tail.bbox.maxY);
  }

  // Order top-to-bottom, left-to-right for intuitive Layer Stack readability
  return clusters.sort((a, b) => {
    const rowDiff = a.bbox.minY - b.bbox.minY;
    if (Math.abs(rowDiff) > height * 0.08) return rowDiff;
    return a.bbox.minX - b.bbox.minX;
  });
}

/**
 * Builds a thin-stroke-preserving sub-pixel float coverage field for a single spot-colour plate.
 * Smooths diagonal staircases gently WITHOUT eroding 1px font hairlines below 0.50.
 */
function buildPlateCoverageField(
  labelMap: Int8Array,
  coverage: Float32Array,
  plateIdx: number,
  width: number,
  height: number
): Float32Array {
  const total = width * height;
  const raw = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    if (labelMap[i] === plateIdx) {
      raw[i] = coverage[i] > 0 ? coverage[i] : 1;
    }
  }

  // Only smooth along soft edge transitions so small synthetic shapes keep razor pixel corners
  if (Math.max(width, height) < 120) {
    return raw;
  }

  const smoothed = new Float32Array(raw);
  for (let y = 1; y < height - 1; y++) {
    const row = y * width;
    for (let x = 1; x < width - 1; x++) {
      const i = row + x;
      const center = raw[i];
      const nSum = raw[i - 1] + raw[i + 1] + raw[i - width] + raw[i + width];
      if (center > 0 && nSum < 3.9) {
        // Never erode a thin 1px letter stroke below the 0.52 contour threshold
        const blended = center * 0.68 + nSum * 0.08;
        smoothed[i] = center >= 0.48 ? Math.max(0.52, blended) : blended;
      } else if (center === 0 && nSum > 0.2) {
        smoothed[i] = nSum * 0.11;
      }
    }
  }
  return smoothed;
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
  const useColorToAlpha = options.colorToAlpha !== false;
  const separationMode = options.separationMode ?? 'elements';

  const { palette, labelMap, counts, coverage } = quantizeSpotColors(
    pixels,
    width,
    height,
    options.plateCount,
    options.bgThreshold,
    useColorToAlpha
  );

  const totalFg = counts.reduce((sum, c) => sum + c, 0) || 1;
  const vbW = 800;
  const vbH = 640;
  const pad = 48;
  const scale = Math.min((vbW - pad * 2) / width, (vbH - pad * 2) / height);
  const drawW = width * scale;
  const drawH = height * scale;
  const offsetX = (vbW - drawW) / 2;
  const offsetY = (vbH - drawH) / 2;

  // Map denoiseMinPoints (4..28) proportionally to physical pixel area squared
  const resScale = Math.max(1, Math.max(width, height) / 320);
  const minAreaPx2 = Math.max(1.2, (options.denoiseMinPoints - 2) * 0.45 * resScale);

  const plates: TracedPlateSummary[] = [];
  const groupXml: string[] = [];
  let totalPathCount = 0;
  let elementGroupCount = 0;
  let primaryCombinedPath = '';
  const usedPrimarySlots = new Set<'ink' | 'green' | 'burgundy' | 'gold'>();

  palette.forEach((rgb, idx) => {
    const hex = rgbToHex(rgb[0], rgb[1], rgb[2]);
    const field = buildPlateCoverageField(labelMap, coverage, idx, width, height);
    const rawLoops = extractMarchingSquaresLoops(field, width, height);
    const shapes = buildCompoundShapes(
      rawLoops,
      scale,
      offsetX,
      offsetY,
      options.smoothness,
      minAreaPx2
    );

    if (shapes.length === 0) return;

    const plateId = mapColorToSpotPlateSlot(hex, idx, usedPrimarySlots);
    usedPrimarySlots.add(plateId);
    const colorName = classifyColorName(hex);
    const plateLayerId = `layer-plate-${idx + 1}-${plateId}`;
    const plateLabel = `Plate ${idx + 1}: ${colorName}`;
    if (idx === 0) {
      primaryCombinedPath = shapes.map((s) => s.pathD).join(' ');
    }

    totalPathCount += shapes.length;
    plates.push({
      plateId,
      layerId: plateLayerId,
      label: plateLabel,
      hex,
      pathCount: shapes.length,
      pixelSharePct: Math.max(1, Math.round((counts[idx] / totalFg) * 100)),
    });

    if (separationMode === 'elements' && shapes.length > 1) {
      const clusters = clusterShapesSpatially(shapes, width, height, 8);
      clusters.forEach((cluster, cIdx) => {
        elementGroupCount++;
        const zone = describeSpatialZone(cluster.bbox, width, height);
        const elId = `layer-el-${idx + 1}-${cIdx + 1}-${plateId}`;
        const elLabel = `${zone} · ${colorName} (${cluster.shapes.length})`;
        const pathMarkup = cluster.shapes
          .map((s) => `    <path d="${s.pathD}" fill="${hex}" fill-rule="evenodd" />`)
          .join('\n');
        groupXml.push(
          `  <g id="${elId}" data-layer-label="${elLabel}" data-plate="${plateId}">\n${pathMarkup}\n  </g>`
        );
      });
    } else {
      elementGroupCount++;
      const pathMarkup = shapes
        .map((s) => `    <path d="${s.pathD}" fill="${hex}" fill-rule="evenodd" />`)
        .join('\n');
      groupXml.push(
        `  <g id="${plateLayerId}" data-layer-label="${plateLabel}" data-plate="${plateId}">\n${pathMarkup}\n  </g>`
      );
    }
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
    elementGroupCount,
    sourceWidth: width,
    sourceHeight: height,
  };
}

/**
 * Applies a fast edge-crispness luminance unsharp pass to upsampled bitmaps
 * so small serif typography (`IN`, `WORLDS`, `COLOUR`, `THE`) gains sharp edges before contour extraction.
 */
function applyCrispTypographyPrepass(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  amount = 0.42
): Uint8ClampedArray {
  const total = width * height;
  const luma = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const o = i * 4;
    luma[i] = 0.299 * rgba[o] + 0.587 * rgba[o + 1] + 0.114 * rgba[o + 2];
  }

  const out = new Uint8ClampedArray(rgba);
  for (let y = 1; y < height - 1; y++) {
    const row = y * width;
    for (let x = 1; x < width - 1; x++) {
      const i = row + x;
      const blur =
        (luma[i - width - 1] +
          luma[i - width] +
          luma[i - width + 1] +
          luma[i - 1] +
          luma[i] +
          luma[i + 1] +
          luma[i + width - 1] +
          luma[i + width] +
          luma[i + width + 1]) /
        9;
      const diff = luma[i] - blur;
      if (Math.abs(diff) < 5) continue;
      const delta = diff * amount;
      const o = i * 4;
      out[o] = Math.max(0, Math.min(255, Math.round(rgba[o] + delta)));
      out[o + 1] = Math.max(0, Math.min(255, Math.round(rgba[o + 1] + delta)));
      out[o + 2] = Math.max(0, Math.min(255, Math.round(rgba[o + 2] + delta)));
    }
  }
  return out;
}

/**
 * Browser helper: resamples any uploaded PNG/JPG/WebP into a high-resolution bitmap
 * (default 2048px TTF-Sharp long edge with 2-step resampling + crispness prepass)
 * and runs the full Color-to-Alpha + TTF corner-aware cubic Bezier multi-plate tracer.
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

  const natW = Math.max(16, img.naturalWidth || 256);
  const natH = Math.max(16, img.naturalHeight || 256);
  const natLong = Math.max(natW, natH);
  const maxDim = Math.max(320, Math.min(2400, options.targetMaxDim ?? 2048));

  // Allow up to 3x supersampling so small taglines get crisp TTF-grade pixel density
  const targetLong =
    natLong >= maxDim
      ? maxDim
      : Math.min(maxDim, Math.max(natLong, Math.round(natLong * 3)));
  const ratio = targetLong / natLong;
  const w = Math.max(24, Math.round(natW * ratio));
  const h = Math.max(24, Math.round(natH * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D context unavailable.');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Two-step high-quality resample when downscaling large photos or upscaling small rasters >1.6x
  if (natLong > targetLong * 1.6 || targetLong > natLong * 1.6) {
    const midW = Math.round((natW + w) / 2);
    const midH = Math.round((natH + h) / 2);
    const midCanvas = document.createElement('canvas');
    midCanvas.width = midW;
    midCanvas.height = midH;
    const midCtx = midCanvas.getContext('2d');
    if (midCtx) {
      midCtx.imageSmoothingEnabled = true;
      midCtx.imageSmoothingQuality = 'high';
      midCtx.drawImage(img, 0, 0, midW, midH);
      ctx.drawImage(midCanvas, 0, 0, w, h);
    } else {
      ctx.drawImage(img, 0, 0, w, h);
    }
  } else {
    ctx.drawImage(img, 0, 0, w, h);
  }

  const imgData = ctx.getImageData(0, 0, w, h);
  const crispPixels =
    Math.max(w, h) >= 1200 ? applyCrispTypographyPrepass(imgData.data, w, h, 0.42) : imgData.data;

  return traceRgbaToLayeredSvg(crispPixels, w, h, options);
}
