/**
 * Hybrid A1 Poster Upscaler & WebAssembly Edge-Directed Sharpen Kernel.
 *
 * Uses separable Lanczos-3 resampling with neighbor-range anti-ringing clamping
 * followed by a real WebAssembly (MVP bytecode) luminance unsharp-mask pass
 * that sharpens fine portrait details (eyelashes, lips, hair, beadwork, kente)
 * without amplifying flat-area JPEG 4:2:0 blocking noise.
 *
 * Pure TypeScript / standard WebAssembly — runs identically in Node and browsers.
 */

export interface RgbaImageBuffer {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export interface UpscaleOptions {
  scale: number;
  /** Edge-preserving bilateral chroma/luma denoise strength (0 = off, 12–16 removes JPEG grain) */
  denoiseStrength?: number;
  /** Unsharp mask strength (0 = off, 0.35–0.95 = print portrait sweet spot) */
  sharpenAmount?: number;
  /** Noise-gate luma delta (0–255) so smooth backgrounds/walls stay noise-free */
  sharpenThreshold?: number;
  /** Apply local neighbor anti-ringing clamp during Lanczos-3 */
  antiRinging?: boolean;
  /** Optional synthetic film grain (0 = zero-grain lossless crisp default) */
  grainStrength?: number;
}

export interface PrintDpiReport {
  widthPx: number;
  heightPx: number;
  megapixels: number;
  a1Dpi: number;
  a2Dpi: number;
  a3Dpi: number;
}

const PI = Math.PI;

/** Standard Lanczos windowed sinc kernel with lobe radius `a = 3`. */
export function lanczos3(x: number): number {
  const ax = Math.abs(x);
  if (ax === 0) return 1;
  if (ax >= 3) return 0;
  const pix = PI * x;
  return (Math.sin(pix) / pix) * (Math.sin(pix / 3) / (pix / 3));
}

function clampByte(v: number): number {
  if (v <= 0) return 0;
  if (v >= 255) return 255;
  return Math.round(v);
}

/**
 * Computes effective UK ISO print DPIs for A1 (594×841 mm), A2 (420×594 mm),
 * and A3 (297×420 mm) using the constraining dimension (fit inside sheet).
 */
export function computeHybridPrintDpi(widthPx: number, heightPx: number): PrintDpiReport {
  const safeW = Math.max(1, widthPx);
  const safeH = Math.max(1, heightPx);
  const dpiForMm = (wMm: number, hMm: number) =>
    Math.round(Math.min(safeW / (wMm / 25.4), safeH / (hMm / 25.4)));
  return {
    widthPx: safeW,
    heightPx: safeH,
    megapixels: Math.round(((safeW * safeH) / 1_000_000) * 100) / 100,
    a1Dpi: dpiForMm(594, 841),
    a2Dpi: dpiForMm(420, 594),
    a3Dpi: dpiForMm(297, 420),
  };
}

function leb128u(n: number): number[] {
  const bytes: number[] = [];
  let v = n >>> 0;
  do {
    let b = v & 0x7f;
    v >>>= 7;
    if (v !== 0) b |= 0x80;
    bytes.push(b);
  } while (v !== 0);
  return bytes;
}

function wasmSection(id: number, payload: number[]): number[] {
  return [id, ...leb128u(payload.length), ...payload];
}

/**
 * Validated MVP `.wasm` module exporting:
 *   `sharpenChannel(orig: i32, blur: i32, amountQ8: i32, threshold: i32) -> i32`
 *
 * Computes edge-gated unsharp mask on a single 8-bit channel in native WASM:
 *   diff = orig - blur
 *   if (abs(diff) <= threshold) return orig
 *   return clamp(orig + ((diff * amountQ8) >> 8), 0, 255)
 */
const UNSHARP_FUNC_BODY: number[] = [
  // Local declarations: 1 group of 2 i32 locals (local 4 = diff, local 5 = out)
  0x01, 0x02, 0x7f,
  // diff = orig (0) - blur (1)
  0x20, 0x00, 0x20, 0x01, 0x6b, 0x21, 0x04,
  // absDiff = diff < 0 ? (0 - diff) : diff
  0x20, 0x04, 0x41, 0x00, 0x48,
  0x04, 0x7f, 0x41, 0x00, 0x20, 0x04, 0x6b, 0x05, 0x20, 0x04, 0x0b,
  // if (absDiff <= threshold (3)) return orig (0)
  0x20, 0x03, 0x4d,
  0x04, 0x40, 0x20, 0x00, 0x0f, 0x0b,
  // out = orig (0) + ((diff (4) * amountQ8 (2)) >> 8 signed)
  0x20, 0x00, 0x20, 0x04, 0x20, 0x02, 0x6c, 0x41, 0x08, 0x75, 0x6a, 0x21, 0x05,
  // if (out < 0) return 0
  0x20, 0x05, 0x41, 0x00, 0x48, 0x04, 0x40, 0x41, 0x00, 0x0f, 0x0b,
  // if (out > 255) return 255
  0x20, 0x05, 0x41, 0xff, 0x01, 0x4a, 0x04, 0x40, 0x41, 0xff, 0x01, 0x0f, 0x0b,
  // return out
  0x20, 0x05,
  0x0b,
];

const EXPORT_NAME_BYTES = Array.from('sharpenChannel', (ch) => ch.charCodeAt(0));

const UNSHARP_WASM_BYTES = new Uint8Array([
  // Header: \0asm v1
  0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00,
  // Type section: (i32, i32, i32, i32) -> (i32)
  ...wasmSection(0x01, [0x01, 0x60, 0x04, 0x7f, 0x7f, 0x7f, 0x7f, 0x01, 0x7f]),
  // Function section: 1 func of type 0
  ...wasmSection(0x03, [0x01, 0x00]),
  // Export section: "sharpenChannel" -> func 0
  ...wasmSection(0x07, [0x01, EXPORT_NAME_BYTES.length, ...EXPORT_NAME_BYTES, 0x00, 0x00]),
  // Code section: 1 body
  ...wasmSection(0x0a, [0x01, ...leb128u(UNSHARP_FUNC_BODY.length), ...UNSHARP_FUNC_BODY]),
]);

type SharpenChannelFn = (
  orig: number,
  blur: number,
  amountQ8: number,
  threshold: number
) => number;

let cachedWasmSharpen: SharpenChannelFn | null = null;
let wasmInitTried = false;

export function getWasmSharpenKernel(): { fn: SharpenChannelFn; isWasm: boolean } {
  if (cachedWasmSharpen) return { fn: cachedWasmSharpen, isWasm: true };
  if (!wasmInitTried) {
    wasmInitTried = true;
    try {
      if (typeof WebAssembly !== 'undefined' && WebAssembly.validate(UNSHARP_WASM_BYTES)) {
        const mod = new WebAssembly.Module(UNSHARP_WASM_BYTES);
        const inst = new WebAssembly.Instance(mod);
        const exported = inst.exports.sharpenChannel;
        if (typeof exported === 'function') {
          cachedWasmSharpen = exported as SharpenChannelFn;
          return { fn: cachedWasmSharpen, isWasm: true };
        }
      }
    } catch {
      // Fallback below
    }
  }
  const fallback: SharpenChannelFn = (orig, blur, amountQ8, threshold) => {
    const diff = orig - blur;
    if (Math.abs(diff) <= threshold) return orig;
    const out = orig + ((diff * amountQ8) >> 8);
    return out < 0 ? 0 : out > 255 ? 255 : out;
  };
  return { fn: fallback, isWasm: false };
}

interface FilterTap {
  start: number;
  count: number;
  weights: Float32Array;
}

function buildLanczosTaps(srcSize: number, dstSize: number): FilterTap[] {
  const ratio = srcSize / dstSize;
  const filterScale = Math.max(1, ratio);
  const support = 3 * filterScale;
  const taps: FilterTap[] = new Array(dstSize);

  for (let i = 0; i < dstSize; i++) {
    const center = (i + 0.5) * ratio - 0.5;
    const start = Math.max(0, Math.floor(center - support));
    const end = Math.min(srcSize - 1, Math.ceil(center + support));
    const count = end - start + 1;
    const weights = new Float32Array(count);
    let sum = 0;
    for (let j = 0; j < count; j++) {
      const w = lanczos3((start + j - center) / filterScale);
      weights[j] = w;
      sum += w;
    }
    if (sum !== 0) {
      const inv = 1 / sum;
      for (let j = 0; j < count; j++) weights[j] *= inv;
    }
    taps[i] = { start, count, weights };
  }
  return taps;
}

/**
 * Performs 2-pass separable Lanczos-3 resampling with optional anti-ringing
 * clamping so high-contrast portrait edges stay razor sharp without halos.
 */
export function upscaleRgbaLanczos3(
  src: RgbaImageBuffer,
  dstWidth: number,
  dstHeight: number,
  antiRinging = true
): RgbaImageBuffer {
  const sw = src.width;
  const sh = src.height;
  const sData = src.data;
  const xTaps = buildLanczosTaps(sw, dstWidth);
  const yTaps = buildLanczosTaps(sh, dstHeight);

  // Pass 1: horizontal -> float buffer (dstWidth x sh x 4)
  const mid = new Float32Array(dstWidth * sh * 4);
  for (let y = 0; y < sh; y++) {
    const rowOff = y * sw;
    const midRowOff = y * dstWidth;
    for (let x = 0; x < dstWidth; x++) {
      const tap = xTaps[x];
      let r = 0, g = 0, b = 0, a = 0;
      let minR = 255, minG = 255, minB = 255;
      let maxR = 0, maxG = 0, maxB = 0;
      for (let k = 0; k < tap.count; k++) {
        const w = tap.weights[k];
        const idx = (rowOff + tap.start + k) * 4;
        const sr = sData[idx];
        const sg = sData[idx + 1];
        const sb = sData[idx + 2];
        const sa = sData[idx + 3];
        r += sr * w;
        g += sg * w;
        b += sb * w;
        a += sa * w;
        if (antiRinging && w > 0.05) {
          if (sr < minR) minR = sr;
          if (sr > maxR) maxR = sr;
          if (sg < minG) minG = sg;
          if (sg > maxG) maxG = sg;
          if (sb < minB) minB = sb;
          if (sb > maxB) maxB = sb;
        }
      }
      if (antiRinging && minR <= maxR) {
        r = r < minR ? minR : r > maxR ? maxR : r;
        g = g < minG ? minG : g > maxG ? maxG : g;
        b = b < minB ? minB : b > maxB ? maxB : b;
      }
      const outIdx = (midRowOff + x) * 4;
      mid[outIdx] = r;
      mid[outIdx + 1] = g;
      mid[outIdx + 2] = b;
      mid[outIdx + 3] = a;
    }
  }

  // Pass 2: vertical -> clamped RGBA output (dstWidth x dstHeight x 4)
  const out = new Uint8ClampedArray(dstWidth * dstHeight * 4);
  for (let y = 0; y < dstHeight; y++) {
    const tap = yTaps[y];
    const outRowOff = y * dstWidth;
    for (let x = 0; x < dstWidth; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      let minR = 255, minG = 255, minB = 255;
      let maxR = 0, maxG = 0, maxB = 0;
      for (let k = 0; k < tap.count; k++) {
        const w = tap.weights[k];
        const mIdx = ((tap.start + k) * dstWidth + x) * 4;
        const mr = mid[mIdx];
        const mg = mid[mIdx + 1];
        const mb = mid[mIdx + 2];
        const ma = mid[mIdx + 3];
        r += mr * w;
        g += mg * w;
        b += mb * w;
        a += ma * w;
        if (antiRinging && w > 0.05) {
          if (mr < minR) minR = mr;
          if (mr > maxR) maxR = mr;
          if (mg < minG) minG = mg;
          if (mg > maxG) maxG = mg;
          if (mb < minB) minB = mb;
          if (mb > maxB) maxB = mb;
        }
      }
      if (antiRinging && minR <= maxR) {
        r = r < minR ? minR : r > maxR ? maxR : r;
        g = g < minG ? minG : g > maxG ? maxG : g;
        b = b < minB ? minB : b > maxB ? maxB : b;
      }
      const oIdx = (outRowOff + x) * 4;
      out[oIdx] = clampByte(r);
      out[oIdx + 1] = clampByte(g);
      out[oIdx + 2] = clampByte(b);
      out[oIdx + 3] = clampByte(a);
    }
  }

  return { width: dstWidth, height: dstHeight, data: out };
}

function gaussianBlurRgb(img: RgbaImageBuffer, radiusPx: number): Uint8ClampedArray {
  const { width: w, height: h, data: src } = img;
  const r = Math.max(1, Math.round(radiusPx));
  const size = r * 2 + 1;
  const kernel = new Float32Array(size);
  const sigma = Math.max(0.6, radiusPx * 0.55);
  let kSum = 0;
  for (let i = 0; i < size; i++) {
    const d = i - r;
    const val = Math.exp(-(d * d) / (2 * sigma * sigma));
    kernel[i] = val;
    kSum += val;
  }
  for (let i = 0; i < size; i++) kernel[i] /= kSum;

  const tmp = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      let sr = 0;
      let sg = 0;
      let sb = 0;
      for (let k = -r; k <= r; k++) {
        const nx = x + k < 0 ? 0 : x + k >= w ? w - 1 : x + k;
        const idx = (rowOff + nx) * 4;
        const wt = kernel[k + r];
        sr += src[idx] * wt;
        sg += src[idx + 1] * wt;
        sb += src[idx + 2] * wt;
      }
      const o = (rowOff + x) * 3;
      tmp[o] = sr;
      tmp[o + 1] = sg;
      tmp[o + 2] = sb;
    }
  }

  const out = new Uint8ClampedArray(src.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sr = 0;
      let sg = 0;
      let sb = 0;
      for (let k = -r; k <= r; k++) {
        const ny = y + k < 0 ? 0 : y + k >= h ? h - 1 : y + k;
        const tIdx = (ny * w + x) * 3;
        const wt = kernel[k + r];
        sr += tmp[tIdx] * wt;
        sg += tmp[tIdx + 1] * wt;
        sb += tmp[tIdx + 2] * wt;
      }
      const oIdx = (y * w + x) * 4;
      out[oIdx] = clampByte(sr);
      out[oIdx + 1] = clampByte(sg);
      out[oIdx + 2] = clampByte(sb);
      out[oIdx + 3] = src[oIdx + 3];
    }
  }
  return out;
}

