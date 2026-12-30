export type ExportMediaFormat = 'png' | 'jpeg' | 'webp' | 'svg';

export type ExportSourceKind = 'artwork' | 'mockup';

export const MAX_CANVAS_EDGE_PX = 8192;

export const ARTWORK_RESOLUTION_PRESETS = [0.5, 1, 2, 3, 4] as const;
export const MOCKUP_RESOLUTION_PRESETS = [0.5, 1, 1.5, 2, 2.5] as const;

export type ExportDimensionPresetId =
  | 'instagram-square'
  | 'instagram-story'
  | 'youtube-thumbnail';

export interface ExportDimensionPreset {
  id: ExportDimensionPresetId;
  label: string;
  shortLabel: string;
  width: number;
  height: number;
  aspectLabel: string;
}

export const SOCIAL_DIMENSION_PRESETS: readonly ExportDimensionPreset[] = [
  {
    id: 'instagram-square',
    label: 'Instagram Square',
    shortLabel: 'Instagram Square',
    width: 1080,
    height: 1080,
    aspectLabel: '1:1',
  },
  {
    id: 'instagram-story',
    label: 'Story',
    shortLabel: 'Story',
    width: 1080,
    height: 1920,
    aspectLabel: '9:16',
  },
  {
    id: 'youtube-thumbnail',
    label: 'YouTube Thumbnail',
    shortLabel: 'YouTube Thumbnail',
    width: 1280,
    height: 720,
    aspectLabel: '16:9',
  },
] as const;

