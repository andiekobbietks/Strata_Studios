import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  FileStack,
  Loader2,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  SplitSquareHorizontal,
  X,
} from 'lucide-react';
import { init as initPotraceWasm, potrace } from 'esm-potrace-wasm';
import { findUniversalMockupById } from '../utils/visualSemanticsEngine';
import {
  generateAllVariantsProofPdf,
  getMaterialFinishSpec,
  renderCalibratedFinishCanvas,
  type SignMaterialFinish,
} from '../utils/signVariantsPdf';
import {
  computeHybridPrintDpi,
  denoiseBilateralRgba,
  upscalePosterHybrid,
} from '../utils/hybridPosterUpscaler';
import {
  assemblePotraceStackedSvg,
  buildCumulativeStackedMasks,
  extractPotraceScanPaths,
  fillCumulativePotraceMask,
  type PotraceScanLayerInput,
} from '../utils/inkscapePotraceStack';

type TracePresetId = 'hybrid' | 'inkscape' | 'ultra' | 'balanced' | 'flat' | 'potrace' | 'ref';

const SAMUEL_JOANITA_URL =
  '/assets/aistudio/00000168-PHOTO-2026-12-29-15-01-57_3ee05803.jpg';
const SAMUEL_JOANITA_3X_URL =
  '/assets/traces/samuel_joanita_3x_lossless.png';
const SAMUEL_JOANITA_TEXT_SVG_URL =
  '/assets/traces/samuel_joanita_text_vectors.svg';
const SAMUEL_JOANITA_INKSCAPE_URL =
  '/assets/traces/samuel_joanita_inkscape_smooth.svg';
const JENNIFER_REF_URL =
  '/assets/aistudio/00000167-PHOTO-2026-12-29-15-01-57_541fed8f.jpg';

const HYBRID_MASTER_META = {
  url: SAMUEL_JOANITA_3X_URL,
  overlaySvgUrl: SAMUEL_JOANITA_TEXT_SVG_URL,
  label: 'Hybrid A1 (3× Lossless PNG + Vector Text)',
  pathCount: 63,
  sizeLabel: '9.66 MB PNG + 318 KB SVG',
  summary:
    '3015×4695 px (14.16 MP · 129 DPI @ A1 / 182 @ A2 / 258 @ A3) · Zero-grain bilateral-denoised lossless PNG + 63 analytical Bezier paths for smooth gold oval, Akwaaba, names & Celtic knots.',
};

const INKSCAPE_SMOOTH_META = {
  url: SAMUEL_JOANITA_INKSCAPE_URL,
  label: 'Inkscape Stacked Potrace (α/β)',
  pathCount: 19658,
  sizeLabel: '5.50 MB',
  summary:
    'Inkscape-exact Trace Bitmap → Multicolor (26 stacked Potrace WASM scans · alphamax=1.05, opttolerance=0.22) + 63 analytical oval & lettering Bezier paths.',
};

const PRECOMPUTED_TRACES: Record<
  'ultra' | 'balanced' | 'flat',
  {
    url: string;
    label: string;
    shortLabel: string;
    pathCount: number;
    sizeLabel: string;
    summary: string;
    vtracerOpts: {
      clustering: 'color-cluster';
      hierarchical: 'stacked' | 'cutout';
      mode: 'spline';
      filterSpeckle: number;
      colorPrecision: number;
      layerDifference: number;
      cornerThreshold: number;
      lengthThreshold: number;
      pathPrecision: number;
      maxColors: number;
    };
  }
> = {
  ultra: {
    url: '/assets/traces/samuel_joanita_vtracer_ultra.svg',
    label: 'VTracer Ultra-Detail SVG',
    shortLabel: 'Ultra Vector',
    pathCount: 24781,
    sizeLabel: '5.7 MB',
    summary:
      'Nearest to photographic fidelity while 100% pure Bezier paths — sharp script, kente threads & infinite DPI for A1 print.',
    vtracerOpts: {
      clustering: 'color-cluster',
      hierarchical: 'stacked',
      mode: 'spline',
      filterSpeckle: 2,
      colorPrecision: 7,
      layerDifference: 10,
      cornerThreshold: 45,
      lengthThreshold: 3,
      pathPrecision: 1,
      maxColors: 32,
    },
  },
  balanced: {
    url: '/assets/traces/samuel_joanita_vtracer_balanced.svg',
    label: 'VTracer Balanced Color SVG',
    shortLabel: 'Balanced',
    pathCount: 11689,
    sizeLabel: '3.5 MB',
    summary:
      'Subtle painted/illustrated skin shading with razor-sharp gold lettering & kente geometry — half the file weight.',
    vtracerOpts: {
      clustering: 'color-cluster',
      hierarchical: 'stacked',
      mode: 'spline',
      filterSpeckle: 4,
      colorPrecision: 6,
      layerDifference: 16,
      cornerThreshold: 60,
      lengthThreshold: 4,
      pathPrecision: 1,
      maxColors: 24,
    },
  },
  flat: {
    url: '/assets/traces/samuel_joanita_vtracer_flat.svg',
    label: 'VTracer Flat Cutout SVG',
    shortLabel: 'Flat Poster',
    pathCount: 2384,
    sizeLabel: '1.1 MB',
    summary:
      'Stylized graphic-poster feel closer to the illustrated IG reference look — drops soft floral blurs and white robe folds.',
    vtracerOpts: {
      clustering: 'color-cluster',
      hierarchical: 'cutout',
      mode: 'spline',
      filterSpeckle: 6,
      colorPrecision: 5,
      layerDifference: 28,
      cornerThreshold: 60,
      lengthThreshold: 4,
      pathPrecision: 2,
      maxColors: 12,
    },
  },
};

interface FocusTarget {
  id: string;
  label: string;
  zoom: number;
  focusX: number;
  focusY: number;
}

const FOCUS_TARGETS: FocusTarget[] = [
  { id: 'fit', label: 'Fit', zoom: 1, focusX: 50, focusY: 50 },
  { id: 'akwaaba', label: 'Akwaaba 3×', zoom: 3, focusX: 50, focusY: 13 },
  { id: 'faces', label: 'Faces 3×', zoom: 3, focusX: 44, focusY: 32 },
  { id: 'names', label: 'Names 3.5×', zoom: 3.5, focusX: 84, focusY: 42 },
];

interface SignTraceComparatorModalProps {
  open: boolean;
  onClose: () => void;
  sourceImageUrl: string;
  sourceImageLabel?: string | null;
  onApplyTracedArtwork: (payload: {
    url: string;
    overlaySvgUrl?: string | null;
    label: string;
    fit: 'contain' | 'safe' | 'cover';
    note: string;
  }) => void;
}

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image data.'));
    reader.readAsDataURL(blob);
  });
}

let potraceInitPromise: Promise<void> | null = null;
function ensurePotraceInit(): Promise<void> {
  if (!potraceInitPromise) {
    potraceInitPromise = initPotraceWasm().catch((err) => {
      potraceInitPromise = null;
      throw err;
    });
  }
  return potraceInitPromise;
}