/**
 * Applies a two-scale WebAssembly `sharpenChannel` unsharp mask:
 *   1. Wide edge-tightening pass (`blurRadius` ~2–3 px in 3× space) steepens soft
 *      source portrait edges (eyebrows, eyelashes, lips, hairline, kente weave).
 *   2. Fine micro-detail pass (`blurRadius = 1 px`) crispens sparkle & beads.
 */
export function applyWasmUnsharpMask(
  img: RgbaImageBuffer,
  amount = 0.65,
  threshold = 5,
  blurRadius = 1
): { image: RgbaImageBuffer; usedWasm: boolean } {
  const { width: w, height: h, data: src } = img;
  if (amount <= 0) {
    return { image: img, usedWasm: getWasmSharpenKernel().isWasm };
  }
  const { fn: sharpenChannel, isWasm } = getWasmSharpenKernel();
  const amountQ8 = Math.max(0, Math.min(768, Math.round(amount * 256)));
  const thresh = Math.max(0, Math.min(64, Math.round(threshold)));
  const out = new Uint8ClampedArray(src.length);

  if (blurRadius > 1.2) {
    const blurred = gaussianBlurRgb(img, blurRadius);
    for (let i = 0; i < src.length; i += 4) {
      out[i] = sharpenChannel(src[i], blurred[i], amountQ8, thresh);
      out[i + 1] = sharpenChannel(src[i + 1], blurred[i + 1], amountQ8, thresh);
      out[i + 2] = sharpenChannel(src[i + 2], blurred[i + 2], amountQ8, thresh);
      out[i + 3] = src[i + 3];
    }
    return { image: { width: w, height: h, data: out }, usedWasm: isWasm };
  }

  for (let y = 0; y < h; y++) {
    const ym = y > 0 ? y - 1 : 0;
    const yp = y < h - 1 ? y + 1 : h - 1;
    for (let x = 0; x < w; x++) {
      const xm = x > 0 ? x - 1 : 0;
      const xp = x < w - 1 ? x + 1 : w - 1;
      const cIdx = (y * w + x) * 4;

      const iTL = (ym * w + xm) * 4;
      const iTC = (ym * w + x) * 4;
      const iTR = (ym * w + xp) * 4;
      const iML = (y * w + xm) * 4;
      const iMR = (y * w + xp) * 4;
      const iBL = (yp * w + xm) * 4;
      const iBC = (yp * w + x) * 4;
      const iBR = (yp * w + xp) * 4;

      const blurR =
        (src[iTL] +
          2 * src[iTC] +
          src[iTR] +
          2 * src[iML] +
          4 * src[cIdx] +
          2 * src[iMR] +
          src[iBL] +
          2 * src[iBC] +
          src[iBR]) >>
        4;
      const blurG =
        (src[iTL + 1] +
          2 * src[iTC + 1] +
          src[iTR + 1] +
          2 * src[iML + 1] +
          4 * src[cIdx + 1] +
          2 * src[iMR + 1] +
          src[iBL + 1] +
          2 * src[iBC + 1] +
          src[iBR + 1]) >>
        4;
      const blurB =
        (src[iTL + 2] +
          2 * src[iTC + 2] +
          src[iTR + 2] +
          2 * src[iML + 2] +
          4 * src[cIdx + 2] +
          2 * src[iMR + 2] +
          src[iBL + 2] +
          2 * src[iBC + 2] +
          src[iBR + 2]) >>
        4;

      out[cIdx] = sharpenChannel(src[cIdx], blurR, amountQ8, thresh);
      out[cIdx + 1] = sharpenChannel(src[cIdx + 1], blurG, amountQ8, thresh);
      out[cIdx + 2] = sharpenChannel(src[cIdx + 2], blurB, amountQ8, thresh);
      out[cIdx + 3] = src[cIdx + 3];
    }
  }

  return { image: { width: w, height: h, data: out }, usedWasm: isWasm };
}