export interface PlacementRect {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

/**
 * Computes a centered object-fit: contain rectangle inside a target canvas.
 */
export function computeContainRect(
  srcWidth: number,
  srcHeight: number,
  targetWidth: number,
  targetHeight: number,
  paddingFraction = 0.06
): PlacementRect {
  const safeSrcW = Math.max(1, srcWidth);
  const safeSrcH = Math.max(1, srcHeight);
  const pad = Math.max(0, Math.min(0.25, paddingFraction));
  const availW = targetWidth * (1 - pad * 2);
  const availH = targetHeight * (1 - pad * 2);
  const scale = Math.min(availW / safeSrcW, availH / safeSrcH);
  const dw = safeSrcW * scale;
  const dh = safeSrcH * scale;
  return {
    dx: (targetWidth - dw) / 2,
    dy: (targetHeight - dh) / 2,
    dw,
    dh,
  };
}

/**
 * Computes a centered object-fit: cover source crop rectangle to fill a target canvas without distortion.
 */
export function computeCoverCropRect(
  srcWidth: number,
  srcHeight: number,
  targetWidth: number,
  targetHeight: number
): { sx: number; sy: number; sw: number; sh: number } {
  const safeSrcW = Math.max(1, srcWidth);
  const safeSrcH = Math.max(1, srcHeight);
  const srcRatio = safeSrcW / safeSrcH;
  const targetRatio = Math.max(1, targetWidth) / Math.max(1, targetHeight);

  if (srcRatio > targetRatio) {
    const sw = safeSrcH * targetRatio;
    return {
      sx: (safeSrcW - sw) / 2,
      sy: 0,
      sw,
      sh: safeSrcH,
    };
  }
  const sh = safeSrcW / targetRatio;
  return {
    sx: 0,
    sy: (safeSrcH - sh) / 2,
    sw: safeSrcW,
    sh,
  };
}

export const QUALITY_PRESETS = [25, 50, 75, 90, 100] as const;

export const EXPORT_FORMAT_META: Record<
  ExportMediaFormat,
  {
    label: string;
    extension: string;
    mimeType: string;
    supportsQuality: boolean;
    supportsAlpha: boolean;
    compressionKind: 'lossy' | 'quantized-lossless' | 'vector';
    summary: string;
  }
> = {
  png: {
    label: 'PNG',
    extension: 'png',
    mimeType: 'image/png',
    supportsQuality: true,
    supportsAlpha: true,
    compressionKind: 'quantized-lossless',
    summary: 'Lossless at 100%; lower quality quantizes colors to shrink file size',
  },
  jpeg: {
    label: 'JPEG',
    extension: 'jpg',
    mimeType: 'image/jpeg',
    supportsQuality: true,
    supportsAlpha: false,
    compressionKind: 'lossy',
    summary: 'Compact photo format with adjustable compression quality',
  },
  webp: {
    label: 'WebP',
    extension: 'webp',
    mimeType: 'image/webp',
    supportsQuality: true,
    supportsAlpha: true,
    compressionKind: 'lossy',
    summary: 'Modern web format combining transparency and small file size',
  },
  svg: {
    label: 'SVG',
    extension: 'svg',
    mimeType: 'image/svg+xml;charset=utf-8',
    supportsQuality: false,
    supportsAlpha: true,
    compressionKind: 'vector',
    summary: 'Infinite-scale editable vector preserving all layer groups',
  },
};

export interface OutputDimensions {
  width: number;
  height: number;
  effectiveScale: number;
  megapixels: string;
  clamped: boolean;
}

export interface RenderedExportPreview {
  blob: Blob;
  objectUrl: string;
  width: number;
  height: number;
  bytes: number;
  format: ExportMediaFormat;
  effectiveScale: number;
  clamped: boolean;
}

/**
 * Extracts logical canvas dimensions from an SVG string's viewBox or width/height attributes.
 */
export function parseSvgDimensions(svgString: string): { width: number; height: number } {
  const vbMatch = svgString.match(/\bviewBox\s*=\s*["']([^"']+)["']/i);
  if (vbMatch) {
    const parts = vbMatch[1]
      .trim()
      .split(/[\s,]+/)
      .map((n) => Number(n));
    if (parts.length === 4 && Number.isFinite(parts[2]) && Number.isFinite(parts[3])) {
      const w = Math.round(parts[2]);
      const h = Math.round(parts[3]);
      if (w > 0 && h > 0) return { width: w, height: h };
    }
  }

  const widthMatch = svgString.match(/\bwidth\s*=\s*["'](\d+(?:\.\d+)?)(?:px)?["']/i);
  const heightMatch = svgString.match(/\bheight\s*=\s*["'](\d+(?:\.\d+)?)(?:px)?["']/i);
  const w = widthMatch ? Math.round(Number(widthMatch[1])) : 0;
  const h = heightMatch ? Math.round(Number(heightMatch[1])) : 0;
  if (w > 0 && h > 0) return { width: w, height: h };

  return { width: 800, height: 640 };
}

/**
 * Computes integer pixel dimensions for a requested resolution multiplier, safely clamping
 * the longest edge to MAX_CANVAS_EDGE_PX so browser canvas allocation stays reliable.
 */
export function computeOutputDimensions(
  baseWidth: number,
  baseHeight: number,
  requestedScale: number
): OutputDimensions {
  const safeBaseW = Math.max(1, Math.round(baseWidth));
  const safeBaseH = Math.max(1, Math.round(baseHeight));
  const safeScale = Number.isFinite(requestedScale)
    ? Math.max(0.25, Math.min(8, requestedScale))
    : 1;

  let width = Math.max(1, Math.round(safeBaseW * safeScale));
  let height = Math.max(1, Math.round(safeBaseH * safeScale));
  let clamped = false;
  let effectiveScale = safeScale;

  const maxEdge = Math.max(width, height);
  if (maxEdge > MAX_CANVAS_EDGE_PX) {
    const ratio = MAX_CANVAS_EDGE_PX / maxEdge;
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
    effectiveScale = Number((safeScale * ratio).toFixed(2));
    clamped = true;
  }

  const mp = (width * height) / 1_000_000;
  const megapixels = mp >= 0.1 ? mp.toFixed(1) : mp.toFixed(2);

  return { width, height, effectiveScale, megapixels, clamped };
}

/**
 * Formats a byte count into a clean human-readable string (B, KB, MB).
 */
export function formatByteSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

/**
 * Returns a plain-language quality label for a 10–100 compression percentage.
 */
export function describeQualityLevel(qualityPercent: number): string {
  if (qualityPercent >= 92) return 'Maximum';
  if (qualityPercent >= 78) return 'High';
  if (qualityPercent >= 55) return 'Balanced';
  if (qualityPercent >= 35) return 'Compact';
  return 'Draft / Small';
}

/**
 * Ensures a user-editable filename stem uses the active export format's extension.
 */
export function buildExportFilename(stem: string, format: ExportMediaFormat): string {
  const cleaned = stem
    .trim()
    .replace(/\.(png|jpe?g|webp|svg)$/i, '')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  const base = cleaned || 'strata-export';
  const ext = EXPORT_FORMAT_META[format].extension;
  return `${base}.${ext}`;
}

/**
 * Strips any existing media extension from a filename or slug so the modal edits only the stem.
 */
export function stripMediaExtension(name: string): string {
  return name.trim().replace(/\.(png|jpe?g|webp|svg)$/i, '') || 'strata-export';
}

/**
 * Maps a 1-100 quality percentage to per-channel quantization levels for PNG compression.
 * Returns 256 (exact untouched lossless RGBA) when quality is 100.
 */
export function mapQualityToPngLevels(qualityPercent: number): number {
  const clamped = Math.max(1, Math.min(100, Math.round(qualityPercent)));
  if (clamped >= 100) return 256;
  const t = (clamped - 1) / 98;
  return Math.max(2, Math.min(128, Math.round(2 * Math.pow(48, t))));
}

/**
 * Quantizes RGBA pixel channels in place using a fast 256-entry LUT so PNG DEFLATE
 * achieves meaningful file-size reductions while keeping crisp alpha edges intact.
 */
export function quantizeRgbaPixelsInPlace(
  data: Uint8ClampedArray,
  levels: number
): void {
  const safeLevels = Math.round(levels);
  if (safeLevels >= 256 || safeLevels < 2) return;

  const lut = new Uint8Array(256);
  const maxIndex = safeLevels - 1;
  const step = 255 / maxIndex;
  for (let i = 0; i < 256; i++) {
    lut[i] = Math.max(0, Math.min(255, Math.round(Math.round(i / step) * step)));
  }

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a === 0) continue;
    data[i] = lut[data[i]];
    data[i + 1] = lut[data[i + 1]];
    data[i + 2] = lut[data[i + 2]];
    if (a < 255 && safeLevels < 16) {
      data[i + 3] = lut[a];
    }
  }
}

/**
 * Encodes an HTMLCanvasElement into a Blob of the requested raster format and quality.
 * Supports fine-grained 1-100% compression for JPEG/WebP (lossy encoder quality)
 * and PNG (fast color quantization prior to lossless DEFLATE; 100% is untouched).
 */
export function canvasToExportBlob(
  canvas: HTMLCanvasElement,
  format: Exclude<ExportMediaFormat, 'svg'>,
  qualityPercent: number
): Promise<Blob> {
  const mime = EXPORT_FORMAT_META[format].mimeType;
  const safePercent = Math.max(1, Math.min(100, Math.round(qualityPercent)));
  const clampedQuality = safePercent / 100;

  let targetCanvas = canvas;
  if (format === 'png' && safePercent < 100) {
    const levels = mapQualityToPngLevels(safePercent);
    const scratch = document.createElement('canvas');
    scratch.width = canvas.width;
    scratch.height = canvas.height;
    const sctx = scratch.getContext('2d');
    if (sctx) {
      sctx.drawImage(canvas, 0, 0);
      const imageData = sctx.getImageData(0, 0, scratch.width, scratch.height);
      quantizeRgbaPixelsInPlace(imageData.data, levels);
      sctx.putImageData(imageData, 0, 0);
      targetCanvas = scratch;
    }
  }

  return new Promise((resolve, reject) => {
    targetCanvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(`Unable to encode canvas as ${EXPORT_FORMAT_META[format].label}.`));
          return;
        }
        resolve(blob);
      },
      mime,
      format === 'png' ? undefined : clampedQuality
    );
  });
}

