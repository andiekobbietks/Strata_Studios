import {
  Backpack,
  BookOpen,
  Box,
  Briefcase,
  Bus,
  Cpu,
  Download,
  Frame,
  Globe,
  HardHat,
  Image,
  Landmark,
  Layers,
  MapPin,
  Package,
  RotateCcw,
  Shirt,
  ShoppingBag,
  Sparkles,
  Store,
  TrainFront,
} from 'lucide-react';
import type { BrandProfile } from '../data/brandProfiles';
import type {
  MockupPrintZoneId,
  MockupSceneId,
  TshirtShadeId,
} from '../data/mockupScenes';
import { UK_OOH_FORMAT_SPECS } from '../data/ukOohGuide';
import {
  DEFAULT_MOCKUP_WARP,
  type FabricBlendMode,
  type MockupWarpState,
} from '../utils/mockupWarpEngine';
import { findUniversalMockupById } from '../utils/visualSemanticsEngine';
import { StudioTooltip } from './StudioTooltip';
import { ImageProvenanceBadge } from './ImageProvenanceBadge';
import { getMockupProvenanceRecord } from '../data/imageProvenance';

export type MockupInkMode = 'auto' | 'live' | 'gold' | 'cream' | 'ukipo';

interface MockupsPanelProps {
  brand: BrandProfile;
  activeScene: MockupSceneId;
  tshirtShade: TshirtShadeId;
  inkMode: MockupInkMode;
  crestScale: number;
  offsetX: number;
  offsetY: number;
  isExporting: boolean;
  mockupMode?: '2d' | '3d';
  activePrintZone?: MockupPrintZoneId;
  warp?: MockupWarpState;
  isExportingLookbook?: boolean;
  onChangeMockupMode?: (mode: '2d' | '3d') => void;
  onSelectPrintZone?: (zone: MockupPrintZoneId) => void;
  onChangeWarp?: (patch: Partial<MockupWarpState>) => void;
  onResetWarp?: () => void;
  onExportLookbookPdf?: () => void;
  onSelectScene: (scene: MockupSceneId) => void;
  onSelectTshirtShade: (shade: TshirtShadeId) => void;
  onSelectInkMode: (mode: MockupInkMode) => void;
  onChangeScale: (scale: number) => void;
  onChangeOffsetX: (offset: number) => void;
  onChangeOffsetY: (offset: number) => void;
  onResetPlacement: () => void;
  onExportMockupPng: () => void;
  onGenerateLiveUkipoPdf: () => void;
  onOpenTemplateHub?: () => void;
}

const SCENE_ICONS: Record<MockupSceneId, typeof Shirt> = {
  tshirt: Shirt,
  storefront: Store,
  'grocery-bag': ShoppingBag,
  'pantry-box': Package,
  'creative-plug-web': Globe,
  'sharon-gallery-wall': Frame,
  'sharon-tote': ShoppingBag,
  'sharon-lookbook': BookOpen,
  'sharon-crewneck': Shirt,
  'aktops-collection-hub': Layers,
  'aktops-mens-hoodie': Shirt,
  'aktops-womens-techwear': Sparkles,
  'aktops-duffel-bag': Briefcase,
  'aktops-backpack': Backpack,
  'aktops-headwear': HardHat,
  'aktops-desk-kit': Cpu,
  'uk-tube-16sheet': TrainFront,
  'uk-overground-6sheet': TrainFront,
  'uk-roadside-48sheet': Landmark,
  'uk-bus-shelter-6sheet': MapPin,
  'uk-london-bus-tside': Bus,
  'uk-landmark-96sheet': Landmark,
};