/**
 * Edge-preserving bilateral filter: wipes JPEG compression blotches and grain on
 * smooth gradients (skin, backdrops) while keeping high-contrast edges crisp.
 */
export function denoiseBilateralRgba(
  src: RgbaImageBuffer,
  radius = 2,
  sigmaSpace = 1.8,
  sigmaColor = 13.0
): RgbaImageBuffer {
  if (sigmaColor <= 0 || radius <= 0) return src;
  const { width: w, height: h, data } = src;
  const out = new Uint8ClampedArray(data.length);
  const r = Math.max(1, Math.round(radius));
  const size = r * 2 + 1;
  const spaceWeights = new Float32Array(size * size);
  const inv2Space = -1 / (2 * sigmaSpace * sigmaSpace);
  const inv2Color = -1 / (2 * sigmaColor * sigmaColor);

  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      spaceWeights[(dy + r) * size + (dx + r)] = Math.exp((dx * dx + dy * dy) * inv2Space);
    }
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const cIdx = (y * w + x) * 4;
      const cr = data[cIdx];
      const cg = data[cIdx + 1];
      const cb = data[cIdx + 2];
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let wSum = 0;

      for (let dy = -r; dy <= r; dy++) {
        const ny = y + dy < 0 ? 0 : y + dy >= h ? h - 1 : y + dy;
        const rowOff = ny * w;
        const swRow = (dy + r) * size;
        for (let dx = -r; dx <= r; dx++) {
          const nx = x + dx < 0 ? 0 : x + dx >= w ? w - 1 : x + dx;
          const nIdx = (rowOff + nx) * 4;
          const dr = data[nIdx] - cr;
          const dg = data[nIdx + 1] - cg;
          const db = data[nIdx + 2] - cb;
          const colorD2 = (dr * dr + dg * dg + db * db) / 3;
          const wt = spaceWeights[swRow + (dx + r)] * Math.exp(colorD2 * inv2Color);
          sr += data[nIdx] * wt;
          sg += data[nIdx + 1] * wt;
          sb += data[nIdx + 2] * wt;
          wSum += wt;
        }
      }

      const invW = wSum > 0 ? 1 / wSum : 1;
      out[cIdx] = clampByte(sr * invW);
      out[cIdx + 1] = clampByte(sg * invW);
      out[cIdx + 2] = clampByte(sb * invW);
      out[cIdx + 3] = data[cIdx + 3];
    }
  }

  return { width: w, height: h, data: out };
}