/**
 * Renders an SVG string into either a vector SVG Blob or a rasterized PNG/JPEG/WebP Blob
 * at the exact target resolution (or explicit preset pixel dimensions) and compression quality.
 */
export async function renderSvgForExportPreview(params: {
  svgString: string;
  format: ExportMediaFormat;
  scale: number;
  qualityPercent: number;
  backgroundColor: string | null;
  targetDimensions?: { width: number; height: number } | null;
}): Promise<RenderedExportPreview> {
  const { svgString, format, scale, qualityPercent, backgroundColor, targetDimensions } = params;
  const baseDims = parseSvgDimensions(svgString);

  if (format === 'svg') {
    const blob = new Blob([svgString], { type: EXPORT_FORMAT_META.svg.mimeType });
    return {
      blob,
      objectUrl: URL.createObjectURL(blob),
      width: baseDims.width,
      height: baseDims.height,
      bytes: blob.size,
      format: 'svg',
      effectiveScale: 1,
      clamped: false,
    };
  }

  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to render vector artwork for preview.'));
      el.src = svgUrl;
    });

    const natW = img.naturalWidth || baseDims.width;
    const natH = img.naturalHeight || baseDims.height;
    const dims = targetDimensions
      ? computeOutputDimensions(targetDimensions.width, targetDimensions.height, 1)
      : computeOutputDimensions(natW, natH, scale);

    const canvas = document.createElement('canvas');
    canvas.width = dims.width;
    canvas.height = dims.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const requiresOpaque = !EXPORT_FORMAT_META[format].supportsAlpha;
    const fillBg = requiresOpaque ? backgroundColor || '#FFFFFF' : backgroundColor;
    if (fillBg) {
      ctx.fillStyle = fillBg;
      ctx.fillRect(0, 0, dims.width, dims.height);
    }

    if (targetDimensions) {
      const rect = computeContainRect(natW, natH, dims.width, dims.height, 0.06);
      ctx.drawImage(img, rect.dx, rect.dy, rect.dw, rect.dh);
    } else {
      ctx.drawImage(img, 0, 0, dims.width, dims.height);
    }

    const blob = await canvasToExportBlob(canvas, format, qualityPercent);
    return {
      blob,
      objectUrl: URL.createObjectURL(blob),
      width: dims.width,
      height: dims.height,
      bytes: blob.size,
      format,
      effectiveScale: dims.effectiveScale,
      clamped: dims.clamped,
    };
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

