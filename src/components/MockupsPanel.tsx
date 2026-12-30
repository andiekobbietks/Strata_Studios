import { useState } from 'react';
import {
  Backpack,
  BookOpen,
  Box,
  Briefcase,
  Bus,
  Cpu,
  Download,
  FileStack,
  Frame,
  Globe,
  HardHat,
  Image,
  Landmark,
  Layers,
  Loader2,
  MapPin,
  Package,
  RotateCcw,
  Shirt,
  ShoppingBag,
  Sparkles,
  SplitSquareHorizontal,
  Store,
  TrainFront,
  Upload,
  X,
} from 'lucide-react';
import { generateAllVariantsProofPdf } from '../utils/signVariantsPdf';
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
  customSignImageUrl?: string | null;
  customSignOverlaySvgUrl?: string | null;
  customSignImageLabel?: string | null;
  customSignFit?: 'cover' | 'contain' | 'safe';
  showSignSafeZones?: boolean;
  onUploadCustomSignImage?: (file: File) => void;
  onChangeCustomSignFit?: (fit: 'cover' | 'contain' | 'safe') => void;
  onClearCustomSignImage?: () => void;
  onToggleSignSafeZones?: () => void;
  onSelectPresetSignImage?: (preset: {
    url: string;
    overlaySvgUrl?: string | null;
    label: string;
    fit: 'cover' | 'contain' | 'safe';
    note: string;
  }) => void;
  customSignNote?: string | null;
  onOpenTraceLab?: () => void;
  onLaunchSignPrintSopTour?: () => void;
  onOpenPrintCheckout?: () => void;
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
  'event-welcome-easel': Frame,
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
  customSignImageUrl = null,
  customSignOverlaySvgUrl = null,
  customSignImageLabel = null,
  customSignFit = 'cover',
  showSignSafeZones = false,
  onUploadCustomSignImage,
  onChangeCustomSignFit,
  onClearCustomSignImage,
  onToggleSignSafeZones,
  onSelectPresetSignImage,
  customSignNote = null,
  onOpenTraceLab,
  onLaunchSignPrintSopTour,
  onOpenPrintCheckout,
}: MockupsPanelProps) {
  const easelScene = findUniversalMockupById('event-welcome-easel');
  const [variantsPdfProgress, setVariantsPdfProgress] = useState<{
    current: number;
    total: number;
    label: string;
  } | null>(null);
  const [variantsPdfError, setVariantsPdfError] = useState<string | null>(null);

  const handleExportWelcomeVariantsPdf = async () => {
    if (!customSignImageUrl) return;
    setVariantsPdfError(null);
    setVariantsPdfProgress({ current: 0, total: 9, label: 'Preparing passes...' });
    try {
      const isSamuel = Boolean(
        customSignImageUrl.includes('00000168') ||
          customSignImageUrl.includes('samuel_joanita_vtracer') ||
          customSignImageUrl.includes('samuel_joanita_3x_lossless') ||
          customSignImageUrl.includes('samuel_joanita_inkscape_smooth')
      );
      const sourceImageUrl = isSamuel
        ? '/assets/aistudio/00000168-PHOTO-2026-12-29-15-01-57_3ee05803.jpg'
        : customSignImageUrl;
      const result = await generateAllVariantsProofPdf({
        sourceImageUrl,
        signTitle:
          customSignImageLabel ||
          (isSamuel ? 'Samuel & Joanita Welcome Sign' : 'Welcome Sign'),
        isSamuelCaseStudy: isSamuel,
        easelImageUrl:
          easelScene?.imageSrc || '/src/assets/images/mockup_event_welcome_easel_1798569082676.jpg',
        onProgress: (current, total, label) =>
          setVariantsPdfProgress({ current, total, label }),
      });
      const blob = new Blob([new Uint8Array(result.pdfBytes)], { type: 'application/pdf' });
      const dlUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = dlUrl;
      a.download = result.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(dlUrl), 1500);
    } catch (err) {
      setVariantsPdfError(
        err instanceof Error ? err.message : 'All-Variants PDF export failed.'
      );
    } finally {
      setVariantsPdfProgress(null);
    }
  };
  const crossBrandScene =
    !brand.mockupScenes.some((s) => s.id === activeScene)
      ? findUniversalMockupById(activeScene)
      : undefined;
  const baseScenes = crossBrandScene
    ? [crossBrandScene, ...brand.mockupScenes]
    : brand.mockupScenes;
  const scenes =
    easelScene && !baseScenes.some((s) => s.id === 'event-welcome-easel')
      ? [...baseScenes, easelScene]
      : baseScenes;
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

        <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-0.5" role="listbox" aria-label="Mockup scenes">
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
            Browse All 21 HD Mockups in Hub →
          </button>
        )}
      </div>

      {/* Event / Wedding Welcome Board Sign Photo Overlay Controls */}
      {currentSceneObj.isBoardSignage && onUploadCustomSignImage && (
        <div
          data-testid="event-sign-overlay-panel"
          className="p-4 border-b border-[#E4E6E8] bg-[#FAF9F6] space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-[#11181C] whitespace-nowrap">
              Welcome Sign Artwork
            </h3>
            <span className="text-[10px] font-mono text-[#68737D] whitespace-nowrap shrink-0">
              A1 · 594×841 mm
            </span>
          </div>
          <p className="text-[11px] text-[#5A6570] leading-snug">
            Preview the raw photo straight on the easel or open the <strong>Trace Lab</strong> to compare &amp; apply real VTracer / Potrace vector SVG outputs.
          </p>
          {onLaunchSignPrintSopTour && (
            <button
              type="button"
              data-testid="launch-sign-print-sop-btn"
              onClick={onLaunchSignPrintSopTour}
              className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold rounded-md border border-[#1C381D]/35 bg-[#EEF3EE] text-[#1C381D] hover:bg-[#DCE9DC] transition-colors whitespace-nowrap"
            >
              <span>6-Step Sign Print &amp; Ordering SOP Tour</span>
            </button>
          )}
          <div className="flex items-center gap-1.5">
            <label
              data-testid="upload-event-sign-btn"
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-[11px] font-semibold text-white bg-[#1C381D] hover:bg-[#152B16] rounded-md cursor-pointer transition-colors"
            >
              <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{customSignImageUrl ? 'Replace Sign Photo' : 'Upload Sign PNG/JPG'}</span>
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadCustomSignImage(file);
                  e.target.value = '';
                }}
              />
            </label>
            {customSignImageUrl && onClearCustomSignImage && (
              <button
                type="button"
                data-testid="clear-event-sign-btn"
                onClick={onClearCustomSignImage}
                aria-label="Clear uploaded sign image"
                className="inline-flex items-center justify-center p-2 rounded-md border border-[#D8DCE0] bg-white text-[#5A6570] hover:text-[#11181C] hover:border-[#11181C] transition-colors"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          {customSignImageUrl && onOpenTraceLab && (
            <button
              type="button"
              data-testid="open-trace-lab-btn"
              onClick={onOpenTraceLab}
              className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-[11px] font-semibold rounded-md bg-[#11181C] hover:bg-[#232C34] text-white transition-colors"
            >
              <SplitSquareHorizontal className="w-3.5 h-3.5 text-[#51EC86]" aria-hidden="true" />
              <span>Before / After Trace Lab (VTracer · Potrace)</span>
            </button>
          )}
          {customSignImageUrl && (
            <div className="space-y-1">
              <button
                type="button"
                data-testid="welcome-export-all-variants-pdf-btn"
                disabled={Boolean(variantsPdfProgress)}
                onClick={() => void handleExportWelcomeVariantsPdf()}
                className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-[11px] font-semibold rounded-md bg-[#122236] hover:bg-[#1A314D] text-[#E6F0FA] border border-[#2F5B8C] disabled:opacity-60 transition-colors"
              >
                {variantsPdfProgress ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7AB8FF]" aria-hidden="true" />
                ) : (
                  <FileStack className="w-3.5 h-3.5 text-[#7AB8FF]" aria-hidden="true" />
                )}
                <span>
                  {variantsPdfProgress
                    ? `Rendering ${variantsPdfProgress.current}/${variantsPdfProgress.total}: ${variantsPdfProgress.label}`
                    : 'All-Variants Print & Mobile PDF (9 Passes)'}
                </span>
              </button>
              {variantsPdfError && (
                <p role="alert" className="text-[10px] text-[#B91C1C]">
                  {variantsPdfError}
                </p>
              )}
            </div>
          )}
          {customSignImageUrl && onOpenPrintCheckout && (
            <button
              type="button"
              data-testid="open-print-checkout-modal-btn"
              onClick={onOpenPrintCheckout}
              className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-[11px] font-semibold rounded-md bg-[#1C381D] hover:bg-[#152B16] text-white transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#51EC86]" aria-hidden="true" />
              <span>Order Print Master &amp; Handoff (3 Tiers)</span>
            </button>
          )}
          {customSignImageUrl && (
            <div className="space-y-1.5">
              {customSignImageLabel && (
                <p className="text-[10px] font-mono text-[#11181C] truncate">
                  Active: {customSignImageLabel}
                </p>
              )}
              {customSignNote && (
                <p
                  data-testid="event-sign-forensic-note"
                  className="text-[10px] text-[#4A5560] bg-white border border-[#E4E6E8] rounded px-2 py-1.5 leading-snug"
                >
                  {customSignNote}
                </p>
              )}
              {onChangeCustomSignFit && (
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'cover', label: 'Fill Bleed' },
                      { id: 'contain', label: 'Fit Full' },
                      { id: 'safe', label: 'Safe A1' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`event-sign-fit-${opt.id}`}
                      onClick={() => onChangeCustomSignFit(opt.id)}
                      aria-pressed={customSignFit === opt.id}
                      className={`px-1.5 py-1 text-[10px] font-semibold rounded border transition-colors ${
                        customSignFit === opt.id
                          ? 'bg-[#11181C] text-white border-[#11181C]'
                          : 'bg-white text-[#374151] border-[#D8DCE0] hover:bg-[#F2F4F6]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {onSelectPresetSignImage && (
            <div className="pt-1.5 border-t border-[#E6E4DF] space-y-1.5">
              <span className="block text-[10px] font-semibold text-[#11181C]">
                Loaded Case Study (29 Dec)
              </span>
              <button
                type="button"
                data-testid="preset-sign-hybrid"
                aria-pressed={Boolean(
                  customSignImageUrl?.includes('samuel_joanita_3x_lossless') &&
                    customSignOverlaySvgUrl?.includes('samuel_joanita_text_vectors')
                )}
                onClick={() =>
                  onSelectPresetSignImage({
                    url: '/assets/traces/samuel_joanita_3x_lossless.png',
                    overlaySvgUrl: '/assets/traces/samuel_joanita_text_vectors.svg',
                    label: 'Samuel & Joanita (Hybrid A1 · 3× Lossless + Vector Text)',
                    fit: 'safe',
                    note: 'Hybrid A1 Lossless Master · 3015×4695 px (14.16 MP · 129 DPI @ A1 / 182 @ A2 / 258 @ A3) · Zero-grain bilateral-denoised lossless PNG + 63 pure analytical Bezier paths for smooth gold oval, Akwaaba, names & knots.',
                  })
                }
                className={`w-full px-2.5 py-2 text-[10px] font-semibold rounded border text-left leading-tight transition-colors flex items-center justify-between gap-2 ${
                  customSignImageUrl?.includes('samuel_joanita_3x_lossless') &&
                  customSignOverlaySvgUrl?.includes('samuel_joanita_text_vectors')
                    ? 'bg-[#1C381D] text-white border-[#1C381D]'
                    : 'bg-[#EEF3EE] text-[#1C381D] border-[#1C381D]/60 hover:border-[#1C381D]'
                }`}
              >
                <span>Hybrid A1 (3× Lossless PNG + Vector Text)</span>
                <span className="font-mono text-[9px] opacity-90 shrink-0">Best</span>
              </button>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  data-testid="preset-sign-target"
                  aria-pressed={Boolean(customSignImageUrl?.includes('00000168'))}
                  onClick={() =>
                    onSelectPresetSignImage({
                      url: '/assets/aistudio/00000168-PHOTO-2026-12-29-15-01-57_3ee05803.jpg',
                      label: 'Samuel & Joanita (Original JPEG)',
                      fit: 'contain',
                      note: 'Original ChatGPT raster · 1005×1565 px (1.57 MP, 2:3) · ~43 DPI at A1 · WhatsApp stripped EXIF/C2PA/OpenAI tags (0 visible watermarks).',
                    })
                  }
                  className={`px-2 py-1.5 text-[10px] font-semibold rounded border text-left leading-tight transition-colors ${
                    customSignImageUrl?.includes('00000168')
                      ? 'bg-[#EEF3EE] text-[#1C381D] border-[#1C381D]'
                      : 'bg-white text-[#11181C] border-[#D8DCE0] hover:border-[#11181C]'
                  }`}
                >
                  Original: Samuel &amp; Joanita
                </button>
                <button
                  type="button"
                  data-testid="preset-sign-inkscape-smooth"
                  aria-pressed={Boolean(customSignImageUrl?.includes('samuel_joanita_inkscape_smooth'))}
                  onClick={() =>
                    onSelectPresetSignImage({
                      url: '/assets/traces/samuel_joanita_inkscape_smooth.svg',
                      label: 'Samuel & Joanita (Inkscape Stacked Potrace · α/β)',
                      fit: 'safe',
                      note: 'Inkscape-exact Stacked Potrace WASM (zero seams/grain at infinite zoom) · 19,658 cubic Bezier paths across 26 stacked scans (5.50 MB) + analytical oval & lettering.',
                    })
                  }
                  className={`px-2 py-1.5 text-[10px] font-semibold rounded border text-left leading-tight transition-colors ${
                    customSignImageUrl?.includes('samuel_joanita_inkscape_smooth')
                      ? 'bg-[#EEF3EE] text-[#1C381D] border-[#1C381D]'
                      : 'bg-white text-[#11181C] border-[#D8DCE0] hover:border-[#11181C]'
                  }`}
                >
                  Traced: Inkscape α/β Smooth SVG
                </button>
                <button
                  type="button"
                  data-testid="preset-sign-vtracer-ultra"
                  aria-pressed={Boolean(customSignImageUrl?.includes('samuel_joanita_vtracer_ultra'))}
                  onClick={() =>
                    onSelectPresetSignImage({
                      url: '/assets/traces/samuel_joanita_vtracer_ultra.svg',
                      label: 'Samuel & Joanita (VTracer Ultra SVG)',
                      fit: 'safe',
                      note: 'Real VTracer 1.1.0 WASM trace · 24,781 pure Bezier paths (5.7 MB) · Infinite DPI for A1 print · Scaled inside green dashed Safe A1 box.',
                    })
                  }
                  className={`px-2 py-1.5 text-[10px] font-semibold rounded border text-left leading-tight transition-colors ${
                    customSignImageUrl?.includes('samuel_joanita_vtracer_ultra')
                      ? 'bg-[#EEF3EE] text-[#1C381D] border-[#1C381D]'
                      : 'bg-white text-[#11181C] border-[#D8DCE0] hover:border-[#11181C]'
                  }`}
                >
                  Traced: VTracer Ultra SVG
                </button>
                <button
                  type="button"
                  data-testid="preset-sign-vtracer-flat"
                  aria-pressed={Boolean(customSignImageUrl?.includes('samuel_joanita_vtracer_flat'))}
                  onClick={() =>
                    onSelectPresetSignImage({
                      url: '/assets/traces/samuel_joanita_vtracer_flat.svg',
                      label: 'Samuel & Joanita (Flat Poster SVG)',
                      fit: 'safe',
                      note: 'Real VTracer 1.1.0 flat cutout · 2,384 Bezier paths (1.1 MB) · Stylized editorial feel closer to the IG reference.',
                    })
                  }
                  className={`px-2 py-1.5 text-[10px] font-semibold rounded border text-left leading-tight transition-colors ${
                    customSignImageUrl?.includes('samuel_joanita_vtracer_flat')
                      ? 'bg-[#EEF3EE] text-[#1C381D] border-[#1C381D]'
                      : 'bg-white text-[#11181C] border-[#D8DCE0] hover:border-[#11181C]'
                  }`}
                >
                  Traced: Flat Poster SVG
                </button>
                <button
                  type="button"
                  data-testid="preset-sign-ref"
                  aria-pressed={Boolean(customSignImageUrl?.includes('00000167'))}
                  onClick={() =>
                    onSelectPresetSignImage({
                      url: '/assets/aistudio/00000167-PHOTO-2026-12-29-15-01-57_541fed8f.jpg',
                      label: 'Jennifer & Ghanet (IG Reference Only)',
                      fit: 'contain',
                      note: 'Reference screenshot only · 1206×1878 px (2.26 MP) · Contains IG UI chrome & "Garden Of H..." watermark · WhatsApp stripped EXIF/C2PA tags.',
                    })
                  }
                  className={`px-2 py-1.5 text-[10px] font-semibold rounded border text-left leading-tight transition-colors ${
                    customSignImageUrl?.includes('00000167')
                      ? 'bg-[#FAF3EC] text-[#9E5A27] border-[#9E5A27]'
                      : 'bg-white text-[#11181C] border-[#D8DCE0] hover:border-[#11181C]'
                  }`}
                >
                  Ref: Jennifer (IG)
                </button>
              </div>
            </div>
          )}
          {onToggleSignSafeZones && (
            <button
              type="button"
              data-testid="toggle-sign-safe-zones-btn"
              onClick={onToggleSignSafeZones}
              aria-pressed={showSignSafeZones}
              className={`w-full px-2.5 py-1.5 text-[11px] font-medium rounded border transition-colors ${
                showSignSafeZones
                  ? 'bg-[#EEF3EE] text-[#1C381D] border-[#1C381D]'
                  : 'bg-white text-[#11181C] border-[#D8DCE0] hover:border-[#11181C]'
              }`}
            >
              {showSignSafeZones ? 'Hide Trim & Safe Margin Box' : 'Show Trim & Safe Margin Box'}
            </button>
          )}
          <div className="text-[10px] text-[#5A6570] leading-snug pt-1 border-t border-[#E6E4DF]">
            <strong className="text-[#11181C]">UK Print Ref:</strong> A1 Foamex 594×841 mm · A2 420×594 mm · A3 297×420 mm. Keep headers and ovals inside the green dashed box (~25 mm safe margin).
          </div>
        </div>
      )}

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
      <div className="p-4 flex-1 overflow-y-auto pb-28 sm:pb-6 space-y-4">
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
            label="Preview & export mockup"
            hint="Adjust format (PNG, JPEG, WebP), resolution & quality before downloading"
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
              {isExporting ? 'Rendering Mockup...' : 'Preview & Export Mockup'}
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