export function MockupsPanel({
  brand,
  activeScene,
  tshirtShade,
  inkMode,
  crestScale,
  offsetX,
  offsetY,
  isExporting,
  mockupMode = '2d',
  activePrintZone = 'front',
  warp = DEFAULT_MOCKUP_WARP,
  isExportingLookbook = false,
  onChangeMockupMode,
  onSelectPrintZone,
  onChangeWarp,
  onResetWarp,
  onExportLookbookPdf,
  onSelectScene,
  onSelectTshirtShade,
  onSelectInkMode,
  onChangeScale,
  onChangeOffsetX,
  onChangeOffsetY,
  onResetPlacement,
  onExportMockupPng,
  onGenerateLiveUkipoPdf,
  onOpenTemplateHub,
}: MockupsPanelProps) {
  const crossBrandScene =
    !brand.mockupScenes.some((s) => s.id === activeScene)
      ? findUniversalMockupById(activeScene)
      : undefined;
  const scenes = crossBrandScene
    ? [crossBrandScene, ...brand.mockupScenes]
    : brand.mockupScenes;
  const currentSceneObj = scenes.find((s) => s.id === activeScene) ?? scenes[0];
  const shades = brand.apparelShades;
  const activeShadeObj =
    shades.find((s) => s.id === tshirtShade) ?? shades[0];

  const inkModes: Array<{ id: MockupInkMode; label: string; hint: string }> =
    brand.id === 'aktops'
      ? [
          { id: 'auto', label: 'Obsidian Auto', hint: 'Clean 2-plate White + #19E660 Logo Green on dark techwear' },
          { id: 'live', label: 'Live Layers', hint: 'Uses your exact current layer edits & 404 split colours' },
          { id: 'gold', label: 'Firing #39FF14', hint: 'Space Blue rare firing neon single-screen charge' },
          { id: 'cream', label: 'Pale #51EC86', hint: 'Pale Charge #51EC86 soft fluorescent on Trust Marine' },
          { id: 'ukipo', label: 'UKIPO Black', hint: '#0B0B0B solid monochrome filing stamp' },
        ]
      : brand.id === 'strata'
        ? [
            { id: 'auto', label: 'Press Auto', hint: 'Matches official 9-sheet archival cotton & carbon spec' },
            { id: 'live', label: 'Live Layers', hint: 'Uses your exact current layer edits & custom colours' },
            { id: 'gold', label: 'Arch. Brass', hint: '#B38B4D hot-foil architectural brass stamping' },
            { id: 'cream', label: 'Arch. Cotton', hint: '#F7F5F0 reversed cotton ink on darkroom walls' },
            { id: 'ukipo', label: 'UKIPO Black', hint: '#0B0B0B solid monochrome filing stamp' },
          ]
      : brand.id === 'sharon'
        ? [
            { id: 'auto', label: 'Scene Auto', hint: 'Matches editorial print spec for this surface' },
            { id: 'live', label: 'Live Layers', hint: 'Uses your exact current layer edits & custom colours' },
            { id: 'gold', label: 'Champagne Foil', hint: '#D6B46C luxury hot-foil metallic ink' },
            { id: 'cream', label: 'Gallery Ivory', hint: '#FAF7F2 light plastisol ink for dark garments' },
            { id: 'ukipo', label: 'UKIPO Black', hint: '#0B0B0B solid monochrome filing stamp' },
          ]
        : [
            { id: 'auto', label: 'Scene Auto', hint: 'Matches official PDF print edition for this product' },
            { id: 'live', label: 'Live Layers', hint: 'Uses your exact current layer edits & custom colours' },
            { id: 'gold', label: 'Metallic Gold', hint: '#D4B475 single-screen luxury ochre ink' },
            { id: 'cream', label: 'Warm Cream', hint: '#F4EAD5 single-screen heritage plastisol ink' },
            { id: 'ukipo', label: 'Solid Black', hint: '#0B0B0B monochrome stamp print' },
          ];

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* 2D HD / 3D Spin Switcher */}
      {onChangeMockupMode && (
        <div className="px-4 pt-3 pb-2 border-b border-[#E4E6E8]">
          <div
            role="group"
            aria-label="Mockup rendering mode"
            className="grid grid-cols-2 gap-1 p-0.5 bg-[#F1F4F7] rounded-md"
          >
            <button
              type="button"
              data-testid="mockup-mode-2d"
              onClick={() => onChangeMockupMode('2d')}
              aria-pressed={mockupMode === '2d'}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-semibold rounded transition-colors ${
                mockupMode === '2d'
                  ? 'bg-white text-[#11181C] shadow-xs'
                  : 'text-[#5A6570] hover:text-[#11181C]'
              }`}
            >
              <Image className="w-3.5 h-3.5" aria-hidden="true" />
              2D HD Photos
            </button>
            <button
              type="button"
              data-testid="mockup-mode-3d"
              onClick={() => onChangeMockupMode('3d')}
              aria-pressed={mockupMode === '3d'}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-semibold rounded transition-colors ${
                mockupMode === '3d'
                  ? 'bg-[#11181C] text-white shadow-xs'
                  : 'text-[#5A6570] hover:text-[#11181C]'
              }`}
            >
              <Box className="w-3.5 h-3.5" aria-hidden="true" />
              3D Spin
            </button>
          </div>
        </div>
      )}

      {/* Scene Picker */}
      <div className="p-4 border-b border-[#E4E6E8]">
        <div className="flex items-baseline justify-between mb-2.5">
          <h2 className="text-xs font-semibold text-[#11181C]">
            {brand.id === 'aktops'
              ? 'AKTOps Male & Female HD'
              : brand.id === 'strata'
                ? 'Strata Identity Proofs'
                : brand.id === 'sharon'
                  ? 'Brand Mockups & Site'
                  : 'Product Mockups'}
          </h2>
          <span className="text-[11px] font-mono tabular-nums text-[#68737D]">
            {scenes.length} scenes
          </span>
        </div>

        <p className="mb-2 text-[10px] leading-relaxed text-[#5A6570]">
          Provenance is evidence-based: mock-up labels describe the asset&apos;s role, not its capture method. No scene in this picker is currently verified camera photography.
        </p>
        <div className="space-y-1.5 max-h-[240px] overflow-y-auto pr-0.5" role="listbox" aria-label="Mockup scenes">
          {scenes.map((scene) => {
            const Icon = SCENE_ICONS[scene.id] ?? Shirt;
            const active = activeScene === scene.id;
            return (
              <StudioTooltip
                key={scene.id}
                label={scene.label}
                hint={scene.subtitle}
                side="right"
              >
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => onSelectScene(scene.id)}
                  style={
                    active
                      ? {
                          borderColor: brand.accentHex,
                          backgroundColor: brand.accentSoftBg,
                          color: brand.accentHex,
                        }
                      : undefined
                  }
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md border text-left transition-colors ${
                    active
                      ? ''
                      : 'border-[#E4E6E8] bg-white text-[#11181C] hover:border-[#C5CCD2]'
                  }`}
                >
                  <div className="w-10 h-8 rounded-xs overflow-hidden bg-[#10141A] border border-black/10 shrink-0">
                    <img
                      src={scene.imageSrc}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold truncate">
                      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{scene.shortLabel}</span>
                    </div>
                    <p className="text-[11px] text-[#5A6570] truncate mt-0.5">
                      {scene.subtitle}
                    </p>
                    <div className="mt-1">
                      <ImageProvenanceBadge
                        compact
                        kind={getMockupProvenanceRecord(scene.id).origin === 'generated-image'
                          ? 'generated-mockup'
                          : 'mockup'}
                      />
                    </div>
                  </div>
                </button>
              </StudioTooltip>
            );
          })}
        </div>

        {onOpenTemplateHub && (
          <button
            type="button"
            onClick={onOpenTemplateHub}
            className="mt-2.5 w-full py-1.5 px-2.5 rounded-md border border-[#D8DCE0] bg-[#FAFBFB] hover:border-[#11181C] text-[11px] font-semibold text-[#11181C] transition-colors text-center"
          >
            Browse All 20 HD Mockups in Hub →
          </button>
        )}
      </div>

      {/* Quick UK Billboards & London Transit Picker */}
      <div className="p-4 border-b border-[#E4E6E8] bg-[#FAFBFB]">
        <div className="flex items-baseline justify-between mb-2">
          <h3 className="text-xs font-semibold text-[#11181C]">
            UK Billboards &amp; Transit
          </h3>
          <span className="text-[11px] font-mono tabular-nums text-[#68737D]">
            6 UK spots
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Quick UK Billboard and Transit scenes">
          {UK_OOH_FORMAT_SPECS.map((spec) => {
            const active = activeScene === spec.id;
            return (
              <StudioTooltip
                key={spec.id}
                label={spec.title}
                hint={spec.teenTooltip}
                side="right"
              >
                <button
                  type="button"
                  data-testid={`sidebar-uk-ooh-${spec.id}`}
                  aria-pressed={active}
                  onClick={() => onSelectScene(spec.id)}
                  className={`px-2 py-1.5 text-[11px] font-medium rounded border text-left transition-colors truncate ${
                    active
                      ? 'bg-[#1C381D] text-white border-[#1C381D]'
                      : 'bg-white text-[#11181C] border-[#D8DCE0] hover:border-[#11181C]'
                  }`}
                >
                  {spec.shortTitle}
                </button>
              </StudioTooltip>
            );
          })}
        </div>
      </div>

      {/* Apparel Cotton Shade Switcher (Nostalgia T-Shirt & Sharon Studio Crewneck) */}
      {currentSceneObj.isApparel && (
        <div className="p-4 border-b border-[#E4E6E8] space-y-2.5">
          <div className="flex items-baseline justify-between">
            <h3 className="text-xs font-semibold text-[#11181C]">
              Cotton Fabric Shade
            </h3>
            <span className="text-[11px] font-mono text-[#68737D]">
              {activeShadeObj.hex}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {shades.map((shade) => {
              const active = tshirtShade === shade.id;
              return (
                <StudioTooltip
                  key={shade.id}
                  label={shade.label}
                  hint={`${shade.hex} · ${shade.inkNote}`}
                  side="top"
                >
                  <button
                    type="button"
                    onClick={() => onSelectTshirtShade(shade.id)}
                    aria-label={`Select ${shade.label} fabric shade`}
                    aria-pressed={active}
                    style={
                      active
                        ? {
                            borderColor: brand.accentHex,
                            backgroundColor: brand.accentSoftBg,
                          }
                        : undefined
                    }
                    className={`flex flex-col items-center gap-1 p-1.5 rounded-md border transition-colors ${
                      active
                        ? ''
                        : 'border-[#E4E6E8] bg-white hover:border-[#C5CCD2]'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-xs border border-black/20"
                      style={{ backgroundColor: shade.hex }}
                    />
                    <span className="text-[10px] font-medium text-[#11181C] truncate w-full text-center">
                      {shade.label.split(' ')[0]}
                    </span>
                  </button>
                </StudioTooltip>
              );
            })}
          </div>
          <p className="text-[11px] text-[#5A6570] leading-snug">
            {activeShadeObj.inkNote}
          </p>
        </div>
      )}

      {/* Crest Print Edition & Placement */}
      <div className="p-4 flex-1 overflow-y-auto space-y-4">
        <div>
          <span className="block text-xs font-semibold text-[#11181C] mb-2">
            {currentSceneObj.isWebReplica ? 'Header Logo Edition' : 'Artwork Ink Edition'}
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {inkModes.map((m) => {
              const active = inkMode === m.id;
              return (
                <StudioTooltip
                  key={m.id}
                  label={m.label}
                  hint={m.hint}
                  side="right"
                >
                  <button
                    type="button"
                    onClick={() => onSelectInkMode(m.id)}
                    aria-pressed={active}
                    style={
                      active
                        ? {
                            backgroundColor: brand.accentHex,
                            borderColor: brand.accentHex,
                            color: '#FFFFFF',
                          }
                        : undefined
                    }
                    className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md border transition-colors text-left ${
                      active
                        ? ''
                        : 'bg-white text-[#11181C] border-[#D8DCE0] hover:bg-[#F8F9FA]'
                    }`}
                  >
                    {m.label}
                  </button>
                </StudioTooltip>
              );
            })}
          </div>
        </div>

        {currentSceneObj.isWebReplica ? (
          <div className="pt-2 border-t border-[#EFEFEF] space-y-2 text-[11px] text-[#5A6570] leading-relaxed">
            <p className="font-semibold text-[#11181C]">
              Live Site Replica Controls
            </p>
            <p>
              Switch between Desktop &amp; Mobile in the browser frame, explore the December 2026 events calendar, test the pledge/contact forms, and edit layers in Strata Studio to update the live header mark.
            </p>
          </div>
        ) : currentSceneObj.isBrandShowcase ? (
          <div className="pt-2 border-t border-[#EFEFEF] space-y-2 text-[11px] text-[#5A6570] leading-relaxed">
            <p className="font-semibold text-[#11181C]">
              AKTOps Collection &amp; 404 Lab
            </p>
            <p>
              Switch between Men&apos;s and Women&apos;s Techwear flatlays, click any numbered hotspot to jump straight into its 8K HD studio mockup, hover the 404 Chromatic Split Wordmark Lab, or copy Marine Blue, Space Blue, and Pale Charge tokens.
            </p>
          </div>
        ) : (
          <div className="space-y-3 pt-2 border-t border-[#EFEFEF]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#11181C]">
                Placement Fine-Tune
              </span>
              <StudioTooltip label="Reset mockup placement" hint="Restore default scale & position">
                <button
                  type="button"
                  onClick={onResetPlacement}
                  className="inline-flex items-center gap-1 text-[11px] text-[#5A6570] hover:text-[#11181C]"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  Reset
                </button>
              </StudioTooltip>
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] mb-1">
                <label htmlFor="mockup-scale" className="text-[#5A6570]">
                  Logo scale
                </label>
                <span className="font-mono tabular-nums text-[#11181C]">
                  {Math.round(crestScale * 100)}%
                </span>
              </div>
              <input
                id="mockup-scale"
                type="range"
                min={70}
                max={135}
                value={Math.round(crestScale * 100)}
                onChange={(e) => onChangeScale(Number(e.target.value) / 100)}
                style={{ accentColor: brand.accentHex }}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] mb-1">
                <label htmlFor="mockup-offset-x" className="text-[#5A6570]">
                  Horizontal offset (or drag)
                </label>
                <span className="font-mono tabular-nums text-[#11181C]">
                  {offsetX > 0 ? `+${offsetX}%` : `${offsetX}%`}
                </span>
              </div>
              <input
                id="mockup-offset-x"
                type="range"
                min={-16}
                max={16}
                step={0.5}
                value={offsetX}
                onChange={(e) => onChangeOffsetX(Number(e.target.value))}
                style={{ accentColor: brand.accentHex }}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] mb-1">
                <label htmlFor="mockup-offset-y" className="text-[#5A6570]">
                  Vertical offset (or drag)
                </label>
                <span className="font-mono tabular-nums text-[#11181C]">
                  {offsetY > 0 ? `+${offsetY}%` : `${offsetY}%`}
                </span>
              </div>
              <input
                id="mockup-offset-y"
                type="range"
                min={-16}
                max={16}
                step={0.5}
                value={offsetY}
                onChange={(e) => onChangeOffsetY(Number(e.target.value))}
                style={{ accentColor: brand.accentHex }}
                className="w-full"
              />
            </div>
            {/* Garment Print Zone Selector (Front / Back / Sleeve / Detail) */}
            {currentSceneObj.printZones && currentSceneObj.printZones.length > 0 && onSelectPrintZone && (
              <div className="pt-2 border-t border-[#EFEFEF] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#11181C]">
                    Garment Print Zone
                  </span>
                  <span className="text-[10px] font-mono text-[#68737D]">
                    {currentSceneObj.printZones.find((z) => z.id === activePrintZone)?.viewBadge ?? 'FRONT'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1" data-testid="print-zone-tabs">
                  {currentSceneObj.printZones.map((zone) => {
                    const active = activePrintZone === zone.id;
                    return (
                      <button
                        key={zone.id}
                        type="button"
                        data-testid={`print-zone-${zone.id}`}
                        onClick={() => onSelectPrintZone(zone.id)}
                        aria-pressed={active}
                        style={
                          active
                            ? {
                                backgroundColor: brand.accentSoftBg,
                                borderColor: brand.accentHex,
                                color: brand.accentHex,
                              }
                            : undefined
                        }
                        className={`px-2 py-1.5 text-[11px] font-medium rounded border text-left truncate transition-colors ${
                          active
                            ? ''
                            : 'bg-white border-[#D8DCE0] text-[#374151] hover:bg-[#F8F9FA]'
                        }`}
                      >
                        {zone.label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[10px] text-[#68737D]">
                  {currentSceneObj.printZones.find((z) => z.id === activePrintZone)?.hint}
                </p>
              </div>
            )}

            {/* Fabric Lighting Blend & Perspective Surface Warp */}
            {onChangeWarp && (
              <div className="pt-2 border-t border-[#EFEFEF] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#11181C]">
                    Fabric Lighting &amp; Warp
                  </span>
                  {onResetWarp && (
                    <button
                      type="button"
                      onClick={onResetWarp}
                      className="text-[10px] font-medium text-[#5A6570] hover:text-[#11181C]"
                    >
                      Reset
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-1">
                  {(['normal', 'multiply', 'soft-light', 'overlay'] as FabricBlendMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onChangeWarp({ blendMode: mode })}
                      className={`px-1.5 py-1 text-[10px] font-medium rounded border capitalize transition-colors ${
                        warp.blendMode === mode
                          ? 'border-[#11181C] bg-[#11181C] text-white'
                          : 'border-[#D8DCE0] bg-white text-[#4B5563] hover:bg-[#F8F9FA]'
                      }`}
                    >
                      {mode === 'soft-light' ? 'Soft' : mode}
                    </button>
                  ))}
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] mb-0.5">
                    <label htmlFor="warp-lighting" className="text-[#5A6570]">
                      Wrinkle Lighting Blend
                    </label>
                    <span className="font-mono tabular-nums text-[#11181C]">{warp.lightingBlend}%</span>
                  </div>
                  <input
                    id="warp-lighting"
                    type="range"
                    min={0}
                    max={100}
                    value={warp.lightingBlend}
                    onChange={(e) => onChangeWarp({ lightingBlend: Number(e.target.value) })}
                    style={{ accentColor: brand.accentHex }}
                    className="w-full"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="flex items-center justify-between text-[10px] mb-0.5">
                      <label htmlFor="warp-tilt-x" className="text-[#5A6570]">Tilt X</label>
                      <span className="font-mono tabular-nums">{warp.tiltX}°</span>
                    </div>
                    <input
                      id="warp-tilt-x"
                      type="range"
                      min={-28}
                      max={28}
                      value={warp.tiltX}
                      onChange={(e) => onChangeWarp({ tiltX: Number(e.target.value) })}
                      style={{ accentColor: brand.accentHex }}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[10px] mb-0.5">
                      <label htmlFor="warp-tilt-y" className="text-[#5A6570]">Tilt Y</label>
                      <span className="font-mono tabular-nums">{warp.tiltY}°</span>
                    </div>
                    <input
                      id="warp-tilt-y"
                      type="range"
                      min={-28}
                      max={28}
                      value={warp.tiltY}
                      onChange={(e) => onChangeWarp({ tiltY: Number(e.target.value) })}
                      style={{ accentColor: brand.accentHex }}
                      className="w-full"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[10px] mb-0.5">
                    <label htmlFor="warp-skew-x" className="text-[#5A6570]">Perspective Skew</label>
                    <span className="font-mono tabular-nums">{warp.skewX}°</span>
                  </div>
                  <input
                    id="warp-skew-x"
                    type="range"
                    min={-20}
                    max={20}
                    value={warp.skewX}
                    onChange={(e) => onChangeWarp({ skewX: Number(e.target.value) })}
                    style={{ accentColor: brand.accentHex }}
                    className="w-full"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Export Mockup PNG + Multi-Mockup Lookbook PDF */}
      <div className="p-4 border-t border-[#E4E6E8] bg-[#FAFBFC] space-y-2">
        {currentSceneObj.isWebReplica || currentSceneObj.isBrandShowcase ? (
          <StudioTooltip
            label={`Generate Live ${brand.name} UKIPO PDF`}
            hint="9-sheet infinite-scale cubic Bezier vector pack"
            side="top"
          >
            <button
              type="button"
              onClick={onGenerateLiveUkipoPdf}
              style={{ backgroundColor: brand.accentHex }}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold text-white hover:opacity-90 rounded-md transition-opacity"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Generate Live UKIPO PDF (9 pp.)
            </button>
          </StudioTooltip>
        ) : (
          <StudioTooltip
            label="Render & download high-res mockup"
            hint="Composites your live SVG mark onto the studio photo as 2x PNG"
            side="top"
          >
            <button
              type="button"
              disabled={isExporting}
              onClick={onExportMockupPng}
              style={{ backgroundColor: brand.accentHex }}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60 rounded-md transition-opacity"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              {isExporting ? 'Rendering Mockup PNG...' : 'Download Mockup PNG (2x)'}
            </button>
          </StudioTooltip>
        )}

        {onExportLookbookPdf && (
          <button
            type="button"
            disabled={isExportingLookbook}
            data-testid="export-lookbook-pdf-btn"
            onClick={onExportLookbookPdf}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#11181C] hover:bg-[#242F36] disabled:opacity-60 rounded-md transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            {isExportingLookbook ? 'Building Lookbook PDF...' : 'Export Lookbook PDF'}
          </button>
        )}
      </div>
    </div>
  );
}
