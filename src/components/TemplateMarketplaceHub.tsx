import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  HelpCircle,
  Layers,
  Loader2,
  Search,
  Share2,
  Sliders,
  Sparkles,
  Upload,
  Wand2,
} from 'lucide-react';
import type { BrandId, BrandProfile } from '../data/brandProfiles';
import {
  MOCKUP_SCENES,
  type MockupHubCategory,
  type MockupSceneId,
} from '../data/mockupScenes';
import { SHARON_MOCKUP_SCENES } from '../data/sharonBrand';
import {
  STRATA_LOGO_VARIATIONS,
  STRATA_UKIPO_PDF_URL,
} from '../data/strataBrand';
import {
  AKTOPS_MENS_FLATLAY_URL,
  AKTOPS_WOMENS_FLATLAY_URL,
} from '../data/aktopsBrand';
import type { UkipoTm3FilingMeta } from '../data/ukipoKnowledgeHub';
import {
  FIT_TIER_GUIDE,
  analyzeVisualSemantics,
  buildPlatesFromTracedSummary,
  getUniversalHdMockupCatalog,
  type VisualSemanticsReport,
} from '../utils/visualSemanticsEngine';
import {
  traceImageUrlToLayeredSvg,
  type RasterTraceResult,
  type TraceOptions,
} from '../utils/rasterVectorTracer';
import { buildCustomBrandProfile } from '../utils/customBrandFactory';
import { downloadLiveUkipoPdf } from '../utils/liveSvgToPdf';
import { parseEditableSvgDocument } from '../utils/svgDomBridge';
import type { MockupInkMode } from './MockupsPanel';
import { StudioTooltip } from './StudioTooltip';
import { PWAInstallButton } from './PWAInstallButton';

export interface GuestHubSubmission {
  id: string;
  brandId: BrandId;
  brandName: string;
  tagline: string;
  archetypeLabel: string;
  polarity: string;
  svgPreview: string;
  accentHex: string;
  recommendedSceneId: MockupSceneId;
  publishedAt: string;
}

interface TemplateMarketplaceHubProps {
  brands: BrandProfile[];
  activeBrand: BrandProfile;
  activeBrandCompiledSvg: string;
  guestSubmissions: GuestHubSubmission[];
  onSwitchBrandAndTab: (brandId: BrandId, tab: 'layers' | 'mockups' | 'brandkit', sceneId?: MockupSceneId) => void;
  onApplyMockupToActiveBrand: (sceneId: MockupSceneId, recommendedInkMode?: MockupInkMode) => void;
  onCreateDecomposedBrand: (payload: {
    profile: BrandProfile;
    tm3Meta: UkipoTm3FilingMeta;
    tracedSvg: string;
    totalPathCount: number;
    recommendedSceneId: MockupSceneId;
    publishToHub: boolean;
    archetypeLabel: string;
    polarity: string;
    targetTab?: 'layers' | 'mockups';
    sourceRasterUrl?: string;
  }) => void;
  onPublishActiveBrandToHub: (archetypeLabel: string, polarity: string, recommendedSceneId: MockupSceneId) => void;
  onOpenInteriorsStudio?: () => void;
  onOpenScrollytelling?: () => void;
  onLaunchVectorTraceTour?: () => void;
}

type FilterCategory = 'all' | MockupHubCategory | 'guest-uploads';

const CATEGORY_TABS: Array<{ id: FilterCategory; label: string }> = [
  { id: 'all', label: 'All Templates' },
  { id: 'uk-ooh-transit', label: 'UK Billboards & Transit' },
  { id: 'mens-techwear', label: "Men's Techwear" },
  { id: 'womens-techwear', label: "Women's Techwear" },
  { id: 'bags-gear', label: 'Bags & Carry' },
  { id: 'hardware-desk', label: 'Hardware & Desk' },
  { id: 'apparel-retail', label: 'Apparel & Retail' },
  { id: 'editorial-web', label: 'Editorial & Web' },
  { id: 'event-signage', label: 'Event & Wedding Signs' },
  { id: 'guest-uploads', label: 'Guest Uploads' },
];

