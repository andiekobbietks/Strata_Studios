import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Copy,
  Download,
  Maximize2,
  Minimize2,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  ARTWORK_RESOLUTION_PRESETS,
  EXPORT_FORMAT_META,
  MOCKUP_RESOLUTION_PRESETS,
  QUALITY_PRESETS,
  SOCIAL_DIMENSION_PRESETS,
  buildExportFilename,
  buildLayerSvgClipboardSummary,
  computeOutputDimensions,
  copyTextToClipboard,
  describeQualityLevel,
  estimateExportFileSize,
  formatByteSize,
  mapQualityToPngLevels,
  parseSvgDimensions,
  renderSvgForExportPreview,
  stripMediaExtension,
  triggerBlobDownload,
  type ExportDimensionPresetId,
  type ExportMediaFormat,
  type ExportSourceKind,
  type RenderedExportPreview,
} from '../utils/exportPreviewEngine';

export interface ExportPreviewModalProps {
  open: boolean;
  sourceKind: ExportSourceKind;
  brandName: string;
  accentHex: string;
  defaultFilenameStem: string;
  initialFormat: ExportMediaFormat;
  initialTransparent: boolean;
  defaultCanvasBg: string;
  svgString: string;
  /** Required when sourceKind === 'mockup' to composite the scene photo + crest */
  renderMockupBlob?: (params: {
    format: Exclude<ExportMediaFormat, 'svg'>;
    scale: number;
    qualityPercent: number;
    targetDimensions?: { width: number; height: number } | null;
  }) => Promise<RenderedExportPreview>;
  mockupLabel?: string;
  selectedLayerLabel?: string | null;
  selectedLayerSvg?: string | null;
  onCopySvg?: () => Promise<void>;
  onCopySelectedLayerSvg?: () => Promise<void>;
  onClose: () => void;
  onExported?: (message: string) => void;
}

const SOLID_BG_SWATCHES = ['#FFFFFF', '#F6F7F8', '#11181C', '#1C381D'] as const;