export function SignTraceComparatorModal({
  open,
  onClose,
  sourceImageUrl,
  sourceImageLabel,
  onApplyTracedArtwork,
}: SignTraceComparatorModalProps) {
  const isSamuelCaseStudy =
    sourceImageUrl.includes('00000168') ||
    sourceImageUrl.includes('samuel_joanita_vtracer') ||
    sourceImageUrl.includes('samuel_joanita_3x_lossless') ||
    sourceImageUrl.includes('samuel_joanita_inkscape_smooth') ||
    (sourceImageUrl.startsWith('blob:') && Boolean(sourceImageLabel?.includes('Samuel & Joanita')));
  const effectiveOriginalUrl = isSamuelCaseStudy ? SAMUEL_JOANITA_URL : sourceImageUrl;

  const [preset, setPreset] = useState<TracePresetId>('hybrid');
  const [materialFinish, setMaterialFinish] = useState<SignMaterialFinish>('standard');
  const [calibratedPreviewUrl, setCalibratedPreviewUrl] = useState<string | null>(null);
  const [isApplyingEasel, setIsApplyingEasel] = useState(false);
  const [splitPct, setSplitPct] = useState(50);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [activeFocus, setActiveFocus] = useState('fit');
  const [isTracing, setIsTracing] = useState(false);
  const [isExportingHybrid, setIsExportingHybrid] = useState(false);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [allVariantsProgress, setAllVariantsProgress] = useState<{
    current: number;
    total: number;
    label: string;
  } | null>(null);
  const [traceError, setTraceError] = useState<string | null>(null);
  const [refRightMode, setRefRightMode] = useState<'hybrid' | 'inkscape' | 'photo' | 'ultra' | 'flat'>('hybrid');

  // Inkscape-exact Multicolor Stacked Potrace (Colors + Alpha α=alphamax + Beta β=opttolerance + De-grain)
  const [inkscapeColors, setInkscapeColors] = useState(26);
  const [inkscapeAlpha, setInkscapeAlpha] = useState(1.05);
  const [inkscapeBeta, setInkscapeBeta] = useState(0.22);
  const [inkscapeSmooth, setInkscapeSmooth] = useState(14);

  // Dynamic traces generated live for custom uploads, Inkscape α/β, or Potrace mono
  const [liveTraceResults, setLiveTraceResults] = useState<
    Record<
      string,
      { url: string; label: string; pathCount: number; sizeLabel: string; elapsedMs: number; summary?: string }
    >
  >({});

  const stageRef = useRef<HTMLDivElement>(null);
  const panOriginRef = useRef<{ px: number; py: number; sx: number; sy: number } | null>(null);
  const createdUrlsRef = useRef<string[]>([]);
  const appliedEaselUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    return () => {
      createdUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      appliedEaselUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const clampZoom = (z: number) => Math.round(Math.max(1, Math.min(5, z)) * 100) / 100;
  const clampPan = useCallback((x: number, y: number, z: number) => {
    const el = stageRef.current;
    if (!el || z <= 1) return { x: 0, y: 0 };
    const maxX = (el.clientWidth * (z - 1)) / 2;
    const maxY = (el.clientHeight * (z - 1)) / 2;
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  }, []);

  const applyFocus = useCallback(
    (target: FocusTarget) => {
      const el = stageRef.current;
      const nz = clampZoom(target.zoom);
      setZoom(nz);
      setActiveFocus(target.id);
      if (!el || nz <= 1) {
        setPan({ x: 0, y: 0 });
        return;
      }
      const ox = ((50 - target.focusX) / 100) * el.clientWidth * nz;
      const oy = ((50 - target.focusY) / 100) * el.clientHeight * nz;
      setPan(clampPan(ox, oy, nz));
    },
    [clampPan]
  );

  useEffect(() => {
    if (!open) return;
    setPreset(isSamuelCaseStudy ? 'hybrid' : 'ultra');
    setMaterialFinish('standard');
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setActiveFocus('fit');
    setSplitPct(50);
    setTraceError(null);
  }, [open, isSamuelCaseStudy]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === '0') {
        setZoom(1);
        setPan({ x: 0, y: 0 });
        setActiveFocus('fit');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const runLiveVTracer = useCallback(
    async (tier: 'ultra' | 'balanced' | 'flat') => {
      setIsTracing(true);
      setTraceError(null);
      try {
        const resp = await fetch(effectiveOriginalUrl);
        if (!resp.ok) throw new Error('Could not load source image for tracing.');
        const blob = await resp.blob();
        const dataUrl = await blobToBase64(blob);
        const cfg = PRECOMPUTED_TRACES[tier];
        const apiResp = await fetch('/api/trace/vtracer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: dataUrl,
            options: cfg.vtracerOpts,
            includeRawSvg: true,
          }),
        });
        const data = await apiResp.json();
        if (!apiResp.ok || !data?.rawSvg) {
          throw new Error(data?.error || 'VTracer WASM failed to trace this image.');
        }
        const svgBlob = new Blob([data.rawSvg], { type: 'image/svg+xml;charset=utf-8' });
        const objectUrl = URL.createObjectURL(svgBlob);
        createdUrlsRef.current.push(objectUrl);
        const mb = (data.bytes / (1024 * 1024)).toFixed(2);
        const key = `${effectiveOriginalUrl}::${tier}`;
        setLiveTraceResults((prev) => ({
          ...prev,
          [key]: {
            url: objectUrl,
            label: `${cfg.label} (Live)`,
            pathCount: data.rawPathCount ?? 0,
            sizeLabel: `${mb} MB`,
            elapsedMs: data.elapsedMs ?? 0,
          },
        }));
      } catch (err) {
        setTraceError(err instanceof Error ? err.message : 'VTracer trace failed.');
      } finally {
        setIsTracing(false);
      }
    },
    [effectiveOriginalUrl]
  );

  const runLivePotrace = useCallback(async () => {
    setIsTracing(true);
    setTraceError(null);
    const started = performance.now();
    try {
      await ensurePotraceInit();
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Could not load source image for Potrace.'));
        el.src = effectiveOriginalUrl;
      });
      const maxDim = 960;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(16, Math.round(img.naturalWidth * scale));
      const h = Math.max(16, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D unavailable.');
      ctx.drawImage(img, 0, 0, w, h);
      const id = ctx.getImageData(0, 0, w, h);
      const d = id.data;
      // Clean monochrome threshold so lettering & couple silhouette pop cleanly
      for (let i = 0; i < w * h; i++) {
        const o = i * 4;
        const luma = 0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2];
        const v = luma < 142 ? 0 : 255;
        d[o] = v;
        d[o + 1] = v;
        d[o + 2] = v;
        d[o + 3] = 255;
      }
      ctx.putImageData(id, 0, 0);

      let rawSvg = await potrace(canvas, {
        turdsize: 4,
        turnpolicy: 4,
        alphamax: 1.0,
        opticurve: 1,
        opttolerance: 0.2,
        extractcolors: false,
        posterizelevel: 2,
        pathonly: false,
      });
      if (!/\bviewBox=/i.test(rawSvg.slice(0, 300))) {
        rawSvg = rawSvg.replace(
          /<svg\b([^>]*)>/i,
          `<svg$1 viewBox="0 0 ${w} ${h}">`
        );
      }
      const pathCount = (rawSvg.match(/<path\b/gi) || []).length;
      const svgBlob = new Blob([rawSvg], { type: 'image/svg+xml;charset=utf-8' });
      const objectUrl = URL.createObjectURL(svgBlob);
      createdUrlsRef.current.push(objectUrl);
      const kb = Math.round(rawSvg.length / 1024);
      const key = `${effectiveOriginalUrl}::potrace`;
      setLiveTraceResults((prev) => ({
        ...prev,
        [key]: {
          url: objectUrl,
          label: 'Potrace Mono Ink SVG',
          pathCount,
          sizeLabel: `${kb} KB`,
          elapsedMs: Math.round(performance.now() - started),
        },
      }));
    } catch (err) {
      setTraceError(err instanceof Error ? err.message : 'Potrace WASM failed.');
    } finally {
      setIsTracing(false);
    }
  }, [effectiveOriginalUrl]);

  const runLiveInkscapeSmooth = useCallback(async () => {
    setIsTracing(true);
    setTraceError(null);
    const started = performance.now();
    try {
      await ensurePotraceInit();
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = () =>
          reject(new Error('Could not load source image for Inkscape Stacked Potrace.'));
        el.src = effectiveOriginalUrl;
      });

      const capDim = 1600;
      const fitScale = Math.min(1, capDim / Math.max(img.naturalWidth, img.naturalHeight));
      const baseW = Math.max(16, Math.round(img.naturalWidth * fitScale));
      const baseH = Math.max(16, Math.round(img.naturalHeight * fitScale));
      const canvas = document.createElement('canvas');
      canvas.width = baseW;
      canvas.height = baseH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D unavailable.');
      ctx.drawImage(img, 0, 0, baseW, baseH);
      const raw = ctx.getImageData(0, 0, baseW, baseH);

      const clean =
        inkscapeSmooth > 0
          ? denoiseBilateralRgba({ width: baseW, height: baseH, data: raw.data }, 2, 1.8, inkscapeSmooth)
          : { width: baseW, height: baseH, data: raw.data };

      const plan = buildCumulativeStackedMasks(clean.data, baseW, baseH, inkscapeColors);
      const maskCanvas = document.createElement('canvas');
      maskCanvas.width = baseW;
      maskCanvas.height = baseH;
      const mctx = maskCanvas.getContext('2d');
      if (!mctx) throw new Error('Canvas 2D unavailable.');
      const maskImgData = mctx.createImageData(baseW, baseH);
      const layers: PotraceScanLayerInput[] = [];

      for (let k = 1; k < plan.palette.length; k++) {
        const fg = fillCumulativePotraceMask(plan.labels, k, maskImgData.data);
        if (fg < 4) continue;
        mctx.putImageData(maskImgData, 0, 0);
        const rawScanSvg = await potrace(maskCanvas, {
          turdsize: 6,
          turnpolicy: 4,
          alphamax: inkscapeAlpha,
          opticurve: 1,
          opttolerance: inkscapeBeta,
          extractcolors: false,
          posterizelevel: 2,
          pathonly: false,
        });
        const parsed = extractPotraceScanPaths(rawScanSvg);
        if (parsed.pathsD.length === 0) continue;
        layers.push({ hex: plan.paletteHex[k], transform: parsed.transform, pathsD: parsed.pathsD });
      }

      let overlayInnerMarkup: string | undefined;
      if (isSamuelCaseStudy) {
        try {
          const ovResp = await fetch(SAMUEL_JOANITA_TEXT_SVG_URL);
          if (ovResp.ok) {
            const ovRaw = await ovResp.text();
            overlayInnerMarkup = ovRaw.match(/<svg\b[^>]*>([\s\S]*)<\/svg>/i)?.[1];
          }
        } catch {
          // Proceed cleanly without overlay if unavailable
        }
      }

      const assembled = assemblePotraceStackedSvg({
        width: baseW,
        height: baseH,
        baseHex: plan.paletteHex[0],
        layers,
        overlayInnerMarkup,
        overlayScaleX: baseW / 3015,
        overlayScaleY: baseH / 4695,
      });

      const svgBlob = new Blob([assembled.svg], { type: 'image/svg+xml;charset=utf-8' });
      const objectUrl = URL.createObjectURL(svgBlob);
      createdUrlsRef.current.push(objectUrl);
      const mb = (assembled.svg.length / (1024 * 1024)).toFixed(2);
      const key = `${effectiveOriginalUrl}::inkscape`;
      setLiveTraceResults((prev) => ({
        ...prev,
        [key]: {
          url: objectUrl,
          label: `Inkscape Stacked Potrace (${plan.palette.length} scans)`,
          pathCount: assembled.pathCount,
          sizeLabel: `${mb} MB`,
          elapsedMs: Math.round(performance.now() - started),
          summary: `Inkscape-exact Stacked Potrace WASM · ${plan.palette.length} colors · alphamax=${inkscapeAlpha.toFixed(2)} · opttolerance=${inkscapeBeta.toFixed(2)} · zero seams or grain.`,
        },
      }));
    } catch (err) {
      setTraceError(err instanceof Error ? err.message : 'Inkscape Stacked Potrace failed.');
    } finally {
      setIsTracing(false);
    }
  }, [effectiveOriginalUrl, inkscapeAlpha, inkscapeBeta, inkscapeColors, inkscapeSmooth, isSamuelCaseStudy]);

  const runLiveHybridLossless = useCallback(async () => {
    setIsTracing(true);
    setTraceError(null);
    const started = performance.now();
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Could not load source image for 3× lossless upscale.'));
        el.src = effectiveOriginalUrl;
      });
      // Cap target canvas <= 15.5 MP so mobile Safari & desktop canvases render cleanly
      const maxPixels = 15_500_000;
      const srcArea = img.naturalWidth * img.naturalHeight;
      const scale = Math.min(3, Math.sqrt(maxPixels / Math.max(1, srcArea)));
      const srcW = img.naturalWidth;
      const srcH = img.naturalHeight;
      const srcCanvas = document.createElement('canvas');
      srcCanvas.width = srcW;
      srcCanvas.height = srcH;
      const sctx = srcCanvas.getContext('2d');
      if (!sctx) throw new Error('Canvas 2D unavailable.');
      sctx.drawImage(img, 0, 0);
      const srcData = sctx.getImageData(0, 0, srcW, srcH);

      const res = upscalePosterHybrid(
        { width: srcW, height: srcH, data: srcData.data },
        { scale, denoiseStrength: 13, sharpenAmount: 0.95, sharpenThreshold: 3, grainStrength: 0 }
      );
      const outCanvas = document.createElement('canvas');
      outCanvas.width = res.image.width;
      outCanvas.height = res.image.height;
      const octx = outCanvas.getContext('2d');
      if (!octx) throw new Error('Canvas 2D unavailable.');
      octx.putImageData(new ImageData(new Uint8ClampedArray(res.image.data), res.image.width, res.image.height), 0, 0);
      const pngBlob = await new Promise<Blob>((resolve, reject) =>
        outCanvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG encode failed.'))), 'image/png')
      );
      const objectUrl = URL.createObjectURL(pngBlob);
      createdUrlsRef.current.push(objectUrl);
      const mb = (pngBlob.size / (1024 * 1024)).toFixed(2);
      const dpi = computeHybridPrintDpi(res.image.width, res.image.height);
      const key = `${effectiveOriginalUrl}::hybrid`;
      setLiveTraceResults((prev) => ({
        ...prev,
        [key]: {
          url: objectUrl,
          label: `Hybrid ${scale.toFixed(1)}× Lossless PNG`,
          pathCount: 0,
          sizeLabel: `${mb} MB PNG`,
          elapsedMs: Math.round(performance.now() - started),
          summary: `${res.image.width}×${res.image.height} px (${dpi.megapixels} MP · ${dpi.a1Dpi} DPI @ A1) · Zero-grain bilateral-denoised lossless PNG.`,
        },
      }));
    } catch (err) {
      setTraceError(err instanceof Error ? err.message : 'Lossless PNG upscale failed.');
    } finally {
      setIsTracing(false);
    }
  }, [effectiveOriginalUrl]);

  // Auto-run Potrace, Inkscape Smooth, Hybrid Lossless, or VTracer on non-precomputed uploads
  useEffect(() => {
    if (!open || preset === 'ref') return;
    const key = `${effectiveOriginalUrl}::${preset}`;
    if (liveTraceResults[key] || isTracing) return;
    if (preset === 'potrace') {
      void runLivePotrace();
    } else if (!isSamuelCaseStudy) {
      if (preset === 'hybrid') {
        void runLiveHybridLossless();
      } else if (preset === 'inkscape') {
        void runLiveInkscapeSmooth();
      } else {
        void runLiveVTracer(preset);
      }
    }
  }, [
    open,
    preset,
    effectiveOriginalUrl,
    isSamuelCaseStudy,
    liveTraceResults,
    isTracing,
    runLiveHybridLossless,
    runLiveInkscapeSmooth,
    runLivePotrace,
    runLiveVTracer,
  ]);

  const liveKey = `${effectiveOriginalUrl}::${preset}`;
  const liveMatch = liveTraceResults[liveKey];
  const precomputed =
    preset === 'ultra' || preset === 'balanced' || preset === 'flat'
      ? PRECOMPUTED_TRACES[preset]
      : null;

  const activeAfter: {
    url: string;
    overlaySvgUrl?: string | null;
    label: string;
    pathCount: number;
    sizeLabel: string;
    summary: string;
  } | null =
    preset === 'ref'
      ? null
      : liveMatch
        ? {
            url: liveMatch.url,
            overlaySvgUrl: preset === 'hybrid' && isSamuelCaseStudy ? HYBRID_MASTER_META.overlaySvgUrl : null,
            label: liveMatch.label,
            pathCount: liveMatch.pathCount,
            sizeLabel: liveMatch.sizeLabel,
            summary:
              liveMatch.summary ||
              `Freshly traced in ${liveMatch.elapsedMs} ms (${preset === 'potrace' ? 'browser Potrace WASM — single-color foil/stamp cutout' : 'server VTracer 1.1.0 WASM — exact paint order preserved'}).`,
          }
        : preset === 'hybrid'
          ? isSamuelCaseStudy
            ? {
                url: HYBRID_MASTER_META.url,
                overlaySvgUrl: HYBRID_MASTER_META.overlaySvgUrl,
                label: HYBRID_MASTER_META.label,
                pathCount: HYBRID_MASTER_META.pathCount,
                sizeLabel: HYBRID_MASTER_META.sizeLabel,
                summary: HYBRID_MASTER_META.summary,
              }
            : null
          : preset === 'inkscape'
            ? isSamuelCaseStudy
              ? {
                  url: INKSCAPE_SMOOTH_META.url,
                  overlaySvgUrl: null,
                  label: INKSCAPE_SMOOTH_META.label,
                  pathCount: INKSCAPE_SMOOTH_META.pathCount,
                  sizeLabel: INKSCAPE_SMOOTH_META.sizeLabel,
                  summary: INKSCAPE_SMOOTH_META.summary,
                }
              : null
            : isSamuelCaseStudy && precomputed
              ? {
                  url: precomputed.url,
                  overlaySvgUrl: null,
                  label: precomputed.label,
                  pathCount: precomputed.pathCount,
                  sizeLabel: precomputed.sizeLabel,
                  summary: precomputed.summary,
                }
              : null;

  const finishSpec = getMaterialFinishSpec(materialFinish);

  useEffect(() => {
    if (!open || preset === 'ref' || materialFinish === 'standard' || !activeAfter?.url) {
      setCalibratedPreviewUrl(null);
      return;
    }
    let cancelled = false;
    let ownedUrl: string | null = null;
    const loadImg = (src: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Preview decode failed.'));
        el.src = src;
      });
    (async () => {
      try {
        const baseImg = await loadImg(activeAfter.url);
        const overlayImg = activeAfter.overlaySvgUrl
          ? await loadImg(activeAfter.overlaySvgUrl)
          : null;
        if (cancelled) return;
        const natW = Math.max(1, baseImg.naturalWidth || 1005);
        const natH = Math.max(1, baseImg.naturalHeight || 1565);
        const prevH = Math.min(1600, natH);
        const prevW = Math.max(1, Math.round((prevH * natW) / natH));
        const canvas = renderCalibratedFinishCanvas({
          baseImg,
          overlayImg,
          outW: prevW,
          outH: prevH,
          finish: materialFinish,
        });
        const blob = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error('Preview encode failed.'))),
            'image/png'
          )
        );
        if (cancelled) return;
        ownedUrl = URL.createObjectURL(blob);
        setCalibratedPreviewUrl(ownedUrl);
      } catch {
        if (!cancelled) setCalibratedPreviewUrl(null);
      }
    })();
    return () => {
      cancelled = true;
      if (ownedUrl) URL.revokeObjectURL(ownedUrl);
    };
  }, [open, preset, materialFinish, activeAfter?.url, activeAfter?.overlaySvgUrl]);

  if (!open) return null;

  const handleStageSplitPointer = (clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(Math.max(4, Math.min(96, Math.round(pct))));
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const handleX = rect.left + (rect.width * splitPct) / 100;
    if (Math.abs(e.clientX - handleX) < 22 || zoom <= 1) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsDraggingSplit(true);
      handleStageSplitPointer(e.clientX);
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    panOriginRef.current = { px: e.clientX, py: e.clientY, sx: pan.x, sy: pan.y };
    setIsPanning(true);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingSplit) {
      handleStageSplitPointer(e.clientX);
      return;
    }
    const origin = panOriginRef.current;
    if (!origin) return;
    setPan(
      clampPan(origin.sx + (e.clientX - origin.px), origin.sy + (e.clientY - origin.py), zoom)
    );
  };

  const handleStagePointerUp = () => {
    setIsDraggingSplit(false);
    panOriginRef.current = null;
    setIsPanning(false);
  };

  const loadImageEl = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image for export.'));
      el.src = src;
    });

  const handleDownloadSvg = async () => {
    if (!activeAfter) return;
    try {
      if (preset === 'hybrid' && activeAfter.overlaySvgUrl) {
        setIsExportingHybrid(true);
        if (materialFinish !== 'standard') {
          const [baseImg, ovImg] = await Promise.all([
            loadImageEl(activeAfter.url),
            loadImageEl(activeAfter.overlaySvgUrl),
          ]);
          const canvas = renderCalibratedFinishCanvas({
            baseImg,
            overlayImg: ovImg,
            outW: 3015,
            outH: 4695,
            finish: materialFinish,
          });
          const pngBlob = await new Promise<Blob>((resolve, reject) =>
            canvas.toBlob(
              (b) => (b ? resolve(b) : reject(new Error('Calibrated SVG export failed.'))),
              'image/png'
            )
          );
          const dataUri = await blobToBase64(pngBlob);
          const standaloneSvg = [
            `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 3015 4695" width="3015" height="4695">`,
            `  <image x="0" y="0" width="3015" height="4695" href="${dataUri}" xlink:href="${dataUri}"/>`,
            `</svg>`,
          ].join('\n');
          const outBlob = new Blob([standaloneSvg], { type: 'image/svg+xml;charset=utf-8' });
          const dlUrl = URL.createObjectURL(outBlob);
          const a = document.createElement('a');
          a.href = dlUrl;
          a.download = `samuel-joanita-hybrid-a1-${finishSpec.filenameSlug}.svg`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(dlUrl), 1000);
          return;
        }
        const [imgResp, svgResp] = await Promise.all([
          fetch(activeAfter.url),
          fetch(activeAfter.overlaySvgUrl),
        ]);
        if (!imgResp.ok || !svgResp.ok) {
          throw new Error('Failed to bundle Hybrid A1 assets.');
        }
        const imgBlob = await imgResp.blob();
        const dataUri = await blobToBase64(imgBlob);
        const overlayRaw = await svgResp.text();
        const innerMatch = overlayRaw.match(/<svg\b[^>]*>([\s\S]*)<\/svg>/i);
        const innerVectors = innerMatch ? innerMatch[1] : '';
        const standaloneSvg = [
          `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 3015 4695" width="3015" height="4695">`,
          `  <image x="0" y="0" width="3015" height="4695" href="${dataUri}" xlink:href="${dataUri}"/>`,
          innerVectors,
          `</svg>`,
        ].join('\n');
        const outBlob = new Blob([standaloneSvg], { type: 'image/svg+xml;charset=utf-8' });
        const dlUrl = URL.createObjectURL(outBlob);
        const a = document.createElement('a');
        a.href = dlUrl;
        a.download = 'samuel-joanita-hybrid-a1-master.svg';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(dlUrl), 1000);
        return;
      }
      const a = document.createElement('a');
      a.href = activeAfter.url;
      a.download = `welcome-sign-${preset}-vector.svg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch {
      setTraceError('Could not trigger SVG download.');
    } finally {
      setIsExportingHybrid(false);
    }
  };

  const handleDownloadLosslessPng = async () => {
    if (!activeAfter) return;
    setIsExportingPng(true);
    setTraceError(null);
    try {
      const baseImg = await loadImageEl(activeAfter.url);
      const natW = Math.max(1, baseImg.naturalWidth || 1005);
      const natH = Math.max(1, baseImg.naturalHeight || 1565);
      // Scale cleanly up to ~14.5 MP (3015x4695 for 2:3 welcome signs, iOS Safari canvas-safe)
      const targetMaxArea = 14_500_000;
      const targetScale =
        natW * natH >= 12_000_000 ? 1 : Math.sqrt(targetMaxArea / (natW * natH));
      const outW = Math.max(1, Math.round(natW * targetScale));
      const outH = Math.max(1, Math.round(natH * targetScale));

      const ovImg = activeAfter.overlaySvgUrl
        ? await loadImageEl(activeAfter.overlaySvgUrl)
        : null;
      const canvas = renderCalibratedFinishCanvas({
        baseImg,
        overlayImg: ovImg,
        outW,
        outH,
        finish: materialFinish,
      });

      const pngBlob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed.'))), 'image/png')
      );
      const dlUrl = URL.createObjectURL(pngBlob);
      const a = document.createElement('a');
      a.href = dlUrl;
      const finishSlug = materialFinish === 'standard' ? 'lossless' : finishSpec.filenameSlug;
      a.download = `welcome-sign-${preset}-${finishSlug}-${outW}x${outH}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(dlUrl), 1000);
    } catch (err) {
      setTraceError(err instanceof Error ? err.message : 'Lossless PNG export failed.');
    } finally {
      setIsExportingPng(false);
    }
  };

  const handleApplyCurrentToEasel = async () => {
    if (!activeAfter) return;
    if (materialFinish === 'standard') {
      onApplyTracedArtwork({
        url: activeAfter.url,
        overlaySvgUrl: activeAfter.overlaySvgUrl ?? null,
        label: `${activeAfter.label} (Safe A1)`,
        fit: 'safe',
        note:
          preset === 'hybrid'
            ? activeAfter.summary
            : `${activeAfter.pathCount.toLocaleString()} pure SVG Bezier paths (${activeAfter.sizeLabel}) · Infinite print DPI at A1/A0 · Scaled inside the green dashed A1 safe margin so "Akwaaba" & names do not clip.`,
      });
      onClose();
      return;
    }

    setIsApplyingEasel(true);
    setTraceError(null);
    try {
      const baseImg = await loadImageEl(activeAfter.url);
      const natW = Math.max(1, baseImg.naturalWidth || 1005);
      const natH = Math.max(1, baseImg.naturalHeight || 1565);
      const targetMaxArea = 14_500_000;
      const targetScale =
        natW * natH >= 12_000_000 ? 1 : Math.sqrt(targetMaxArea / (natW * natH));
      const outW = Math.max(1, Math.round(natW * targetScale));
      const outH = Math.max(1, Math.round(natH * targetScale));
      const ovImg = activeAfter.overlaySvgUrl
        ? await loadImageEl(activeAfter.overlaySvgUrl)
        : null;
      const canvas = renderCalibratedFinishCanvas({
        baseImg,
        overlayImg: ovImg,
        outW,
        outH,
        finish: materialFinish,
      });
      const pngBlob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed.'))), 'image/png')
      );
      const easelUrl = URL.createObjectURL(pngBlob);
      appliedEaselUrlsRef.current.push(easelUrl);
      const baseTitle = isSamuelCaseStudy ? 'Samuel & Joanita' : activeAfter.label;
      onApplyTracedArtwork({
        url: easelUrl,
        overlaySvgUrl: null,
        label: `${baseTitle} (${finishSpec.badgeLabel} · Safe A1)`,
        fit: 'safe',
        note: `${finishSpec.note} Print Spec: ${finishSpec.printSpec} (${outW}×${outH} Lossless PNG).`,
      });
      onClose();
    } catch (err) {
      setTraceError(err instanceof Error ? err.message : 'Failed to apply calibrated finish.');
    } finally {
      setIsApplyingEasel(false);
    }
  };

  const handleExportAllVariantsPdf = async () => {
    setTraceError(null);
    setAllVariantsProgress({ current: 0, total: 9, label: 'Preparing engines...' });
    try {
      const easelScene = findUniversalMockupById('event-welcome-easel');
      const result = await generateAllVariantsProofPdf({
        sourceImageUrl: effectiveOriginalUrl,
        signTitle:
          sourceImageLabel ||
          (isSamuelCaseStudy ? 'Samuel & Joanita Welcome Sign' : 'Welcome Sign'),
        isSamuelCaseStudy,
        easelImageUrl: easelScene?.imageSrc || '/src/assets/images/mockup_event_welcome_easel_1798569082676.jpg',
        onProgress: (current, total, label) =>
          setAllVariantsProgress({ current, total, label }),
      });
      const pdfBlob = new Blob([new Uint8Array(result.pdfBytes)], {
        type: 'application/pdf',
      });
      const dlUrl = URL.createObjectURL(pdfBlob);
      const a = document.createElement('a');
      a.href = dlUrl;
      a.download = result.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(dlUrl), 1500);
    } catch (err) {
      setTraceError(
        err instanceof Error ? err.message : 'All-Variants PDF generation failed.'
      );
    } finally {
      setAllVariantsProgress(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Before and After Vector Trace Comparator"
      data-testid="sign-trace-comparator-modal"
      className="fixed inset-0 z-50 flex flex-col bg-[#0D1114] text-white"
    >
      {/* Top Toolbar */}
      <header className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-[#252D35] bg-[#141A20]">
        <div className="min-w-0 flex items-center gap-2.5">
          <SplitSquareHorizontal className="w-4 h-4 text-[#51EC86] shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-semibold text-white truncate">
              Before / After Trace Lab — {sourceImageLabel || 'Welcome Sign'}
            </h2>
            <p className="text-[11px] text-[#98A4B0] truncate">
              Lossless 3× Hybrid, Inkscape α/β Smooth &amp; VTracer/Potrace WASM · Zero-grain zoom &amp; print exports
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Trace Mode Switcher */}
          <div
            role="tablist"
            aria-label="Vector trace presets"
            className="inline-flex items-center gap-0.5 p-0.5 rounded-md bg-[#0D1114] border border-[#252D35]"
          >
            {(
              [
                { id: 'hybrid', label: 'Hybrid A1' },
                { id: 'inkscape', label: 'Inkscape α/β' },
                { id: 'ultra', label: 'Ultra' },
                { id: 'balanced', label: 'Balanced' },
                { id: 'flat', label: 'Flat' },
                { id: 'potrace', label: 'Potrace Mono' },
                { id: 'ref', label: 'vs IG Ref' },
              ] as const
            ).map((tab) => {
              const active = preset === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`trace-tab-${tab.id}`}
                  onClick={() => setPreset(tab.id)}
                  className={`px-2 py-1 text-[11px] font-medium rounded-xs transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#1C381D] text-white ring-1 ring-[#51EC86]/70'
                      : 'text-[#C6D0D9] hover:bg-[#1E262E] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {preset !== 'ref' && (
            <>
              {/* Zoom Presets */}
              <div className="hidden lg:inline-flex items-center gap-0.5 p-0.5 rounded-md bg-[#0D1114] border border-[#252D35]">
                {FOCUS_TARGETS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    data-testid={`trace-focus-${f.id}`}
                    onClick={() => applyFocus(f)}
                    className={`px-2 py-1 text-[11px] font-medium rounded-xs transition-colors whitespace-nowrap ${
                      activeFocus === f.id
                        ? 'bg-white text-[#11181C]'
                        : 'text-[#C6D0D9] hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="inline-flex items-center rounded-md border border-[#313B45] bg-[#0D1114] overflow-hidden">
                <button
                  type="button"
                  aria-label="Zoom out"
                  onClick={() => {
                    const nz = clampZoom(zoom - 0.5);
                    setZoom(nz);
                    setPan((p) => clampPan(p.x, p.y, nz));
                    setActiveFocus(nz === 1 ? 'fit' : 'custom');
                  }}
                  disabled={zoom <= 1}
                  className="px-2 py-1.5 text-[#D7DFE7] hover:bg-[#1E262E] disabled:opacity-40"
                >
                  <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <span className="px-2 text-[11px] font-mono tabular-nums text-white border-x border-[#252D35] min-w-[46px] text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  aria-label="Zoom in"
                  onClick={() => {
                    const nz = clampZoom(zoom + 0.5);
                    setZoom(nz);
                    setPan((p) => clampPan(p.x, p.y, nz));
                    setActiveFocus('custom');
                  }}
                  disabled={zoom >= 5}
                  className="px-2 py-1.5 text-[#D7DFE7] hover:bg-[#1E262E] disabled:opacity-40"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              {preset !== 'hybrid' && (
                <button
                  type="button"
                  data-testid="trace-retrace-live-btn"
                  disabled={isTracing}
                  onClick={() =>
                    preset === 'potrace'
                      ? void runLivePotrace()
                      : preset === 'inkscape'
                        ? void runLiveInkscapeSmooth()
                        : void runLiveVTracer(preset)
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md border border-[#313B45] bg-[#0D1114] text-[#D7DFE7] hover:border-white disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${isTracing ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">Re-Trace</span>
                </button>
              )}

              {(preset !== 'hybrid' || isSamuelCaseStudy) && (
                <button
                  type="button"
                  data-testid="trace-download-svg-btn"
                  disabled={!activeAfter || isExportingHybrid}
                  onClick={() => void handleDownloadSvg()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md border border-[#313B45] bg-[#0D1114] text-[#D7DFE7] hover:border-white disabled:opacity-40"
                >
                  {isExportingHybrid ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">
                    {preset === 'hybrid' ? 'Hybrid SVG' : 'SVG'}
                  </span>
                </button>
              )}

              <button
                type="button"
                data-testid="trace-download-png-btn"
                disabled={!activeAfter || isExportingPng}
                onClick={() => void handleDownloadLosslessPng()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md border border-[#51EC86]/60 bg-[#112418] text-[#D7F9E2] hover:bg-[#193624] disabled:opacity-40"
              >
                {isExportingPng ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {materialFinish === 'standard'
                    ? 'Lossless PNG'
                    : `PNG (${finishSpec.badgeLabel})`}
                </span>
              </button>

              <button
                type="button"
                data-testid="trace-export-all-variants-pdf-btn"
                disabled={Boolean(allVariantsProgress) || isTracing}
                onClick={() => void handleExportAllVariantsPdf()}
                title="Automatically render all viable Hybrid, Inkscape α/β, VTracer & Print Material proofs into one mobile & print-ready PDF"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-md border border-[#7AB8FF]/60 bg-[#122236] text-[#DCEBFF] hover:bg-[#1A314D] disabled:opacity-50"
              >
                {allVariantsProgress ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <FileStack className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {allVariantsProgress
                    ? `PDF ${allVariantsProgress.current}/${allVariantsProgress.total}`
                    : 'All-Variants PDF'}
                </span>
              </button>

              <button
                type="button"
                data-testid="trace-apply-easel-btn"
                disabled={!activeAfter || isApplyingEasel}
                onClick={() => void handleApplyCurrentToEasel()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-md bg-[#51EC86] text-[#0D1114] hover:bg-[#3FD974] disabled:opacity-40"
              >
                {isApplyingEasel ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                Use on Easel (Safe A1)
              </button>
            </>
          )}

          <button
            type="button"
            data-testid="trace-close-btn"
            aria-label="Close trace comparator"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-md bg-white text-[#11181C] hover:bg-[#E4E6E8]"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            Close
          </button>
        </div>
      </header>

      {traceError && (
        <div
          role="alert"
          className="shrink-0 px-4 py-2 bg-[#4A2018] border-b border-[#C4422C] text-xs text-[#FFD7CF]"
        >
          Trace error: {traceError}
        </div>
      )}

      {allVariantsProgress && (
        <div
          data-testid="all-variants-pdf-progress"
          className="shrink-0 px-4 py-2 bg-[#122236] border-b border-[#3A689E] text-xs text-[#DCEBFF] flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2 font-medium">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7AB8FF]" aria-hidden="true" />
            Auto-rendering PDF pass {allVariantsProgress.current}/{allVariantsProgress.total}:{' '}
            <strong>{allVariantsProgress.label}</strong>
          </span>
          <span className="text-[11px] font-mono text-[#9EC5F2]">
            Omitting mono/flat/ref drafts · Mobile + Print ready
          </span>
        </div>
      )}

      {preset !== 'ref' && (
        <div
          data-testid="trace-material-finish-bar"
          className="shrink-0 px-4 py-1.5 bg-[#11171D] border-b border-[#252D35] flex flex-wrap items-center justify-between gap-2 text-[11px]"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[#98A4B0] font-medium">Finish Calibration:</span>
            <div
              role="group"
              aria-label="Material finish calibration"
              className="inline-flex items-center gap-1"
            >
              {(
                [
                  { id: 'standard', label: 'Standard Master' },
                  { id: 'acrylic-gloss', label: 'UV Gloss S-Curve (Acrylic)' },
                  { id: 'cotton-canvas', label: 'Cotton Canvas & Mobile' },
                ] as const
              ).map((opt) => {
                const active = materialFinish === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`trace-finish-${opt.id}`}
                    aria-pressed={active}
                    onClick={() => setMaterialFinish(opt.id)}
                    className={`px-2 py-0.5 rounded border text-[11px] font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#1C381D] text-white border-[#51EC86]/70'
                        : 'bg-[#0D1114] text-[#C6D0D9] border-[#252D35] hover:border-[#566471] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
          <span className="text-[11px] text-[#9EC5F2] truncate">
            {finishSpec.printSpec}
          </span>
        </div>
      )}

      {preset === 'inkscape' && (
        <div
          data-testid="inkscape-alpha-beta-bar"
          className="shrink-0 px-4 py-2 bg-[#11171D] border-b border-[#252D35] flex flex-wrap items-center justify-between gap-3 text-[11px]"
        >
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-1.5 text-[#C6D0D9]">
              <span>Colors (Stack)</span>
              <input
                type="range"
                min={8}
                max={36}
                value={inkscapeColors}
                onChange={(e) => setInkscapeColors(Number(e.target.value))}
                className="w-20 accent-[#51EC86]"
              />
              <span className="font-mono text-white w-6">{inkscapeColors}</span>
            </label>
            <label className="inline-flex items-center gap-1.5 text-[#C6D0D9]">
              <span>Alpha (alphamax)</span>
              <input
                type="range"
                min={0}
                max={1.33}
                step={0.05}
                value={inkscapeAlpha}
                onChange={(e) => setInkscapeAlpha(Number(e.target.value))}
                className="w-20 accent-[#51EC86]"
              />
              <span className="font-mono text-white w-9">{inkscapeAlpha.toFixed(2)}</span>
            </label>
            <label className="inline-flex items-center gap-1.5 text-[#C6D0D9]">
              <span>Beta (opttolerance)</span>
              <input
                type="range"
                min={0.05}
                max={0.8}
                step={0.01}
                value={inkscapeBeta}
                onChange={(e) => setInkscapeBeta(Number(e.target.value))}
                className="w-20 accent-[#51EC86]"
              />
              <span className="font-mono text-white w-9">{inkscapeBeta.toFixed(2)}</span>
            </label>
            <label className="inline-flex items-center gap-1.5 text-[#C6D0D9]">
              <span>De-grain</span>
              <input
                type="range"
                min={0}
                max={22}
                value={inkscapeSmooth}
                onChange={(e) => setInkscapeSmooth(Number(e.target.value))}
                className="w-20 accent-[#51EC86]"
              />
              <span className="font-mono text-white w-6">{inkscapeSmooth}</span>
            </label>
          </div>
          <button
            type="button"
            data-testid="inkscape-apply-tuning-btn"
            disabled={isTracing}
            onClick={() => void runLiveInkscapeSmooth()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#51EC86] text-[#0D1114] font-semibold hover:bg-[#3FD974] disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${isTracing ? 'animate-spin' : ''}`} aria-hidden="true" />
            Run Potrace Stack
          </button>
        </div>
      )}

      {/* Main Stage */}
      {preset === 'ref' ? (
        <div className="flex-1 min-h-0 overflow-auto p-4 sm:p-6 flex items-center justify-center">
          <div className="w-full max-w-[1160px] grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left: Original IG Reference */}
            <div className="flex flex-col rounded-md overflow-hidden border border-[#2C353E] bg-[#141A20]">
              <div className="px-3 py-2 border-b border-[#252D35] flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#F4B98A]">
                  1. IG Reference — Jennifer &amp; Ghanet
                </span>
                <span className="text-[10px] font-mono text-[#98A4B0]">
                  1206×1878 · IG Screenshot
                </span>
              </div>
              <div className="relative bg-[#0D1114] aspect-[1005/1565] max-h-[60vh] w-full flex items-center justify-center overflow-hidden">
                <img
                  src={JENNIFER_REF_URL}
                  alt="Jennifer and Ghanet Instagram reference"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="border-t border-[#C4422C]/70 bg-[#1B1312] px-3 py-2 text-[11px] text-[#FFD7CF]">
                Reference layout only — contains &ldquo;Garden Of H...&rdquo; watermark, purple repost icon &amp; IG toolbar.
              </div>
            </div>

            {/* Right: Samuel & Joanita (Toggle Photo vs VTracer Ultra vs Flat) */}
            <div className="flex flex-col rounded-md overflow-hidden border border-[#2C353E] bg-[#141A20]">
              <div className="px-3 py-2 border-b border-[#252D35] flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#51EC86]">
                  2. Their Sign — Samuel &amp; Joanita (2/01/27)
                </span>
                <div className="inline-flex rounded border border-[#313B45] bg-[#0D1114] overflow-hidden">
                  {(
                    [
                      { id: 'hybrid', label: 'Hybrid' },
                      { id: 'inkscape', label: 'Inkscape α/β' },
                      { id: 'photo', label: 'Photo' },
                      { id: 'ultra', label: 'Ultra SVG' },
                      { id: 'flat', label: 'Flat SVG' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setRefRightMode(m.id)}
                      className={`px-2 py-0.5 text-[10px] font-medium ${
                        refRightMode === m.id
                          ? 'bg-[#51EC86] text-[#0D1114]'
                          : 'text-[#C6D0D9] hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="relative bg-[#0D1114] aspect-[1005/1565] max-h-[60vh] w-full flex items-center justify-center overflow-hidden">
                <img
                  src={
                    refRightMode === 'hybrid'
                      ? SAMUEL_JOANITA_3X_URL
                      : refRightMode === 'inkscape'
                        ? SAMUEL_JOANITA_INKSCAPE_URL
                        : refRightMode === 'photo'
                          ? SAMUEL_JOANITA_URL
                          : PRECOMPUTED_TRACES[refRightMode].url
                  }
                  alt="Samuel and Joanita target welcome sign"
                  className="w-full h-full object-contain"
                />
                {refRightMode === 'hybrid' && (
                  <img
                    src={SAMUEL_JOANITA_TEXT_SVG_URL}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 w-full h-full object-contain"
                  />
                )}
              </div>
              <div className="border-t border-[#51EC86]/60 bg-[#111E16] px-3 py-2 text-[11px] text-[#D7F9E2]">
                {refRightMode === 'hybrid'
                  ? 'Hybrid A1 Lossless · 3015×4695 px (Zero-grain bilateral-denoised PNG) + 63 analytical Bezier paths for smooth oval, script, names & knots.'
                  : refRightMode === 'inkscape'
                    ? 'Inkscape Stacked Potrace · 19,658 pure Bezier paths across 26 stacked scans (5.50 MB) · Zero seams or grain at infinite zoom.'
                    : refRightMode === 'photo'
                      ? 'Original 1005×1565 JPEG (~43 DPI at A1) · Clean of watermarks, but soft when enlarged to A1.'
                      : `${PRECOMPUTED_TRACES[refRightMode].label} · ${PRECOMPUTED_TRACES[refRightMode].pathCount.toLocaleString()} pure Bezier paths · Infinite DPI for A1 print.`}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex items-center justify-center overflow-hidden p-4 select-none">
          <div
            ref={stageRef}
            data-testid="trace-comparator-stage"
            onWheel={(e) => {
              e.preventDefault();
              const nz = clampZoom(zoom + (e.deltaY < 0 ? 0.3 : -0.3));
              setZoom(nz);
              setPan((p) => clampPan(p.x, p.y, nz));
              setActiveFocus(nz === 1 ? 'fit' : 'custom');
            }}
            onPointerDown={handleStagePointerDown}
            onPointerMove={handleStagePointerMove}
            onPointerUp={handleStagePointerUp}
            onPointerCancel={handleStagePointerUp}
            className={`relative shrink-0 rounded overflow-hidden border border-[#2C353E] bg-white shadow-2xl touch-none ${
              isDraggingSplit ? 'cursor-ew-resize' : zoom > 1 ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-ew-resize'
            }`}
            style={{
              height: 'min(100%, calc(100vh - 152px))',
              aspectRatio: '1005 / 1565',
            }}
          >
            {/* Full RIGHT layer: Traced Vector SVG */}
            <div
              className="absolute inset-0 overflow-hidden pointer-events-none"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: 'center center',
                transition: isPanning ? 'none' : 'transform 160ms ease-out',
              }}
            >
              {activeAfter ? (
                materialFinish !== 'standard' && calibratedPreviewUrl ? (
                  <img
                    src={calibratedPreviewUrl}
                    alt={`After: ${activeAfter.label} (${finishSpec.badgeLabel})`}
                    data-testid="trace-calibrated-preview-img"
                    draggable={false}
                    className="absolute inset-0 w-full h-full object-contain bg-white pointer-events-none"
                  />
                ) : (
                  <>
                    <img
                      src={activeAfter.url}
                      alt={`After: ${activeAfter.label}`}
                      draggable={false}
                      className="absolute inset-0 w-full h-full object-contain bg-white pointer-events-none"
                    />
                    {activeAfter.overlaySvgUrl && (
                      <img
                        src={activeAfter.overlaySvgUrl}
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        data-testid="trace-hybrid-vector-overlay"
                        className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                      />
                    )}
                  </>
                )
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#141A20] text-[#D7DFE7] text-xs px-6 text-center">
                  <Loader2 className="w-6 h-6 animate-spin text-[#51EC86]" aria-hidden="true" />
                  <span>
                    {preset === 'hybrid'
                      ? 'Building zero-grain 3× Lossless PNG...'
                      : preset === 'inkscape'
                        ? 'Running Inkscape α/β smooth color trace...'
                        : `Running live ${preset === 'potrace' ? 'Potrace WASM' : 'VTracer 1.1.0 WASM'} trace...`}
                  </span>
                </div>
              )}
            </div>

            {/* Clipped LEFT layer in screen space so divider stays pixel-locked while zoomed */}
            <div
              className="absolute inset-0 overflow-hidden pointer-events-none"
              style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
            >
              <div
                className="absolute inset-0"
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  transformOrigin: 'center center',
                  transition: isPanning ? 'none' : 'transform 160ms ease-out',
                }}
              >
                <img
                  src={effectiveOriginalUrl}
                  alt="Before: Original raster photo"
                  draggable={false}
                  className="w-full h-full object-contain bg-white"
                />
              </div>
            </div>

            {/* Vertical Split Handle (screen space) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[#51EC86] z-10"
              style={{ left: `${splitPct}%` }}
            >
              <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#0D1114] border-2 border-[#51EC86] text-[#51EC86] flex items-center justify-center shadow-lg">
                <SplitSquareHorizontal className="w-4 h-4" />
              </div>
            </div>

            {/* Corner Labels */}
            <span className="pointer-events-none absolute top-2.5 left-2.5 z-20 max-w-[42%] truncate rounded bg-[#0D1114]/90 border border-white/25 px-2 py-0.5 text-[10px] font-mono text-white">
              BEFORE · Original
            </span>
            <span
              data-testid="trace-after-badge"
              className="pointer-events-none absolute top-2.5 right-2.5 z-20 max-w-[54%] truncate rounded bg-[#1C381D]/95 border border-[#51EC86]/70 px-2 py-0.5 text-[10px] font-mono text-white"
            >
              AFTER · {activeAfter ? activeAfter.label.replace(' SVG', '') : 'Tracing...'}
              {materialFinish !== 'standard' ? ` · ${finishSpec.badgeLabel}` : ''}
            </span>
          </div>
        </div>
      )}

      {/* Footer Info & Split Slider */}
      <footer className="shrink-0 px-4 py-2.5 border-t border-[#252D35] bg-[#141A20] flex flex-wrap items-center justify-between gap-3 text-[11px]">
        <div className="min-w-0 text-[#C6D0D9] truncate">
          {preset === 'ref' ? (
            <span>
              VTracer vectorizes existing pixels cleanly for large A1 print — it sharpens curves without adding watermarks or invented facial features.
            </span>
          ) : activeAfter ? (
            <span>
              <strong className="text-white font-mono">
                {activeAfter.pathCount.toLocaleString()} paths · {activeAfter.sizeLabel}
              </strong>{' '}
              — {materialFinish === 'standard' ? activeAfter.summary : `${finishSpec.note} (${finishSpec.printSpec})`}
            </span>
          ) : (
            <span>Preparing vector trace...</span>
          )}
        </div>

        {preset !== 'ref' && (
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] font-mono text-[#98A4B0]">Before</span>
            <input
              type="range"
              min={4}
              max={96}
              value={splitPct}
              aria-label="Before and after split slider"
              data-testid="trace-split-slider"
              onChange={(e) => setSplitPct(Number(e.target.value))}
              className="w-28 sm:w-36 accent-[#51EC86]"
            />
            <span className="text-[10px] font-mono text-[#51EC86]">After</span>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
                setSplitPct(50);
                setActiveFocus('fit');
              }}
              aria-label="Reset zoom and split"
              className="ml-1 inline-flex items-center gap-1 px-2 py-1 text-[10px] rounded border border-[#313B45] text-[#C6D0D9] hover:text-white"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              Reset
            </button>
          </div>
        )}
      </footer>
    </div>
  );
}
