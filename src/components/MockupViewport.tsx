import { useMemo, useRef, useState } from 'react';
import { BookOpen, Download, Move } from 'lucide-react';
import type { BrandProfile } from '../data/brandProfiles';
import { getMockupProvenanceRecord } from '../data/imageProvenance';
import { ImageProvenanceBadge } from './ImageProvenanceBadge';
import type {
  MockupPrintZoneId,
  MockupSceneId,
  TshirtShadeId,
} from '../data/mockupScenes';
import {
  findUkOohSpecBySceneId,
  isUkOohSceneId,
  type UkOohAudienceMode,
  type UkOohSceneId,
} from '../data/ukOohGuide';
import {
  DEFAULT_MOCKUP_WARP,
  buildWarpCssTransform,
  computeFabricContrastFilter,
  type MockupWarpState,
} from '../utils/mockupWarpEngine';
import { findUniversalMockupById } from '../utils/visualSemanticsEngine';
import type { MockupInkMode } from './MockupsPanel';
import {
  applyEditionPreset,
  type SvgLayerItem,
  type SvgTextItem,
} from '../utils/svgLayerEngine';
import { buildCompiledSvg } from '../utils/svgDomBridge';
import { StudioTooltip } from './StudioTooltip';
import { CreativePlugReplica } from './CreativePlugReplica';
import { AktopsBrandShowcase } from './AktopsBrandShowcase';
import { Mockup3DViewport } from './Mockup3DViewport';
import { UkOohGuideMenu } from './UkOohGuideMenu';

interface MockupViewportProps {
  brand: BrandProfile;
  activeScene: MockupSceneId;
  tshirtShade: TshirtShadeId;
  inkMode: MockupInkMode;
  crestScale: number;
  offsetX: number;
  offsetY: number;
  mockupMode?: '2d' | '3d';
  activePrintZone?: MockupPrintZoneId;
  warp?: MockupWarpState;
  baseSvg: string;
  layers: SvgLayerItem[];
  textItems: SvgTextItem[];
  liveCompiledSvg: string;
  artworkModeLabel: string;
  isExporting: boolean;
  onSelectScene: (scene: MockupSceneId) => void;
  onChangeScale: (scale: number) => void;
  onChangeOffsetX: (offsetX: number) => void;
  onChangeOffsetY: (offsetY: number) => void;
  onExportMockupPng: (svgForMockup: string) => void;
  onGenerateLiveUkipoPdf?: () => void;
  ukOohGuideOpen?: boolean;
  ukOohAudienceMode?: UkOohAudienceMode;
  ukOohSafeZones?: boolean;
  onToggleUkOohGuide?: () => void;
  onChangeUkOohAudienceMode?: (mode: UkOohAudienceMode) => void;
  onToggleUkOohSafeZones?: () => void;
  onLaunchUkOohTour?: (mode: UkOohAudienceMode) => void;
}

function resolveSceneForBrand(brand: BrandProfile, sceneId: MockupSceneId) {
  return (
    brand.mockupScenes.find((s) => s.id === sceneId) ??
    findUniversalMockupById(sceneId) ??
    brand.mockupScenes[0]
  );
}