export const LARGE_EXPORT_WARNING_BYTES = 10 * 1024 * 1024;

export interface FileSizeEstimate {
  bytes: number;
  formatted: string;
  isExact: boolean;
  deltaPercent: number | null;
  tierLabel: 'Compact' | 'Balanced' | 'Large';
  tierHint: string;
  barPercent: number;
  exceedsWarningLimit: boolean;
}

/**
 * Smooth relative compression factor curve (0..1] for instant slider feedback.
 */
export function estimateQualitySizeFactor(
  format: ExportMediaFormat,
  qualityPercent: number
): number {
  if (format === 'svg') return 1;
  const q = Math.max(1, Math.min(100, qualityPercent)) / 100;
  if (format === 'png') {
    return 0.18 + 0.82 * Math.pow(q, 1.35);
  }
  if (format === 'webp') {
    return 0.09 + 0.91 * Math.pow(q, 1.65);
  }
  return 0.08 + 0.92 * Math.pow(q, 1.85);
}

const FORMAT_RELATIVE_SIZE: Record<Exclude<ExportMediaFormat, 'svg'>, number> = {
  png: 1,
  jpeg: 0.42,
  webp: 0.3,
};

/**
 * Computes an instant, dynamically calibrated estimated output file size as the user
 * drags the quality slider, toggles formats, or switches resolution presets.
 */