export function TemplateMarketplaceHub({
  brands,
  activeBrand,
  activeBrandCompiledSvg,
  guestSubmissions,
  onSwitchBrandAndTab,
  onApplyMockupToActiveBrand,
  onCreateDecomposedBrand,
  onPublishActiveBrandToHub,
  onOpenInteriorsStudio,
  onOpenScrollytelling,
  onLaunchVectorTraceTour,
}: TemplateMarketplaceHubProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const retraceTimerRef = useRef<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<FilterCategory>('all');
  const [isDecomposing, setIsDecomposing] = useState(false);
  const [decomposeError, setDecomposeError] = useState<string | null>(null);
  const [hubTraceOpts, setHubTraceOpts] = useState<TraceOptions>({
    plateCount: 3,
    bgThreshold: 236,
    denoiseMinPoints: 6,
    smoothness: 0.65,
    targetMaxDim: 2048,
    colorToAlpha: true,
    separationMode: 'elements',
  });
  const [instantDrop, setInstantDrop] = useState<{
    name: string;
    trace: RasterTraceResult;
    semantics: VisualSemanticsReport;
    sourceUrl?: string;
    isSvgUpload?: boolean;
  } | null>(null);
  const [publishedToast, setPublishedToast] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (retraceTimerRef.current !== null) {
        window.clearTimeout(retraceTimerRef.current);
      }
    };
  }, []);

  const universalCatalog = useMemo(() => getUniversalHdMockupCatalog(), []);

  // Compute live Visual Semantics for the currently active brand so every template card shows compatibility
  const activeBrandSemantics = useMemo(() => {
    const plates = activeBrand.paletteSpecs.slice(0, 4).map((p, idx) => ({
      hex: p.hex,
      pixelSharePct: idx === 0 ? 45 : idx === 1 ? 30 : 12.5,
    }));
    return analyzeVisualSemantics({
      plates,
      totalPathCount: activeBrand.exactVectorPathCount ?? 48,
      brandName: activeBrand.name,
    });
  }, [activeBrand]);

  const matchBySceneId = useMemo(() => {
    const source = instantDrop?.semantics ?? activeBrandSemantics;
    return new Map(source.topMockupMatches.map((m) => [m.scene.id, m]));
  }, [instantDrop, activeBrandSemantics]);

  const previewSvgForCards = instantDrop ? instantDrop.trace.svg : activeBrandCompiledSvg;
  const previewBrandLabel = instantDrop ? instantDrop.name : activeBrand.name;

  const readFileAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Could not read uploaded image file.'));
      reader.readAsDataURL(file);
    });

  const runInstantDecomposeFromBlob = async (file: File) => {
    setIsDecomposing(true);
    setDecomposeError(null);
    const cleanName = file.name
      .replace(/\.[^.]+$/, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase()) || 'AI Decomposed Brand';

    try {
      if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
        const text = await file.text();
        const hexMatches = Array.from(
          new Set(
            (text.match(/#[0-9a-fA-F]{6}\b/g) ?? ['#19E660', '#091F40']).map((h) =>
              h.toUpperCase()
            )
          )
        ).slice(0, 4);
        const plates = hexMatches.map((hex, idx) => ({
          plateId: (['ink', 'green', 'burgundy', 'gold'][idx] ?? 'ink') as
            | 'ink'
            | 'green'
            | 'burgundy'
            | 'gold',
          layerId: `layer-svg-plate-${idx + 1}`,
          label: `Plate ${idx + 1}: ${hex}`,
          hex,
          pathCount: (text.match(/<path\b/gi) ?? []).length || 6,
          pixelSharePct: Math.round(100 / hexMatches.length),
        }));
        const trace: RasterTraceResult = {
          svg: text,
          plates,
          totalPathCount: (text.match(/<path\b/gi) ?? []).length || 6,
          sourceWidth: 800,
          sourceHeight: 640,
        };
        const semantics = analyzeVisualSemantics({
          plates: buildPlatesFromTracedSummary(plates),
          totalPathCount: trace.totalPathCount,
          brandName: cleanName,
        });
        setInstantDrop({ name: cleanName, trace, semantics, isSvgUpload: true });
      } else {
        const dataUrl = await readFileAsDataUrl(file);
        const trace = await traceImageUrlToLayeredSvg(dataUrl, {
          ...hubTraceOpts,
          brandName: cleanName,
        });
        const semantics = analyzeVisualSemantics({
          plates: buildPlatesFromTracedSummary(trace.plates),
          totalPathCount: trace.totalPathCount,
          brandName: cleanName,
        });
        setInstantDrop({
          name: cleanName,
          trace,
          semantics,
          sourceUrl: dataUrl,
          isSvgUpload: false,
        });
      }
    } catch (err) {
      setDecomposeError(
        err instanceof Error ? err.message : 'Could not trace this image. Try a crisp PNG or SVG.'
      );
    } finally {
      setIsDecomposing(false);
    }
  };

  const runInstantDemoSample = async (
    url: string,
    demoName: string,
    bgThreshold: number,
    plateCount: number
  ) => {
    setIsDecomposing(true);
    setDecomposeError(null);
    const nextOpts: TraceOptions = {
      ...hubTraceOpts,
      plateCount,
      bgThreshold,
      denoiseMinPoints: 6,
      smoothness: 0.65,
      targetMaxDim: hubTraceOpts.targetMaxDim ?? 2048,
      colorToAlpha: hubTraceOpts.colorToAlpha !== false,
      separationMode: hubTraceOpts.separationMode ?? 'elements',
    };
    setHubTraceOpts(nextOpts);
    try {
      const trace = await traceImageUrlToLayeredSvg(url, {
        ...nextOpts,
        brandName: demoName,
      });
      const semantics = analyzeVisualSemantics({
        plates: buildPlatesFromTracedSummary(trace.plates),
        totalPathCount: trace.totalPathCount,
        brandName: demoName,
      });
      setInstantDrop({
        name: demoName,
        trace,
        semantics,
        sourceUrl: url,
        isSvgUpload: false,
      });
    } catch (err) {
      setDecomposeError(
        err instanceof Error ? err.message : 'Could not run sample decomposition.'
      );
    } finally {
      setIsDecomposing(false);
    }
  };

  const handleRecalibrateInstantDrop = (
    patch: Partial<TraceOptions>,
    debounceMs = 0
  ) => {
    const nextOpts: TraceOptions = { ...hubTraceOpts, ...patch };
    setHubTraceOpts(nextOpts);
    if (!instantDrop?.sourceUrl || instantDrop.isSvgUpload) return;

    const src = instantDrop.sourceUrl;
    const brandTitle = instantDrop.name;
    if (retraceTimerRef.current !== null) {
      window.clearTimeout(retraceTimerRef.current);
    }
    retraceTimerRef.current = window.setTimeout(async () => {
      setIsDecomposing(true);
      setDecomposeError(null);
      try {
        const trace = await traceImageUrlToLayeredSvg(src, {
          ...nextOpts,
          brandName: brandTitle,
        });
        const semantics = analyzeVisualSemantics({
          plates: buildPlatesFromTracedSummary(trace.plates),
          totalPathCount: trace.totalPathCount,
          brandName: brandTitle,
        });
        setInstantDrop((prev) =>
          prev
            ? {
                ...prev,
                trace,
                semantics,
              }
            : null
        );
      } catch (err) {
        setDecomposeError(
          err instanceof Error ? err.message : 'Failed to recalibrate vector separation.'
        );
      } finally {
        setIsDecomposing(false);
      }
    }, debounceMs);
  };

  const handleOpenInstantDropInStudio = (
    publishToHub: boolean,
    targetTab: 'layers' | 'mockups' = 'mockups'
  ) => {
    if (!instantDrop) return;
    const { profile, tm3Meta } = buildCustomBrandProfile({
      name: instantDrop.name,
      tagline: `${instantDrop.semantics.archetypeLabel} · Decomposed via Strata Hub`,
      tracedSvg: instantDrop.trace.svg,
      plates: instantDrop.trace.plates,
      totalPathCount: instantDrop.trace.totalPathCount,
      niceClasses: [9, 25, 35, 42],
    });
    const topScene =
      instantDrop.semantics.topMockupMatches[0]?.scene.id ?? 'aktops-mens-hoodie';

    onCreateDecomposedBrand({
      profile,
      tm3Meta,
      tracedSvg: instantDrop.trace.svg,
      totalPathCount: instantDrop.trace.totalPathCount,
      recommendedSceneId: topScene,
      publishToHub,
      archetypeLabel: instantDrop.semantics.archetypeLabel,
      polarity: instantDrop.semantics.polarity,
      targetTab,
      sourceRasterUrl: !instantDrop.isSvgUpload ? instantDrop.sourceUrl : undefined,
    });
  };

  const handleDownloadInstantDropPdf = () => {
    if (!instantDrop) return;
    const { profile, tm3Meta } = buildCustomBrandProfile({
      name: instantDrop.name,
      tagline: `${instantDrop.semantics.archetypeLabel} · Decomposed via Strata Hub`,
      tracedSvg: instantDrop.trace.svg,
      plates: instantDrop.trace.plates,
      totalPathCount: instantDrop.trace.totalPathCount,
      niceClasses: [9, 25, 35, 42],
    });
    const parsed = parseEditableSvgDocument(instantDrop.trace.svg);
    downloadLiveUkipoPdf({
      brand: profile,
      baseSvg: parsed.sanitizedSvg,
      layers: parsed.layers,
      tm3Meta,
    });
  };

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return universalCatalog
      .filter((scene) => {
        if (categoryFilter === 'guest-uploads') return false;
        if (categoryFilter !== 'all' && scene.hubCategory !== categoryFilter) {
          return false;
        }
        if (!q) return true;
        return (
          scene.label.toLowerCase().includes(q) ||
          scene.subtitle.toLowerCase().includes(q) ||
          (scene.collectionTag ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const sa = matchBySceneId.get(a.id)?.score ?? 70;
        const sb = matchBySceneId.get(b.id)?.score ?? 70;
        return sb - sa;
      });
  }, [universalCatalog, categoryFilter, searchQuery, matchBySceneId]);

  const featuredPacks: Array<{
    id: string;
    brandId: BrandId;
    title: string;
    subtitle: string;
    collectionMeta: string;
    previewImage: string;
    accentHex: string;
    targetTab: 'layers' | 'mockups' | 'brandkit';
    targetSceneId?: MockupSceneId;
  }> = [
    {
      id: 'pack-aktops-mens',
      brandId: 'aktops',
      title: "ANDIEKOBBIETECH — Men's Techwear & Hardware Pack",
      subtitle: 'AK circuit vector mark + 7 extracted HD mockups (hoodie, duffel, backpack, headwear, desk kit)',
      collectionMeta: "Men's Collection · AKTOps Trust Blue & Pale Charge",
      previewImage: AKTOPS_MENS_FLATLAY_URL,
      accentHex: '#19E660',
      targetTab: 'mockups',
      targetSceneId: 'aktops-mens-hoodie',
    },
    {
      id: 'pack-aktops-womens',
      brandId: 'aktops',
      title: "ANDIEKOBBIETECH — Women's Techwear Collection",
      subtitle: 'Cropped lime-lined hoodie, sports bra, compression shorts, gym duffel & interactive 404 Split Lab',
      collectionMeta: "Women's Collection · #3AFF57 + #0E1015 Obsidian",
      previewImage: AKTOPS_WOMENS_FLATLAY_URL,
      accentHex: '#196BE6',
      targetTab: 'mockups',
      targetSceneId: 'aktops-womens-techwear',
    },
    {
      id: 'pack-nostalgia',
      brandId: 'nostalgia',
      title: "Nostalgia D'Italia — 9-Sheet Heritage UKIPO Pack",
      subtitle: '1,186 exact cubic Bezier paths decomposed from ChatGPT raster into 4 spot films + retail mockups',
      collectionMeta: 'Food & Retail · Classes 29, 30, 35',
      previewImage: MOCKUP_SCENES[0].imageSrc,
      accentHex: '#1C381D',
      targetTab: 'layers',
    },
    {
      id: 'pack-sharon',
      brandId: 'sharon',
      title: 'Sharon Kostini — Creative Plug & Editorial Pack',
      subtitle: 'KS architectural monogram + interactive sharonkostini.com/the-creative-plug-1 replica & UKIPO PDF',
      collectionMeta: 'Editorial & Gallery · Classes 25, 35, 41, 42',
      previewImage:
        SHARON_MOCKUP_SCENES.find((s) => s.id === 'sharon-gallery-wall')?.imageSrc ??
        MOCKUP_SCENES[0].imageSrc,
      accentHex: '#9E5A27',
      targetTab: 'mockups',
      targetSceneId: 'creative-plug-web',
    },
  ];

  return (
    <main
      id="artboard"
      data-testid="template-marketplace-hub"
      className="flex-1 min-w-0 overflow-y-auto bg-[#F6F7F8]"
    >
      <div className="max-w-6xl mx-auto px-4 lg:px-8 py-5 lg:py-6 pb-24 md:pb-10 space-y-8">
        {/* Hero: Canva-Pro-Style Instant ChatGPT/AI Image Decomposition & Semantic Mockup Matcher */}
        <section className="rounded-xl bg-[#091F40] text-white border border-[#164A99] p-5 lg:p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-1.5 max-w-2xl">
              <p className="text-xs font-medium text-[#51EC86]">
                Strata Template &amp; Mockup Hub · Guest community mode
              </p>
              <h1 className="font-display text-2xl lg:text-3xl font-bold tracking-tight text-white text-balance">
                Turn Any ChatGPT or AI Image into Editable Vectors &amp; HD Mockups
              </h1>
              <p className="text-xs sm:text-sm text-[#CADAF2] leading-relaxed">
                Upload any raster logo or artwork to decompose it into layered cubic Bezier plates, analyze its visual semantics automatically, and preview it live across all 21 HD mockups—including Men&apos;s, Women&apos;s, Retail, Event &amp; Wedding Easel, and 6 UK Billboards &amp; London Transit scenes.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-2 shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) runInstantDecomposeFromBlob(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                data-testid="hub-upload-ai-image-btn"
                data-tour="hub-upload-logo"
                onClick={() => fileInputRef.current?.click()}
                disabled={isDecomposing}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 text-xs font-semibold text-[#080808] bg-[#19E660] hover:bg-[#35E973] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
              >
                {isDecomposing ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="w-4 h-4" aria-hidden="true" />
                )}
                {isDecomposing ? 'Decomposing & Matching...' : 'Upload ChatGPT / AI Logo'}
              </button>
              <button
                type="button"
                data-testid="hub-publish-active-btn"
                onClick={() => {
                  const topScene =
                    activeBrandSemantics.topMockupMatches[0]?.scene.id ?? 'aktops-mens-hoodie';
                  onPublishActiveBrandToHub(
                    activeBrandSemantics.archetypeLabel,
                    activeBrandSemantics.polarity,
                    topScene
                  );
                  setPublishedToast(`Published "${activeBrand.name}" to local Guest Community Hub.`);
                  window.setTimeout(() => setPublishedToast(null), 2800);
                }}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-xs font-medium text-white bg-[#0D2C5B] border border-[#164A99] hover:border-[#19E660] rounded-md transition-colors whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5 text-[#609EFB]" aria-hidden="true" />
                Publish Active Brand to Hub
              </button>
              <PWAInstallButton variant="hero" />
            </div>
          </div>

          {/* 1-Click AI-Origin Sample Triggers */}
          <div className="pt-3 border-t border-[#164A99]/60 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#A2C0EB] text-[11px] font-medium">
              Instant studio showcases:
            </span>
            {onOpenInteriorsStudio && (
              <button
                type="button"
                data-testid="hub-open-interiors-btn"
                onClick={onOpenInteriorsStudio}
                className="min-h-[40px] md:min-h-0 px-3 py-1.5 text-[11px] font-semibold bg-white hover:bg-[#F7F6F2] border border-white text-[#18181B] rounded transition-colors inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                <span>Preloaded Drawing → Kids Wallpaper, Adult Paintings, EXIF & IP PDFs</span>
                <ArrowRight className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
            {onOpenScrollytelling && (
              <button
                type="button"
                data-testid="hub-open-scrollytelling-btn"
                onClick={onOpenScrollytelling}
                className="min-h-[40px] md:min-h-0 px-3 py-1.5 text-[11px] font-semibold bg-[#752C2D] hover:bg-[#5E2324] border border-[#9E4546] text-white rounded transition-colors inline-flex items-center gap-1.5"
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sharon House of Us → Scrollytelling Exemplar (d3 / GSAP / CSS)</span>
                <ArrowRight className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              data-testid="hub-demo-sharon-png"
              disabled={isDecomposing}
              onClick={() =>
                runInstantDemoSample(
                  '/assets/aistudio/image_2aadfdf1.png',
                  'KS Editorial Monogram Trace',
                  224,
                  2
                )
              }
              className="min-h-[40px] md:min-h-0 px-3 py-1.5 text-[11px] font-medium bg-[#0D2C5B] hover:bg-[#113A78] border border-[#164A99] text-[#E7EEF8] rounded transition-colors"
            >
              Trace Editorial PNG Monogram
            </button>
            <button
              type="button"
              data-testid="hub-demo-aktops-brand"
              onClick={() => onSwitchBrandAndTab('aktops', 'mockups', 'aktops-collection-hub')}
              className="min-h-[40px] md:min-h-0 px-3 py-1.5 text-[11px] font-medium bg-[#0D2C5B] hover:bg-[#113A78] border border-[#164A99] text-[#51EC86] rounded transition-colors"
            >
              Explore ANDIEKOBBIETECH Male + Female Pack
            </button>
            <button
              type="button"
              onClick={() => onSwitchBrandAndTab('nostalgia', 'layers')}
              className="min-h-[40px] md:min-h-0 px-3 py-1.5 text-[11px] font-medium bg-[#0D2C5B] hover:bg-[#113A78] border border-[#164A99] text-[#E7EEF8] rounded transition-colors"
            >
              Inspect Nostalgia ChatGPT-to-PDF Vectors
            </button>
            <button
              type="button"
              data-testid="hub-demo-uk-billboards"
              onClick={() => onSwitchBrandAndTab(activeBrand.id, 'mockups', 'uk-tube-16sheet')}
              className="min-h-[40px] md:min-h-0 px-3 py-1.5 text-[11px] font-semibold bg-[#1C381D] hover:bg-[#244825] border border-[#3E6B40] text-white rounded transition-colors"
            >
              London Tube &amp; UK Billboards Guide (6)
            </button>
            {onLaunchVectorTraceTour && (
              <button
                type="button"
                data-testid="hub-vector-trace-tour-btn"
                onClick={onLaunchVectorTraceTour}
                className="min-h-[40px] md:min-h-0 px-3 py-1.5 text-[11px] font-semibold bg-[#06152C] hover:bg-[#113A78] border border-[#51EC86] text-[#51EC86] rounded transition-colors inline-flex items-center gap-1.5"
              >
                <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>How to Upload &amp; Clean Trace (5-Step Guide)</span>
              </button>
            )}
          </div>

          {decomposeError && (
            <div className="px-3.5 py-2 rounded bg-[#3A1214] border border-[#FF5555]/50 text-xs text-[#FFD6D6]">
              {decomposeError}
            </div>
          )}

          {publishedToast && (
            <div className="px-3.5 py-2 rounded bg-[#0C3521] border border-[#19E660]/60 text-xs text-[#C6F1D5] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#19E660] shrink-0" aria-hidden="true" />
              <span>{publishedToast}</span>
            </div>
          )}

          {/* Live Visual Semantics Analysis Result Panel (Appears immediately on upload!) */}
          {instantDrop && (
            <div
              data-testid="hub-instant-semantics-result"
              className="rounded-md bg-[#06152C] border border-[#19E660]/60 p-4 space-y-4"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-20 h-16 rounded border border-[#164A99] p-1.5 flex items-center justify-center shrink-0 strata-svg-stage"
                    style={{ backgroundColor: instantDrop.semantics.recommendedBackdropHex }}
                    dangerouslySetInnerHTML={{ __html: instantDrop.trace.svg }}
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-white truncate">
                        {instantDrop.name}
                      </span>
                      <span className="text-[11px] font-mono text-[#19E660]">
                        {instantDrop.trace.totalPathCount} Bezier paths ·{' '}
                        {instantDrop.trace.elementGroupCount ?? instantDrop.trace.plates.length} editable elements ·{' '}
                        {instantDrop.trace.plates.length} spot plates
                      </span>
                    </div>
                    <p className="text-xs text-[#CADAF2] mt-0.5">
                      <strong className="text-white">Visual Semantics:</strong>{' '}
                      {instantDrop.semantics.archetypeLabel} · {instantDrop.semantics.dominantHueFamily} · Optimal ground:{' '}
                      {instantDrop.semantics.recommendedBackdropLabel}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    data-testid="hub-edit-elements-btn"
                    data-tour="hub-edit-elements"
                    onClick={() => handleOpenInstantDropInStudio(false, 'layers')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#164A99] hover:bg-[#1D5BB8] rounded-md transition-colors whitespace-nowrap"
                  >
                    <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                    Clean &amp; Edit Elements
                  </button>
                  <button
                    type="button"
                    data-testid="hub-download-ukipo-pdf-btn"
                    data-tour="hub-download-pdf"
                    onClick={handleDownloadInstantDropPdf}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#11181C] bg-white hover:bg-[#F2F4F6] rounded-md transition-colors whitespace-nowrap"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Download 9-Sheet PDF
                  </button>
                  <button
                    type="button"
                    data-testid="hub-open-decomposed-btn"
                    onClick={() => handleOpenInstantDropInStudio(true, 'mockups')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#080808] bg-[#19E660] hover:bg-[#35E973] rounded-md transition-colors whitespace-nowrap"
                  >
                    <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Open &amp; Publish to Hub
                  </button>
                  <button
                    type="button"
                    onClick={() => setInstantDrop(null)}
                    className="px-2.5 py-2 text-xs text-[#A2C0EB] hover:text-white"
                  >
                    Clear
                  </button>
                </div>
              </div>

              {/* Inline HD Trace Calibration Strip */}
              {!instantDrop.isSvgUpload && instantDrop.sourceUrl && (
                <div
                  data-testid="hub-trace-calibration-bar"
                  className="bg-[#091F40] border border-[#164A99] rounded-md px-3 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px]"
                >
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#E7EEF8]">
                    <Sliders className="w-3.5 h-3.5 text-[#51EC86]" aria-hidden="true" />
                    Separation Quality
                  </span>

                  <div
                    data-tour="hub-res-group"
                    className="inline-flex items-center gap-1"
                  >
                    {[
                      { value: 640, label: '640px' },
                      { value: 1120, label: '1120px HD' },
                      { value: 1440, label: '1440px Ultra' },
                      { value: 2048, label: '2048px TTF' },
                    ].map((res) => {
                      const active = (hubTraceOpts.targetMaxDim ?? 2048) === res.value;
                      return (
                        <button
                          key={res.value}
                          type="button"
                          data-testid={`hub-res-${res.value}`}
                          disabled={isDecomposing}
                          onClick={() =>
                            handleRecalibrateInstantDrop({ targetMaxDim: res.value })
                          }
                          className={`px-2 py-1 rounded border text-[10px] font-medium transition-colors ${
                            active
                              ? 'bg-[#19E660] border-[#19E660] text-[#080808]'
                              : 'bg-[#06152C] border-[#164A99] text-[#CADAF2] hover:border-[#51EC86]'
                          }`}
                        >
                          {res.label}
                        </button>
                      );
                    })}
                  </div>

                  <div
                    data-tour="hub-plates-group"
                    className="inline-flex flex-wrap items-center gap-3"
                  >
                    <div className="inline-flex items-center gap-1.5">
                      <span className="text-[#A2C0EB]">Plates:</span>
                      {[1, 2, 3, 4].map((count) => {
                        const active = hubTraceOpts.plateCount === count;
                        return (
                          <button
                            key={count}
                            type="button"
                            data-testid={`hub-plates-${count}`}
                            disabled={isDecomposing}
                            onClick={() =>
                              handleRecalibrateInstantDrop({ plateCount: count })
                            }
                            className={`w-6 h-6 rounded border text-[10px] font-mono font-semibold transition-colors ${
                              active
                                ? 'bg-white border-white text-[#080808]'
                                : 'bg-[#06152C] border-[#164A99] text-[#CADAF2] hover:border-white'
                            }`}
                          >
                            {count}
                          </button>
                        );
                      })}
                    </div>

                    <div className="inline-flex rounded border border-[#164A99] bg-[#06152C] overflow-hidden">
                      {[
                        { id: 'elements' as const, label: 'Smart Elements' },
                        { id: 'plates' as const, label: 'Plates Only' },
                      ].map((mode) => {
                        const active = (hubTraceOpts.separationMode ?? 'elements') === mode.id;
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            data-testid={`hub-sep-${mode.id}`}
                            disabled={isDecomposing}
                            onClick={() =>
                              handleRecalibrateInstantDrop({ separationMode: mode.id })
                            }
                            className={`px-2 py-1 text-[10px] font-medium transition-colors ${
                              active
                                ? 'bg-[#164A99] text-white'
                                : 'text-[#A2C0EB] hover:text-white'
                            }`}
                          >
                            {mode.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <label
                    data-tour="hub-color-to-alpha"
                    className="inline-flex items-center gap-1.5 text-[#CADAF2] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      data-testid="hub-color-to-alpha-toggle"
                      checked={hubTraceOpts.colorToAlpha !== false}
                      onChange={(e) =>
                        handleRecalibrateInstantDrop({ colorToAlpha: e.target.checked })
                      }
                      className="accent-[#19E660]"
                    />
                    <span>Color-to-Alpha matte</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-[#CADAF2] ml-auto">
                    <span>Paper strip</span>
                    <input
                      type="range"
                      min={185}
                      max={250}
                      value={hubTraceOpts.bgThreshold}
                      onChange={(e) =>
                        handleRecalibrateInstantDrop(
                          { bgThreshold: Number(e.target.value) },
                          160
                        )
                      }
                      className="w-24 accent-[#19E660]"
                    />
                    <span className="font-mono text-[10px] text-white w-7">
                      {hubTraceOpts.bgThreshold}
                    </span>
                  </label>

                  {onLaunchVectorTraceTour && (
                    <button
                      type="button"
                      data-testid="hub-calibration-tour-btn"
                      onClick={onLaunchVectorTraceTour}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#164A99] bg-[#06152C] hover:border-[#51EC86] text-[#51EC86] text-[10px] font-semibold transition-colors whitespace-nowrap"
                    >
                      <HelpCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>Why 1440px &amp; Alpha?</span>
                    </button>
                  )}
                </div>
              )}

              {/* Top 4 Auto-Matched HD Mockup Instant Previews */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {instantDrop.semantics.topMockupMatches.slice(0, 4).map((match) => (
                  <div
                    key={match.scene.id}
                    className="rounded-md overflow-hidden border border-[#164A99] bg-[#091F40] flex flex-col"
                  >
                    <div className="relative aspect-[4/3] bg-[#0E1015] overflow-hidden">
                      <img
                        src={match.scene.imageSrc}
                        alt={match.scene.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div
                        className="strata-svg-stage absolute pointer-events-none"
                        style={{
                          left: `${match.scene.placement.centerX}%`,
                          top: `${match.scene.placement.centerY}%`,
                          width: `${match.scene.placement.widthPct}%`,
                          transform: 'translate(-50%, -50%)',
                          filter:
                            match.scene.isDarkSurface &&
                            instantDrop.semantics.polarity === 'light-ground'
                              ? 'invert(1) brightness(1.15)'
                              : undefined,
                        }}
                        dangerouslySetInnerHTML={{ __html: instantDrop.trace.svg }}
                      />
                    </div>
                    <div className="p-2.5">
                      <div className="flex items-center justify-between gap-1.5 text-[11px]">
                        <span className="font-semibold text-white truncate">
                          {match.scene.shortLabel}
                        </span>
                        <StudioTooltip
                          label={`${match.fitTier.label} · ~${match.contrastRatio.toFixed(1)}:1 contrast`}
                          hint={`${match.fitTier.description} Rule-based preview guide (${match.recommendedInkMode} ink mode).`}
                          side="top"
                        >
                          <span
                            data-testid={`hub-drop-fit-badge-${match.scene.id}`}
                            className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[10px] font-medium whitespace-nowrap shrink-0 cursor-help ${match.fitTier.darkBadgeClasses}`}
                          >
                            {match.fitTier.shortLabel}
                          </span>
                        </StudioTooltip>
                      </div>
                      <p className="text-[10px] text-[#A2C0EB] line-clamp-2 mt-0.5">
                        {match.reason}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Section 1: Featured Decomposed Brand Systems (AI-to-Vector Showcase) */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#11181C]">
                Featured Brand Systems &amp; Collections
              </h2>
              <p className="text-xs text-[#5A6570] mt-0.5">
                Complete brand packs converted from raw imagery &amp; design specs into editable vector layers, UKIPO sheets, and HD mockups.
              </p>
            </div>
            <span className="text-xs font-mono text-[#68737D] tabular-nums">
              {brands.length} loaded workspaces · Guest Mode
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {featuredPacks.map((pack) => (
              <div
                key={pack.id}
                className="group bg-white border border-[#E4E6E8] hover:border-[#11181C] rounded-md overflow-hidden flex flex-col transition-colors"
              >
                <div className="relative h-40 bg-[#0E1015] overflow-hidden">
                  <img
                    src={pack.previewImage}
                    alt={pack.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-200"
                  />
                  <div className="absolute bottom-0 inset-x-0 px-3 py-1.5 bg-[#0E1015]/90 border-t border-white/15 text-[11px] font-mono text-white truncate">
                    {pack.collectionMeta}
                  </div>
                </div>
                <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-semibold text-[#11181C] leading-snug">
                      {pack.title}
                    </h3>
                    <p className="text-[11px] text-[#5A6570] mt-1 leading-relaxed">
                      {pack.subtitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onSwitchBrandAndTab(pack.brandId, pack.targetTab, pack.targetSceneId)
                    }
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#11181C] bg-[#F2F4F6] hover:bg-[#11181C] hover:text-white rounded transition-colors"
                  >
                    Open Brand Pack
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Strata Studio Self-Dogfooded Identity Spotlight (4 Variations + 9-Sheet UKIPO Audit PDF) */}
          <div
            data-testid="hub-strata-identity-spotlight"
            className="bg-[#F7F5F0] border border-[#D8DCE0] rounded-lg overflow-hidden"
          >
            <div className="h-1 bg-[#B38B4D]" aria-hidden="true" />
            <div className="p-4 lg:p-5 flex flex-col lg:flex-row lg:items-center gap-5">
              <div className="flex-1 min-w-0 space-y-2">
                <p className="text-[11px] font-mono font-semibold text-[#C4422C]">
                  Self-dogfooded platform identity · Classes 9, 16, 25, 35, 42
                </p>
                <h3 className="font-display text-lg font-bold text-[#0D1114] tracking-tight">
                  Strata Studio — 4 Gallery Logo Variations &amp; 9-Sheet UKIPO Audit Pack
                </h3>
                <p className="text-xs text-[#4A5560] leading-relaxed max-w-2xl">
                  Built entirely inside Strata Studio on an exact 2:1 isometric lattice (26.565°) with zero embedded rasters, a full 4-plate spot separation spec, Pantone/CMYK/WCAG audit sheet, optical scaling ladder, and statutory 80×80 mm TM3 representation boxes.
                </p>
                <div className="pt-1 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    data-testid="hub-open-strata-identity"
                    onClick={() => onSwitchBrandAndTab('strata', 'brandkit')}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#1C381D] hover:bg-[#142915] rounded-md transition-colors whitespace-nowrap"
                  >
                    Inspect 4 Marks &amp; Layers
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <a
                    href={STRATA_UKIPO_PDF_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-[#0D1114] bg-white border border-[#D8DCE0] hover:border-[#0D1114] rounded-md transition-colors whitespace-nowrap"
                  >
                    Open 9-Sheet Audit PDF
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 shrink-0 lg:w-[400px]">
                {STRATA_LOGO_VARIATIONS.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => onSwitchBrandAndTab('strata', 'brandkit')}
                    title={`${v.name} — ${v.role}`}
                    className="bg-white border border-[#D8DCE0] hover:border-[#0D1114] rounded-md p-1.5 aspect-square flex flex-col items-center justify-center transition-colors"
                  >
                    <img
                      src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(v.svg)}`}
                      alt={v.name}
                      className="w-full h-full object-contain"
                    />
                    <span className="text-[9px] font-mono text-[#5B6670] mt-0.5 truncate max-w-full">
                      {v.indexLabel.replace('VAR. ', 'V')}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Canva-Pro-Style Universal HD Mockup Marketplace (Live Preview with Active Brand!) */}
        <section className="space-y-4 pb-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-3 border-b border-[#E4E6E8]">
            <div>
              <h2 className="text-base font-semibold text-[#11181C]">
                HD Studio Mockup Marketplace — Live Previewing{' '}
                <span style={{ color: activeBrand.accentHex }}>{previewBrandLabel}</span>
              </h2>
              <p className="text-xs text-[#5A6570] mt-0.5">
                Semantic profile: <strong className="text-[#11181C]">{(instantDrop?.semantics ?? activeBrandSemantics).archetypeLabel}</strong> · Sorted automatically by visual compatibility. Click any HD mockup to customize and export at 2× PNG.
              </p>
            </div>

            <div className="relative w-full md:w-64 shrink-0">
              <Search
                className="w-3.5 h-3.5 text-[#68737D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search hoodies, bags, caps..."
                aria-label="Search HD mockup templates"
                className="w-full h-9 pl-8 pr-3 text-xs bg-white border border-[#D8DCE0] rounded-md text-[#11181C] focus:outline-none focus:border-[#11181C]"
              />
            </div>
          </div>

          {/* Interactive Category Filter Bar */}
          <div
            role="tablist"
            aria-label="Mockup template categories"
            className="flex flex-wrap items-center gap-1.5"
          >
            {CATEGORY_TABS.map((cat) => {
              const active = categoryFilter === cat.id;
              const count =
                cat.id === 'guest-uploads'
                  ? guestSubmissions.length
                  : cat.id === 'all'
                    ? universalCatalog.length
                    : universalCatalog.filter((s) => s.hubCategory === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#11181C] text-white'
                      : 'bg-white border border-[#E4E6E8] text-[#5A6570] hover:text-[#11181C] hover:border-[#C5CCD2]'
                  }`}
                >
                  {cat.label}{' '}
                  <span className="font-mono text-[10px] opacity-75 ml-0.5">{count}</span>
                </button>
              );
            })}
          </div>

          {/* Match Guide Legend */}
          {categoryFilter !== 'guest-uploads' && (
            <div
              data-testid="hub-match-guide-legend"
              className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2 bg-[#FAF9F6] border border-[#E4E6E8] rounded-md text-[11px] text-[#5A6570]"
            >
              <span className="font-semibold text-[#11181C] whitespace-nowrap">
                Match guide:
              </span>
              {FIT_TIER_GUIDE.map((tier) => (
                <StudioTooltip
                  key={tier.key}
                  label={tier.label}
                  hint={`${tier.description} Estimated using polarity & contrast rules for quick previews.`}
                  side="top"
                >
                  <span
                    className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[10px] font-medium whitespace-nowrap cursor-help ${tier.badgeClasses}`}
                  >
                    {tier.label}
                  </span>
                </StudioTooltip>
              ))}
              <span className="text-[10px] text-[#68737D] sm:ml-auto">
                Rule-based preview estimate · hover any badge for contrast details
              </span>
            </div>
          )}

          {/* Guest Community Uploads View */}
          {categoryFilter === 'guest-uploads' ? (
            guestSubmissions.length === 0 ? (
              <div className="bg-white border border-[#E4E6E8] rounded-md p-10 text-center space-y-2">
                <Sparkles className="w-6 h-6 mx-auto text-[#68737D]" aria-hidden="true" />
                <p className="text-sm font-semibold text-[#11181C]">
                  No Guest Community Uploads Yet
                </p>
                <p className="text-xs text-[#5A6570] max-w-md mx-auto">
                  Upload any ChatGPT or raster logo above or click &quot;Publish Active Brand to Hub&quot; to share it into your local Guest Marketplace gallery (persisted in browser storage &amp; portable .strata archives).
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {guestSubmissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="bg-white border border-[#E4E6E8] rounded-md overflow-hidden flex flex-col"
                  >
                    <div
                      className="h-44 p-4 flex items-center justify-center strata-svg-stage"
                      style={{
                        backgroundColor:
                          sub.polarity === 'dark-ground' ? '#0E1015' : '#FAF7F2',
                      }}
                      dangerouslySetInnerHTML={{ __html: sub.svgPreview }}
                    />
                    <div className="p-3.5 border-t border-[#EFEFEF] space-y-2">
                      <div>
                        <div className="text-xs font-semibold text-[#11181C] truncate">
                          {sub.brandName}
                        </div>
                        <div className="text-[11px] text-[#5A6570] truncate mt-0.5">
                          {sub.archetypeLabel} · {new Date(sub.publishedAt).toLocaleDateString()}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onSwitchBrandAndTab(sub.brandId, 'mockups', sub.recommendedSceneId)
                        }
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#11181C] hover:bg-[#242F36] rounded transition-colors"
                      >
                        <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                        Open in Studio
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            /* Live-Composited 14-Template HD Marketplace Grid */
            <div
              data-testid="hub-mockup-marketplace-grid"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              {filteredCatalog.map((scene) => {
                const match = matchBySceneId.get(scene.id);
                const needsLightInvert =
                  Boolean(scene.isDarkSurface) &&
                  (instantDrop?.semantics ?? activeBrandSemantics).polarity === 'light-ground' &&
                  activeBrand.id !== 'aktops';

                return (
                  <div
                    key={scene.id}
                    className="group bg-white border border-[#E4E6E8] hover:border-[#11181C] rounded-md overflow-hidden flex flex-col transition-colors"
                  >
                    <div className="relative aspect-[4/3] bg-[#0E1015] overflow-hidden">
                      <img
                        src={scene.imageSrc}
                        alt={scene.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                      />

                      {/* Primary Live Vector Stamp */}
                      <div
                        className="strata-svg-stage absolute pointer-events-none"
                        style={{
                          left: `${scene.placement.centerX}%`,
                          top: `${scene.placement.centerY}%`,
                          width: `${scene.placement.widthPct}%`,
                          transform: `translate(-50%, -50%)${
                            scene.placement.rotateDeg
                              ? ` rotate(${scene.placement.rotateDeg}deg)`
                              : ''
                          }`,
                          opacity: scene.crestOpacity,
                          mixBlendMode: scene.blendMode,
                          filter: needsLightInvert ? 'invert(1) brightness(1.1)' : undefined,
                        }}
                        dangerouslySetInnerHTML={{ __html: previewSvgForCards }}
                      />

                      {/* Synchronized Extra Placements (Women's 3-Piece Set, Cap+Beanie, Desk Kit) */}
                      {scene.extraPlacements?.map((zone, idx) => (
                        <div
                          key={`${scene.id}-extra-${idx}`}
                          className="strata-svg-stage absolute pointer-events-none"
                          style={{
                            left: `${zone.centerX}%`,
                            top: `${zone.centerY}%`,
                            width: `${zone.widthPct}%`,
                            transform: `translate(-50%, -50%)${
                              zone.rotateDeg ? ` rotate(${zone.rotateDeg}deg)` : ''
                            }`,
                            opacity: zone.opacity ?? scene.crestOpacity,
                            mixBlendMode: scene.blendMode,
                            filter: needsLightInvert ? 'invert(1) brightness(1.1)' : undefined,
                          }}
                          dangerouslySetInnerHTML={{ __html: previewSvgForCards }}
                        />
                      ))}
                    </div>

                    <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-xs font-semibold text-[#11181C] truncate">
                            {scene.label}
                          </h3>
                          {match && (
                            <StudioTooltip
                              label={`${match.fitTier.label} · ~${match.contrastRatio.toFixed(1)}:1 contrast`}
                              hint={`${match.fitTier.description} Suggested ink mode: ${match.recommendedInkMode}. Preview guide only — not a lab print proof.`}
                              side="top"
                            >
                              <span
                                data-testid={`hub-fit-badge-${scene.id}`}
                                className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[10px] font-medium whitespace-nowrap shrink-0 cursor-help ${match.fitTier.badgeClasses}`}
                              >
                                {match.fitTier.label}
                              </span>
                            </StudioTooltip>
                          )}
                        </div>
                        <p className="text-[11px] text-[#68737D] mt-0.5">
                          {scene.collectionTag ?? 'HD Studio Mockup'}
                          {scene.extraPlacements
                            ? ` · ${scene.extraPlacements.length + 1} synced print zones`
                            : ''}
                        </p>
                        {match && (
                          <p className="text-[11px] text-[#5A6570] mt-1.5 leading-snug line-clamp-2">
                            {match.reason}
                          </p>
                        )}
                      </div>

                      <StudioTooltip
                        label={`Apply ${previewBrandLabel} to ${scene.label}`}
                        hint="Opens in interactive HD Mockup Studio with drag, zoom & 2× PNG export"
                      >
                        <button
                          type="button"
                          data-testid={`hub-apply-mockup-${scene.id}`}
                          onClick={() => {
                            if (instantDrop) {
                              handleOpenInstantDropInStudio(false);
                            } else {
                              onApplyMockupToActiveBrand(scene.id, match?.recommendedInkMode);
                            }
                          }}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#11181C] bg-[#F2F4F6] hover:bg-[#11181C] hover:text-white rounded transition-colors"
                        >
                          Customize HD Mockup
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </StudioTooltip>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