export function resolveMockupCrestSvg(params: {
  brand: BrandProfile;
  sceneId: MockupSceneId;
  tshirtShade: TshirtShadeId;
  inkMode: MockupInkMode;
  baseSvg: string;
  layers: SvgLayerItem[];
  textItems: SvgTextItem[];
  liveCompiledSvg: string;
}): string {
  const { brand, sceneId, tshirtShade, inkMode, baseSvg, layers, textItems, liveCompiledSvg } =
    params;

  if (inkMode === 'live') {
    return liveCompiledSvg;
  }

  const presets = brand.editionPresets;
  const defaultPlate =
    brand.id === 'sharon' || brand.id === 'aktops' || brand.isCustom ? 'ink' : 'green';

  if (inkMode === 'gold') {
    const applied = applyEditionPreset(layers, 'tee-charcoal-gold', presets, defaultPlate);
    return buildCompiledSvg(baseSvg, applied.layers, textItems, applied.settings, null, true);
  }
  if (inkMode === 'cream') {
    const presetTarget = brand.id === 'aktops' ? 'tee-burgundy' : 'tee-forest';
    const applied = applyEditionPreset(layers, presetTarget, presets, defaultPlate);
    return buildCompiledSvg(baseSvg, applied.layers, textItems, applied.settings, null, true);
  }
  if (inkMode === 'ukipo') {
    const applied = applyEditionPreset(layers, 'ukipo-bw', presets, defaultPlate);
    return buildCompiledSvg(baseSvg, applied.layers, textItems, applied.settings, null, true);
  }

  const scene = resolveSceneForBrand(brand, sceneId);

  if (scene.isDarkSurface) {
    // On obsidian techwear / dark studio gear:
    // - AKTOps uses tee-forest (clean crisp White A + #19E660 K + PCB bus, no 404 shadow)
    // - Light-ground brands (Nostalgia, Sharon, custom) auto-reverse to crisp cream/ivory ink
    const applied = applyEditionPreset(layers, 'tee-forest', presets, defaultPlate);
    const cleanLayers = applied.layers.map((l) =>
      l.plateTag === 'backing' ? { ...l, visible: false } : l
    );
    return buildCompiledSvg(baseSvg, cleanLayers, textItems, applied.settings, null, true);
  }

  if (scene.isApparel) {
    const shade =
      brand.apparelShades.find((s) => s.id === tshirtShade) ?? brand.apparelShades[0];
    const applied = applyEditionPreset(layers, shade.recommendedPreset, presets, defaultPlate);
    const cleanLayers =
      shade.id === 'ecru'
        ? applied.layers.map((l) =>
            l.plateTag === 'backing' ? { ...l, visible: false } : l
          )
        : applied.layers;
    return buildCompiledSvg(baseSvg, cleanLayers, textItems, applied.settings, null, true);
  }

  if (sceneId === 'creative-plug-web') {
    const applied = applyEditionPreset(layers, 'ukipo-bw', presets, defaultPlate);
    const cleanHeaderLayers = applied.layers.map((l) =>
      l.id === 'layer-accent-frame' || l.id === 'layer-divider-rule' || l.plateTag === 'backing'
        ? { ...l, visible: false }
        : l
    );
    return buildCompiledSvg(baseSvg, cleanHeaderLayers, textItems, applied.settings, null, true);
  }

  if (
    isUkOohSceneId(sceneId) ||
    sceneId === 'grocery-bag' ||
    sceneId === 'pantry-box' ||
    sceneId === 'sharon-gallery-wall' ||
    sceneId === 'sharon-tote' ||
    sceneId === 'sharon-lookbook'
  ) {
    const presetToUse =
      brand.id === 'aktops' && scene.blendMode === 'multiply'
        ? 'tee-ecru'
        : scene.defaultPreset;
    const applied = applyEditionPreset(layers, presetToUse, presets, defaultPlate);
    const cleanLayers = applied.layers.map((l) =>
      l.plateTag === 'backing' ? { ...l, visible: false } : l
    );
    return buildCompiledSvg(baseSvg, cleanLayers, textItems, applied.settings, null, true);
  }

  const applied = applyEditionPreset(layers, 'storefront-green', presets, defaultPlate);
  return buildCompiledSvg(baseSvg, applied.layers, textItems, applied.settings, null, true);
}