export function estimateExportFileSize(params: {
  format: ExportMediaFormat;
  width: number;
  height: number;
  qualityPercent: number;
  svgBytes: number;
  isRendering: boolean;
  anchor: {
    format: ExportMediaFormat;
    width: number;
    height: number;
    qualityPercent: number;
    bytes: number;
  } | null;
  baselineBytes: number | null;
}): FileSizeEstimate {
  const {
    format,
    width,
    height,
    qualityPercent,
    svgBytes,
    isRendering,
    anchor,
    baselineBytes,
  } = params;

  let bytes = 0;
  let isExact = false;

  if (format === 'svg') {
    bytes = Math.max(1, Math.round(anchor?.format === 'svg' ? anchor.bytes : svgBytes));
    isExact = !isRendering && anchor?.format === 'svg';
  } else if (
    !isRendering &&
    anchor &&
    anchor.format === format &&
    anchor.width === width &&
    anchor.height === height &&
    anchor.qualityPercent === qualityPercent
  ) {
    bytes = anchor.bytes;
    isExact = true;
  } else if (anchor && anchor.format !== 'svg' && anchor.bytes > 0) {
    const targetPixels = Math.max(1, width * height);
    const anchorPixels = Math.max(1, anchor.width * anchor.height);
    const areaExp = format === 'png' ? 0.82 : 0.86;
    const areaFactor = Math.pow(targetPixels / anchorPixels, areaExp);

    const formatFactor =
      FORMAT_RELATIVE_SIZE[format] / FORMAT_RELATIVE_SIZE[anchor.format];
    const qualityFactor =
      estimateQualitySizeFactor(format, qualityPercent) /
      estimateQualitySizeFactor(anchor.format, anchor.qualityPercent);

    bytes = Math.max(
      512,
      Math.round(anchor.bytes * areaFactor * formatFactor * qualityFactor)
    );
  } else {
    const pixels = Math.max(1, width * height);
    const rawApprox = pixels * 0.28 * FORMAT_RELATIVE_SIZE[format];
    bytes = Math.max(
      512,
      Math.round(rawApprox * estimateQualitySizeFactor(format, qualityPercent))
    );
  }

  const inferredBaselineBytes =
    format !== 'svg' && (!baselineBytes || baselineBytes <= 0) && bytes > 0
      ? Math.round(bytes / estimateQualitySizeFactor(format, qualityPercent))
      : null;
  const effectiveBaseline =
    format !== 'svg' && baselineBytes && baselineBytes > 0
      ? baselineBytes
      : inferredBaselineBytes;

  let deltaPercent: number | null = null;
  if (format !== 'svg' && effectiveBaseline && effectiveBaseline > 0) {
    const diff = Math.round(((bytes - effectiveBaseline) / effectiveBaseline) * 100);
    deltaPercent = diff === 0 ? 0 : diff;
  }

  let tierLabel: FileSizeEstimate['tierLabel'] = 'Balanced';
  let tierHint = 'Ideal for sharing & decks';
  if (bytes < 250 * 1024) {
    tierLabel = 'Compact';
    tierHint = 'Fast for web & social';
  } else if (bytes >= 1.5 * 1024 * 1024) {
    tierLabel = 'Large';
    tierHint = 'High-detail print / archive';
  }

  const barRefBytes =
    format !== 'svg' && effectiveBaseline && effectiveBaseline > 0
      ? Math.max(effectiveBaseline, bytes)
      : 4 * 1024 * 1024;
  const barPercent = Math.max(4, Math.min(100, Math.round((bytes / barRefBytes) * 100)));

  const exceedsWarningLimit = bytes > LARGE_EXPORT_WARNING_BYTES;

  return {
    bytes,
    formatted: formatByteSize(bytes),
    isExact,
    deltaPercent,
    tierLabel,
    tierHint,
    barPercent,
    exceedsWarningLimit,
  };
}

/**
 * Triggers a browser file download for a prepared Blob.
 */
export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface LayerSvgClipboardSummary {
  label: string;
  bytes: number;
  byteLabel: string;
  toastMessage: string;
}

/**
 * Formats byte size and accessible confirmation copy for a standalone layer SVG snippet.
 */
export function buildLayerSvgClipboardSummary(
  layerLabel: string | null | undefined,
  svgSnippet: string
): LayerSvgClipboardSummary {
  const cleanLabel = (layerLabel || '').trim() || 'Selected layer';
  const bytes = new TextEncoder().encode(svgSnippet).length;
  const byteLabel = formatByteSize(bytes);
  return {
    label: cleanLabel,
    bytes,
    byteLabel,
    toastMessage: `Copied "${cleanLabel}" layer SVG (${byteLabel})`,
  };
}

/**
 * Copies plain text / SVG markup to the system clipboard using the async Clipboard API
 * with a synchronous hidden-textarea fallback when permissions or insecure contexts restrict it.
 */
export async function copyTextToClipboard(text: string): Promise<void> {
  if (!text) {
    throw new Error('Nothing to copy.');
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fall through to execCommand fallback
    }
  }

  if (typeof document !== 'undefined') {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand?.('copy') ?? false;
    document.body.removeChild(textarea);
    if (ok) return;
  }

  throw new Error('Clipboard access is blocked in this browser session.');
}

