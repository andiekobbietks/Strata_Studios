import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  AlertCircle,
  Columns2,
  Crop,
  FileImage,
  LayoutGrid,
  Layers,
  Loader2,
  Maximize2,
  Minus,
  PenTool,
  Plus,
  Redo2,
  RotateCcw,
  SplitSquareHorizontal,
  Type,
  Undo2,
  X,
} from 'lucide-react';
import {
  applyEditionPreset,
  computeAlignmentGuides,
  shouldReorderLayerIds,
  type AlignmentGuide,
  type CanvasRenderSettings,
  type LayerBounds,
  type RasterCompositeLayerState,
  type SvgLayerItem,
  type SvgTextItem,
} from '../utils/svgLayerEngine';
import {
  buildCompiledSvg,
  mountSanitizedSvgToContainer,
  syncLiveSvgElement,
} from '../utils/svgDomBridge';
import type { BrandProfile } from '../data/brandProfiles';
import type { EditionPresetId } from '../data/nostalgiaCrest';
import type { RasterLayerItem } from './RasterStackPanel';
import { StudioTooltip } from './StudioTooltip';
import { VectorCleanupComparator } from './VectorCleanupComparator';

export type ArtboardViewMode = 'svg' | 'split' | 'pdf' | 'gallery' | 'raster';
export type ArtworkMode = 'exact-pdf' | 'editable-text';

const CROP_PRESET_OPTIONS = ['1:1', '9:16', '16:9', '4:5', '3:4', '4:3'] as const;

function computeCropFramePct(ratioStr: string, stageRatio = 5 / 4): {
  widthPct: number;
  heightPct: number;
} {
  const parts = ratioStr.split(':').map(Number);
  const targetRatio =
    parts.length === 2 && parts[0] > 0 && parts[1] > 0 ? parts[0] / parts[1] : stageRatio;
  if (targetRatio >= stageRatio) {
    return {
      widthPct: 100,
      heightPct: Math.max(12, Math.min(100, (stageRatio / targetRatio) * 100)),
    };
  }
  return {
    widthPct: Math.max(12, Math.min(100, (targetRatio / stageRatio) * 100)),
    heightPct: 100,
  };
}

interface LiveAnimatedSvgStageProps {
  baseSvg: string;
  layers: SvgLayerItem[];
  textItems: SvgTextItem[];
  settings: CanvasRenderSettings;
  selectedLayerIds: string[];
  className: string;
  style?: CSSProperties;
  showTransformBox?: boolean;
  onCanvasSelectLayer: (layerId: string, additive?: boolean) => void;
  onDragTransformDelta?: (dx: number, dy: number) => void;
  onResizeTransformScale?: (scaleFactor: number) => void;
  onReportBounds?: (bounds: Record<string, LayerBounds>, artboard: { width: number; height: number }) => void;
}

