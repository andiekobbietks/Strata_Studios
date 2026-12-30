import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  ShieldAlert,
  SplitSquareHorizontal,
  X,
} from 'lucide-react';
import type { MockupSceneDef } from '../data/mockupScenes';
import { findUkOohSpecBySceneId } from '../data/ukOohGuide';

interface InspectFocusPreset {
  id: string;
  label: string;
  zoom: number;
  /** Target point in % of the 4:3 mockup stage to center inside the viewport */
  focusX: number;
  focusY: number;
}

interface MockupFullscreenInspectorProps {
  open: boolean;
  onClose: () => void;
  scene: MockupSceneDef;
  brandName: string;
  artworkLabel?: string | null;
  mockupSvg: string;
  crestWidthPct: number;
  crestLeftPct: number;
  crestTopPct: number;
  warpTransform: string;
  effectiveBlendMode: React.CSSProperties['mixBlendMode'];
  shadowFilter: string;
  fabricFilter: string;
  clipPathStr?: string;
  tintOverlay?: string | null;
  tintOpacity?: number;
  tintBlendMode?: React.CSSProperties['mixBlendMode'];
  customSignImageUrl?: string | null;
  customSignOverlaySvgUrl?: string | null;
  customSignFit?: 'cover' | 'contain' | 'safe';
  showSafeZones: boolean;
  onToggleSafeZones?: () => void;
  onChangeCustomSignFit?: (fit: 'cover' | 'contain' | 'safe') => void;
  onOpenTraceLab?: () => void;
  ukOohAudienceMode?: 'teen' | 'pro';
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;

export function MockupFullscreenInspector({
  open,
  onClose,
  scene,
  brandName,
  artworkLabel,
  mockupSvg,
  crestWidthPct,
  crestLeftPct,
  crestTopPct,
  warpTransform,
  effectiveBlendMode,
  shadowFilter,
  fabricFilter,
  clipPathStr,
  tintOverlay,
  tintOpacity = 0,
  tintBlendMode = 'multiply',
  customSignImageUrl = null,
  customSignOverlaySvgUrl = null,
  customSignFit = 'contain',
  showSafeZones,
  onToggleSafeZones,
  onChangeCustomSignFit,
  onOpenTraceLab,
  ukOohAudienceMode = 'teen',
}: MockupFullscreenInspectorProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [activePresetId, setActivePresetId] = useState<string>('full');
  const panOriginRef = useRef<{
    px: number;
    py: number;
    startX: number;
    startY: number;
  } | null>(null);
  const stageContainerRef = useRef<HTMLDivElement>(null);

  const clampZoom = (z: number) =>
    Math.round(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z)) * 100) / 100;

  const clampPan = useCallback((x: number, y: number, z: number) => {
    const el = stageContainerRef.current;
    if (!el || z <= 1) return { x: 0, y: 0 };
    const maxX = (el.clientWidth * (z - 1)) / 2;
    const maxY = (el.clientHeight * (z - 1)) / 2;
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  }, []);

  const applyFocusPreset = useCallback(
    (preset: InspectFocusPreset) => {
      const el = stageContainerRef.current;
      const nextZoom = clampZoom(preset.zoom);
      setZoom(nextZoom);
      setActivePresetId(preset.id);
      if (!el || nextZoom <= 1) {
        setPan({ x: 0, y: 0 });
        return;
      }
      // Compute pixel shift so (focusX%, focusY%) lands at container center
      const offsetX = ((50 - preset.focusX) / 100) * el.clientWidth * nextZoom;
      const offsetY = ((50 - preset.focusY) / 100) * el.clientHeight * nextZoom;
      setPan(clampPan(offsetX, offsetY, nextZoom));
    },
    [clampPan]
  );

  const presets: InspectFocusPreset[] = scene.isBoardSignage
    ? [
        { id: 'full', label: 'Full Stand', zoom: 1, focusX: 50, focusY: 50 },
        { id: 'board', label: 'A1 Board', zoom: 2, focusX: 50, focusY: 40.5 },
        { id: 'top-edge', label: 'Top Trim', zoom: 3, focusX: 50, focusY: 22 },
        { id: 'right-edge', label: 'Right Margin', zoom: 3, focusX: 58, focusY: 40 },
        { id: 'stand-legs', label: 'Easel Stand', zoom: 2.2, focusX: 50, focusY: 74 },
      ]
    : [
        { id: 'full', label: 'Full View', zoom: 1, focusX: 50, focusY: 50 },
        {
          id: 'artwork',
          label: 'Artwork Area',
          zoom: 2,
          focusX: scene.placement.centerX,
          focusY: scene.placement.centerY,
        },
        {
          id: 'detail',
          label: '3× Close-up',
          zoom: 3,
          focusX: scene.placement.centerX,
          focusY: scene.placement.centerY,
        },
      ];

  useEffect(() => {
    if (!open) return;
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setActivePresetId('full');
  }, [open, scene.id]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setZoom((z) => {
          const next = clampZoom(z + 0.35);
          setPan((p) => clampPan(p.x, p.y, next));
          setActivePresetId('custom');
          return next;
        });
      } else if (e.key === '-') {
        e.preventDefault();
        setZoom((z) => {
          const next = clampZoom(z - 0.35);
          setPan((p) => clampPan(p.x, p.y, next));
          setActivePresetId(next === 1 ? 'full' : 'custom');
          return next;
        });
      } else if (e.key === '0') {
        e.preventDefault();
        setZoom(1);
        setPan({ x: 0, y: 0 });
        setActivePresetId('full');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, clampPan]);

  if (!open) return null;

  const ukSpec = findUkOohSpecBySceneId(scene.id);
  const fb = scene.frameBounds;
  const insetX = fb ? (fb.widthPct * fb.safeInsetPct) / 100 : 0;
  const insetY = fb ? (fb.heightPct * fb.safeInsetPct) / 100 : 0;

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    setZoom((prev) => {
      const next = clampZoom(prev + delta);
      setPan((p) => clampPan(p.x, p.y, next));
      setActivePresetId(next === 1 ? 'full' : 'custom');
      return next;
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    panOriginRef.current = {
      px: e.clientX,
      py: e.clientY,
      startX: pan.x,
      startY: pan.y,
    };
    setIsPanning(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const origin = panOriginRef.current;
    if (!origin) return;
    const next = clampPan(
      origin.startX + (e.clientX - origin.px),
      origin.startY + (e.clientY - origin.py),
      zoom
    );
    setPan(next);
  };

  const handlePointerUp = () => {
    panOriginRef.current = null;
    setIsPanning(false);
  };

  const handleDoubleClick = () => {
    if (zoom > 1.2) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setActivePresetId('full');
    } else {
      const target = presets[1] ?? {
        id: 'custom',
        label: '2×',
        zoom: 2,
        focusX: scene.placement.centerX,
        focusY: scene.placement.centerY,
      };
      applyFocusPreset(target);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Fullscreen mockup inspector: ${scene.label}`}
      data-testid="mockup-fullscreen-modal"
      className="fixed inset-0 z-50 flex flex-col bg-[#0D1114] text-white"
    >
      {/* Top Inspection Bar */}
      <header className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-[#252D35] bg-[#141A20]">
        <div className="min-w-0 flex items-center gap-2.5">
          <Maximize2 className="w-4 h-4 text-[#51EC86] shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-semibold text-white truncate">
              {scene.label}
              {artworkLabel ? ` — ${artworkLabel}` : ` — ${brandName}`}
            </h2>
            <p className="text-[11px] text-[#98A4B0] truncate">
              Scroll to zoom (100%–400%) · Drag to pan · Double-click to toggle 2× · Esc to close
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Focus Presets */}
          <div
            role="group"
            aria-label="Inspection zoom presets"
            className="hidden md:inline-flex items-center gap-1 p-0.5 rounded-md bg-[#0D1114] border border-[#252D35]"
          >
            {presets.map((p) => {
              const active = activePresetId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  data-testid={`fs-preset-${p.id}`}
                  onClick={() => applyFocusPreset(p)}
                  aria-pressed={active}
                  className={`px-2 py-1 text-[11px] font-medium rounded-xs transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#1C381D] text-white ring-1 ring-[#51EC86]/70'
                      : 'text-[#C6D0D9] hover:bg-[#1E262E] hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {/* Safe Zone Toggle */}
          {fb && onToggleSafeZones && (
            <button
              type="button"
              data-testid="fs-toggle-safe-zones"
              onClick={onToggleSafeZones}
              aria-pressed={showSafeZones}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap ${
                showSafeZones
                  ? 'bg-[#1C381D] border-[#51EC86] text-white'
                  : 'bg-[#0D1114] border-[#313B45] text-[#D7DFE7] hover:border-white'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
              Safe Box
            </button>
          )}

          {/* Fill / Fit / Safe for Board Signage Photo Overlay */}
          {scene.isBoardSignage && customSignImageUrl && onChangeCustomSignFit && (
            <div className="inline-flex items-center rounded-md border border-[#313B45] bg-[#0D1114] overflow-hidden">
              {(
                [
                  { id: 'cover', label: 'Fill' },
                  { id: 'contain', label: 'Fit' },
                  { id: 'safe', label: 'Safe' },
                ] as const
              ).map((fit) => (
                <button
                  key={fit.id}
                  type="button"
                  data-testid={`fs-fit-${fit.id}`}
                  onClick={() => onChangeCustomSignFit(fit.id)}
                  aria-pressed={customSignFit === fit.id}
                  className={`px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    customSignFit === fit.id
                      ? 'bg-white text-[#11181C]'
                      : 'text-[#C6D0D9] hover:text-white'
                  }`}
                >
                  {fit.label}
                </button>
              ))}
            </div>
          )}

          {/* Launch Before / After Trace Lab */}
          {scene.isBoardSignage && customSignImageUrl && onOpenTraceLab && (
            <button
              type="button"
              data-testid="fs-open-trace-lab-btn"
              onClick={() => {
                onClose();
                onOpenTraceLab();
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold rounded-md bg-[#51EC86] text-[#0D1114] hover:bg-[#3FD974] transition-colors whitespace-nowrap"
            >
              <SplitSquareHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              Trace Lab
            </button>
          )}

          {/* Zoom Controls */}
          <div className="inline-flex items-center rounded-md border border-[#313B45] bg-[#0D1114] overflow-hidden">
            <button
              type="button"
              data-testid="fs-zoom-out"
              aria-label="Zoom out"
              onClick={() => {
                const next = clampZoom(zoom - 0.5);
                setZoom(next);
                setPan((p) => clampPan(p.x, p.y, next));
                setActivePresetId(next === 1 ? 'full' : 'custom');
              }}
              disabled={zoom <= MIN_ZOOM}
              className="px-2 py-1.5 text-[#D7DFE7] hover:bg-[#1E262E] disabled:opacity-40 transition-colors"
            >
              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <span
              data-testid="fs-zoom-level"
              className="px-2.5 text-[11px] font-mono tabular-nums text-white border-x border-[#252D35] min-w-[52px] text-center"
            >
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              data-testid="fs-zoom-in"
              aria-label="Zoom in"
              onClick={() => {
                const next = clampZoom(zoom + 0.5);
                setZoom(next);
                setPan((p) => clampPan(p.x, p.y, next));
                setActivePresetId('custom');
              }}
              disabled={zoom >= MAX_ZOOM}
              className="px-2 py-1.5 text-[#D7DFE7] hover:bg-[#1E262E] disabled:opacity-40 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            data-testid="fs-zoom-reset"
            aria-label="Reset zoom to fit"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
              setActivePresetId('full');
            }}
            className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded-md border border-[#313B45] bg-[#0D1114] text-[#D7DFE7] hover:border-white transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            data-testid="fs-close-btn"
            aria-label="Close fullscreen inspector"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-md bg-white text-[#11181C] hover:bg-[#E4E6E8] transition-colors"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            Close
          </button>
        </div>
      </header>

      {/* Main Zoomable & Pannable Mockup Stage */}
      <div
        onWheel={handleWheel}
        onDoubleClick={handleDoubleClick}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`flex-1 min-h-0 flex items-center justify-center overflow-hidden p-4 select-none ${
          zoom > 1 ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
        }`}
      >
        <div
          ref={stageContainerRef}
          data-testid="fs-mockup-stage"
          className="relative shrink-0 rounded overflow-hidden border border-[#2C353E] shadow-2xl"
          style={{
            width: 'min(100%, 1160px, calc((100vh - 132px) * 4 / 3))',
            aspectRatio: '4 / 3',
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'center center',
            transition: isPanning ? 'none' : 'transform 180ms ease-out',
          }}
        >
          <img
            src={scene.imageSrc}
            alt={scene.label}
            draggable={false}
            className="w-full h-full object-cover pointer-events-none select-none"
          />

          {/* Apparel Tint Layer */}
          {scene.isApparel && tintOverlay && clipPathStr && (
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundColor: tintOverlay,
                opacity: tintOpacity,
                mixBlendMode: tintBlendMode,
                clipPath: clipPathStr,
              }}
            />
          )}

          {/* Custom Sign Photo Overlay OR Vector Crest Overlay */}
          {scene.isBoardSignage && customSignImageUrl && fb ? (
            <div
              className="pointer-events-none absolute overflow-hidden bg-[#EAE6DB] flex items-center justify-center"
              style={{
                left: `${fb.leftPct}%`,
                top: `${fb.topPct}%`,
                width: `${fb.widthPct}%`,
                height: `${fb.heightPct}%`,
              }}
            >
              <div
                className="relative flex items-center justify-center"
                style={
                  customSignFit === 'safe'
                    ? {
                        width: `${100 - fb.safeInsetPct * 2}%`,
                        height: `${100 - fb.safeInsetPct * 2}%`,
                      }
                    : { width: '100%', height: '100%' }
                }
              >
                <img
                  src={customSignImageUrl}
                  alt="Fullscreen welcome sign artwork"
                  draggable={false}
                  className={customSignFit === 'cover' ? 'w-full h-full object-cover' : 'w-full h-full object-contain'}
                />
                {customSignOverlaySvgUrl && (
                  <img
                    src={customSignOverlaySvgUrl}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className={`pointer-events-none absolute inset-0 w-full h-full ${
                      customSignFit === 'cover' ? 'object-cover' : 'object-contain'
                    }`}
                  />
                )}
              </div>
            </div>
          ) : (
            <div
              className="strata-svg-stage absolute pointer-events-none"
              style={{
                left: `${crestLeftPct}%`,
                top: `${crestTopPct}%`,
                width: `${crestWidthPct}%`,
                transform: warpTransform,
                mixBlendMode: effectiveBlendMode,
                opacity: scene.crestOpacity,
                filter: `${shadowFilter}${fabricFilter}`,
              }}
              dangerouslySetInnerHTML={{ __html: mockupSvg }}
            />
          )}

          {/* Trim & Safe Zone Overlay */}
          {showSafeZones && fb && (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute z-10 border-2 border-[#C4422C]"
                style={{
                  left: `${fb.leftPct}%`,
                  top: `${fb.topPct}%`,
                  width: `${fb.widthPct}%`,
                  height: `${fb.heightPct}%`,
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute z-10 border-2 border-dashed border-[#1C381D]"
                style={{
                  left: `${fb.leftPct + insetX}%`,
                  top: `${fb.topPct + insetY}%`,
                  width: `${fb.widthPct - insetX * 2}%`,
                  height: `${fb.heightPct - insetY * 2}%`,
                }}
              />
            </>
          )}
        </div>
      </div>

      {/* Bottom Mobile Presets & Legend Footer */}
      <footer className="shrink-0 px-4 py-2 border-t border-[#252D35] bg-[#141A20] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#98A4B0]">
        <div className="flex flex-wrap items-center gap-1.5 md:hidden">
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyFocusPreset(p)}
              className={`px-2 py-1 text-[10px] font-medium rounded border ${
                activePresetId === p.id
                  ? 'bg-[#1C381D] border-[#51EC86] text-white'
                  : 'bg-[#0D1114] border-[#313B45] text-[#C6D0D9]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <span className="truncate">
          {showSafeZones && fb
            ? ukSpec
              ? ukOohAudienceMode === 'teen'
                ? `Red = Metal frame edge · Green dashed = Keep logo inside (${ukSpec.ukCode})`
                : `TRIM ${ukSpec.physicalMm.width}×${ukSpec.physicalMm.height}mm · SAFE ${ukSpec.safeZoneMm}mm`
              : scene.isBoardSignage
                ? 'Red = A1 board trim edge · Green dashed = Keep text & ovals inside (~25 mm safe margin)'
                : 'Red = Print trim · Green dashed = Safe margin'
            : scene.subtitle}
        </span>
        <span className="font-mono tabular-nums text-[#C6D0D9]">
          Zoom {Math.round(zoom * 100)}%
        </span>
      </footer>
    </div>
  );
}