/** Optional deterministic luma micro-grain (disabled by default for zero-grain lossless output). */
function applyPrintMicroGrain(img: RgbaImageBuffer, strength = 0): RgbaImageBuffer {
  if (strength <= 0) return img;
  const { width: w, height: h, data: src } = img;
  const out = new Uint8ClampedArray(src.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const r = src[i];
      const g = src[i + 1];
      const b = src[i + 2];
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const mask = luma > 25 && luma < 228 ? 1 : 0;
      if (!mask) {
        out[i] = r;
        out[i + 1] = g;
        out[i + 2] = b;
        out[i + 3] = src[i + 3];
        continue;
      }
      let hVal = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
      hVal = Math.imul(hVal ^ (hVal >>> 13), 1274126177);
      const n1 = ((hVal & 0xff) / 255 - 0.5) * 2;
      const n2 = (((hVal >>> 8) & 0xff) / 255 - 0.5) * 2;
      const delta = (n1 + n2) * 0.5 * strength;
      out[i] = clampByte(r + delta);
      out[i + 1] = clampByte(g + delta);
      out[i + 2] = clampByte(b + delta);
      out[i + 3] = src[i + 3];
    }
  }
  return { width: w, height: h, data: out };
}

/**
 * Convenience pipeline: Edge-preserving bilateral denoise -> Lanczos-3 2×–4× upscale ->
 * 2-scale WebAssembly edge tightening -> zero-grain lossless output.
 */