function LiveAnimatedSvgStage({
  baseSvg,
  layers,
  textItems,
  settings,
  selectedLayerIds,
  className,
  style,
  showTransformBox = false,
  onCanvasSelectLayer,
  onDragTransformDelta,
  onResizeTransformScale,
  onReportBounds,
}: LiveAnimatedSvgStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const mountedBaseSvgRef = useRef<string>('');
  const [boxPct, setBoxPct] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
    vbW: number;
    vbH: number;
    raw: LayerBounds;
  } | null>(null);
  const [guides, setGuides] = useState<AlignmentGuide[]>([]);
  const [dragReadout, setDragReadout] = useState<string | null>(null);
  const dragStateRef = useRef<{
    kind: 'move' | 'resize';
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    startDist: number;
    appliedScale: number;
  } | null>(null);

  const measureAndSyncBounds = () => {
    const svg = svgRef.current;
    if (!svg) {
      setBoxPct(null);
      return;
    }
    const vbParts = (svg.getAttribute('viewBox') || '0 0 800 640')
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    const vbX = vbParts[0] || 0;
    const vbY = vbParts[1] || 0;
    const vbW = vbParts[2] || 800;
    const vbH = vbParts[3] || 640;
    const svgRect = svg.getBoundingClientRect();
    const wrapRect = containerRef.current?.getBoundingClientRect();
    if (!svgRect.width || !svgRect.height || !wrapRect || !wrapRect.width || !wrapRect.height) {
      return;
    }

    const boundsMap: Record<string, LayerBounds> = {};
    Array.from(svg.children).forEach((child) => {
      if (child.tagName.toLowerCase() !== 'g' || !child.id) return;
      if (child.getAttribute('data-layer-hidden') === 'true') return;
      const r = child.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      boundsMap[child.id] = {
        id: child.id,
        x: vbX + ((r.left - svgRect.left) / svgRect.width) * vbW,
        y: vbY + ((r.top - svgRect.top) / svgRect.height) * vbH,
        width: (r.width / svgRect.width) * vbW,
        height: (r.height / svgRect.height) * vbH,
      };
    });

    onReportBounds?.(boundsMap, { width: vbW, height: vbH });

    const selBoxes = selectedLayerIds
      .map((id) => boundsMap[id])
      .filter((b): b is LayerBounds => Boolean(b));

    if (selBoxes.length === 0 || !showTransformBox) {
      setBoxPct(null);
      return;
    }

    const minX = Math.min(...selBoxes.map((b) => b.x));
    const minY = Math.min(...selBoxes.map((b) => b.y));
    const maxX = Math.max(...selBoxes.map((b) => b.x + b.width));
    const maxY = Math.max(...selBoxes.map((b) => b.y + b.height));

    const svgOffsetX = svgRect.left - wrapRect.left;
    const svgOffsetY = svgRect.top - wrapRect.top;
    const leftPx = svgOffsetX + ((minX - vbX) / vbW) * svgRect.width;
    const topPx = svgOffsetY + ((minY - vbY) / vbH) * svgRect.height;
    const wPx = ((maxX - minX) / vbW) * svgRect.width;
    const hPx = ((maxY - minY) / vbH) * svgRect.height;

    setBoxPct({
      left: (leftPx / wrapRect.width) * 100,
      top: (topPx / wrapRect.height) * 100,
      width: (wPx / wrapRect.width) * 100,
      height: (hPx / wrapRect.height) * 100,
      vbW,
      vbH,
      raw: { id: 'selection', x: minX, y: minY, width: maxX - minX, height: maxY - minY },
    });
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (mountedBaseSvgRef.current !== baseSvg || !svgRef.current || !container.contains(svgRef.current)) {
      mountedBaseSvgRef.current = baseSvg;
      svgRef.current = mountSanitizedSvgToContainer(container, baseSvg);
    }

    const svg = svgRef.current;
    if (!svg) return;

    const currentDomIds = Array.from(svg.children)
      .filter((el) => el.tagName.toLowerCase() === 'g')
      .map((el) => el.getAttribute('id') || '')
      .filter(Boolean);

    const needsReorder = shouldReorderLayerIds(currentDomIds, layers);
    syncLiveSvgElement(svg, layers, textItems, settings, selectedLayerIds, needsReorder);
    const raf = requestAnimationFrame(measureAndSyncBounds);
    return () => cancelAnimationFrame(raf);
  }, [baseSvg, layers, textItems, settings, selectedLayerIds, showTransformBox]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (!target) return;
      if (target.closest('[data-testid="transform-bounding-box"]')) return;
      const svgRoot = container.querySelector('svg');
      if (!svgRoot) return;

      let node: Element | null = target;
      while (node && node !== svgRoot) {
        if (
          node.tagName.toLowerCase() === 'g' &&
          node.parentNode === svgRoot &&
          node.id &&
          node.getAttribute('data-layer-hidden') !== 'true'
        ) {
          onCanvasSelectLayer(node.id, event.shiftKey || event.metaKey || event.ctrlKey);
          return;
        }
        node = node.parentElement;
      }
    };

    container.addEventListener('click', handleClick);
    return () => container.removeEventListener('click', handleClick);
  }, [onCanvasSelectLayer]);

  const startHandleDrag = (
    e: React.PointerEvent<HTMLElement>,
    kind: 'move' | 'resize'
  ) => {
    if (!boxPct) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const wrap = containerRef.current?.getBoundingClientRect();
    const cx = wrap ? wrap.left + ((boxPct.left + boxPct.width / 2) / 100) * wrap.width : e.clientX;
    const cy = wrap ? wrap.top + ((boxPct.top + boxPct.height / 2) / 100) * wrap.height : e.clientY;
    dragStateRef.current = {
      kind,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      startDist: Math.max(12, Math.hypot(e.clientX - cx, e.clientY - cy)),
      appliedScale: 1,
    };
  };

  const handleBoxPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const st = dragStateRef.current;
    const svg = svgRef.current;
    if (!st || !svg || !boxPct) return;
    e.stopPropagation();

    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    if (st.kind === 'move' && onDragTransformDelta) {
      const dx = ((e.clientX - st.lastX) / rect.width) * boxPct.vbW;
      const dy = ((e.clientY - st.lastY) / rect.height) * boxPct.vbH;
      st.lastX = e.clientX;
      st.lastY = e.clientY;

      const siblings: LayerBounds[] = [];
      Array.from(svg.children).forEach((child) => {
        if (child.tagName.toLowerCase() !== 'g' || !child.id) return;
        if (selectedLayerIds.includes(child.id)) return;
        if (child.getAttribute('data-layer-hidden') === 'true') return;
        const r = child.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return;
        siblings.push({
          id: child.id,
          x: ((r.left - rect.left) / rect.width) * boxPct.vbW,
          y: ((r.top - rect.top) / rect.height) * boxPct.vbH,
          width: (r.width / rect.width) * boxPct.vbW,
          height: (r.height / rect.height) * boxPct.vbH,
        });
      });

      const snap = computeAlignmentGuides(
        { ...boxPct.raw, x: boxPct.raw.x + dx, y: boxPct.raw.y + dy },
        siblings,
        { width: boxPct.vbW, height: boxPct.vbH },
        10
      );
      setGuides(snap.guides);
      setDragReadout(
        snap.guides.length > 0
          ? `Snap: ${snap.guides.map((g) => g.label).join(' · ')}`
          : `ΔX ${Math.round(e.clientX - st.startX)}px · ΔY ${Math.round(e.clientY - st.startY)}px`
      );
      onDragTransformDelta(dx, dy);
    } else if (st.kind === 'resize' && onResizeTransformScale) {
      const wrap = containerRef.current?.getBoundingClientRect();
      const cx = wrap ? wrap.left + ((boxPct.left + boxPct.width / 2) / 100) * wrap.width : st.startX;
      const cy = wrap ? wrap.top + ((boxPct.top + boxPct.height / 2) / 100) * wrap.height : st.startY;
      const dist = Math.max(12, Math.hypot(e.clientX - cx, e.clientY - cy));
      const ratio = dist / st.startDist;
      const stepFactor = ratio / st.appliedScale;
      st.appliedScale = ratio;
      setDragReadout(`Scale ${Math.round(ratio * 100)}%`);
      onResizeTransformScale(stepFactor);
    }
  };

  const endHandleDrag = () => {
    dragStateRef.current = null;
    setGuides([]);
    setDragReadout(null);
  };

  return (
    <div className="relative w-full h-full">
      <div
        ref={containerRef}
        data-testid="editable-svg-stage"
        data-active-plate={settings.activePlate}
        className={`strata-svg-stage strata-svg-live transition-[background-color] duration-200 ease-out ${className}`}
        style={style}
      />

      {/* Smart Alignment Guide Lines */}
      {guides.map((guide, i) =>
        guide.axis === 'x' && boxPct ? (
          <div
            key={`gx-${i}`}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 w-px bg-[#00A3FF]"
            style={{ left: `${(guide.position / boxPct.vbW) * 100}%` }}
          />
        ) : guide.axis === 'y' && boxPct ? (
          <div
            key={`gy-${i}`}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 right-0 h-px bg-[#00A3FF]"
            style={{ top: `${(guide.position / boxPct.vbH) * 100}%` }}
          />
        ) : null
      )}

      {/* Interactive Drag-Resize Transform Bounding Box */}
      {showTransformBox && boxPct && (
        <div
          data-testid="transform-bounding-box"
          onPointerDown={(e) => startHandleDrag(e, 'move')}
          onPointerMove={handleBoxPointerMove}
          onPointerUp={endHandleDrag}
          onPointerCancel={endHandleDrag}
          style={{
            left: `${boxPct.left}%`,
            top: `${boxPct.top}%`,
            width: `${Math.max(4, boxPct.width)}%`,
            height: `${Math.max(4, boxPct.height)}%`,
          }}
          className="absolute border-[1.5px] border-[#0077CC] rounded-[2px] cursor-move touch-none z-10"
        >
          {dragReadout && (
            <div className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-[#11181C] px-1.5 py-0.5 text-[10px] font-mono text-white shadow-sm">
              {dragReadout}
            </div>
          )}
          {[
            { id: 'nw', cls: '-top-1.5 -left-1.5 cursor-nwse-resize' },
            { id: 'ne', cls: '-top-1.5 -right-1.5 cursor-nesw-resize' },
            { id: 'sw', cls: '-bottom-1.5 -left-1.5 cursor-nesw-resize' },
            { id: 'se', cls: '-bottom-1.5 -right-1.5 cursor-nwse-resize' },
          ].map((h) => (
            <div
              key={h.id}
              data-testid={`resize-handle-${h.id}`}
              onPointerDown={(e) => startHandleDrag(e, 'resize')}
              onPointerMove={handleBoxPointerMove}
              onPointerUp={endHandleDrag}
              onPointerCancel={endHandleDrag}
              className={`absolute w-3 h-3 rounded-full bg-white border-2 border-[#0077CC] shadow-xs ${h.cls}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface ArtboardCanvasProps {
  brand: BrandProfile;
  baseSvg: string;
  layers: SvgLayerItem[];
  textItems: SvgTextItem[];
  selectedLayerId: string | null;
  selectedLayerIds?: string[];
  settings: CanvasRenderSettings;
  viewMode: ArtboardViewMode;
  artworkMode: ArtworkMode;
  exactPdfLoading: boolean;
  exactPdfPathCount: number | null;
  zoom: number;
  canUndo: boolean;
  canRedo: boolean;
  sourcePreviewUrl: string | null;
  sourceTitle: string;
  rasterLayers: RasterLayerItem[];
  rasterComposite?: RasterCompositeLayerState;
  isGenerating: 'svg' | 'raster' | 'cutout' | null;
  errorBanner: string | null;
  onDismissError: () => void;
  onChangeViewMode: (mode: ArtboardViewMode) => void;
  onChangeArtworkMode: (mode: ArtworkMode) => void;
  onChangeZoom: (nextZoom: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  onSelectBackdrop: (bg: string, checkerboard: boolean) => void;
  onResetWorkspace: () => void;
  onCanvasSelectLayer: (layerId: string, additive?: boolean) => void;
  onDragTransformDelta?: (dx: number, dy: number) => void;
  onResizeTransformScale?: (scaleFactor: number) => void;
  onReportBounds?: (bounds: Record<string, LayerBounds>, artboard: { width: number; height: number }) => void;
  onApplyPresetFromGallery: (presetId: EditionPresetId) => void;
  cropAspectRatio?: string;
  showCropFrame?: boolean;
  onChangeCropAspectRatio?: (ratio: string) => void;
  onToggleCropFrame?: (show: boolean) => void;
  cleanupBeforeSvg?: string | null;
  cleanupCompareLabel?: string;
  cleanupCompareActive?: boolean;
  onToggleCleanupCompare?: (active: boolean) => void;
  onRevertCleanup?: () => void;
}

export function ArtboardCanvas({
  brand,
  baseSvg,
  layers,
  textItems,
  selectedLayerId,
  selectedLayerIds,
  settings,
  viewMode,
  artworkMode,
  exactPdfLoading,
  exactPdfPathCount,
  zoom,
  canUndo,
  canRedo,
  sourcePreviewUrl,
  sourceTitle,
  rasterLayers,
  rasterComposite,
  isGenerating,
  errorBanner,
  onDismissError,
  onChangeViewMode,
  onChangeArtworkMode,
  onChangeZoom,
  onUndo,
  onRedo,
  onSelectBackdrop,
  onResetWorkspace,
  onCanvasSelectLayer,
  onDragTransformDelta,
  onResizeTransformScale,
  onReportBounds,
  onApplyPresetFromGallery,
  cropAspectRatio = '1:1',
  showCropFrame = false,
  onChangeCropAspectRatio,
  onToggleCropFrame,
  cleanupBeforeSvg = null,
  cleanupCompareLabel = 'Vector Cleanup',
  cleanupCompareActive = false,
  onToggleCleanupCompare,
  onRevertCleanup,
}: ArtboardCanvasProps) {
  const effectiveSelectedIds =
    selectedLayerIds && selectedLayerIds.length > 0
      ? selectedLayerIds
      : selectedLayerId
        ? [selectedLayerId]
        : [];
  const stageStyle = settings.checkerboard
    ? undefined
    : { backgroundColor: settings.canvasBg };
  const activePlateMeta = brand.spotPlates.find((p) => p.id === settings.activePlate);
  const cropFrameBox = useMemo(
    () => computeCropFramePct(cropAspectRatio, 5 / 4),
    [cropAspectRatio]
  );

  // Compile all 9 production editions live only when Side-by-Side Gallery View is active
  const galleryEditions = useMemo(() => {
    if (viewMode !== 'gallery') return [];
    const defaultPlate = brand.id === 'sharon' || brand.isCustom ? 'ink' : 'green';
    return brand.editionPresets.map((preset) => {
      const applied = applyEditionPreset(
        layers,
        preset.id,
        brand.editionPresets,
        defaultPlate
      );
      const compiledSvg = buildCompiledSvg(
        baseSvg,
        applied.layers,
        textItems,
        applied.settings,
        null,
        true
      );
      return { preset, compiledSvg, settings: applied.settings };
    });
  }, [viewMode, baseSvg, layers, textItems, brand]);

  return (
    <main
      id="artboard"
      className="flex-1 min-w-0 flex flex-col bg-[#EEF0F2] overflow-hidden"
    >
      {/* Compact Artboard Toolbar */}
      <div
        data-tour="artboard-toolbar"
        className="h-11 bg-white border-b border-[#E4E6E8] px-2.5 lg:px-3 flex items-center justify-between gap-1.5 overflow-x-auto shrink-0"
      >
        {/* Left: Artwork Mode Toggle + View Switcher (SVG | Split | PDF | Gallery) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div
            role="group"
            aria-label="Vector artwork mode"
            style={{ backgroundColor: brand.accentSoftBg, borderColor: brand.accentSoftBorder }}
            className="inline-flex items-center p-0.5 border rounded-md shrink-0"
          >
            <StudioTooltip
              label="Exact Bezier Vectors"
              hint={
                exactPdfPathCount
                  ? `${exactPdfPathCount.toLocaleString()} cubic Bezier paths for maximum print fidelity`
                  : 'Exact 1:1 cubic Bezier curves for maximum print fidelity'
              }
            >
              <button
                type="button"
                data-testid="mode-exact-pdf"
                onClick={() => onChangeArtworkMode('exact-pdf')}
                aria-pressed={artworkMode === 'exact-pdf'}
                style={
                  artworkMode === 'exact-pdf'
                    ? { backgroundColor: brand.accentHex, color: '#FFFFFF' }
                    : { color: brand.accentHex }
                }
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-xs transition-colors whitespace-nowrap ${
                  artworkMode === 'exact-pdf' ? 'shadow-xs' : 'hover:bg-white/60'
                }`}
              >
                <PenTool className="w-3.5 h-3.5" aria-hidden="true" />
                {brand.id === 'nostalgia' ? 'Exact PDF' : 'Exact Vector'}
              </button>
            </StudioTooltip>
            <StudioTooltip
              label="Editable Text Mode"
              hint="Live <text> layers so you can rewrite words or resize copy"
            >
              <button
                type="button"
                data-testid="mode-editable-text"
                onClick={() => onChangeArtworkMode('editable-text')}
                aria-pressed={artworkMode === 'editable-text'}
                style={
                  artworkMode === 'editable-text'
                    ? { backgroundColor: brand.accentHex, color: '#FFFFFF' }
                    : { color: brand.accentHex }
                }
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-xs transition-colors whitespace-nowrap ${
                  artworkMode === 'editable-text' ? 'shadow-xs' : 'hover:bg-white/60'
                }`}
              >
                <Type className="w-3.5 h-3.5" aria-hidden="true" />
                Editable Text
              </button>
            </StudioTooltip>
          </div>

          {/* View Mode Switcher */}
          <div
            role="group"
            aria-label="Canvas view mode"
            className="inline-flex items-center p-0.5 bg-[#F2F4F6] rounded-md shrink-0"
          >
            <StudioTooltip label="Single SVG Artboard" hint="Interactive layer canvas">
              <button
                type="button"
                onClick={() => onChangeViewMode('svg')}
                aria-label="Single SVG Artboard"
                aria-pressed={viewMode === 'svg'}
                className={`inline-flex items-center gap-1 px-1.5 py-1 text-[11px] font-medium rounded-xs transition-colors whitespace-nowrap ${
                  viewMode === 'svg'
                    ? 'bg-white text-[#11181C] shadow-xs'
                    : 'text-[#5A6570] hover:text-[#11181C]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden 2xl:inline">SVG</span>
              </button>
            </StudioTooltip>
            <StudioTooltip label="Split Compare" hint="Compare original PDF side-by-side with live vector SVG">
              <button
                type="button"
                onClick={() => onChangeViewMode('split')}
                aria-label="Split Compare"
                aria-pressed={viewMode === 'split'}
                className={`inline-flex items-center gap-1 px-1.5 py-1 text-[11px] font-medium rounded-xs transition-colors whitespace-nowrap ${
                  viewMode === 'split'
                    ? 'bg-white text-[#11181C] shadow-xs'
                    : 'text-[#5A6570] hover:text-[#11181C]'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden 2xl:inline">Split</span>
              </button>
            </StudioTooltip>
            <StudioTooltip label="Source PDF Sheet" hint="View original rasterized PDF page">
              <button
                type="button"
                onClick={() => onChangeViewMode('pdf')}
                aria-label="Source PDF Sheet"
                aria-pressed={viewMode === 'pdf'}
                className={`inline-flex items-center gap-1 px-1.5 py-1 text-[11px] font-medium rounded-xs transition-colors whitespace-nowrap ${
                  viewMode === 'pdf'
                    ? 'bg-white text-[#11181C] shadow-xs'
                    : 'text-[#5A6570] hover:text-[#11181C]'
                }`}
              >
                <FileImage className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden 2xl:inline">PDF</span>
              </button>
            </StudioTooltip>
            <StudioTooltip
              label="9-Edition Side-by-Side Gallery"
              hint="Compare all 9 print, apparel, wireframe & UKIPO editions at once"
            >
              <button
                type="button"
                data-testid="view-mode-gallery"
                aria-label="9-Edition Gallery"
                onClick={() => onChangeViewMode('gallery')}
                aria-pressed={viewMode === 'gallery'}
                className={`inline-flex items-center gap-1 px-1.5 py-1 text-[11px] font-medium rounded-xs transition-colors whitespace-nowrap ${
                  viewMode === 'gallery'
                    ? 'bg-white text-[#11181C] shadow-xs'
                    : 'text-[#5A6570] hover:text-[#11181C]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden 2xl:inline">Gallery</span>
              </button>
            </StudioTooltip>
          </div>
          {cleanupBeforeSvg && onToggleCleanupCompare && (
            <StudioTooltip
              label="Compare Before & After Cleanup"
              hint="Drag curtain slider to inspect removed flecks or live font swap"
            >
              <button
                type="button"
                data-testid="toggle-cleanup-compare-btn"
                aria-pressed={cleanupCompareActive}
                onClick={() => onToggleCleanupCompare(!cleanupCompareActive)}
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  cleanupCompareActive
                    ? 'bg-[#752C2D] border-[#752C2D] text-white'
                    : 'bg-[#FDF2F2] border-[#E5B8B9] text-[#752C2D] hover:bg-[#F9E3E3]'
                }`}
              >
                <SplitSquareHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Compare</span>
              </button>
            </StudioTooltip>
          )}
        </div>

        {/* Backdrop Surface Swatches */}
        <div
          role="group"
          aria-label="Artboard background surface"
          className="hidden sm:flex items-center gap-1 shrink-0"
        >
          {brand.backdrops.map((item) => {
            const active =
              settings.checkerboard === item.checkerboard &&
              settings.canvasBg.toUpperCase() === item.bg.toUpperCase();
            return (
              <StudioTooltip key={item.id} label={item.label} hint={item.hint}>
                <button
                  type="button"
                  aria-label={`Set artboard background to ${item.label}`}
                  aria-pressed={active}
                  onClick={() => onSelectBackdrop(item.bg, item.checkerboard)}
                  className={`w-4.5 h-4.5 rounded-xs border transition-transform ${
                    item.checkerboard ? 'artboard-checkerboard' : ''
                  } ${
                    active
                      ? 'border-[#11181C] ring-2 ring-[#11181C]/25 scale-105'
                      : 'border-black/20 hover:scale-105'
                  }`}
                  style={item.checkerboard ? undefined : { backgroundColor: item.bg }}
                />
              </StudioTooltip>
            );
          })}
        </div>

        {/* Crop Frame Preset Selector */}
        {onChangeCropAspectRatio && onToggleCropFrame && (
          <div
            role="group"
            aria-label="Live crop frame overlay"
            data-testid="artboard-crop-frame-controls"
            className="hidden md:flex items-center gap-1 shrink-0"
          >
            <StudioTooltip
              label={showCropFrame ? `Hide ${cropAspectRatio} crop frame` : `Show ${cropAspectRatio} crop frame`}
              hint="Non-destructive artboard guides · press keys 1–6 to switch ratios"
            >
              <button
                type="button"
                data-testid="toggle-crop-frame-btn"
                aria-pressed={showCropFrame}
                onClick={() => onToggleCropFrame(!showCropFrame)}
                className={`inline-flex items-center gap-1 px-1.5 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap ${
                  showCropFrame
                    ? 'bg-[#11181C] text-white border-[#11181C]'
                    : 'bg-[#F8F9FA] text-[#5A6570] border-[#D8DCE0] hover:text-[#11181C]'
                }`}
              >
                <Crop className="w-3 h-3" aria-hidden="true" />
                <span className="font-mono">{showCropFrame ? cropAspectRatio : 'Crop'}</span>
              </button>
            </StudioTooltip>
            <select
              aria-label="Crop frame aspect ratio"
              data-testid="crop-frame-ratio-select"
              value={showCropFrame ? cropAspectRatio : 'off'}
              onChange={(e) => {
                const val = e.target.value;
                if (val === 'off') {
                  onToggleCropFrame(false);
                } else {
                  onChangeCropAspectRatio(val);
                  onToggleCropFrame(true);
                }
              }}
              className="h-6 px-1 text-[10px] font-mono text-[#11181C] bg-[#F8F9FA] border border-[#D8DCE0] rounded focus:outline-none focus:border-[#11181C]"
            >
              <option value="off">Off</option>
              {CROP_PRESET_OPTIONS.map((ratio) => (
                <option key={ratio} value={ratio}>
                  {ratio}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Undo/Redo + Zoom & Reset Controls */}
        <div className="flex items-center gap-0.5 shrink-0">
          <StudioTooltip label="Undo" hint="Revert previous layer or colour edit (Ctrl/Cmd+Z)">
            <button
              type="button"
              data-testid="undo-btn"
              disabled={!canUndo}
              onClick={onUndo}
              aria-label="Undo last edit"
              className="p-1 text-[#5A6570] hover:text-[#11181C] hover:bg-[#F2F4F6] disabled:opacity-30 disabled:pointer-events-none rounded"
            >
              <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </StudioTooltip>
          <StudioTooltip label="Redo" hint="Reapply undone edit (Ctrl/Cmd+Shift+Z)">
            <button
              type="button"
              data-testid="redo-btn"
              disabled={!canRedo}
              onClick={onRedo}
              aria-label="Redo edit"
              className="p-1 text-[#5A6570] hover:text-[#11181C] hover:bg-[#F2F4F6] disabled:opacity-30 disabled:pointer-events-none rounded"
            >
              <Redo2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </StudioTooltip>
          <div className="w-px h-4 bg-[#E4E6E8] mx-0.5" aria-hidden="true" />
          <StudioTooltip label="Zoom out" hint="Decrease canvas scale by 15%">
            <button
              type="button"
              onClick={() => onChangeZoom(Math.max(0.5, Math.round((zoom - 0.15) * 100) / 100))}
              aria-label="Zoom out"
              className="p-1 text-[#5A6570] hover:text-[#11181C] hover:bg-[#F2F4F6] rounded"
            >
              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </StudioTooltip>
          <span className="w-9 text-center text-[11px] font-mono tabular-nums text-[#11181C]">
            {Math.round(zoom * 100)}%
          </span>
          <StudioTooltip label="Zoom in" hint="Increase canvas scale by 15%">
            <button
              type="button"
              onClick={() => onChangeZoom(Math.min(2, Math.round((zoom + 0.15) * 100) / 100))}
              aria-label="Zoom in"
              className="p-1 text-[#5A6570] hover:text-[#11181C] hover:bg-[#F2F4F6] rounded"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </StudioTooltip>
          <StudioTooltip label="Reset zoom" hint="Restore 100% artboard scale">
            <button
              type="button"
              onClick={() => onChangeZoom(1)}
              aria-label="Reset zoom to 100%"
              className="p-1 text-[#5A6570] hover:text-[#11181C] hover:bg-[#F2F4F6] rounded"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </StudioTooltip>
          <div className="w-px h-4 bg-[#E4E6E8] mx-0.5" aria-hidden="true" />
          <StudioTooltip label="Reset active mode" hint="Restore default layers, colours & zoom">
            <button
              type="button"
              onClick={onResetWorkspace}
              aria-label="Reset workspace"
              className="inline-flex items-center gap-1 px-1.5 py-1 text-[11px] font-medium text-[#5A6570] hover:text-[#11181C] hover:bg-[#F2F4F6] rounded whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset
            </button>
          </StudioTooltip>
        </div>
      </div>

      {/* Honest Server / API Error Banner */}
      {errorBanner && (
        <div
          role="alert"
          className="mx-4 mt-3 px-3.5 py-2.5 bg-[#FDF2F2] border border-[#E5B8B9] rounded-md flex items-start gap-2.5 text-xs text-[#7D1416] shrink-0"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1 leading-relaxed">{errorBanner}</div>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="Dismiss error message"
            className="p-0.5 hover:bg-[#7D1416]/10 rounded shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Main Viewport Area */}
      <div className="flex-1 overflow-auto p-3 sm:p-4 lg:p-8 pb-24 lg:pb-8 flex items-center justify-center relative">
        {(isGenerating || (artworkMode === 'exact-pdf' && exactPdfLoading)) && (
          <div
            role="status"
            aria-live="polite"
            className="absolute inset-0 z-20 bg-white/80 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3 p-6 text-center"
          >
            <Loader2 className="w-7 h-7 text-[#1C381D] animate-spin" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#11181C]">
                {exactPdfLoading && !isGenerating && 'Extracting exact cubic Bezier paths from PDF...'}
                {isGenerating === 'svg' && 'Decomposing into editable SVG layers...'}
                {isGenerating === 'raster' && 'Separating full-canvas RGBA raster layers...'}
                {isGenerating === 'cutout' && 'Extracting transparent alpha cutout...'}
              </p>
              <p className="text-xs text-[#5A6570] mt-1">
                {exactPdfLoading && !isGenerating
                  ? 'Grouping spot-colour plates directly from Page 2 of your attached PDF.'
                  : 'Processing artwork through Nano Banana 3 on the server.'}
              </p>
            </div>
          </div>
        )}

        {viewMode === 'gallery' ? (
          <div
            data-testid="edition-gallery-grid"
            className="w-full max-w-5xl self-start space-y-4 pb-20 lg:pb-6"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[#D8DCE0]">
              <div>
                <h2 className="text-sm font-semibold text-[#11181C]">
                  {brand.name} — 9-Edition Side-by-Side Comparison Gallery
                </h2>
                <p className="text-xs text-[#5A6570] mt-0.5">
                  Every production edition compiled live from your active vector layers. Click any card to load it onto the main artboard.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#68737D]">
                {galleryEditions.length} live editions
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {galleryEditions.map(({ preset, compiledSvg, settings: editionSettings }) => {
                const isActive = settings.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`gallery-edition-${preset.id}`}
                    onClick={() => onApplyPresetFromGallery(preset.id)}
                    style={isActive ? { borderColor: brand.accentHex } : undefined}
                    className={`group text-left bg-white rounded-md border overflow-hidden flex flex-col transition-all hover:shadow-sm ${
                      isActive ? 'ring-2 ring-black/10' : 'border-[#D8DCE0] hover:border-[#11181C]'
                    }`}
                  >
                    <div
                      className={`h-44 p-3 flex items-center justify-center ${
                        editionSettings.checkerboard ? 'artboard-checkerboard' : ''
                      }`}
                      style={
                        editionSettings.checkerboard
                          ? undefined
                          : { backgroundColor: editionSettings.canvasBg }
                      }
                    >
                      <div
                        className="strata-svg-stage w-full h-full flex items-center justify-center transition-transform duration-200 group-hover:scale-[1.02]"
                        dangerouslySetInnerHTML={{ __html: compiledSvg }}
                      />
                    </div>
                    <div className="px-3 py-2.5 border-t border-[#EFEFEF] flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#11181C] truncate">
                          {preset.sheetNumber}. {preset.label}
                        </div>
                        <div className="text-[11px] text-[#68737D] truncate mt-0.5">
                          {preset.subtitle}
                        </div>
                      </div>
                      <span
                        className="text-[10px] font-mono shrink-0"
                        style={{ color: isActive ? brand.accentHex : '#68737D' }}
                      >
                        {isActive ? 'Active' : 'Open →'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : viewMode === 'pdf' ? (
          <div
            className="bg-white border border-[#D8DCE0] rounded-md p-3 max-w-2xl w-full transition-transform duration-150"
            style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
          >
            <div className="text-xs font-medium text-[#5A6570] pb-2 mb-2 border-b border-[#EFEFEF] flex items-center justify-between gap-2">
              <span className="truncate">{sourceTitle}</span>
              <span className="font-mono text-[11px] text-[#68737D] shrink-0">
                Original PDF
              </span>
            </div>
            {sourcePreviewUrl ? (
              <img
                src={sourcePreviewUrl}
                alt={sourceTitle}
                className="w-full max-h-[68vh] object-contain mx-auto"
              />
            ) : (
              <div className="h-96 flex items-center justify-center text-xs text-[#68737D]">
                Rendering PDF sheet preview...
              </div>
            )}
          </div>
        ) : viewMode === 'raster' && rasterLayers.length > 0 ? (
          <div
            className="relative w-full max-w-[680px] aspect-[4/3] border border-[#D8DCE0] rounded-md overflow-hidden artboard-checkerboard transition-transform duration-150"
            style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
          >
            {rasterLayers.map(
              (layer) =>
                layer.visible && (
                  <img
                    key={layer.index}
                    src={layer.dataUrl}
                    alt={layer.name}
                    style={{
                      opacity: layer.opacity,
                      mixBlendMode: layer.blendMode ?? 'normal',
                    }}
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                  />
                )
            )}
          </div>
        ) : viewMode === 'split' ? (
          <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
            <div className="bg-white border border-[#D8DCE0] rounded-md p-3 flex flex-col">
              <div className="text-xs font-medium text-[#5A6570] pb-2 mb-2 border-b border-[#EFEFEF] flex items-center justify-between gap-3">
                <span className="truncate">{sourceTitle}</span>
                <span className="font-mono text-[11px] text-[#68737D] whitespace-nowrap shrink-0">
                  Source PDF
                </span>
              </div>
              <div className="flex-1 flex items-center justify-center min-h-[340px]">
                {sourcePreviewUrl ? (
                  <img
                    src={sourcePreviewUrl}
                    alt={sourceTitle}
                    className="w-full max-h-[58vh] object-contain"
                  />
                ) : (
                  <span className="text-xs text-[#68737D]">Loading sheet...</span>
                )}
              </div>
            </div>

            <div className="bg-white border border-[#D8DCE0] rounded-md p-3 flex flex-col">
              <div className="text-xs font-medium text-[#1C381D] pb-2 mb-2 border-b border-[#EFEFEF] flex items-center justify-between gap-3">
                <span className="truncate">
                  {artworkMode === 'exact-pdf'
                    ? 'Exact PDF Bezier Vectors'
                    : 'Live Editable Text SVG'}
                </span>
                <span className="font-mono text-[11px] text-[#68737D] whitespace-nowrap shrink-0">
                  Vector DOM
                </span>
              </div>
              <LiveAnimatedSvgStage
                baseSvg={baseSvg}
                layers={layers}
                textItems={textItems}
                settings={settings}
                selectedLayerIds={effectiveSelectedIds}
                className={`flex-1 flex items-center justify-center rounded-xs p-4 min-h-[340px] ${
                  settings.checkerboard ? 'artboard-checkerboard' : ''
                }`}
                style={stageStyle}
                onCanvasSelectLayer={onCanvasSelectLayer}
              />
            </div>
          </div>
        ) : cleanupCompareActive && cleanupBeforeSvg && onToggleCleanupCompare && onRevertCleanup ? (
          <VectorCleanupComparator
            label={cleanupCompareLabel}
            beforeSvg={cleanupBeforeSvg}
            afterSvg={buildCompiledSvg(baseSvg, layers, textItems, settings, null, true)}
            stageBgStyle={stageStyle ?? {}}
            checkerboard={settings.checkerboard}
            onRevert={onRevertCleanup}
            onClose={() => onToggleCleanupCompare(false)}
          />
        ) : (
          <div
            className="w-full max-w-[760px] transition-transform duration-150"
            style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
          >
            <div
              className={`relative isolate border border-[#D8DCE0] rounded-md overflow-hidden aspect-[5/4] ${
                settings.checkerboard ? 'artboard-checkerboard' : ''
              }`}
              style={stageStyle}
            >
              {rasterComposite?.visible &&
                rasterComposite.imageUrl &&
                rasterComposite.placement === 'below' && (
                  <img
                    src={rasterComposite.imageUrl}
                    alt={rasterComposite.label}
                    data-testid="artboard-raster-composite-img"
                    style={{
                      opacity: rasterComposite.opacity,
                      mixBlendMode: rasterComposite.blendMode,
                    }}
                    className="pointer-events-none absolute inset-0 z-0 w-full h-full object-contain p-4 sm:p-6"
                  />
                )}

              <LiveAnimatedSvgStage
                baseSvg={baseSvg}
                layers={layers}
                textItems={textItems}
                settings={settings}
                selectedLayerIds={effectiveSelectedIds}
                showTransformBox={effectiveSelectedIds.length > 0}
                onDragTransformDelta={onDragTransformDelta}
                onResizeTransformScale={onResizeTransformScale}
                onReportBounds={onReportBounds}
                className="relative z-[1] w-full h-full p-4 sm:p-6 overflow-hidden"
                onCanvasSelectLayer={onCanvasSelectLayer}
              />

              {rasterComposite?.visible &&
                rasterComposite.imageUrl &&
                rasterComposite.placement === 'above' && (
                  <img
                    src={rasterComposite.imageUrl}
                    alt={rasterComposite.label}
                    data-testid="artboard-raster-composite-img"
                    style={{
                      opacity: rasterComposite.opacity,
                      mixBlendMode: rasterComposite.blendMode,
                    }}
                    className="pointer-events-none absolute inset-0 z-[5] w-full h-full object-contain p-4 sm:p-6"
                  />
                )}

              {showCropFrame && (
                <div
                  data-testid="artboard-crop-frame-overlay"
                  aria-label={`Live ${cropAspectRatio} crop frame guide`}
                  className="pointer-events-none absolute inset-0 overflow-hidden rounded-md z-10"
                >
                  <div
                    className="absolute transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] border border-white/90"
                    style={{
                      left: '50%',
                      top: '50%',
                      width: `${cropFrameBox.widthPct}%`,
                      height: `${cropFrameBox.heightPct}%`,
                      transform: 'translate(-50%, -50%)',
                      boxShadow: '0 0 0 9999px rgba(17, 24, 28, 0.48)',
                    }}
                  >
                    {/* Rule-of-thirds hairlines */}
                    <div className="absolute inset-y-0 left-1/3 w-px bg-white/35" />
                    <div className="absolute inset-y-0 left-2/3 w-px bg-white/35" />
                    <div className="absolute inset-x-0 top-1/3 h-px bg-white/35" />
                    <div className="absolute inset-x-0 top-2/3 h-px bg-white/35" />

                    {/* Corner brackets */}
                    <span className="absolute -top-px -left-px w-3.5 h-3.5 border-t-2 border-l-2 border-white" />
                    <span className="absolute -top-px -right-px w-3.5 h-3.5 border-t-2 border-r-2 border-white" />
                    <span className="absolute -bottom-px -left-px w-3.5 h-3.5 border-b-2 border-l-2 border-white" />
                    <span className="absolute -bottom-px -right-px w-3.5 h-3.5 border-b-2 border-r-2 border-white" />

                    {/* Ratio badge */}
                    <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-[#11181C]/90 text-white text-[10px] font-mono tabular-nums tracking-tight border border-white/25">
                      {cropAspectRatio} crop frame
                    </span>
                  </div>
                </div>
              )}
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-4 text-[11px] text-[#68737D]">
              <span className="truncate">
                {artworkMode === 'exact-pdf'
                  ? `Exact cubic Bezier paths${exactPdfPathCount ? ` (${exactPdfPathCount.toLocaleString()} vectors)` : ''} · Click any group to inspect.`
                  : 'Editable <text> vector lockup · Click any group to inspect.'}
              </span>
              <span
                key={`${brand.id}-${settings.activePlate}-${settings.wireframe}-${settings.monochromeInk ?? 'full'}`}
                className="strata-label-enter font-mono tabular-nums whitespace-nowrap shrink-0"
              >
                {settings.activePlate !== 'all'
                  ? `${activePlateMeta?.label ?? settings.activePlate} (${activePlateMeta?.swatch ?? ''})`
                  : settings.wireframe
                    ? 'Wireframe stroke-only'
                    : settings.monochromeInk
                      ? `Monochrome ${settings.monochromeInk}`
                      : settings.checkerboard
                        ? 'Transparent exterior'
                        : `Backdrop ${settings.canvasBg}`}
              </span>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