export function ExportPreviewModal({
  open,
  sourceKind,
  brandName,
  accentHex,
  defaultFilenameStem,
  initialFormat,
  initialTransparent,
  defaultCanvasBg,
  svgString,
  renderMockupBlob,
  mockupLabel,
  selectedLayerLabel,
  selectedLayerSvg,
  onCopySvg,
  onCopySelectedLayerSvg,
  onClose,
  onExported,
}: ExportPreviewModalProps) {
  const isMockup = sourceKind === 'mockup';

  const availableFormats: ExportMediaFormat[] = useMemo(
    () => (isMockup ? ['png', 'jpeg', 'webp'] : ['png', 'jpeg', 'webp', 'svg']),
    [isMockup]
  );
  const resolutionPresets = isMockup
    ? MOCKUP_RESOLUTION_PRESETS
    : ARTWORK_RESOLUTION_PRESETS;
  const minScale = 0.5;
  const maxScale = isMockup ? 2.5 : 4;

  const [format, setFormat] = useState<ExportMediaFormat>(initialFormat);
  const [scale, setScale] = useState<number>(isMockup ? 1 : 2);
  const [dimensionPresetId, setDimensionPresetId] =
    useState<ExportDimensionPresetId | null>(null);
  const [qualityPercent, setQualityPercent] = useState<number>(92);
  const [transparent, setTransparent] = useState<boolean>(initialTransparent);
  const [solidBg, setSolidBg] = useState<string>(defaultCanvasBg || '#FFFFFF');
  const [filenameStem, setFilenameStem] = useState<string>(
    stripMediaExtension(defaultFilenameStem)
  );
  const [zoomMode, setZoomMode] = useState<'fit' | 'actual'>('fit');

  const [preview, setPreview] = useState<RenderedExportPreview | null>(null);
  const [lastAnchor, setLastAnchor] = useState<{
    format: ExportMediaFormat;
    width: number;
    height: number;
    qualityPercent: number;
    bytes: number;
  } | null>(null);
  const [baselineBytesByKey, setBaselineBytesByKey] = useState<
    Record<string, number>
  >({});
  const [isRendering, setIsRendering] = useState<boolean>(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [copiedSvg, setCopiedSvg] = useState<boolean>(false);
  const [copiedLayerSvg, setCopiedLayerSvg] = useState<boolean>(false);
  const [downloadedNotice, setDownloadedNotice] = useState<boolean>(false);
  const [retryToken, setRetryToken] = useState<number>(0);
  const [sizePulseTick, setSizePulseTick] = useState<number>(0);
  const sizePulseInitRef = useRef<boolean>(false);

  const renderSeqRef = useRef<number>(0);
  const activeObjectUrlRef = useRef<string | null>(null);
  const copiedLayerTimerRef = useRef<number | null>(null);

  const revokeActiveUrl = useCallback(() => {
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }
  }, []);

  // Sync defaults whenever the modal opens for a new export trigger
  useEffect(() => {
    if (!open) return;
    const safeFormat =
      isMockup && initialFormat === 'svg' ? 'png' : initialFormat;
    setFormat(safeFormat);
    setScale(isMockup ? 1 : 2);
    setDimensionPresetId(null);
    setQualityPercent(safeFormat === 'png' ? 100 : safeFormat === 'webp' ? 90 : 92);
    setTransparent(safeFormat === 'jpeg' ? false : initialTransparent);
    setSolidBg(defaultCanvasBg || '#FFFFFF');
    setFilenameStem(stripMediaExtension(defaultFilenameStem));
    setZoomMode('fit');
    setRenderError(null);
    setCopiedSvg(false);
    setCopiedLayerSvg(false);
    setDownloadedNotice(false);
    setLastAnchor(null);
    setBaselineBytesByKey({});
    setSizePulseTick(0);
    sizePulseInitRef.current = false;
  }, [
    open,
    isMockup,
    initialFormat,
    initialTransparent,
    defaultCanvasBg,
    defaultFilenameStem,
  ]);

  // Revoke object URL when closing or unmounting
  useEffect(() => {
    if (!open) {
      revokeActiveUrl();
      setPreview(null);
    }
  }, [open, revokeActiveUrl]);

  useEffect(() => {
    return () => {
      revokeActiveUrl();
      if (copiedLayerTimerRef.current !== null) {
        window.clearTimeout(copiedLayerTimerRef.current);
      }
    };
  }, [revokeActiveUrl]);

  // Escape closes modal
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const formatMeta = EXPORT_FORMAT_META[format];
  const baseDimensions = useMemo(() => {
    if (isMockup) return { width: 1600, height: 1200 };
    return parseSvgDimensions(svgString);
  }, [isMockup, svgString]);

  const activeDimensionPreset = useMemo(() => {
    if (format === 'svg' || !dimensionPresetId) return null;
    return SOCIAL_DIMENSION_PRESETS.find((p) => p.id === dimensionPresetId) ?? null;
  }, [format, dimensionPresetId]);

  const targetDimensions = useMemo(() => {
    if (format === 'svg') {
      return computeOutputDimensions(baseDimensions.width, baseDimensions.height, 1);
    }
    if (activeDimensionPreset) {
      return computeOutputDimensions(
        activeDimensionPreset.width,
        activeDimensionPreset.height,
        1
      );
    }
    return computeOutputDimensions(baseDimensions.width, baseDimensions.height, scale);
  }, [baseDimensions.width, baseDimensions.height, format, scale, activeDimensionPreset]);

  const effectiveBackground = useMemo(() => {
    if (isMockup) return null;
    if (!formatMeta.supportsAlpha) return solidBg || '#FFFFFF';
    return transparent ? null : solidBg || '#FFFFFF';
  }, [isMockup, formatMeta.supportsAlpha, transparent, solidBg]);

  // Debounced live encoding so dragging sliders stays responsive and shows exact file size
  useEffect(() => {
    if (!open) return;
    const seq = ++renderSeqRef.current;
    setIsRendering(true);
    setRenderError(null);

    const presetDims = activeDimensionPreset
      ? { width: activeDimensionPreset.width, height: activeDimensionPreset.height }
      : null;

    const timer = window.setTimeout(() => {
      const task = isMockup
        ? renderMockupBlob
          ? renderMockupBlob({
              format: format === 'svg' ? 'png' : format,
              scale,
              qualityPercent,
              targetDimensions: presetDims,
            })
          : Promise.reject(new Error('Mockup renderer is unavailable.'))
        : renderSvgForExportPreview({
            svgString,
            format,
            scale,
            qualityPercent,
            backgroundColor: effectiveBackground,
            targetDimensions: presetDims,
          });

      task
        .then((result) => {
          if (seq !== renderSeqRef.current) {
            URL.revokeObjectURL(result.objectUrl);
            return;
          }
          revokeActiveUrl();
          activeObjectUrlRef.current = result.objectUrl;
          setPreview(result);
          setLastAnchor({
            format: result.format,
            width: result.width,
            height: result.height,
            qualityPercent,
            bytes: result.bytes,
          });
          if (result.format !== 'svg' && qualityPercent === 100) {
            const bKey = `${result.format}:${result.width}x${result.height}:${effectiveBackground ?? 'alpha'}`;
            setBaselineBytesByKey((prev) =>
              prev[bKey] === result.bytes ? prev : { ...prev, [bKey]: result.bytes }
            );
          }
          setIsRendering(false);
        })
        .catch((err) => {
          if (seq !== renderSeqRef.current) return;
          setRenderError(
            err instanceof Error ? err.message : 'Unable to generate preview.'
          );
          setIsRendering(false);
        });
    }, 110);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    open,
    isMockup,
    renderMockupBlob,
    svgString,
    format,
    scale,
    qualityPercent,
    effectiveBackground,
    activeDimensionPreset,
    retryToken,
    revokeActiveUrl,
  ]);

  const svgBytes = useMemo(
    () => new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' }).size,
    [svgString]
  );

  const baselineKey = `${format}:${targetDimensions.width}x${targetDimensions.height}:${effectiveBackground ?? 'alpha'}`;
  const baselineBytes = baselineBytesByKey[baselineKey] ?? null;

  const sizeEstimate = useMemo(
    () =>
      estimateExportFileSize({
        format,
        width: targetDimensions.width,
        height: targetDimensions.height,
        qualityPercent,
        svgBytes,
        isRendering,
        anchor: lastAnchor,
        baselineBytes,
      }),
    [
      format,
      targetDimensions.width,
      targetDimensions.height,
      qualityPercent,
      svgBytes,
      isRendering,
      lastAnchor,
      baselineBytes,
    ]
  );

  // Trigger smooth highlight pulse whenever the user adjusts quality, scale, preset, or format
  useEffect(() => {
    if (!open) return;
    if (!sizePulseInitRef.current) {
      sizePulseInitRef.current = true;
      return;
    }
    setSizePulseTick((tick) => tick + 1);
  }, [open, qualityPercent, scale, dimensionPresetId, format]);

  const selectedLayerClipboardSummary = useMemo(() => {
    if (isMockup || !selectedLayerSvg) return null;
    return buildLayerSvgClipboardSummary(selectedLayerLabel, selectedLayerSvg);
  }, [isMockup, selectedLayerLabel, selectedLayerSvg]);

  if (!open) return null;

  const finalFilename = buildExportFilename(filenameStem, format);
  const canDownload = Boolean(preview) && !isRendering && !renderError;
  const showCheckerboard = !isMockup && formatMeta.supportsAlpha && transparent;

  const bgSwatches = Array.from(
    new Set([defaultCanvasBg || '#FFFFFF', ...SOLID_BG_SWATCHES])
  ).slice(0, 4);

  const handleDownload = () => {
    if (!preview) return;
    triggerBlobDownload(preview.blob, finalFilename);
    setDownloadedNotice(true);
    onExported?.(`Downloaded ${finalFilename} (${formatByteSize(preview.bytes)})`);
    window.setTimeout(() => setDownloadedNotice(false), 2200);
  };

  const handleCopySvg = async () => {
    if (!onCopySvg) return;
    try {
      await onCopySvg();
      setCopiedSvg(true);
      window.setTimeout(() => setCopiedSvg(false), 2000);
    } catch {
      setRenderError('Could not copy SVG markup to clipboard.');
    }
  };

  const handleCopySelectedLayerSvg = async () => {
    if (!selectedLayerSvg && !onCopySelectedLayerSvg) return;
    try {
      if (selectedLayerSvg) {
        await copyTextToClipboard(selectedLayerSvg);
      } else if (onCopySelectedLayerSvg) {
        await onCopySelectedLayerSvg();
      }
      setCopiedLayerSvg(true);
      if (copiedLayerTimerRef.current !== null) {
        window.clearTimeout(copiedLayerTimerRef.current);
      }
      copiedLayerTimerRef.current = window.setTimeout(() => {
        setCopiedLayerSvg(false);
        copiedLayerTimerRef.current = null;
      }, 2200);
      if (selectedLayerClipboardSummary) {
        onExported?.(selectedLayerClipboardSummary.toastMessage);
      } else {
        onExported?.('Copied selected layer SVG snippet');
      }
    } catch {
      setRenderError('Could not copy selected layer SVG snippet to clipboard.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-preview-modal-title"
      data-testid="export-preview-modal"
      className="export-preview-modal fixed inset-0 z-50 bg-[#11181C]/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
    >
      {/* Backdrop click target */}
      <button
        type="button"
        aria-label="Close export preview"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
        tabIndex={-1}
      />

      <div className="relative z-10 bg-white border border-[#D8DCE0] rounded-lg max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#E4E6E8] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2
              id="export-preview-modal-title"
              className="font-display text-lg font-bold text-[#11181C] leading-tight truncate"
            >
              Export Preview
            </h2>
            <p className="text-xs text-[#5A6570] mt-0.5 truncate">
              {brandName}
              <span aria-hidden="true" className="mx-1.5 text-[#C0C6CC]">
                ·
              </span>
              {isMockup ? mockupLabel || 'Mockup Composite' : 'Layered Vector Artwork'}
            </p>
          </div>
          <button
            type="button"
            data-testid="export-preview-close-btn"
            onClick={onClose}
            aria-label="Close export preview"
            className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#5A6570] hover:text-[#11181C] hover:bg-[#F2F4F6] transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C381D]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body: 2-column desktop split */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
          {/* Left: Live Rendered Preview Stage */}
          <div className="flex-1 min-w-0 min-h-[260px] lg:min-h-[460px] flex flex-col bg-[#F6F7F8] border-b lg:border-b-0 lg:border-r border-[#E4E6E8]">
            {/* Stage top bar */}
            <div className="px-4 py-2 border-b border-[#E4E6E8] bg-white/70 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2 min-w-0 text-[11px] text-[#5A6570]">
                <span className="font-medium whitespace-nowrap">
                  {isRendering ? 'Rendering preview...' : 'Live encoded preview'}
                </span>
                <span aria-hidden="true" className="text-[#C0C6CC]">
                  ·
                </span>
                <span
                  key={`stage-size-${sizePulseTick}`}
                  data-testid="export-stage-size-readout"
                  className={`font-mono tabular-nums font-semibold text-[#11181C] whitespace-nowrap ${
                    sizePulseTick > 0 ? 'export-size-value-pop' : ''
                  }`}
                >
                  {sizeEstimate.isExact
                    ? sizeEstimate.formatted
                    : `~${sizeEstimate.formatted}`}
                </span>
              </div>
              <div className="flex items-center gap-1 p-0.5 bg-[#ECEEF0] rounded-md shrink-0">
                <button
                  type="button"
                  data-testid="export-zoom-fit-btn"
                  onClick={() => setZoomMode('fit')}
                  aria-pressed={zoomMode === 'fit'}
                  className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                    zoomMode === 'fit'
                      ? 'bg-white text-[#11181C] shadow-xs'
                      : 'text-[#5A6570] hover:text-[#11181C]'
                  }`}
                >
                  <Minimize2 className="w-3 h-3" aria-hidden="true" />
                  Fit
                </button>
                <button
                  type="button"
                  data-testid="export-zoom-actual-btn"
                  onClick={() => setZoomMode('actual')}
                  aria-pressed={zoomMode === 'actual'}
                  className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                    zoomMode === 'actual'
                      ? 'bg-white text-[#11181C] shadow-xs'
                      : 'text-[#5A6570] hover:text-[#11181C]'
                  }`}
                >
                  <Maximize2 className="w-3 h-3" aria-hidden="true" />
                  100%
                </button>
              </div>
            </div>

            {/* Canvas viewport */}
            <div
              className={`flex-1 min-h-0 overflow-auto p-5 flex ${
                zoomMode === 'fit'
                  ? 'items-center justify-center'
                  : 'items-start justify-start'
              }`}
              style={
                showCheckerboard
                  ? {
                      backgroundImage:
                        'linear-gradient(45deg, #E8EAED 25%, transparent 25%), linear-gradient(-45deg, #E8EAED 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #E8EAED 75%), linear-gradient(-45deg, transparent 75%, #E8EAED 75%)',
                      backgroundSize: '18px 18px',
                      backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0',
                      backgroundColor: '#FFFFFF',
                    }
                  : undefined
              }
            >
              {renderError ? (
                <div className="max-w-sm text-center p-5 bg-white border border-[#D8DCE0] rounded-lg space-y-2.5 mx-auto my-auto">
                  <AlertCircle
                    className="w-6 h-6 text-[#DC2626] mx-auto"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-semibold text-[#11181C]">
                    Preview unavailable
                  </p>
                  <p className="text-xs text-[#5A6570]">{renderError}</p>
                  <button
                    type="button"
                    onClick={() => setRetryToken((n) => n + 1)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#11181C] bg-[#F2F4F6] hover:bg-[#E4E6E8] rounded-md transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    Retry render
                  </button>
                </div>
              ) : preview ? (
                <img
                  src={preview.objectUrl}
                  alt={`Export preview of ${brandName}`}
                  data-testid="export-preview-image"
                  className={`transition-opacity duration-150 ${
                    isRendering ? 'opacity-65' : 'opacity-100'
                  } ${
                    zoomMode === 'fit'
                      ? 'max-w-full max-h-[52vh] lg:max-h-[58vh] w-auto h-auto object-contain shadow-sm rounded-[2px]'
                      : 'max-w-none w-auto h-auto shadow-sm rounded-[2px]'
                  }`}
                  style={
                    zoomMode === 'actual'
                      ? { width: preview.width, height: preview.height }
                      : undefined
                  }
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-xs text-[#5A6570] my-auto">
                  <RefreshCw className="w-5 h-5 animate-spin text-[#5A6570]" aria-hidden="true" />
                  <span>Preparing preview...</span>
                </div>
              )}
            </div>

            {/* Clean unboxed bottom metadata line */}
            <div
              data-testid="export-preview-meta"
              className="px-4 py-2.5 border-t border-[#E4E6E8] bg-white flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A6570] font-mono tabular-nums shrink-0"
            >
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="text-[#11181C] font-medium">
                  {format === 'svg'
                    ? `${targetDimensions.width} × ${targetDimensions.height} viewBox`
                    : `${targetDimensions.width} × ${targetDimensions.height} px`}
                </span>
                {format !== 'svg' && (
                  <>
                    <span aria-hidden="true" className="text-[#C0C6CC]">
                      ·
                    </span>
                    <span>{targetDimensions.megapixels} MP</span>
                  </>
                )}
                <span aria-hidden="true" className="text-[#C0C6CC]">
                  ·
                </span>
                <span>{formatMeta.label}</span>
              </div>
              <span
                data-testid="export-preview-meta-size"
                className="text-[#11181C] font-semibold"
              >
                {sizeEstimate.isExact
                  ? sizeEstimate.formatted
                  : `~${sizeEstimate.formatted}`}
              </span>
            </div>
          </div>

          {/* Right: Settings & Controls Rail */}
          <div className="w-full lg:w-[356px] shrink-0 flex flex-col min-h-0 bg-white lg:overflow-hidden">
            <div className="p-4 sm:p-5 space-y-4 flex-1 min-h-0 lg:overflow-y-auto">
              {/* Format selector */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#11181C]">
                    Format
                  </label>
                  <span className="text-[11px] text-[#5A6570] font-mono">
                    .{formatMeta.extension}
                  </span>
                </div>
                <div
                  role="radiogroup"
                  aria-label="Export file format"
                  className={`grid gap-1 p-1 bg-[#F2F4F6] rounded-md ${
                    availableFormats.length === 4 ? 'grid-cols-4' : 'grid-cols-3'
                  }`}
                >
                  {availableFormats.map((fmt) => {
                    const active = format === fmt;
                    return (
                      <button
                        key={fmt}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        data-testid={`export-format-${fmt}`}
                        onClick={() => {
                          setFormat(fmt);
                          if (fmt === 'jpeg') setTransparent(false);
                        }}
                        className={`py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#1C381D] ${
                          active
                            ? 'bg-white text-[#11181C] shadow-xs'
                            : 'text-[#5A6570] hover:text-[#11181C]'
                        }`}
                      >
                        {EXPORT_FORMAT_META[fmt].label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-[#5A6570] leading-relaxed">
                  {formatMeta.summary}.
                </p>
              </div>

              <div className="h-px bg-[#E4E6E8]" aria-hidden="true" />

              {/* Resolution slider & quick dimension presets */}
              <div className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="export-resolution-slider"
                    className="text-xs font-semibold text-[#11181C]"
                  >
                    Resolution
                  </label>
                  <span className="text-xs font-mono tabular-nums text-[#11181C] font-medium">
                    {format === 'svg'
                      ? 'Infinite vector'
                      : activeDimensionPreset
                        ? `${activeDimensionPreset.width} × ${activeDimensionPreset.height} px`
                        : `${scale.toFixed(scale % 1 === 0 ? 0 : 2)}× · ${targetDimensions.width} × ${targetDimensions.height}`}
                  </span>
                </div>

                <input
                  id="export-resolution-slider"
                  data-testid="export-resolution-slider"
                  type="range"
                  min={minScale}
                  max={maxScale}
                  step={0.25}
                  disabled={format === 'svg'}
                  value={format === 'svg' ? 1 : scale}
                  onChange={(e) => {
                    setDimensionPresetId(null);
                    setScale(Number(e.target.value));
                  }}
                  style={{ accentColor: accentHex || '#1C381D' }}
                  className="w-full h-1.5 bg-[#E4E6E8] rounded-full cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                />

                {format !== 'svg' ? (
                  <div
                    data-testid="export-scale-presets"
                    className="grid grid-cols-2 gap-1.5"
                  >
                    {resolutionPresets.map((preset, idx) => {
                      const active =
                        !activeDimensionPreset && Math.abs(scale - preset) < 0.01;
                      const presetDims = computeOutputDimensions(
                        baseDimensions.width,
                        baseDimensions.height,
                        preset
                      );
                      const isTrailingOdd =
                        resolutionPresets.length % 2 === 1 &&
                        idx === resolutionPresets.length - 1;
                      return (
                        <button
                          key={preset}
                          type="button"
                          data-testid={`export-scale-preset-${preset}`}
                          aria-pressed={active}
                          onClick={() => {
                            setDimensionPresetId(null);
                            setScale(preset);
                          }}
                          className={`${
                            isTrailingOdd ? 'col-span-2' : ''
                          } px-2.5 py-1.5 rounded-md border flex items-center justify-between gap-1.5 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1C381D] ${
                            active
                              ? 'border-[#11181C] bg-[#11181C] text-white'
                              : 'border-[#E4E6E8] bg-white text-[#11181C] hover:border-[#C0C6CC] hover:bg-[#F6F7F8]'
                          }`}
                        >
                          <span className="text-[11px] font-mono font-semibold tabular-nums shrink-0">
                            {preset}×
                          </span>
                          <span
                            data-testid={`export-scale-dims-${preset}`}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums shrink-0 ${
                              active
                                ? 'bg-white/15 text-white'
                                : 'bg-[#F2F4F6] text-[#5A6570]'
                            }`}
                          >
                            {presetDims.width}×{presetDims.height} px
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[11px] text-[#5A6570]">
                    SVG scales to any print or screen size. Pick a quick dimension below to export a sized raster.
                  </p>
                )}

                {/* Quick social dimension presets */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[#5A6570]">
                      Quick dimensions
                    </span>
                    {activeDimensionPreset && (
                      <button
                        type="button"
                        onClick={() => setDimensionPresetId(null)}
                        className="text-[11px] font-medium text-[#5A6570] hover:text-[#11181C] underline underline-offset-2"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {SOCIAL_DIMENSION_PRESETS.map((preset) => {
                      const active = activeDimensionPreset?.id === preset.id;
                      const frameClass =
                        preset.id === 'instagram-story'
                          ? 'w-2.5 h-4'
                          : preset.id === 'youtube-thumbnail'
                            ? 'w-4.5 h-2.5'
                            : 'w-3.5 h-3.5';
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          data-testid={`export-preset-${preset.id}`}
                          aria-pressed={active}
                          onClick={() => {
                            if (active) {
                              setDimensionPresetId(null);
                              return;
                            }
                            if (format === 'svg') {
                              setFormat('png');
                            }
                            setDimensionPresetId(preset.id);
                          }}
                          className={`w-full px-2.5 py-2 rounded-md border text-left flex items-center justify-between gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1C381D] ${
                            active
                              ? 'border-[#11181C] bg-[#11181C] text-white'
                              : 'border-[#E4E6E8] bg-white text-[#11181C] hover:border-[#C0C6CC] hover:bg-[#F6F7F8]'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span
                              aria-hidden="true"
                              className="w-5 h-5 inline-flex items-center justify-center shrink-0"
                            >
                              <span
                                className={`${frameClass} rounded-[2px] border-[1.5px] ${
                                  active
                                    ? 'border-white/90 bg-white/15'
                                    : 'border-[#5A6570] bg-[#F2F4F6]'
                                }`}
                              />
                            </span>
                            <span className="text-xs font-medium whitespace-nowrap truncate">
                              {preset.label}
                            </span>
                          </span>
                          <span
                            data-testid={`export-preset-dims-${preset.id}`}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums whitespace-nowrap shrink-0 ${
                              active
                                ? 'bg-white/15 text-white'
                                : 'bg-[#F2F4F6] text-[#5A6570]'
                            }`}
                          >
                            {preset.width} × {preset.height} px
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {activeDimensionPreset && (
                    <p className="text-[11px] text-[#5A6570]">
                      {isMockup
                        ? `Center-cropped to fill ${activeDimensionPreset.width} × ${activeDimensionPreset.height} (${activeDimensionPreset.aspectLabel}).`
                        : `Centered inside ${activeDimensionPreset.width} × ${activeDimensionPreset.height} (${activeDimensionPreset.aspectLabel}) without distortion.`}
                    </p>
                  )}
                </div>

                {targetDimensions.clamped && format !== 'svg' && (
                  <p className="text-[11px] text-[#B45309]">
                    Output capped at 8,192 px on the longest edge for browser safety.
                  </p>
                )}
              </div>

              <div className="h-px bg-[#E4E6E8]" aria-hidden="true" />

              {/* Fine-grained quality & compression slider (JPEG, WebP & PNG) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="export-quality-slider"
                    className="text-xs font-semibold text-[#11181C]"
                  >
                    Image quality
                  </label>
                  <span
                    data-testid="export-quality-readout"
                    className="text-xs font-mono tabular-nums text-[#11181C] font-medium"
                  >
                    {format === 'svg'
                      ? 'Vector markup'
                      : format === 'png' && qualityPercent >= 100
                        ? '100% · Lossless'
                        : `${qualityPercent}% · ${describeQualityLevel(qualityPercent)}`}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="export-quality-decrement-btn"
                    aria-label="Decrease quality by 1%"
                    disabled={!formatMeta.supportsQuality || qualityPercent <= 1}
                    onClick={() =>
                      setQualityPercent((q) => Math.max(1, q - 1))
                    }
                    className="w-7 h-7 inline-flex items-center justify-center rounded border border-[#D8DCE0] bg-white text-xs font-mono font-semibold text-[#11181C] hover:bg-[#F2F4F6] disabled:opacity-40 disabled:cursor-not-allowed shrink-0 transition-colors"
                  >
                    −
                  </button>
                  <input
                    id="export-quality-slider"
                    data-testid="export-quality-slider"
                    type="range"
                    min={1}
                    max={100}
                    step={1}
                    disabled={!formatMeta.supportsQuality}
                    value={formatMeta.supportsQuality ? qualityPercent : 100}
                    onChange={(e) => setQualityPercent(Number(e.target.value))}
                    style={{ accentColor: accentHex || '#1C381D' }}
                    className="flex-1 min-w-0 h-1.5 bg-[#E4E6E8] rounded-full cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  />
                  <button
                    type="button"
                    data-testid="export-quality-increment-btn"
                    aria-label="Increase quality by 1%"
                    disabled={!formatMeta.supportsQuality || qualityPercent >= 100}
                    onClick={() =>
                      setQualityPercent((q) => Math.min(100, q + 1))
                    }
                    className="w-7 h-7 inline-flex items-center justify-center rounded border border-[#D8DCE0] bg-white text-xs font-mono font-semibold text-[#11181C] hover:bg-[#F2F4F6] disabled:opacity-40 disabled:cursor-not-allowed shrink-0 transition-colors"
                  >
                    +
                  </button>
                  <div className="flex items-center border border-[#D8DCE0] rounded bg-white overflow-hidden shrink-0 focus-within:border-[#11181C]">
                    <input
                      type="number"
                      aria-label="Image quality percentage"
                      data-testid="export-quality-number-input"
                      min={1}
                      max={100}
                      step={1}
                      disabled={!formatMeta.supportsQuality}
                      value={formatMeta.supportsQuality ? qualityPercent : 100}
                      onChange={(e) => {
                        const raw = Number(e.target.value);
                        if (Number.isFinite(raw)) {
                          setQualityPercent(Math.max(1, Math.min(100, Math.round(raw))));
                        }
                      }}
                      className="w-11 py-1 pl-1.5 pr-0.5 text-right text-xs font-mono tabular-nums text-[#11181C] bg-transparent outline-none disabled:opacity-45"
                    />
                    <span className="pr-1.5 text-[11px] font-mono text-[#5A6570]">
                      %
                    </span>
                  </div>
                </div>

                {formatMeta.supportsQuality ? (
                  <>
                    <div className="flex items-center justify-between gap-1">
                      {QUALITY_PRESETS.map((preset) => {
                        const active = qualityPercent === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            data-testid={`export-quality-preset-${preset}`}
                            aria-pressed={active}
                            onClick={() => setQualityPercent(preset)}
                            className={`flex-1 py-1 text-[11px] font-mono tabular-nums rounded border transition-colors whitespace-nowrap ${
                              active
                                ? 'border-[#11181C] bg-[#11181C] text-white font-semibold'
                                : 'border-[#E4E6E8] bg-white text-[#5A6570] hover:text-[#11181C] hover:border-[#C0C6CC]'
                            }`}
                          >
                            {preset}%
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#5A6570]">
                      <span
                        key={`quality-size-${sizePulseTick}`}
                        className={`font-mono tabular-nums text-[#11181C] font-medium ${
                          sizePulseTick > 0 ? 'export-size-value-pop' : ''
                        }`}
                      >
                        {sizeEstimate.isExact
                          ? `${sizeEstimate.formatted}`
                          : `Est. ~${sizeEstimate.formatted}`}
                        {sizeEstimate.deltaPercent !== null &&
                          sizeEstimate.deltaPercent < 0 && (
                            <span className="text-[#16A34A] ml-1.5">
                              ({sizeEstimate.deltaPercent}%)
                            </span>
                          )}
                      </span>
                      <span className="font-mono tabular-nums">
                        {format === 'png'
                          ? qualityPercent >= 100
                            ? 'Full 24-bit RGBA'
                            : `${mapQualityToPngLevels(qualityPercent)} levels/ch`
                          : 'Higher fidelity'}
                      </span>
                    </div>
                  </>
                ) : (
                  <p className="text-[11px] text-[#5A6570]">
                    SVG stores exact curves and text without raster compression.
                  </p>
                )}
              </div>

              {/* Background options for artwork mode */}
              {!isMockup && format !== 'svg' && (
                <>
                  <div className="h-px bg-[#E4E6E8]" aria-hidden="true" />
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#11181C]">
                        Background
                      </span>
                      {!formatMeta.supportsAlpha && (
                        <span className="text-[11px] text-[#5A6570]">
                          Solid required for JPEG
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-1 p-1 bg-[#F2F4F6] rounded-md">
                      <button
                        type="button"
                        disabled={!formatMeta.supportsAlpha}
                        onClick={() => setTransparent(true)}
                        className={`py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed ${
                          transparent && formatMeta.supportsAlpha
                            ? 'bg-white text-[#11181C] shadow-xs font-semibold'
                            : 'text-[#5A6570] hover:text-[#11181C]'
                        }`}
                      >
                        Transparent
                      </button>
                      <button
                        type="button"
                        onClick={() => setTransparent(false)}
                        className={`py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                          !transparent || !formatMeta.supportsAlpha
                            ? 'bg-white text-[#11181C] shadow-xs font-semibold'
                            : 'text-[#5A6570] hover:text-[#11181C]'
                        }`}
                      >
                        Solid colour
                      </button>
                    </div>

                    {(!transparent || !formatMeta.supportsAlpha) && (
                      <div className="flex items-center gap-2 pt-0.5">
                        {bgSwatches.map((hex) => {
                          const active =
                            solidBg.toLowerCase() === hex.toLowerCase();
                          return (
                            <button
                              key={hex}
                              type="button"
                              aria-label={`Set solid background ${hex}`}
                              onClick={() => setSolidBg(hex)}
                              style={{ backgroundColor: hex }}
                              className={`w-7 h-7 rounded border transition-transform ${
                                active
                                  ? 'border-[#11181C] ring-2 ring-offset-1 ring-[#11181C]'
                                  : 'border-[#D8DCE0] hover:scale-105'
                              }`}
                            />
                          );
                        })}
                        <label className="ml-auto inline-flex items-center gap-1.5 text-[11px] font-mono text-[#5A6570] cursor-pointer">
                          <input
                            type="color"
                            value={solidBg}
                            onChange={(e) => setSolidBg(e.target.value)}
                            aria-label="Custom background color"
                            className="w-6 h-6 rounded border border-[#D8DCE0] cursor-pointer bg-transparent p-0"
                          />
                          <span>{solidBg.toUpperCase()}</span>
                        </label>
                      </div>
                    )}
                  </div>
                </>
              )}

              <div className="h-px bg-[#E4E6E8]" aria-hidden="true" />

              {/* Filename */}
              <div className="space-y-1.5">
                <label
                  htmlFor="export-filename-input"
                  className="text-xs font-semibold text-[#11181C]"
                >
                  File name
                </label>
                <div className="flex items-center border border-[#D8DCE0] rounded-md bg-white overflow-hidden focus-within:border-[#11181C]">
                  <input
                    id="export-filename-input"
                    data-testid="export-filename-input"
                    type="text"
                    value={filenameStem}
                    onChange={(e) => setFilenameStem(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && canDownload) {
                        e.preventDefault();
                        handleDownload();
                      }
                    }}
                    placeholder="strata-export"
                    className="flex-1 min-w-0 px-3 py-2 text-xs text-[#11181C] outline-none bg-transparent"
                  />
                  <span className="px-2.5 py-2 text-xs font-mono text-[#5A6570] bg-[#F6F7F8] border-l border-[#E4E6E8] shrink-0">
                    .{formatMeta.extension}
                  </span>
                </div>
              </div>
            </div>

            {/* Footer actions with quick layer SVG copy and live estimated output file size */}
            <div className="px-4 sm:px-5 py-3 border-t border-[#E4E6E8] bg-[#FAF9F6] space-y-2.5 shrink-0">
              {selectedLayerClipboardSummary && (
                <div
                  data-testid="export-selected-layer-bar"
                  className="flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-md border border-[#E4E6E8] bg-white"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-medium uppercase tracking-wide text-[#5A6570] whitespace-nowrap truncate">
                      Selected layer · {selectedLayerClipboardSummary.byteLabel}
                    </div>
                    <div
                      className="text-xs font-semibold text-[#11181C] truncate"
                      title={selectedLayerClipboardSummary.label}
                    >
                      {selectedLayerClipboardSummary.label}
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="export-copy-layer-svg-btn"
                    onClick={handleCopySelectedLayerSvg}
                    aria-label={`Copy ${selectedLayerClipboardSummary.label} SVG snippet to clipboard`}
                    className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C381D] ${
                      copiedLayerSvg
                        ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#166534]'
                        : 'bg-[#F6F7F8] border-[#D8DCE0] text-[#11181C] hover:bg-[#ECEEF0] hover:border-[#C0C6CC]'
                    }`}
                  >
                    {copiedLayerSvg ? (
                      <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-[#11181C]" aria-hidden="true" />
                    )}
                    {copiedLayerSvg ? 'Layer SVG Copied' : 'Copy Layer SVG'}
                  </button>
                </div>
              )}

              <div
                data-testid="export-file-size-indicator"
                aria-live="polite"
                className="relative rounded-md px-2.5 py-2 -mx-2.5 -my-1.5 space-y-1.5 overflow-hidden"
              >
                {sizePulseTick > 0 && (
                  <span
                    key={`size-pulse-bg-${sizePulseTick}`}
                    aria-hidden="true"
                    className="export-size-pulse absolute inset-0 rounded-md pointer-events-none"
                  />
                )}
                <div className="relative z-10 flex items-baseline justify-between gap-2">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[11px] font-medium text-[#5A6570] whitespace-nowrap">
                      {sizeEstimate.isExact ? 'Output file size' : 'Estimated file size'}
                    </span>
                    {sizeEstimate.exceedsWarningLimit && (
                      <span
                        data-testid="export-large-file-badge"
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-[10px] font-semibold whitespace-nowrap shrink-0"
                      >
                        <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                        Over 10 MB
                      </span>
                    )}
                  </span>
                  <span
                    key={`footer-size-${sizePulseTick}`}
                    data-testid="export-estimated-size-value"
                    className={`text-sm font-mono tabular-nums font-semibold ${
                      sizeEstimate.exceedsWarningLimit
                        ? 'text-[#B91C1C]'
                        : 'text-[#11181C]'
                    } ${sizePulseTick > 0 ? 'export-size-value-pop' : ''}`}
                  >
                    {sizeEstimate.isExact
                      ? sizeEstimate.formatted
                      : `~${sizeEstimate.formatted}`}
                  </span>
                </div>

                <div className="relative z-10 w-full h-1.5 bg-[#E4E6E8] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-[width,background-color] duration-150"
                    style={{
                      width: `${sizeEstimate.barPercent}%`,
                      backgroundColor: sizeEstimate.exceedsWarningLimit
                        ? '#DC2626'
                        : sizeEstimate.tierLabel === 'Large'
                          ? '#D97706'
                          : sizeEstimate.tierLabel === 'Compact'
                            ? '#16A34A'
                            : accentHex || '#1C381D',
                    }}
                  />
                </div>

                <div className="relative z-10 flex items-center justify-between gap-2 text-[11px] text-[#5A6570]">
                  <span className="truncate" title={finalFilename}>
                    {sizeEstimate.tierLabel}
                    <span aria-hidden="true" className="mx-1 text-[#C0C6CC]">
                      ·
                    </span>
                    {sizeEstimate.deltaPercent !== null && sizeEstimate.deltaPercent < 0
                      ? `${Math.abs(sizeEstimate.deltaPercent)}% smaller than 100%`
                      : sizeEstimate.tierHint}
                  </span>
                  <span className="font-mono tabular-nums shrink-0 text-[10px]">
                    {sizeEstimate.isExact ? 'Exact' : 'Estimating'}
                  </span>
                </div>

                {sizeEstimate.exceedsWarningLimit && (
                  <p
                    role="alert"
                    data-testid="export-large-file-warning"
                    className="relative z-10 text-[11px] leading-snug text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded px-2.5 py-1.5"
                  >
                    Large file warning: files over 10 MB may exceed email/upload limits and slow page loads. You can still download, or lower quality/resolution to shrink it.
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                {format === 'svg' && onCopySvg && (
                  <button
                    type="button"
                    data-testid="export-copy-full-svg-btn"
                    onClick={handleCopySvg}
                    title="Copy full artwork SVG"
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium text-[#11181C] bg-white border border-[#D8DCE0] hover:bg-[#F2F4F6] rounded-md transition-colors whitespace-nowrap"
                  >
                    {copiedSvg ? (
                      <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {copiedSvg ? 'Copied' : 'Copy All'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2.5 text-xs font-medium text-[#5A6570] hover:text-[#11181C] bg-white border border-[#D8DCE0] hover:bg-[#F2F4F6] rounded-md transition-colors whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  data-testid="export-preview-download-btn"
                  disabled={!canDownload}
                  onClick={handleDownload}
                  style={{ backgroundColor: accentHex || '#1C381D' }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed rounded-md transition-opacity whitespace-nowrap"
                >
                  {downloadedNotice ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      Downloaded
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      Download {formatMeta.label}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