export function upscalePosterHybrid(
  src: RgbaImageBuffer,
  options: UpscaleOptions
): {
  image: RgbaImageBuffer;
  usedWasm: boolean;
  dpi: PrintDpiReport;
} {
  const safeScale = Math.max(1, Math.min(4, options.scale));
  const dstW = Math.round(src.width * safeScale);
  const dstH = Math.round(src.height * safeScale);

  const denoiseSigma =
    options.denoiseStrength !== undefined
      ? options.denoiseStrength
      : safeScale >= 2
        ? 13
        : 0;
  const cleanSrc =
    denoiseSigma > 0 ? denoiseBilateralRgba(src, 2, 1.8, denoiseSigma) : src;

  const upscaled = upscaleRgbaLanczos3(cleanSrc, dstW, dstH, options.antiRinging !== false);

  // Pass 1: Wide WASM edge tightening tuned to upscale factor (e.g. r=3px at 3x)
  const wideRadius = Math.max(1, Math.round(safeScale * 0.9));
  const wideAmt = (options.sharpenAmount ?? 0.95) * 1.05;
  const wideThresh = Math.max(2, (options.sharpenThreshold ?? 3) - 1);
  const passWide = applyWasmUnsharpMask(upscaled, wideAmt, wideThresh, wideRadius);

  // Pass 2: Fine 3×3 micro-detail crispness (eyelashes, lips, beads, kente)
  const passFine = applyWasmUnsharpMask(
    passWide.image,
    (options.sharpenAmount ?? 0.95) * 0.55,
    options.sharpenThreshold ?? 3,
    1
  );

  const grain = options.grainStrength ?? 0;
  const finished = grain > 0 ? applyPrintMicroGrain(passFine.image, grain) : passFine.image;
  return {
    image: finished,
    usedWasm: passWide.usedWasm && passFine.usedWasm,
    dpi: computeHybridPrintDpi(dstW, dstH),
  };
}