export async function renderMockupCompositeToPng(params: {
  brand: BrandProfile;
  sceneId: MockupSceneId;
  tshirtShade: TshirtShadeId;
  crestScale: number;
  offsetX?: number;
  offsetY: number;
  svgString: string;
}): Promise<void> {
  const { brand } = params;
  const scene = resolveSceneForBrand(brand, params.sceneId);
  const shade =
    brand.apparelShades.find((s) => s.id === params.tshirtShade) ?? brand.apparelShades[0];

  const loadImage = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to load mockup image.'));
      img.src = src;
    });

  const bgImg = await loadImage(scene.imageSrc);
  const svgBlob = new Blob([params.svgString], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const svgImg = await loadImage(svgUrl);

    const outW = 1600;
    const outH = 1200;
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');

    ctx.drawImage(bgImg, 0, 0, outW, outH);

    if (scene.isApparel && shade.tintOverlay && scene.silhouettePolygon) {
      ctx.save();
      ctx.beginPath();
      scene.silhouettePolygon.forEach(([px, py], idx) => {
        const x = (px / 100) * outW;
        const y = (py / 100) * outH;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.clip();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = shade.tintOpacity;
      ctx.fillStyle = shade.tintOverlay;
      ctx.fillRect(0, 0, outW, outH);
      ctx.restore();
    }

    const svgAspect =
      svgImg.naturalWidth && svgImg.naturalHeight
        ? svgImg.naturalHeight / svgImg.naturalWidth
        : 0.8;

    const stampPlacement = (
      zone: { centerX: number; centerY: number; widthPct: number; rotateDeg?: number },
      dx: number,
      dy: number
    ) => {
      const widthPct = zone.widthPct * params.crestScale;
      const drawW = (widthPct / 100) * outW;
      const drawH = drawW * svgAspect;
      const cx = ((zone.centerX + dx) / 100) * outW;
      const cy = ((zone.centerY + dy) / 100) * outH;

      ctx.save();
      ctx.translate(cx, cy);
      if (zone.rotateDeg) {
        ctx.rotate((zone.rotateDeg * Math.PI) / 180);
      }
      if (scene.blendMode === 'multiply') {
        ctx.globalCompositeOperation = 'multiply';
      }
      ctx.globalAlpha = scene.crestOpacity;
      ctx.drawImage(svgImg, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    };

    // Primary placement + synchronized multi-item extraPlacements (e.g. Women's 3-Piece Set, Desk Kit)
    stampPlacement(scene.placement, params.offsetX ?? 0, params.offsetY);
    if (scene.extraPlacements) {
      for (const extra of scene.extraPlacements) {
        stampPlacement(extra, 0, 0);
      }
    }

    const pngUrl = canvas.toDataURL('image/png');
    const anchor = document.createElement('a');
    anchor.href = pngUrl;
    const suffix = scene.isApparel ? `${scene.id}-${shade.id}` : scene.id;
    anchor.download = `${brand.slug}-mockup-${suffix}.png`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

export function MockupViewport({
  brand,
  activeScene,
  tshirtShade,
  inkMode,
  crestScale,
  offsetX,
  offsetY,
  mockupMode = '2d',
  activePrintZone = 'front',
  warp = DEFAULT_MOCKUP_WARP,
  baseSvg,
  layers,
  textItems,
  liveCompiledSvg,
  artworkModeLabel,
  isExporting,
  onSelectScene,
  onChangeScale,
  onChangeOffsetX,
  onChangeOffsetY,
  onExportMockupPng,
  onGenerateLiveUkipoPdf,
  ukOohGuideOpen = false,
  ukOohAudienceMode = 'teen',
  ukOohSafeZones = false,
  onToggleUkOohGuide,
  onChangeUkOohAudienceMode,
  onToggleUkOohSafeZones,
  onLaunchUkOohTour,
}: MockupViewportProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const dragOriginRef = useRef<{
    pointerX: number;
    pointerY: number;
    startOffsetX: number;
    startOffsetY: number;
  } | null>(null);
  const [isDraggingArtwork, setIsDraggingArtwork] = useState(false);

  const crossBrandScene = !brand.mockupScenes.some((s) => s.id === activeScene)
    ? findUniversalMockupById(activeScene)
    : undefined;
  const scenes = crossBrandScene
    ? [crossBrandScene, ...brand.mockupScenes]
    : brand.mockupScenes;
  const scene = resolveSceneForBrand(brand, activeScene);
  const shade =
    brand.apparelShades.find((s) => s.id === tshirtShade) ?? brand.apparelShades[0];

  const mockupSvg = useMemo(
    () =>
      resolveMockupCrestSvg({
        brand,
        sceneId: activeScene,
        tshirtShade,
        inkMode,
        baseSvg,
        layers,
        textItems,
        liveCompiledSvg,
      }),
    [brand, activeScene, tshirtShade, inkMode, baseSvg, layers, textItems, liveCompiledSvg]
  );

  const activeZoneDef =
    scene.printZones?.find((z) => z.id === activePrintZone) ?? scene.printZones?.[0];
  const effectivePlacement = activeZoneDef?.placement ?? scene.placement;
  const widthPct = effectivePlacement.widthPct * crestScale;
  const leftPct = effectivePlacement.centerX + offsetX;
  const topPct = effectivePlacement.centerY + offsetY;
  const effectiveBlendMode: React.CSSProperties['mixBlendMode'] =
    warp.blendMode !== 'normal'
      ? warp.blendMode
      : !scene.isDarkSurface &&
          (scene.blendMode === 'multiply' ||
            (Boolean(scene.isApparel) &&
              shade.id === 'ecru' &&
              inkMode !== 'cream' &&
              inkMode !== 'gold'))
        ? 'multiply'
        : 'normal';

  const fabricFilter = computeFabricContrastFilter(warp.lightingBlend, scene.isDarkSurface);
  const shadowFilter =
    scene.shadowStyle !== 'none' ? `drop-shadow(${scene.shadowStyle}) ` : '';
  const warpTransform = buildWarpCssTransform(warp, effectivePlacement.rotateDeg ?? 0);

  const clipPathStr = scene.silhouettePolygon
    ? `polygon(${scene.silhouettePolygon.map(([x, y]) => `${x}% ${y}%`).join(', ')})`
    : undefined;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragOriginRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startOffsetX: offsetX,
      startOffsetY: offsetY,
    };
    setIsDraggingArtwork(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const origin = dragOriginRef.current;
    const stage = stageRef.current;
    if (!origin || !stage) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dxPct = ((e.clientX - origin.pointerX) / rect.width) * 100;
    const dyPct = ((e.clientY - origin.pointerY) / rect.height) * 100;
    const nextX = Math.max(-24, Math.min(24, Math.round((origin.startOffsetX + dxPct) * 2) / 2));
    const nextY = Math.max(-24, Math.min(24, Math.round((origin.startOffsetY + dyPct) * 2) / 2));
    onChangeOffsetX(nextX);
    onChangeOffsetY(nextY);
  };

  const handlePointerUp = () => {
    dragOriginRef.current = null;
    setIsDraggingArtwork(false);
  };

  const handleWheelZoom = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.05 : -0.05;
    const nextScale = Math.max(0.55, Math.min(1.5, Math.round((crestScale + delta) * 100) / 100));
    onChangeScale(nextScale);
  };

  const isCustomShowcase = Boolean(scene.isWebReplica || scene.isBrandShowcase);

  return (
    <main
      id="artboard"
      className="flex-1 min-w-0 flex flex-col bg-[#EEF0F2] overflow-hidden"
    >
      {/* Top Mockup Toolbar */}
      <div className="h-12 bg-white border-b border-[#E4E6E8] px-3 lg:px-4 flex items-center justify-between gap-2 shrink-0">
        <div
          role="group"
          aria-label="Quick mockup scene switcher"
          className="min-w-0 flex-1 overflow-x-auto flex items-center"
        >
          <div className="inline-flex items-center p-0.5 bg-[#F2F4F6] rounded-md shrink-0">
            {scenes.map((s) => {
              const active = s.id === activeScene;
              return (
                <StudioTooltip key={s.id} label={s.label} hint={s.subtitle}>
                  <button
                    type="button"
                    onClick={() => onSelectScene(s.id)}
                    aria-pressed={active}
                    className={`min-h-[36px] md:min-h-0 px-2.5 py-1 text-xs font-medium rounded-xs transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-[#11181C] shadow-xs'
                        : 'text-[#5A6570] hover:text-[#11181C]'
                    }`}
                  >
                    {s.shortLabel}
                  </button>
                </StudioTooltip>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isCustomShowcase && onToggleUkOohGuide && (
            <StudioTooltip
              label="UK Billboards & Transit Guide"
              hint="London Tube, Overground, 48-Sheet, Bus & 96-Sheet scenes + Simple/Teen & Advanced ICP specs"
            >
              <button
                type="button"
                data-testid="toggle-uk-ooh-guide"
                aria-pressed={ukOohGuideOpen}
                onClick={onToggleUkOohGuide}
                className={`inline-flex items-center gap-1.5 min-h-[38px] md:min-h-0 px-2.5 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  ukOohGuideOpen || isUkOohSceneId(activeScene)
                    ? 'bg-[#1C381D] text-white border-[#1C381D]'
                    : 'bg-white text-[#11181C] border-[#D8DCE0] hover:bg-[#F7F5F0]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">UK OOH Guide</span>
                <span className="sm:hidden">UK OOH</span>
              </button>
            </StudioTooltip>
          )}
          {!isCustomShowcase && (
            <span className="hidden 2xl:inline-flex items-center gap-1 text-[11px] font-mono text-[#68737D] whitespace-nowrap">
              <Move className="w-3 h-3" aria-hidden="true" />
              Drag to position · Scroll to zoom
            </span>
          )}
          {!isCustomShowcase && (
            <StudioTooltip
              label="Export 1600×1200 mockup PNG"
              hint="Saves this live product preview as a ready-to-share image"
            >
              <button
                type="button"
                disabled={isExporting}
                onClick={() => onExportMockupPng(mockupSvg)}
                style={{ backgroundColor: brand.accentSoftBg, color: brand.accentHex }}
                className="inline-flex items-center gap-1.5 min-h-[38px] md:min-h-0 px-2.5 py-1.5 text-xs font-semibold hover:opacity-90 rounded-md transition-opacity whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Save PNG</span>
                <span className="sm:hidden">PNG</span>
              </button>
            </StudioTooltip>
          )}
        </div>
      </div>

      {/* 3D Interactive Rotatable Mockup OR Live Website Replica OR AKTOps Showcase OR 2D HD Studio Composite */}
      {mockupMode === '3d' ? (
        <div className="flex-1 p-3 sm:p-4 lg:p-6 min-h-[420px] pb-20 md:pb-6">
          <Mockup3DViewport
            compiledSvg={mockupSvg}
            brandName={brand.name}
            accentHex={brand.accentHex}
            initialModel={
              scene.id.includes('desk')
                ? 'tumbler'
                : scene.id.includes('tote') || scene.id.includes('bag') || scene.id.includes('duffel')
                  ? 'tote'
                  : 'hoodie'
            }
            initialShade={scene.isDarkSurface ? '#1B1F24' : shade.hex}
          />
        </div>
      ) : scene.isWebReplica ? (
        <CreativePlugReplica
          logoSvg={mockupSvg}
          artworkModeLabel={artworkModeLabel}
        />
      ) : scene.isBrandShowcase ? (
        <AktopsBrandShowcase
          logoSvg={liveCompiledSvg}
          onSelectHdMockup={onSelectScene}
          onGenerateLiveUkipoPdf={() => onGenerateLiveUkipoPdf?.()}
        />
      ) : (
        <div className="flex-1 min-h-0 flex flex-col xl:flex-row overflow-y-auto xl:overflow-hidden">
          <div className="shrink-0 xl:shrink xl:flex-1 min-w-0 xl:overflow-auto p-3 sm:p-4 lg:p-6 pb-4 xl:pb-8 flex flex-col items-center justify-center">
            <div className="w-full max-w-[820px]">
              <div
                ref={stageRef}
                data-testid="mockup-stage"
                onWheel={handleWheelZoom}
                className={`relative w-full aspect-[4/3] rounded-md overflow-hidden border border-[#D8DCE0] select-none ${
                  scene.isDarkSurface ? 'bg-[#0E1015]' : 'bg-[#E6E2DC]'
                }`}
              >
                <img
                  src={scene.imageSrc}
                  alt={scene.label}
                  style={{ filter: activeZoneDef?.framingFilter }}
                  className="w-full h-full object-cover select-none pointer-events-none transition-[filter] duration-200"
                />
                <div className="pointer-events-none absolute top-3 right-3 z-20">
                  <ImageProvenanceBadge
                    kind={getMockupProvenanceRecord(activeScene).origin === 'generated-image'
                      ? 'generated-mockup'
                      : 'mockup'}
                  />
                </div>

                {/* Garment Print Zone Badge */}
                {activeZoneDef && (
                  <div
                    data-testid="active-print-zone-badge"
                    className="pointer-events-none absolute top-3 left-3 rounded border border-white/25 bg-[#11181C]/80 px-2 py-0.5 text-[10px] font-mono font-semibold tracking-wider text-white"
                  >
                    {activeZoneDef.viewBadge}
                  </div>
                )}

                {/* UK OOH Visible Aperture & Safe Zone Overlay (No Gradients) */}
                {ukOohSafeZones && scene.frameBounds && (() => {
                  const ukSpec = findUkOohSpecBySceneId(scene.id);
                  const fb = scene.frameBounds;
                  const insetX = (fb.widthPct * fb.safeInsetPct) / 100;
                  const insetY = (fb.heightPct * fb.safeInsetPct) / 100;
                  return (
                    <>
                      <div
                        data-testid="uk-ooh-aperture-overlay"
                        aria-hidden="true"
                        className="pointer-events-none absolute border-2 border-[#C4422C]"
                        style={{
                          left: `${fb.leftPct}%`,
                          top: `${fb.topPct}%`,
                          width: `${fb.widthPct}%`,
                          height: `${fb.heightPct}%`,
                        }}
                      />
                      <div
                        data-testid="uk-ooh-safezone-overlay"
                        aria-hidden="true"
                        className="pointer-events-none absolute border-2 border-dashed border-[#1C381D]"
                        style={{
                          left: `${fb.leftPct + insetX}%`,
                          top: `${fb.topPct + insetY}%`,
                          width: `${fb.widthPct - insetX * 2}%`,
                          height: `${fb.heightPct - insetY * 2}%`,
                        }}
                      />
                      {ukSpec && (
                        <div
                          data-testid="uk-ooh-safezone-legend"
                          className="pointer-events-none absolute top-3 left-3 rounded border border-[#D8DCE0] bg-white px-2.5 py-1 text-[10px] font-mono text-[#11181C]"
                        >
                          {ukOohAudienceMode === 'teen'
                            ? `Red = Metal frame edge · Green dashed = Keep logo inside (${ukSpec.ukCode})`
                            : `TRIM ${ukSpec.physicalMm.width}×${ukSpec.physicalMm.height}mm · VISIBLE ${ukSpec.visibleMm.width}×${ukSpec.visibleMm.height}mm · SAFE ${ukSpec.safeZoneMm}mm`}
                        </div>
                      )}
                    </>
                  );
                })()}

                {/* Clipped Cotton Fabric Dye Layer for Dark Garment Variants */}
                {scene.isApparel && shade.tintOverlay && clipPathStr && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none transition-colors duration-200"
                    style={{
                      backgroundColor: shade.tintOverlay,
                      opacity: shade.tintOpacity,
                      mixBlendMode: shade.tintBlendMode,
                      clipPath: clipPathStr,
                    }}
                  />
                )}

                {/* Direct Interactive Draggable & Wheel-Zoomable Primary Vector Crest Overlay */}
                <div
                  data-testid="mockup-crest-overlay"
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  title="Drag to reposition artwork or scroll mouse wheel to scale"
                  className={`strata-svg-stage absolute touch-none ${
                    isDraggingArtwork
                      ? 'cursor-grabbing ring-1 ring-dashed ring-[#19E660]/80 rounded'
                      : 'cursor-grab hover:ring-1 hover:ring-dashed hover:ring-[#19E660]/50 rounded transition-[box-shadow] duration-150'
                  }`}
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    width: `${widthPct}%`,
                    transform: warpTransform,
                    mixBlendMode: effectiveBlendMode,
                    opacity: scene.crestOpacity,
                    filter: `${shadowFilter}${fabricFilter}`,
                  }}
                  dangerouslySetInnerHTML={{ __html: mockupSvg }}
                />

                {/* Synchronized Extra Placements (only on front/default zone) */}
                {(!activeZoneDef || activeZoneDef.id === 'front') &&
                  scene.extraPlacements?.map((zone, idx) => (
                    <div
                      key={`${scene.id}-extra-${idx}`}
                      data-testid={`mockup-extra-overlay-${idx}`}
                      className="strata-svg-stage absolute pointer-events-none"
                      style={{
                        left: `${zone.centerX}%`,
                        top: `${zone.centerY}%`,
                        width: `${zone.widthPct * crestScale}%`,
                        transform: buildWarpCssTransform(warp, zone.rotateDeg ?? 0),
                        mixBlendMode: effectiveBlendMode,
                        opacity: scene.crestOpacity,
                        filter: `${shadowFilter}${fabricFilter}`,
                      }}
                      dangerouslySetInnerHTML={{ __html: mockupSvg }}
                    />
                  ))}
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-4 text-[11px] text-[#5A6570]">
                <span className="truncate">
                  <strong className="font-semibold text-[#11181C]">{scene.label}</strong>
                  {activeZoneDef ? ` · ${activeZoneDef.label}` : ''}
                  {scene.isApparel ? ` · ${shade.label} (${shade.hex})` : ` · ${scene.subtitle}`}
                  {scene.extraPlacements && scene.extraPlacements.length > 0
                    ? ` · ${scene.extraPlacements.length + 1} synchronized live zones`
                    : ''}
                </span>
                <span className="font-mono tabular-nums text-[#68737D] whitespace-nowrap shrink-0">
                  X {offsetX >= 0 ? `+${offsetX}%` : `${offsetX}%`} · Y {offsetY >= 0 ? `+${offsetY}%` : `${offsetY}%`} · {Math.round(crestScale * 100)}%
                </span>
              </div>
            </div>
          </div>

          {/* Right-hand (Desktop) / Below-Stage (Mobile) Interactive UK OOH & Transit Descriptive Menu */}
          {(ukOohGuideOpen || isUkOohSceneId(activeScene)) &&
            onChangeUkOohAudienceMode &&
            onToggleUkOohSafeZones &&
            onLaunchUkOohTour && (
              <UkOohGuideMenu
                brand={brand}
                activeScene={activeScene}
                audienceMode={ukOohAudienceMode}
                showSafeZones={ukOohSafeZones}
                isPureVector={true}
                pathCount={
                  layers.reduce((sum, l) => sum + Math.max(1, l.pathCount), 0) ||
                  brand.exactVectorPathCount ||
                  24
                }
                layerCount={layers.length}
                onChangeAudienceMode={onChangeUkOohAudienceMode}
                onSelectUkScene={(ukId: UkOohSceneId) => onSelectScene(ukId)}
                onToggleSafeZones={onToggleUkOohSafeZones}
                onLaunchUkOohTour={onLaunchUkOohTour}
              />
            )}
        </div>
      )}
    </main>
  );
}
