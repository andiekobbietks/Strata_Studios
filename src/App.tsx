import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type * as pdfjsLib from 'pdfjs-dist';
import {
  BRAND_PROFILES,
  BRAND_PROFILE_LIST,
  type BrandId,
  type BrandProfile,
} from './data/brandProfiles';
import type { EditionPresetId, SpotPlateId } from './data/nostalgiaCrest';
import {
  DEFAULT_TM3_BY_BRAND,
  DEFAULT_UKIPO_CITATIONS,
  createDefaultApproval,
  type CitationEntry,
  type ClientApprovalRecord,
  type UkipoTm3FilingMeta,
} from './data/ukipoKnowledgeHub';
import {
  alignLayersByBounds,
  applyEditionPreset,
  applySpotPlateIsolation,
  isDropShadowVisible,
  moveLayerIndex,
  reorderLayer,
  resetLayersTransform,
  selectAllVisibleLayers,
  setDropShadowVisibility,
  toggleLayerLock,
  toggleLayerMultiSelect,
  toggleLayerVisibility,
  updateLayerProperties,
  updateLayerTransform,
  updateTextCopy,
  updateTextStyle,
  type CanvasRenderSettings,
  type LayerAlignMode,
  type LayerBounds,
  type SvgLayerItem,
  type SvgTextItem,
} from './utils/svgLayerEngine';
import {
  buildCompiledSvg,
  compileBlackFilmSvg,
  exportSvgAsPng,
  parseEditableSvgDocument,
  triggerSvgDownload,
} from './utils/svgDomBridge';
import {
  renderAllPdfThumbnails,
  renderPdfPageToDataUrl,
  type RenderedPdfPage,
} from './utils/pdfRenderer';
import {
  exportBulkProductionZip,
  type BrandPackMeta,
} from './utils/productionPackExporter';
import {
  buildLiveBrandUkipoPdfBytes,
  downloadLiveUkipoPdf,
  extractVectorLayersFromSvg,
} from './utils/liveSvgToPdf';
import { downloadStrataIdentityAuditPdf } from './utils/strataIdentityPdf';
import { buildBrandGuidelinesPdf } from './utils/brandGuidelinesPdf';
import { buildPrintReadyCmykPdf } from './utils/printReadyPdf';
import { generateLiveLookbookPdf } from './utils/clientLookbookPdf';
import {
  DEFAULT_MOCKUP_WARP,
  type MockupWarpState,
} from './utils/mockupWarpEngine';
import {
  decodeReviewToken,
  extractReviewTokenFromHash,
  type ShareReviewPayload,
} from './utils/shareReviewLink';
import { runPrintAndUkipoPreflight } from './utils/printPreflightEngine';
import {
  STRATA_FORMAT_VERSION,
  downloadStrataArchive,
  loadLocalRestorePoints,
  loadWorkspaceFromLocalStorage,
  saveLocalRestorePoints,
  saveWorkspaceToLocalStorage,
  unpackStrataArchive,
  type LocalRestorePoint,
  type PersistedBrandBundle,
  type StrataWorkspaceSnapshot,
} from './utils/strataPackageFormat';
import {
  createHistoryStack,
  pushHistorySnapshot,
  redoHistorySnapshot,
  undoHistorySnapshot,
  type HistoryStack,
} from './utils/historyStack';
import { ONBOARDING_CHECKLIST_ITEMS, startUkOohTour } from './utils/driverTourEngine';
import type {
  MockupPrintZoneId,
  MockupSceneId,
  TshirtShadeId,
} from './data/mockupScenes';
import { isUkOohSceneId, type UkOohAudienceMode } from './data/ukOohGuide';
import { StudioHeader, type WorkspaceTab } from './components/StudioHeader';
import { HumanContributionMap } from './components/HumanContributionMap';
import { UkipoSourceLibrary } from './components/UkipoSourceLibrary';
import { BrandSwitcherBar } from './components/BrandSwitcherBar';
import { LayerStackPanel } from './components/LayerStackPanel';
import { PdfSheetsPanel, type PdfSourceMode } from './components/PdfSheetsPanel';
import { TextCopyPanel } from './components/TextCopyPanel';
import type { RasterLayerItem } from './components/RasterStackPanel';
import {
  ArtboardCanvas,
  type ArtboardViewMode,
  type ArtworkMode,
} from './components/ArtboardCanvas';
import { LayerInspectorPanel } from './components/LayerInspectorPanel';
import { MockupsPanel, type MockupInkMode } from './components/MockupsPanel';
import {
  MockupViewport,
  renderMockupCompositeToPng,
  resolveMockupCrestSvg,
} from './components/MockupViewport';
import { BrandKitPanel } from './components/BrandKitPanel';
import { BrandKitViewport, type BrandKitSubView } from './components/BrandKitViewport';
import { BrandOnboardingWizardModal } from './components/BrandOnboardingWizardModal';
import { RestorePointModal } from './components/RestorePointModal';
import { ClientPitchModal } from './components/ClientPitchModal';
import { StudioGuideModal } from './components/StudioGuideModal';
import { AboutStrataModal } from './components/AboutStrataModal';
import { KeyboardShortcutsModal } from './components/KeyboardShortcutsModal';
import {
  loadCustomShortcuts,
  matchesShortcut,
  type ShortcutBinding,
  type StudioShortcutAction,
} from './utils/keyboardShortcuts';
import {
  TemplateMarketplaceHub,
  type GuestHubSubmission,
} from './components/TemplateMarketplaceHub';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import {
  InteriorsWallpaperStudio,
  type PendingInteriorsTourRequest,
} from './components/InteriorsWallpaperStudio';
import { Layers, SlidersHorizontal, X } from 'lucide-react';

const GUEST_HUB_STORAGE_KEY = 'strata_studio_guest_hub_v1';

function loadGuestHubSubmissions(): GuestHubSubmission[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(GUEST_HUB_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveGuestHubSubmissions(items: GuestHubSubmission[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GUEST_HUB_STORAGE_KEY, JSON.stringify(items.slice(0, 24)));
  } catch {
    // Ignore storage quota errors in guest demo
  }
}

interface WorkspaceDocumentSlot {
  baseSvg: string;
  layers: SvgLayerItem[];
  textItems: SvgTextItem[];
  sourceLabel: string;
  selectedLayerId: string | null;
  pathCount: number | null;
}

interface BrandWorkspaceBundle {
  artworkMode: ArtworkMode;
  editableDoc: WorkspaceDocumentSlot;
  exactDoc: WorkspaceDocumentSlot | null;
  settings: CanvasRenderSettings;
  mockupScene: MockupSceneId;
  tshirtShade: TshirtShadeId;
  mockupInkMode: MockupInkMode;
}

const INITIAL_SETTINGS: CanvasRenderSettings = {
  presetId: 'billboard-full',
  canvasBg: '#FFFFFF',
  checkerboard: true,
  wireframe: false,
  monochromeInk: null,
  activePlate: 'all',
};

function createEditableSlot(profile: BrandProfile): WorkspaceDocumentSlot {
  const parsed = parseEditableSvgDocument(profile.editableTextSvg);
  const applied = applyEditionPreset(
    parsed.layers,
    'billboard-full',
    profile.editionPresets,
    profile.id === 'sharon' || profile.isCustom ? 'ink' : 'green'
  );
  return {
    baseSvg: parsed.sanitizedSvg,
    layers: applied.layers,
    textItems: parsed.textItems,
    sourceLabel: `${profile.name} Editable Text`,
    selectedLayerId:
      applied.layers.find((l) => l.id === profile.defaultSelectedLayerId)?.id ??
      applied.layers[0]?.id ??
      null,
    pathCount: null,
  };
}

function createInlineExactSlot(profile: BrandProfile): WorkspaceDocumentSlot | null {
  if (!profile.exactVectorSvg) return null;
  const parsed = parseEditableSvgDocument(profile.exactVectorSvg);
  const applied = applyEditionPreset(
    parsed.layers,
    'billboard-full',
    profile.editionPresets,
    profile.id === 'sharon' || profile.isCustom ? 'ink' : 'green'
  );
  return {
    baseSvg: parsed.sanitizedSvg,
    layers: applied.layers,
    textItems: parsed.textItems,
    sourceLabel: `${profile.name} Exact Bezier Vectors`,
    selectedLayerId:
      applied.layers.find((l) => l.id === profile.defaultSelectedLayerId)?.id ??
      applied.layers[0]?.id ??
      null,
    pathCount: profile.exactVectorPathCount ?? null,
  };
}

function initialSettingsForProfile(profile: BrandProfile): CanvasRenderSettings {
  const first = profile.editionPresets[0];
  if (!first) return { ...INITIAL_SETTINGS };
  return {
    presetId: first.id,
    canvasBg: first.canvasBg,
    checkerboard: first.checkerboard,
    wireframe: first.wireframe,
    monochromeInk: first.monochromeInk,
    activePlate: 'all',
  };
}

function createBundleForProfile(profile: BrandProfile): BrandWorkspaceBundle {
  return {
    artworkMode: 'exact-pdf',
    editableDoc: createEditableSlot(profile),
    exactDoc: profile.id === 'nostalgia' ? null : createInlineExactSlot(profile),
    settings: initialSettingsForProfile(profile),
    mockupScene: profile.defaultMockupScene,
    tshirtShade: profile.defaultApparelShade,
    mockupInkMode: 'auto',
  };
}

function createInitialBuiltInBundles(): Record<BrandId, BrandWorkspaceBundle> {
  return {
    nostalgia: createBundleForProfile(BRAND_PROFILES.nostalgia),
    sharon: createBundleForProfile(BRAND_PROFILES.sharon),
    aktops: createBundleForProfile(BRAND_PROFILES.aktops),
    strata: createBundleForProfile(BRAND_PROFILES.strata),
  };
}

function hydrateBundlesFromSnapshot(
  savedBundles: Record<string, PersistedBrandBundle> | undefined,
  customBrands: BrandProfile[],
  nostalgiaExactSvg: string | null
): Record<BrandId, BrandWorkspaceBundle> {
  const fresh = createInitialBuiltInBundles();
  const profileMap = new Map<string, BrandProfile>([
    ['nostalgia', BRAND_PROFILES.nostalgia],
    ['sharon', BRAND_PROFILES.sharon],
    ['aktops', BRAND_PROFILES.aktops],
    ['strata', BRAND_PROFILES.strata],
    ...customBrands.map((b) => [b.id, b] as const),
  ]);

  if (!savedBundles) {
    for (const cb of customBrands) {
      fresh[cb.id] = createBundleForProfile(cb);
    }
    return fresh;
  }

  for (const [brandId, saved] of Object.entries(savedBundles)) {
    const profile = profileMap.get(brandId);
    if (!profile) continue;

    const fallbackEditable = createEditableSlot(profile);
    const fallbackExact =
      brandId === 'nostalgia' && nostalgiaExactSvg
        ? (() => {
            const parsed = parseEditableSvgDocument(nostalgiaExactSvg);
            return {
              baseSvg: parsed.sanitizedSvg,
              layers: parsed.layers,
              textItems: parsed.textItems,
              sourceLabel: 'Exact PDF Bezier Vectors',
              selectedLayerId: parsed.layers[0]?.id ?? null,
              pathCount: parsed.layers.reduce((sum, l) => sum + l.pathCount, 0),
            };
          })()
        : createInlineExactSlot(profile);

    const editableBaseSvg = saved.editableDoc?.baseSvg || fallbackEditable.baseSvg;
    const exactBaseSvg = saved.exactDoc?.baseSvg || fallbackExact?.baseSvg || '';

    fresh[brandId] = {
      artworkMode: saved.artworkMode || 'exact-pdf',
      editableDoc: {
        ...fallbackEditable,
        ...saved.editableDoc,
        baseSvg: editableBaseSvg,
      },
      exactDoc: saved.exactDoc
        ? exactBaseSvg
          ? {
              ...saved.exactDoc,
              baseSvg: exactBaseSvg,
            }
          : fallbackExact
        : fallbackExact,
      settings: saved.settings
        ? { ...initialSettingsForProfile(profile), ...saved.settings }
        : initialSettingsForProfile(profile),
      mockupScene: saved.mockupScene || profile.defaultMockupScene,
      tshirtShade: saved.tshirtShade || profile.defaultApparelShade,
      mockupInkMode: saved.mockupInkMode || 'auto',
    };
  }

  // Ensure every custom brand has a bundle
  for (const cb of customBrands) {
    if (!fresh[cb.id]) {
      fresh[cb.id] = createBundleForProfile(cb);
    }
  }

  return fresh;
}

function buildFallbackTm3(profile: BrandProfile): UkipoTm3FilingMeta {
  return (
    DEFAULT_TM3_BY_BRAND[profile.id] ?? {
      applicantName: profile.name,
      markTitle: `${profile.name} Logo Mark`,
      markType: 'Series of 2',
      jurisdiction: 'UKIPO (United Kingdom)',
      niceClasses: [25, 35, 42],
      goodsSummary: profile.ipoClassesSummary,
      seriesNote: 'Full colour master and solid #0B0B0B monochrome representation.',
    }
  );
}

export default function App() {
  // Load initial guest workspace from browser localStorage (no login required)
  const initialSaved = useMemo(() => loadWorkspaceFromLocalStorage(), []);

  const [customBrands, setCustomBrands] = useState<BrandProfile[]>(
    () => initialSaved?.customBrands ?? []
  );

  const allBrands = useMemo(
    () => [...BRAND_PROFILE_LIST, ...customBrands],
    [customBrands]
  );

  const brandById = useMemo(
    () => new Map(allBrands.map((b) => [b.id, b])),
    [allBrands]
  );

  const [activeBrandId, setActiveBrandId] = useState<BrandId>(() => {
    const savedId = initialSaved?.preferences?.activeBrandId;
    if (
      savedId &&
      (savedId === 'nostalgia' ||
        savedId === 'sharon' ||
        savedId === 'aktops' ||
        savedId === 'strata' ||
        initialSaved?.customBrands?.some((b) => b.id === savedId))
    ) {
      return savedId;
    }
    return 'nostalgia';
  });

  const [guestHubSubmissions, setGuestHubSubmissions] = useState<GuestHubSubmission[]>(() =>
    loadGuestHubSubmissions()
  );

  const brand = brandById.get(activeBrandId) ?? BRAND_PROFILES.nostalgia;

  // Independent workspace state per brand
  const [bundles, setBundles] = useState<Record<BrandId, BrandWorkspaceBundle>>(() =>
    hydrateBundlesFromSnapshot(initialSaved?.bundles, initialSaved?.customBrands ?? [], null)
  );

  // Per-brand Undo/Redo History Stacks
  const [historyByBrand, setHistoryByBrand] = useState<
    Record<BrandId, HistoryStack<BrandWorkspaceBundle>>
  >({});

  // Editable UKIPO TM3 metadata, client approvals, CMS citations & onboarding checklist
  const [tm3ByBrand, setTm3ByBrand] = useState<Record<string, UkipoTm3FilingMeta>>(() => ({
    ...DEFAULT_TM3_BY_BRAND,
    ...(initialSaved?.tm3ByBrand ?? {}),
  }));

  const [approvalsByBrand, setApprovalsByBrand] = useState<Record<string, ClientApprovalRecord>>(
    () => initialSaved?.approvalsByBrand ?? {}
  );

  const [citations, setCitations] = useState<CitationEntry[]>(() =>
    initialSaved?.citations && initialSaved.citations.length > 0
      ? initialSaved.citations
      : DEFAULT_UKIPO_CITATIONS
  );

  const [completedChecklistIds, setCompletedChecklistIds] = useState<string[]>(
    () => initialSaved?.preferences?.completedChecklistIds ?? []
  );

  const [restorePoints, setRestorePoints] = useState<LocalRestorePoint[]>(() =>
    loadLocalRestorePoints()
  );
  const [lastAutoSavedAt, setLastAutoSavedAt] = useState<string | null>(
    () => initialSaved?.savedAt ?? null
  );

  // Modals
  const [showNewBrandWizard, setShowNewBrandWizard] = useState(false);
  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [showClientPitch, setShowClientPitch] = useState(false);
  const [showStudioGuide, setShowStudioGuide] = useState(false);
  const [showAboutStrata, setShowAboutStrata] = useState(false);
  const [showKeyboardShortcutsModal, setShowKeyboardShortcutsModal] = useState(false);
  const [customShortcuts, setCustomShortcuts] = useState<
    Record<StudioShortcutAction, ShortcutBinding>
  >(() => loadCustomShortcuts());
  const [pendingInteriorsTour, setPendingInteriorsTour] =
    useState<PendingInteriorsTourRequest | null>(null);

  const nostalgiaExactRef = useRef<{ svg: string; pathCount: number; sourceName: string } | null>(
    null
  );
  const [nostalgiaExactLoading, setNostalgiaExactLoading] = useState<boolean>(true);

  const activeBundle =
    bundles[activeBrandId] ?? createBundleForProfile(brand);
  const {
    artworkMode,
    editableDoc,
    exactDoc,
    settings,
    mockupScene,
    tshirtShade,
    mockupInkMode,
  } = activeBundle;

  const activeHistory = historyByBrand[activeBrandId] ?? createHistoryStack<BrandWorkspaceBundle>();
  const canUndo = activeHistory.past.length > 0;
  const canRedo = activeHistory.future.length > 0;

  const markChecklistMilestone = useCallback((milestoneId: string) => {
    setCompletedChecklistIds((prev) =>
      prev.includes(milestoneId) ? prev : [...prev, milestoneId]
    );
  }, []);

  const updateActiveBundle = useCallback(
    (
      updater: (prev: BrandWorkspaceBundle) => BrandWorkspaceBundle,
      recordHistory = false
    ) => {
      setBundles((all) => {
        const current = all[activeBrandId];
        if (!current) return all;
        const next = updater(current);
        if (recordHistory) {
          setHistoryByBrand((hAll) => ({
            ...hAll,
            [activeBrandId]: pushHistorySnapshot(
              hAll[activeBrandId] ?? createHistoryStack<BrandWorkspaceBundle>(),
              current
            ),
          }));
        }
        return {
          ...all,
          [activeBrandId]: next,
        };
      });
    },
    [activeBrandId]
  );

  // Navigation & artboard view state (default to Template Hub for instant discovery)
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('hub');
  const [brandKitSubView, setBrandKitSubView] = useState<BrandKitSubView>('kit');
  const [viewMode, setViewMode] = useState<ArtboardViewMode>('svg');
  const [zoom, setZoom] = useState<number>(1);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [mobileDrawer, setMobileDrawer] = useState<'none' | 'tools' | 'inspector'>('none');

  // Multi-select vector canvas state
  const [selectedLayerIds, setSelectedLayerIds] = useState<string[]>([]);
  const layerBoundsRef = useRef<{
    bounds: Record<string, LayerBounds>;
    artboard: { width: number; height: number };
  }>({ bounds: {}, artboard: { width: 800, height: 640 } });

  // Mockups 2D/3D, print zone, lighting blend & warp state
  const [mockupScale, setMockupScale] = useState<number>(1);
  const [mockupOffsetX, setMockupOffsetX] = useState<number>(0);
  const [mockupOffsetY, setMockupOffsetY] = useState<number>(0);
  const [mockupMode, setMockupMode] = useState<'2d' | '3d'>('2d');
  const [activePrintZone, setActivePrintZone] = useState<MockupPrintZoneId>('front');
  const [mockupWarp, setMockupWarp] = useState<MockupWarpState>(DEFAULT_MOCKUP_WARP);
  const [isExportingMockup, setIsExportingMockup] = useState<boolean>(false);
  const [isExportingLookbook, setIsExportingLookbook] = useState<boolean>(false);
  const [ukOohGuideOpen, setUkOohGuideOpen] = useState<boolean>(false);
  const [ukOohAudienceMode, setUkOohAudienceMode] = useState<UkOohAudienceMode>('teen');
  const [ukOohSafeZones, setUkOohSafeZones] = useState<boolean>(false);

  // Read-only shared client review link (#review=) state
  const [sharedReview, setSharedReview] = useState<ShareReviewPayload | null>(null);
  const [sharedReviewError, setSharedReviewError] = useState<string | null>(null);

  useEffect(() => {
    const parseHash = () => {
      const token = extractReviewTokenFromHash(window.location.hash);
      if (!token) {
        setSharedReview(null);
        setSharedReviewError(null);
        return;
      }
      const res = decodeReviewToken(token);
      if (res.ok) {
        setSharedReview(res.payload);
        setSharedReviewError(null);
      } else {
        setSharedReview(null);
        setSharedReviewError(res.error);
      }
    };
    parseHash();
    window.addEventListener('hashchange', parseHash);
    return () => window.removeEventListener('hashchange', parseHash);
  }, []);

  // Bulk ZIP export state
  const [isZipping, setIsZipping] = useState<boolean>(false);

  // PDF browser state
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pdfSourceMode, setPdfSourceMode] = useState<PdfSourceMode>('ukipo-pack');
  const [pdfPages, setPdfPages] = useState<RenderedPdfPage[]>([]);
  const [pdfLoading, setPdfLoading] = useState<boolean>(true);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [selectedPage, setSelectedPage] = useState<number>(1);
  const [sourcePreviewUrl, setSourcePreviewUrl] = useState<string | null>(null);
  const [customSourceName, setCustomSourceName] = useState<string | null>(null);
  const [customSourceUrl, setCustomSourceUrl] = useState<string | null>(null);
  const [customSourceMime, setCustomSourceMime] = useState<string>('image/png');

  // Nano Banana 3 generation controls & raster stack state
  const [prompt, setPrompt] = useState<string>(
    BRAND_PROFILES.nostalgia.productionSheets[0].recommendedPrompt
  );
  const [aspectRatio, setAspectRatio] = useState<string>('1:1');
  const [isGenerating, setIsGenerating] = useState<
    'svg' | 'raster' | 'cutout' | null
  >(null);
  const [rasterLayers, setRasterLayers] = useState<RasterLayerItem[]>([]);

  // Active document slot resolver
  const activeDoc =
    artworkMode === 'exact-pdf' && exactDoc ? exactDoc : editableDoc;

  const activeTm3 = tm3ByBrand[brand.id] ?? buildFallbackTm3(brand);
  const activeApproval = approvalsByBrand[brand.id] ?? createDefaultApproval();

  const preflightReport = useMemo(
    () =>
      runPrintAndUkipoPreflight({
        brand,
        layers: activeDoc.layers,
        settings,
        tm3Meta: activeTm3,
        hasVectorPaths: activeDoc.layers.some((l) => l.pathCount > 0 || l.textCount > 0),
      }),
    [brand, activeDoc.layers, settings, activeTm3]
  );

  // Build current workspace snapshot for auto-save, restore points & .strata exports
  const buildCurrentSnapshot = useCallback((): StrataWorkspaceSnapshot => {
    const now = new Date().toISOString();
    return {
      formatVersion: STRATA_FORMAT_VERSION,
      savedAt: now,
      preferences: {
        activeBrandId,
        completedChecklistIds,
        preferredExportScale: 2,
        lastSavedAt: now,
      },
      customBrands,
      bundles: bundles as Record<string, PersistedBrandBundle>,
      tm3ByBrand,
      approvalsByBrand,
      citations,
    };
  }, [
    activeBrandId,
    completedChecklistIds,
    customBrands,
    bundles,
    tm3ByBrand,
    approvalsByBrand,
    citations,
  ]);

  // Debounced auto-save to browser localStorage in Guest Mode
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const snap = buildCurrentSnapshot();
      if (saveWorkspaceToLocalStorage(snap)) {
        setLastAutoSavedAt(snap.savedAt);
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [buildCurrentSnapshot]);

  const updateActiveDoc = useCallback(
    (
      updater: (prev: WorkspaceDocumentSlot) => WorkspaceDocumentSlot,
      recordHistory = false
    ) => {
      updateActiveBundle((bundle) => {
        if (bundle.artworkMode === 'exact-pdf') {
          return {
            ...bundle,
            exactDoc: bundle.exactDoc ? updater(bundle.exactDoc) : bundle.exactDoc,
          };
        }
        return {
          ...bundle,
          editableDoc: updater(bundle.editableDoc),
        };
      }, recordHistory);
    },
    [updateActiveBundle]
  );

  const setSettings = useCallback(
    (
      updater:
        | CanvasRenderSettings
        | ((prev: CanvasRenderSettings) => CanvasRenderSettings),
      recordHistory = false
    ) => {
      updateActiveBundle(
        (bundle) => ({
          ...bundle,
          settings:
            typeof updater === 'function' ? updater(bundle.settings) : updater,
        }),
        recordHistory
      );
    },
    [updateActiveBundle]
  );

  const setArtworkMode = useCallback(
    (mode: ArtworkMode) => {
      updateActiveBundle((bundle) => ({ ...bundle, artworkMode: mode }), true);
    },
    [updateActiveBundle]
  );

  // Undo & Redo handlers + Ctrl/Cmd+Z keyboard shortcuts
  const handleUndo = useCallback(() => {
    setBundles((all) => {
      const current = all[activeBrandId];
      if (!current) return all;
      const stack = historyByBrand[activeBrandId] ?? createHistoryStack<BrandWorkspaceBundle>();
      const { stack: nextStack, restored } = undoHistorySnapshot(stack, current);
      if (!restored) return all;
      setHistoryByBrand((hAll) => ({ ...hAll, [activeBrandId]: nextStack }));
      return { ...all, [activeBrandId]: restored };
    });
  }, [activeBrandId, historyByBrand]);

  const handleRedo = useCallback(() => {
    setBundles((all) => {
      const current = all[activeBrandId];
      if (!current) return all;
      const stack = historyByBrand[activeBrandId] ?? createHistoryStack<BrandWorkspaceBundle>();
      const { stack: nextStack, restored } = redoHistorySnapshot(stack, current);
      if (!restored) return all;
      setHistoryByBrand((hAll) => ({ ...hAll, [activeBrandId]: nextStack }));
      return { ...all, [activeBrandId]: restored };
    });
  }, [activeBrandId, historyByBrand]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      // Check configured Undo shortcut
      if (matchesShortcut(e, customShortcuts.undo)) {
        e.preventDefault();
        handleUndo();
        return;
      }

      // Check configured Redo shortcut
      if (matchesShortcut(e, customShortcuts.redo)) {
        e.preventDefault();
        handleRedo();
        return;
      }

      // Secondary standard Redo fallback (Ctrl+Y / Cmd+Y)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        handleRedo();
        return;
      }

      // Check configured cropping presets
      if (matchesShortcut(e, customShortcuts.crop1_1)) {
        e.preventDefault();
        setAspectRatio('1:1');
        return;
      }
      if (matchesShortcut(e, customShortcuts.crop9_16)) {
        e.preventDefault();
        setAspectRatio('9:16');
        return;
      }
      if (matchesShortcut(e, customShortcuts.crop16_9)) {
        e.preventDefault();
        setAspectRatio('16:9');
        return;
      }
      if (matchesShortcut(e, customShortcuts.crop4_5)) {
        e.preventDefault();
        setAspectRatio('4:5');
        return;
      }
      if (matchesShortcut(e, customShortcuts.crop3_4)) {
        e.preventDefault();
        setAspectRatio('3:4');
        return;
      }
      if (matchesShortcut(e, customShortcuts.crop4_3)) {
        e.preventDefault();
        setAspectRatio('4:3');
        return;
      }

      // Toggle cheat sheet (? or Shift+/)
      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setShowKeyboardShortcutsModal((prev) => !prev);
        return;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo, setAspectRatio, customShortcuts]);

  // Switch active brand demo cleanly
  const handleSelectBrand = useCallback(
    (nextBrandId: BrandId) => {
      const nextBrand = brandById.get(nextBrandId);
      if (!nextBrand) return;
      setActiveBrandId(nextBrandId);
      setPdfSourceMode('ukipo-pack');
      setSelectedPage(1);
      setCustomSourceName(null);
      setCustomSourceUrl(null);
      setMockupScale(1);
      setMockupOffsetX(0);
      setMockupOffsetY(0);
      setZoom(1);
      setViewMode('svg');
      setErrorBanner(null);
      setPrompt(nextBrand.productionSheets[0].recommendedPrompt);
      setAspectRatio(nextBrand.productionSheets[0].aspectRatio);
      markChecklistMilestone('switch-brand');
    },
    [brandById, markChecklistMilestone]
  );

  const handleSelectTab = useCallback(
    (nextTab: WorkspaceTab) => {
      setActiveTab(nextTab);
      setMobileDrawer('none');
      if (nextTab === 'layers' || nextTab === 'text') {
        setViewMode('svg');
      }
      if (nextTab === 'mockups') {
        markChecklistMilestone('mockup-drag');
      }
      if (nextTab === 'brandkit') {
        markChecklistMilestone('ukipo-preflight');
      }
    },
    [markChecklistMilestone]
  );

  // Close mobile drawer on Escape
  useEffect(() => {
    if (mobileDrawer === 'none') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileDrawer('none');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileDrawer]);

  // Load exact cubic Bezier vectors from Page 2 of Nostalgia's attached PDF on mount
  useEffect(() => {
    let cancelled = false;
    setNostalgiaExactLoading(true);

    fetch('/api/pdf/extract-vectors')
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || `Vector extraction returned HTTP ${res.status}`);
        }
        return data as {
          svg: string;
          pathCount: number;
          layerCount: number;
          sourceName: string;
        };
      })
      .then((data) => {
        if (cancelled) return;
        nostalgiaExactRef.current = {
          svg: data.svg,
          pathCount: data.pathCount,
          sourceName: data.sourceName,
        };
        const parsed = parseEditableSvgDocument(data.svg);
        const applied = applyEditionPreset(
          parsed.layers,
          'billboard-full',
          BRAND_PROFILES.nostalgia.editionPresets,
          'green'
        );
        setBundles((all) => {
          const existingExact = all.nostalgia?.exactDoc;
          const preserveLayers =
            existingExact && existingExact.layers.length === applied.layers.length
              ? existingExact.layers
              : applied.layers;
          return {
            ...all,
            nostalgia: {
              ...all.nostalgia,
              exactDoc: {
                baseSvg: parsed.sanitizedSvg,
                layers: preserveLayers,
                textItems: parsed.textItems,
                sourceLabel: 'Exact PDF Bezier Vectors',
                selectedLayerId:
                  existingExact?.selectedLayerId ??
                  applied.layers.find((l) => l.id === 'layer-wordmark-nostalgia')?.id ??
                  applied.layers[0]?.id ??
                  null,
                pathCount: data.pathCount,
              },
            },
          };
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorBanner(
            err instanceof Error
              ? err.message
              : 'Could not extract exact PDF vectors; showing Editable Text crest.'
          );
          setBundles((all) => ({
            ...all,
            nostalgia: { ...all.nostalgia, artworkMode: 'editable-text' },
          }));
        }
      })
      .finally(() => {
        if (!cancelled) setNostalgiaExactLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Load active brand's PDF thumbnails whenever brand or PDF source toggles
  // For custom onboarded brands (no static PDF), compiles the live 9-sheet UKIPO PDF bytes on the fly!
  const activePdfUrl =
    pdfSourceMode === 'site-reference' && brand.referencePdfUrl
      ? brand.referencePdfUrl
      : brand.ipoPdfUrl;

  useEffect(() => {
    let cancelled = false;
    setPdfLoading(true);
    setPdfError(null);
    setPdfPages([]);
    setSourcePreviewUrl(null);
    setSelectedPage(1);

    let pdfInput: string | Uint8Array = activePdfUrl;
    if (!activePdfUrl) {
      try {
        pdfInput = buildLiveBrandUkipoPdfBytes({
          brand,
          baseSvg: activeDoc.baseSvg,
          layers: activeDoc.layers,
          tm3Meta: activeTm3,
        });
      } catch (err) {
        setPdfError(
          err instanceof Error ? err.message : 'Unable to generate 9-sheet PDF preview.'
        );
        setPdfLoading(false);
        return;
      }
    }

    renderAllPdfThumbnails(pdfInput, 0.42)
      .then(async ({ pdfDoc, pages }) => {
        if (cancelled) return;
        pdfDocRef.current = pdfDoc;
        setPdfPages(pages);
        const hiRes = await renderPdfPageToDataUrl(pdfDoc, 1, 1.35);
        if (!cancelled) {
          setSourcePreviewUrl(hiRes.dataUrl);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setPdfError(
            err instanceof Error
              ? err.message
              : 'Unable to render the attached PDF sheets.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setPdfLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // Intentionally keyed on activeBrandId & activePdfUrl so live edits don't thrash thumbnail re-renders
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBrandId, activePdfUrl]);

  // Re-render high-res preview when user selects another PDF page
  const handleSelectPage = useCallback(
    async (pageNumber: number) => {
      setSelectedPage(pageNumber);
      setCustomSourceName(null);
      setCustomSourceUrl(null);
      const meta =
        brand.productionSheets.find((s) => s.pageNumber === pageNumber) ??
        brand.productionSheets[0];
      setPrompt(meta.recommendedPrompt);
      setAspectRatio(meta.aspectRatio);

      if (pdfDocRef.current) {
        try {
          const rendered = await renderPdfPageToDataUrl(
            pdfDocRef.current,
            pageNumber,
            1.35
          );
          setSourcePreviewUrl(rendered.dataUrl);
        } catch {
          // Keep thumbnail fallback
        }
      }
    },
    [brand.productionSheets]
  );

  // Compile sanitized SVG for clean downloads & mockup live-layer mode
  const exportableLiveSvg = useMemo(
    () =>
      buildCompiledSvg(
        activeDoc.baseSvg,
        activeDoc.layers,
        activeDoc.textItems,
        settings,
        null,
        true
      ),
    [activeDoc, settings]
  );

  const dropShadowVisible = useMemo(
    () => isDropShadowVisible(activeDoc.layers),
    [activeDoc.layers]
  );

  const brandPackMeta = useMemo<BrandPackMeta>(
    () => ({
      brandName: brand.name,
      slug: brand.slug,
      paletteSpecs: brand.paletteSpecs,
      editionPresets: brand.editionPresets,
      separationFilms: brand.separationFilms,
      ipoPdfUrl: brand.ipoPdfUrl,
      ipoPdfFilename: brand.ipoPdfFilename,
      ipoClassesSummary: `${activeTm3.jurisdiction} · Classes ${activeTm3.niceClasses.join(', ')} (${activeTm3.markType})`,
      defaultSpotPlate: brand.id === 'sharon' || brand.isCustom ? 'ink' : 'green',
    }),
    [brand, activeTm3]
  );

  // Layer handlers (record history for Undo/Redo, plus multi-select & transforms)
  const handleSelectLayer = useCallback(
    (layerId: string, additive = false) => {
      setSelectedLayerIds((prev) => {
        const seed =
          prev.length > 0
            ? prev
            : activeDoc.selectedLayerId
              ? [activeDoc.selectedLayerId]
              : [];
        const next = toggleLayerMultiSelect(seed, layerId, additive);
        return next;
      });
      updateActiveDoc((prev) => ({ ...prev, selectedLayerId: layerId }), false);
    },
    [updateActiveDoc, activeDoc.selectedLayerId]
  );

  const handleSelectAllVisible = useCallback(() => {
    const ids = selectAllVisibleLayers(activeDoc.layers);
    setSelectedLayerIds(ids);
    if (ids[0]) {
      updateActiveDoc((prev) => ({ ...prev, selectedLayerId: ids[0] }), false);
    }
  }, [activeDoc.layers, updateActiveDoc]);

  const handleClearSelection = useCallback(() => {
    setSelectedLayerIds(activeDoc.selectedLayerId ? [activeDoc.selectedLayerId] : []);
  }, [activeDoc.selectedLayerId]);

  const effectiveSelectedLayerIds = useMemo(() => {
    const existing = new Set(activeDoc.layers.map((l) => l.id));
    const filtered = selectedLayerIds.filter((id) => existing.has(id));
    if (filtered.length > 0) return filtered;
    return activeDoc.selectedLayerId && existing.has(activeDoc.selectedLayerId)
      ? [activeDoc.selectedLayerId]
      : [];
  }, [selectedLayerIds, activeDoc.layers, activeDoc.selectedLayerId]);

  const handleDragTransformDelta = useCallback(
    (dx: number, dy: number) => {
      if (effectiveSelectedLayerIds.length === 0) return;
      updateActiveDoc((prev) => {
        const res = updateLayerTransform(
          prev.layers,
          effectiveSelectedLayerIds,
          (curr) => ({ tx: curr.tx + dx, ty: curr.ty + dy }),
          true
        );
        if (res.blockedLockedIds.length > 0) {
          setErrorBanner('Locked layer cannot be moved. Unlock it in the Layer Stack first.');
        }
        return { ...prev, layers: res.layers };
      }, false);
    },
    [effectiveSelectedLayerIds, updateActiveDoc]
  );

  const handleResizeTransformScale = useCallback(
    (scaleFactor: number) => {
      if (effectiveSelectedLayerIds.length === 0) return;
      updateActiveDoc((prev) => {
        const res = updateLayerTransform(
          prev.layers,
          effectiveSelectedLayerIds,
          (curr) => ({
            scaleX: curr.scaleX * scaleFactor,
            scaleY: curr.scaleY * scaleFactor,
          }),
          true
        );
        if (res.blockedLockedIds.length > 0) {
          setErrorBanner('Locked layer cannot be resized. Unlock it in the Layer Stack first.');
        }
        return { ...prev, layers: res.layers };
      }, false);
    },
    [effectiveSelectedLayerIds, updateActiveDoc]
  );

  const handleAlignSelected = useCallback(
    (mode: LayerAlignMode) => {
      if (effectiveSelectedLayerIds.length === 0) return;
      updateActiveDoc((prev) => {
        const res = alignLayersByBounds(
          prev.layers,
          effectiveSelectedLayerIds,
          layerBoundsRef.current.bounds,
          mode,
          layerBoundsRef.current.artboard
        );
        if (res.blockedLockedIds.length > 0) {
          setErrorBanner('One or more selected layers are locked and were skipped during alignment.');
        }
        return { ...prev, layers: res.layers };
      }, true);
    },
    [effectiveSelectedLayerIds, updateActiveDoc]
  );

  const handleResetSelectedTransforms = useCallback(() => {
    const ids =
      effectiveSelectedLayerIds.length > 0
        ? effectiveSelectedLayerIds
        : activeDoc.layers.map((l) => l.id);
    updateActiveDoc(
      (prev) => ({
        ...prev,
        layers: resetLayersTransform(prev.layers, ids),
      }),
      true
    );
  }, [effectiveSelectedLayerIds, activeDoc.layers, updateActiveDoc]);

  const handleToggleVisibility = useCallback(
    (layerId: string) => {
      updateActiveBundle((bundle) => {
        const isExact = bundle.artworkMode === 'exact-pdf' && Boolean(bundle.exactDoc);
        const slot = isExact ? bundle.exactDoc! : bundle.editableDoc;
        const nextSlot = {
          ...slot,
          layers: toggleLayerVisibility(slot.layers, layerId),
        };
        return {
          ...bundle,
          exactDoc: isExact ? nextSlot : bundle.exactDoc,
          editableDoc: isExact ? bundle.editableDoc : nextSlot,
          settings: { ...bundle.settings, presetId: 'custom' },
        };
      }, true);
    },
    [updateActiveBundle]
  );

  const handleToggleLock = useCallback(
    (layerId: string) => {
      updateActiveDoc(
        (prev) => ({
          ...prev,
          layers: toggleLayerLock(prev.layers, layerId),
        }),
        true
      );
    },
    [updateActiveDoc]
  );

  const handleMoveLayer = useCallback(
    (layerId: string, direction: 'up' | 'down' | 'top' | 'bottom') => {
      updateActiveDoc(
        (prev) => ({
          ...prev,
          layers: reorderLayer(prev.layers, layerId, direction),
        }),
        true
      );
      markChecklistMilestone('drag-layers');
    },
    [updateActiveDoc, markChecklistMilestone]
  );

  const handleReorderLayerIndex = useCallback(
    (fromPaintIdx: number, toPaintIdx: number) => {
      updateActiveDoc(
        (prev) => ({
          ...prev,
          layers: moveLayerIndex(prev.layers, fromPaintIdx, toPaintIdx),
        }),
        true
      );
      markChecklistMilestone('drag-layers');
    },
    [updateActiveDoc, markChecklistMilestone]
  );

  const handleUpdateLayer = useCallback(
    (
      layerId: string,
      patch: Partial<
        Pick<
          SvgLayerItem,
          'label' | 'opacity' | 'fillOverride' | 'strokeOverride' | 'visible'
        >
      >
    ) => {
      updateActiveBundle((bundle) => {
        const isExact = bundle.artworkMode === 'exact-pdf' && Boolean(bundle.exactDoc);
        const slot = isExact ? bundle.exactDoc! : bundle.editableDoc;
        const nextSlot = {
          ...slot,
          layers: updateLayerProperties(slot.layers, layerId, patch),
        };
        return {
          ...bundle,
          exactDoc: isExact ? nextSlot : bundle.exactDoc,
          editableDoc: isExact ? bundle.editableDoc : nextSlot,
          settings: { ...bundle.settings, presetId: 'custom' },
        };
      }, true);
    },
    [updateActiveBundle]
  );

  const handleToggleDropShadow = useCallback(() => {
    const nextVisible = !dropShadowVisible;
    updateActiveBundle((bundle) => {
      const isExact = bundle.artworkMode === 'exact-pdf' && Boolean(bundle.exactDoc);
      const slot = isExact ? bundle.exactDoc! : bundle.editableDoc;
      const nextSlot = {
        ...slot,
        layers: setDropShadowVisibility(slot.layers, nextVisible),
      };
      return {
        ...bundle,
        exactDoc: isExact ? nextSlot : bundle.exactDoc,
        editableDoc: isExact ? bundle.editableDoc : nextSlot,
        settings: { ...bundle.settings, presetId: 'custom' },
      };
    }, true);
  }, [dropShadowVisible, updateActiveBundle]);

  const handleUpdateText = useCallback(
    (textId: string, nextText: string) => {
      updateActiveDoc((prev) => {
        let next = updateTextCopy(prev.textItems, textId, nextText);
        if (textId === 'text-nostalgia') {
          next = updateTextCopy(next, 'text-nostalgia-shadow', nextText);
        } else if (textId === 'text-ditalia') {
          next = updateTextCopy(next, 'text-ditalia-shadow', nextText);
        }
        return { ...prev, textItems: next };
      }, true);
    },
    [updateActiveDoc]
  );

  const handleUpdateFontSize = useCallback(
    (textId: string, fontSize: number) => {
      updateActiveDoc((prev) => {
        let next = updateTextStyle(prev.textItems, textId, { fontSize });
        if (textId === 'text-nostalgia') {
          next = updateTextStyle(next, 'text-nostalgia-shadow', { fontSize });
        } else if (textId === 'text-ditalia') {
          next = updateTextStyle(next, 'text-ditalia-shadow', { fontSize });
        }
        return { ...prev, textItems: next };
      }, true);
    },
    [updateActiveDoc]
  );

  const handleApplyPreset = useCallback(
    (presetId: EditionPresetId) => {
      const defaultPlate = brand.id === 'sharon' || brand.isCustom ? 'ink' : 'green';
      updateActiveBundle((bundle) => {
        const target =
          bundle.artworkMode === 'exact-pdf' && bundle.exactDoc
            ? bundle.exactDoc
            : bundle.editableDoc;
        const result = applyEditionPreset(
          target.layers,
          presetId,
          brand.editionPresets,
          defaultPlate
        );
        const updatedSlot = { ...target, layers: result.layers };
        return {
          ...bundle,
          settings: result.settings,
          exactDoc:
            bundle.artworkMode === 'exact-pdf' && bundle.exactDoc
              ? updatedSlot
              : bundle.exactDoc,
          editableDoc:
            bundle.artworkMode === 'editable-text' || !bundle.exactDoc
              ? updatedSlot
              : bundle.editableDoc,
        };
      }, true);
      setViewMode('svg');
    },
    [brand, updateActiveBundle]
  );

  const handleSelectSpotPlate = useCallback(
    (plate: SpotPlateId) => {
      updateActiveBundle((bundle) => {
        const isExact = bundle.artworkMode === 'exact-pdf' && Boolean(bundle.exactDoc);
        const slot = isExact ? bundle.exactDoc! : bundle.editableDoc;
        const nextSlot = {
          ...slot,
          layers: applySpotPlateIsolation(slot.layers, plate),
        };
        return {
          ...bundle,
          exactDoc: isExact ? nextSlot : bundle.exactDoc,
          editableDoc: isExact ? bundle.editableDoc : nextSlot,
          settings: {
            ...bundle.settings,
            activePlate: plate,
            monochromeInk: plate === 'all' ? null : '#000000',
            canvasBg: '#FFFFFF',
            checkerboard: plate === 'all',
            wireframe: false,
            presetId: plate === 'all' ? 'billboard-full' : 'spot-plates',
          },
        };
      }, true);
    },
    [updateActiveBundle]
  );

  const handleToggleWireframe = useCallback(() => {
    updateActiveBundle((bundle) => {
      const enabling = !bundle.settings.wireframe;
      const isExact = bundle.artworkMode === 'exact-pdf' && Boolean(bundle.exactDoc);
      const slot = isExact ? bundle.exactDoc! : bundle.editableDoc;
      const nextSlot = enabling
        ? {
            ...slot,
            layers: setDropShadowVisibility(
              slot.layers.map((l) =>
                l.plateTag === 'backing' ? { ...l, visible: false } : l
              ),
              false
            ),
          }
        : slot;
      return {
        ...bundle,
        exactDoc: isExact ? nextSlot : bundle.exactDoc,
        editableDoc: isExact ? bundle.editableDoc : nextSlot,
        settings: {
          ...bundle.settings,
          wireframe: enabling,
          monochromeInk: null,
          canvasBg: enabling ? '#FFFFFF' : bundle.settings.canvasBg,
          checkerboard: enabling ? false : bundle.settings.checkerboard,
          presetId: enabling ? 'wireframe' : 'custom',
        },
      };
    }, true);
  }, [updateActiveBundle]);

  const handleToggleUkipoMonochrome = useCallback(() => {
    updateActiveBundle((bundle) => {
      const enabling = bundle.settings.monochromeInk !== '#0B0B0B';
      const isExact = bundle.artworkMode === 'exact-pdf' && Boolean(bundle.exactDoc);
      const slot = isExact ? bundle.exactDoc! : bundle.editableDoc;
      const nextSlot = enabling
        ? {
            ...slot,
            layers: setDropShadowVisibility(
              slot.layers.map((l) =>
                l.plateTag === 'backing' ? { ...l, visible: false } : l
              ),
              false
            ),
          }
        : slot;
      return {
        ...bundle,
        exactDoc: isExact ? nextSlot : bundle.exactDoc,
        editableDoc: isExact ? bundle.editableDoc : nextSlot,
        settings: {
          ...bundle.settings,
          wireframe: false,
          monochromeInk: enabling ? '#0B0B0B' : null,
          canvasBg: enabling ? '#FFFFFF' : bundle.settings.canvasBg,
          checkerboard: !enabling,
          presetId: enabling ? 'ukipo-bw' : 'billboard-full',
        },
      };
    }, true);
  }, [updateActiveBundle]);

  const handleSelectBackdrop = useCallback(
    (bg: string, checkerboard: boolean) => {
      setSettings(
        (prev) => ({
          ...prev,
          canvasBg: bg,
          checkerboard,
          presetId: 'custom',
        }),
        true
      );
    },
    [setSettings]
  );

  const handleResetWorkspace = useCallback(() => {
    updateActiveBundle((bundle) => {
      if (bundle.artworkMode === 'exact-pdf') {
        if (brand.id === 'nostalgia' && nostalgiaExactRef.current) {
          const parsed = parseEditableSvgDocument(nostalgiaExactRef.current.svg);
          const applied = applyEditionPreset(
            parsed.layers,
            'billboard-full',
            brand.editionPresets,
            'green'
          );
          return {
            ...bundle,
            exactDoc: {
              baseSvg: parsed.sanitizedSvg,
              layers: applied.layers,
              textItems: parsed.textItems,
              sourceLabel: 'Exact PDF Bezier Vectors',
              selectedLayerId:
                applied.layers.find((l) => l.id === brand.defaultSelectedLayerId)?.id ??
                applied.layers[0]?.id ??
                null,
              pathCount: nostalgiaExactRef.current.pathCount,
            },
            settings: { ...INITIAL_SETTINGS },
          };
        }
        return {
          ...bundle,
          exactDoc: createInlineExactSlot(brand),
          settings: initialSettingsForProfile(brand),
        };
      }
      return {
        ...bundle,
        editableDoc: createEditableSlot(brand),
        settings: initialSettingsForProfile(brand),
      };
    }, true);
    setZoom(1);
    setErrorBanner(null);
  }, [brand, updateActiveBundle]);

  // Complete Onboarding Wizard for a new client brand
  const handleOnboardBrandComplete = useCallback(
    (result: {
      profile: BrandProfile;
      tm3Meta: UkipoTm3FilingMeta;
      tracedSvg: string;
      totalPathCount: number;
    }) => {
      const { profile, tm3Meta } = result;
      const newBundle = createBundleForProfile(profile);
      setCustomBrands((prev) => [...prev, profile]);
      setBundles((all) => ({ ...all, [profile.id]: newBundle }));
      setTm3ByBrand((all) => ({ ...all, [profile.id]: tm3Meta }));
      setActiveBrandId(profile.id);
      setActiveTab('layers');
      setViewMode('svg');
      setZoom(1);
      setMockupScale(1);
      setMockupOffsetX(0);
      setMockupOffsetY(0);
      markChecklistMilestone('switch-brand');
    },
    [markChecklistMilestone]
  );

  // Restore Points & Portable .strata Archive handlers
  const handleCreateRestorePoint = useCallback(
    (label: string, note: string) => {
      const snap = buildCurrentSnapshot();
      const newPoint: LocalRestorePoint = {
        id: `rp-${Date.now().toString(36)}`,
        label,
        note,
        createdAt: snap.savedAt,
        brandCount: allBrands.length,
        activeBrandName: brand.name,
        snapshot: snap,
      };
      setRestorePoints((prev) => {
        const next = [newPoint, ...prev].slice(0, 12);
        saveLocalRestorePoints(next);
        return next;
      });
      markChecklistMilestone('strata-restore');
    },
    [buildCurrentSnapshot, allBrands.length, brand.name, markChecklistMilestone]
  );

  const applyRestoredSnapshot = useCallback(
    (snapshot: StrataWorkspaceSnapshot) => {
      const nextCustomBrands = snapshot.customBrands ?? [];
      setCustomBrands(nextCustomBrands);
      setBundles(
        hydrateBundlesFromSnapshot(
          snapshot.bundles,
          nextCustomBrands,
          nostalgiaExactRef.current?.svg ?? null
        )
      );
      setTm3ByBrand({
        ...DEFAULT_TM3_BY_BRAND,
        ...(snapshot.tm3ByBrand ?? {}),
      });
      setApprovalsByBrand(snapshot.approvalsByBrand ?? {});
      if (snapshot.citations && snapshot.citations.length > 0) {
        setCitations(snapshot.citations);
      }
      if (snapshot.preferences?.completedChecklistIds) {
        setCompletedChecklistIds(snapshot.preferences.completedChecklistIds);
      }
      const targetBrand = snapshot.preferences?.activeBrandId;
      if (
        targetBrand &&
        (targetBrand === 'nostalgia' ||
          targetBrand === 'sharon' ||
          targetBrand === 'aktops' ||
          targetBrand === 'strata' ||
          nextCustomBrands.some((b) => b.id === targetBrand))
      ) {
        setActiveBrandId(targetBrand);
      }
      setHistoryByBrand({});
    },
    []
  );

  const handleRestorePoint = useCallback(
    (point: LocalRestorePoint) => {
      applyRestoredSnapshot(point.snapshot);
    },
    [applyRestoredSnapshot]
  );

  const handleDeleteRestorePoint = useCallback((id: string) => {
    setRestorePoints((prev) => {
      const next = prev.filter((p) => p.id !== id);
      saveLocalRestorePoints(next);
      return next;
    });
  }, []);

  const handleExportStrataFile = useCallback(
    async (label: string) => {
      const snap = buildCurrentSnapshot();
      await downloadStrataArchive(snap, label);
      markChecklistMilestone('strata-restore');
    },
    [buildCurrentSnapshot, markChecklistMilestone]
  );

  const handleImportStrataFile = useCallback(
    async (file: File) => {
      const buf = await file.arrayBuffer();
      const { snapshot } = await unpackStrataArchive(buf);
      applyRestoredSnapshot(snapshot);
      markChecklistMilestone('strata-restore');
    },
    [applyRestoredSnapshot, markChecklistMilestone]
  );

  // Live 9-Sheet UKIPO PDF Generator
  const handleGenerateLiveUkipoPdf = useCallback(() => {
    try {
      if (brand.id === 'strata') {
        downloadStrataIdentityAuditPdf({
          applicantName: activeTm3.applicantName,
          markTitle: activeTm3.markTitle,
          niceClasses: activeTm3.niceClasses,
          filingDate: activeTm3.filingDate,
          goodsSummary: activeTm3.goodsSummary,
        });
      } else {
        downloadLiveUkipoPdf({
          brand,
          baseSvg: activeDoc.baseSvg,
          layers: activeDoc.layers,
          tm3Meta: activeTm3,
        });
      }
      markChecklistMilestone('live-ukipo-pdf');
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Failed to compile live UKIPO PDF.'
      );
    }
  }, [brand, activeDoc.baseSvg, activeDoc.layers, activeTm3, markChecklistMilestone]);

  const triggerPdfBytesDownload = (bytes: Uint8Array, filename: string) => {
    const safeCopy = new Uint8Array(bytes.byteLength);
    safeCopy.set(bytes);
    const blob = new Blob([safeCopy], {
      type: 'application/pdf',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Auto-generated Brand Guidelines PDF Book with Pantone PMS Coated matches
  const handleExportGuidelinesPdf = useCallback(() => {
    try {
      const extracted = extractVectorLayersFromSvg(activeDoc.baseSvg, activeDoc.layers);
      const displayFont =
        brand.id === 'aktops'
          ? 'Exo 2'
          : brand.id === 'sharon'
            ? 'Cormorant Garamond'
            : brand.id === 'strata'
              ? 'Inter'
              : 'Playfair Display';
      const pdfBytes = buildBrandGuidelinesPdf({
        brandTitle: brand.name,
        tagline: brand.tagline,
        author: activeTm3.applicantName || 'Strata Studio',
        primaryHex: brand.paletteSpecs[0]?.hex || '#11181C',
        accentHex: brand.accentHex,
        palette: brand.paletteSpecs.map((s) => ({
          name: s.name,
          hex: s.hex,
          role: s.role,
        })),
        typography: {
          displayFont,
          bodyFont: 'Inter',
          monoFont: 'JetBrains Mono',
        },
        viewBoxWidth: extracted.viewBoxWidth,
        viewBoxHeight: extracted.viewBoxHeight,
        layers: extracted.vectorLayers,
        tm3Meta: activeTm3,
      });
      triggerPdfBytesDownload(pdfBytes, `${brand.slug}-brand-guidelines-pantone.pdf`);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Failed to build Brand Guidelines PDF.'
      );
    }
  }, [brand, activeDoc.baseSvg, activeDoc.layers, activeTm3]);

  // Print-Ready DeviceCMYK PDF with 3mm bleed, BleedBox/TrimBox, crop marks & colour bar
  const handleExportPrintReadyCmykPdf = useCallback(() => {
    try {
      const extracted = extractVectorLayersFromSvg(activeDoc.baseSvg, activeDoc.layers);
      const pdfBytes = buildPrintReadyCmykPdf({
        brandTitle: brand.name,
        author: activeTm3.applicantName || 'Strata Studio',
        viewBoxWidth: extracted.viewBoxWidth,
        viewBoxHeight: extracted.viewBoxHeight,
        layers: extracted.vectorLayers,
        bleedMm: 3,
        includeCropMarks: true,
        includeRegistrationMarks: true,
        includeColorBar: true,
      });
      triggerPdfBytesDownload(pdfBytes, `${brand.slug}-print-ready-cmyk-3mm.pdf`);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Failed to build Print-Ready CMYK PDF.'
      );
    }
  }, [brand, activeDoc.baseSvg, activeDoc.layers, activeTm3]);

  // Multi-mockup Client Lookbook PDF
  const handleExportLookbookPdf = useCallback(async () => {
    setIsExportingLookbook(true);
    setErrorBanner(null);
    try {
      const photoScenes = brand.mockupScenes.filter(
        (s) => !s.isWebReplica && !s.isBrandShowcase
      );
      const result = await generateLiveLookbookPdf({
        brandTitle: brand.name,
        tagline: brand.tagline,
        author: activeTm3.applicantName || 'Strata Studio',
        primaryHex: brand.paletteSpecs[0]?.hex || '#11181C',
        accentHex: brand.accentHex,
        compiledSvg: exportableLiveSvg,
        scenes: photoScenes,
      });
      triggerPdfBytesDownload(result.pdfBytes, `${brand.slug}-client-lookbook.pdf`);
      if (result.failedScenes.length > 0) {
        setErrorBanner(
          `Lookbook exported, but ${result.failedScenes.length} mockup image(s) failed: ${result.failedScenes.join(', ')}`
        );
      }
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Failed to export client lookbook PDF.'
      );
    } finally {
      setIsExportingLookbook(false);
    }
  }, [brand, activeTm3, exportableLiveSvg]);

  // File upload in PDF Sheets panel
  const handleUploadFile = useCallback(
    async (file: File) => {
      setErrorBanner(null);
      const lower = file.name.toLowerCase();

      if (lower.endsWith('.svg') || file.type === 'image/svg+xml') {
        try {
          const raw = await file.text();
          const parsed = parseEditableSvgDocument(raw);
          updateActiveBundle(
            (bundle) => ({
              ...bundle,
              artworkMode: 'exact-pdf',
              exactDoc: {
                baseSvg: parsed.sanitizedSvg,
                layers: parsed.layers,
                textItems: parsed.textItems,
                sourceLabel: file.name,
                selectedLayerId: parsed.layers[0]?.id ?? null,
                pathCount: parsed.layers.reduce((sum, l) => sum + l.pathCount, 0),
              },
              settings: {
                presetId: 'custom',
                canvasBg: '#FFFFFF',
                checkerboard: true,
                wireframe: false,
                monochromeInk: null,
                activePlate: 'all',
              },
            }),
            true
          );
          setViewMode('svg');
          setActiveTab('layers');
        } catch (err) {
          setErrorBanner(
            err instanceof Error ? err.message : 'Failed to load SVG file.'
          );
        }
        return;
      }

      if (lower.endsWith('.pdf') || file.type === 'application/pdf') {
        try {
          const arrayBuf = await file.arrayBuffer();
          const bytes = new Uint8Array(arrayBuf);
          const { pdfDoc, pages } = await renderAllPdfThumbnails(bytes, 0.42);
          pdfDocRef.current = pdfDoc;
          setPdfPages(pages);
          setSelectedPage(1);
          const hiRes = await renderPdfPageToDataUrl(pdfDoc, 1, 1.35);
          setSourcePreviewUrl(hiRes.dataUrl);
          setCustomSourceName(file.name);
          setCustomSourceUrl(hiRes.dataUrl);
          setCustomSourceMime('image/png');

          let binary = '';
          const chunkSize = 0x8000;
          for (let i = 0; i < bytes.length; i += chunkSize) {
            binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
          }
          const pdfBase64 = btoa(binary);
          const extractRes = await fetch('/api/pdf/extract-vectors', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pdfBase64, pageNumber: 1, fileName: file.name }),
          });
          if (extractRes.ok) {
            const data = (await extractRes.json()) as {
              svg: string;
              pathCount: number;
              sourceName: string;
            };
            const parsed = parseEditableSvgDocument(data.svg);
            updateActiveBundle(
              (bundle) => ({
                ...bundle,
                artworkMode: 'exact-pdf',
                exactDoc: {
                  baseSvg: parsed.sanitizedSvg,
                  layers: parsed.layers,
                  textItems: parsed.textItems,
                  sourceLabel: file.name,
                  selectedLayerId: parsed.layers[0]?.id ?? null,
                  pathCount: data.pathCount,
                },
              }),
              true
            );
            setViewMode('svg');
            setActiveTab('layers');
          } else {
            setViewMode('pdf');
          }
        } catch (err) {
          setErrorBanner(
            err instanceof Error ? err.message : 'Could not render uploaded PDF.'
          );
        }
        return;
      }

      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result || '');
          setCustomSourceName(file.name);
          setCustomSourceUrl(dataUrl);
          setSourcePreviewUrl(dataUrl);
          setCustomSourceMime(file.type || 'image/png');
          setViewMode('pdf');
        };
        reader.readAsDataURL(file);
      }
    },
    [updateActiveBundle]
  );

  // Resolve active source image for Nano Banana 3 server endpoints
  const getActiveSourceImage = useCallback(async (): Promise<{
    dataUrl: string;
    mimeType: string;
  }> => {
    if (customSourceUrl) {
      return { dataUrl: customSourceUrl, mimeType: customSourceMime };
    }
    if (pdfDocRef.current) {
      const rendered = await renderPdfPageToDataUrl(
        pdfDocRef.current,
        selectedPage,
        1.5
      );
      return { dataUrl: rendered.dataUrl, mimeType: 'image/png' };
    }
    if (sourcePreviewUrl) {
      return { dataUrl: sourcePreviewUrl, mimeType: 'image/png' };
    }
    throw new Error('No source sheet image is ready yet. Please select a PDF sheet or upload an image.');
  }, [customSourceUrl, customSourceMime, selectedPage, sourcePreviewUrl]);

  const handleGenerateSvgLayers = useCallback(async () => {
    setErrorBanner(null);
    setIsGenerating('svg');

    try {
      const source = await getActiveSourceImage();
      const response = await fetch('/api/layers/svg', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: source.dataUrl,
          mimeType: source.mimeType,
          prompt,
          aspectRatio,
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          payload.error || `Server returned HTTP ${response.status}`
        );
      }

      if (typeof payload.svg !== 'string' || !payload.svg.includes('<svg')) {
        throw new Error('Server response did not contain valid SVG layer markup.');
      }

      const parsed = parseEditableSvgDocument(payload.svg);
      updateActiveBundle(
        (bundle) => ({
          ...bundle,
          artworkMode: 'exact-pdf',
          exactDoc: {
            baseSvg: parsed.sanitizedSvg,
            layers: parsed.layers,
            textItems: parsed.textItems,
            sourceLabel: `Nano Banana 3 SVG · Sheet ${selectedPage}`,
            selectedLayerId: parsed.layers[0]?.id ?? null,
            pathCount: parsed.layers.reduce((sum, l) => sum + l.pathCount, 0),
          },
          settings: {
            presetId: 'custom',
            canvasBg: '#FFFFFF',
            checkerboard: true,
            wireframe: false,
            monochromeInk: null,
            activePlate: 'all',
          },
        }),
        true
      );
      setViewMode('svg');
      setActiveTab('layers');
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'Failed to generate editable SVG layers.'
      );
    } finally {
      setIsGenerating(null);
    }
  }, [getActiveSourceImage, prompt, aspectRatio, selectedPage, updateActiveBundle]);

  const handleGenerateRasterLayers = useCallback(async () => {
    setErrorBanner(null);
    setIsGenerating('raster');

    try {
      const source = await getActiveSourceImage();
      const response = await fetch('/api/layers/raster', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: source.dataUrl,
          mimeType: source.mimeType,
          aspectRatio,
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          payload.error || `Server returned HTTP ${response.status}`
        );
      }

      const incoming = Array.isArray(payload.layers)
        ? payload.layers.map(
            (item: { index: number; name: string; dataUrl: string; mimeType: string }) => ({
              ...item,
              visible: true,
              opacity: 1,
            })
          )
        : [];

      setRasterLayers(incoming);
      setViewMode('raster');
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'Failed to decompose raster layers.'
      );
    } finally {
      setIsGenerating(null);
    }
  }, [getActiveSourceImage, aspectRatio]);

  const handleGenerateCutout = useCallback(async () => {
    setErrorBanner(null);
    setIsGenerating('cutout');

    try {
      const source = await getActiveSourceImage();
      const response = await fetch('/api/layers/cutout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: source.dataUrl,
          mimeType: source.mimeType,
          aspectRatio,
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          payload.error || `Server returned HTTP ${response.status}`
        );
      }

      if (payload.dataUrl) {
        const anchor = document.createElement('a');
        anchor.href = payload.dataUrl;
        anchor.download = `${brand.slug}-cutout.png`;
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
      }
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'Failed to generate transparent cutout.'
      );
    } finally {
      setIsGenerating(null);
    }
  }, [getActiveSourceImage, aspectRatio, brand.slug]);

  // Exports
  const handleExportSvg = useCallback(() => {
    const slug =
      settings.presetId === 'custom'
        ? `${brand.slug}-custom`
        : `${brand.slug}-${settings.presetId}`;
    triggerSvgDownload(exportableLiveSvg, `${slug}.svg`);
  }, [brand.slug, exportableLiveSvg, settings.presetId]);

  const handleExportPng = useCallback(
    async (transparent: boolean) => {
      try {
        const bg = transparent ? null : settings.canvasBg;
        await exportSvgAsPng(
          exportableLiveSvg,
          `${brand.slug}-${transparent ? 'alpha' : 'proof'}.png`,
          bg,
          2
        );
      } catch (err) {
        setErrorBanner(
          err instanceof Error ? err.message : 'Failed to export PNG.'
        );
      }
    },
    [brand.slug, exportableLiveSvg, settings.canvasBg]
  );

  const handleCopySvgCode = useCallback(async () => {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(exportableLiveSvg);
    }
  }, [exportableLiveSvg]);

  const handleDownloadFilmSvg = useCallback(
    (plate: 'green' | 'burgundy' | 'ink' | 'gold') => {
      const def = brand.separationFilms.find((f) => f.plate === plate);
      const filmSvg = compileBlackFilmSvg(
        activeDoc.baseSvg,
        activeDoc.layers,
        activeDoc.textItems,
        plate
      );
      triggerSvgDownload(filmSvg, `${def?.filename || `${brand.slug}-plate-${plate}`}.svg`);
    },
    [activeDoc, brand]
  );

  const handleDownloadFilmPng = useCallback(
    async (plate: 'green' | 'burgundy' | 'ink' | 'gold') => {
      try {
        const def = brand.separationFilms.find((f) => f.plate === plate);
        const filmSvg = compileBlackFilmSvg(
          activeDoc.baseSvg,
          activeDoc.layers,
          activeDoc.textItems,
          plate
        );
        await exportSvgAsPng(
          filmSvg,
          `${def?.filename || `${brand.slug}-plate-${plate}`}-100-black.png`,
          '#FFFFFF',
          2
        );
      } catch (err) {
        setErrorBanner(
          err instanceof Error ? err.message : 'Failed to export separation film PNG.'
        );
      }
    },
    [activeDoc, brand]
  );

  const handleExportBulkZip = useCallback(async () => {
    setErrorBanner(null);
    setIsZipping(true);
    try {
      const livePdfBytes = buildLiveBrandUkipoPdfBytes({
        brand,
        baseSvg: activeDoc.baseSvg,
        layers: activeDoc.layers,
        tm3Meta: activeTm3,
      });
      await exportBulkProductionZip({
        baseSvg: activeDoc.baseSvg,
        layers: activeDoc.layers,
        textItems: activeDoc.textItems,
        modeLabel:
          artworkMode === 'exact-pdf'
            ? 'Exact Cubic Bezier Vectors'
            : 'Editable SVG Text Mode',
        meta: brandPackMeta,
        livePdfBytes,
      });
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Failed to create production ZIP.'
      );
    } finally {
      setIsZipping(false);
    }
  }, [brand, activeDoc, activeTm3, artworkMode, brandPackMeta]);

  const handleExportMockupPng = useCallback(
    async (overrideSvg?: string) => {
      setErrorBanner(null);
      setIsExportingMockup(true);
      try {
        const svgToUse =
          overrideSvg ||
          resolveMockupCrestSvg({
            brand,
            sceneId: mockupScene,
            tshirtShade,
            inkMode: mockupInkMode,
            baseSvg: activeDoc.baseSvg,
            layers: activeDoc.layers,
            textItems: activeDoc.textItems,
            liveCompiledSvg: exportableLiveSvg,
          });
        await renderMockupCompositeToPng({
          brand,
          sceneId: mockupScene,
          tshirtShade,
          crestScale: mockupScale,
          offsetX: mockupOffsetX,
          offsetY: mockupOffsetY,
          svgString: svgToUse,
        });
      } catch (err) {
        setErrorBanner(
          err instanceof Error ? err.message : 'Failed to export mockup PNG.'
        );
      } finally {
        setIsExportingMockup(false);
      }
    },
    [
      brand,
      mockupScene,
      tshirtShade,
      mockupInkMode,
      mockupScale,
      mockupOffsetX,
      mockupOffsetY,
      activeDoc,
      exportableLiveSvg,
    ]
  );

  const selectedLayerIndex = activeDoc.layers.findIndex(
    (l) => l.id === activeDoc.selectedLayerId
  );
  const selectedLayer =
    selectedLayerIndex >= 0 ? activeDoc.layers[selectedLayerIndex] : null;
  const selectedLayerTexts = useMemo(
    () =>
      selectedLayer
        ? activeDoc.textItems.filter((t) => t.layerId === selectedLayer.id)
        : [],
    [selectedLayer, activeDoc.textItems]
  );

  const currentSheetMeta =
    brand.productionSheets.find((s) => s.pageNumber === selectedPage) ??
    brand.productionSheets[0];

  const artworkModeLabel =
    artworkMode === 'exact-pdf'
      ? brand.id === 'nostalgia'
        ? 'Exact PDF Vectors'
        : 'Exact Bezier Vectors'
      : 'Editable Text Mode';

  const handleSwitchBrandAndTab = useCallback(
    (
      nextBrandId: BrandId,
      tab: 'layers' | 'mockups' | 'brandkit',
      sceneId?: MockupSceneId
    ) => {
      handleSelectBrand(nextBrandId);
      if (sceneId) {
        if (isUkOohSceneId(sceneId)) {
          setUkOohGuideOpen(true);
        }
        setBundles((all) => {
          const existing = all[nextBrandId];
          if (!existing) return all;
          return {
            ...all,
            [nextBrandId]: {
              ...existing,
              mockupScene: sceneId,
              mockupInkMode: 'auto',
            },
          };
        });
      }
      handleSelectTab(tab);
    },
    [handleSelectBrand, handleSelectTab]
  );

  const handleApplyMockupToActiveBrand = useCallback(
    (sceneId: MockupSceneId, recommendedInkMode?: MockupInkMode) => {
      updateActiveBundle((b) => ({
        ...b,
        mockupScene: sceneId,
        mockupInkMode: recommendedInkMode ?? 'auto',
      }));
      setMockupScale(1);
      setMockupOffsetX(0);
      setMockupOffsetY(0);
      if (isUkOohSceneId(sceneId)) {
        setUkOohGuideOpen(true);
      }
      handleSelectTab('mockups');
    },
    [updateActiveBundle, handleSelectTab]
  );

  const handleCreateDecomposedBrandFromHub = useCallback(
    (payload: {
      profile: BrandProfile;
      tm3Meta: UkipoTm3FilingMeta;
      tracedSvg: string;
      totalPathCount: number;
      recommendedSceneId: MockupSceneId;
      publishToHub: boolean;
      archetypeLabel: string;
      polarity: string;
    }) => {
      const { profile, tm3Meta, recommendedSceneId, publishToHub, archetypeLabel, polarity } =
        payload;
      const newBundle: BrandWorkspaceBundle = {
        ...createBundleForProfile(profile),
        mockupScene: recommendedSceneId,
      };
      setCustomBrands((prev) => [...prev, profile]);
      setBundles((all) => ({ ...all, [profile.id]: newBundle }));
      setTm3ByBrand((all) => ({ ...all, [profile.id]: tm3Meta }));
      setActiveBrandId(profile.id);

      if (publishToHub) {
        const entry: GuestHubSubmission = {
          id: `hub-${Date.now().toString(36)}`,
          brandId: profile.id,
          brandName: profile.name,
          tagline: profile.tagline,
          archetypeLabel,
          polarity,
          svgPreview: payload.tracedSvg,
          accentHex: profile.accentHex,
          recommendedSceneId,
          publishedAt: new Date().toISOString(),
        };
        setGuestHubSubmissions((prev) => {
          const next = [entry, ...prev].slice(0, 24);
          saveGuestHubSubmissions(next);
          return next;
        });
      }

      setActiveTab('mockups');
      setViewMode('svg');
      setZoom(1);
      setMockupScale(1);
      setMockupOffsetX(0);
      setMockupOffsetY(0);
      markChecklistMilestone('switch-brand');
    },
    [markChecklistMilestone]
  );

  const handlePublishActiveBrandToHub = useCallback(
    (archetypeLabel: string, polarity: string, recommendedSceneId: MockupSceneId) => {
      const entry: GuestHubSubmission = {
        id: `hub-${Date.now().toString(36)}`,
        brandId: brand.id,
        brandName: brand.name,
        tagline: brand.tagline,
        archetypeLabel,
        polarity,
        svgPreview: exportableLiveSvg,
        accentHex: brand.accentHex,
        recommendedSceneId,
        publishedAt: new Date().toISOString(),
      };
      setGuestHubSubmissions((prev) => {
        const deduped = prev.filter((item) => item.brandId !== brand.id);
        const next = [entry, ...deduped].slice(0, 24);
        saveGuestHubSubmissions(next);
        return next;
      });
    },
    [brand, exportableLiveSvg]
  );

  const showRightInspector =
    activeTab === 'layers' || activeTab === 'sheets' || activeTab === 'text';

  const exactLoadingForBrand =
    activeBrandId === 'nostalgia' ? nostalgiaExactLoading : false;

  const mobileToolsLabel =
    activeTab === 'evidence'
      ? 'Contribution Evidence'
      : activeTab === 'layers'
      ? 'Layers & Presets'
      : activeTab === 'mockups'
        ? 'Mockup Controls'
        : activeTab === 'brandkit'
          ? 'Kit & Exports'
          : activeTab === 'sheets'
            ? 'PDF Sheets'
            : 'Text & Copy';

  const sidebarPanelContent = (
    <>
      {/* Multi-Brand Portfolio Switcher + Studio Action Triggers */}
      <BrandSwitcherBar
        brands={allBrands}
        activeBrandId={activeBrandId}
        checklistDoneCount={completedChecklistIds.length}
        checklistTotalCount={ONBOARDING_CHECKLIST_ITEMS.length}
        onSelectBrand={handleSelectBrand}
        onOpenNewBrandWizard={() => {
          setMobileDrawer('none');
          setShowNewBrandWizard(true);
        }}
        onOpenClientPitch={() => {
          setMobileDrawer('none');
          setShowClientPitch(true);
        }}
        onOpenRestorePoints={() => {
          setMobileDrawer('none');
          setShowRestoreModal(true);
        }}
        onOpenStudioGuide={() => {
          setMobileDrawer('none');
          setShowStudioGuide(true);
        }}
      />

      {activeTab === 'layers' && (
        <LayerStackPanel
          brand={brand}
          layers={activeDoc.layers}
          selectedLayerId={activeDoc.selectedLayerId}
          selectedLayerIds={effectiveSelectedLayerIds}
          settings={settings}
          sourceLabel={activeDoc.sourceLabel}
          dropShadowVisible={dropShadowVisible}
          onSelectLayer={handleSelectLayer}
          onSelectAllVisible={handleSelectAllVisible}
          onClearSelection={handleClearSelection}
          onAlignSelected={handleAlignSelected}
          onResetSelectedTransforms={handleResetSelectedTransforms}
          onToggleVisibility={handleToggleVisibility}
          onToggleLock={handleToggleLock}
          onMoveLayer={handleMoveLayer}
          onReorderLayerIndex={handleReorderLayerIndex}
          onApplyPreset={handleApplyPreset}
          onSelectSpotPlate={handleSelectSpotPlate}
          onToggleDropShadow={handleToggleDropShadow}
        />
      )}

      {activeTab === 'mockups' && (
        <MockupsPanel
          brand={brand}
          activeScene={mockupScene}
          tshirtShade={tshirtShade}
          inkMode={mockupInkMode}
          crestScale={mockupScale}
          offsetX={mockupOffsetX}
          offsetY={mockupOffsetY}
          isExporting={isExportingMockup}
          mockupMode={mockupMode}
          activePrintZone={activePrintZone}
          warp={mockupWarp}
          isExportingLookbook={isExportingLookbook}
          onChangeMockupMode={setMockupMode}
          onSelectPrintZone={(zone) => {
            setActivePrintZone(zone);
            setMockupOffsetX(0);
            setMockupOffsetY(0);
          }}
          onChangeWarp={(patch) =>
            setMockupWarp((prev) => ({ ...prev, ...patch }))
          }
          onResetWarp={() => setMockupWarp(DEFAULT_MOCKUP_WARP)}
          onExportLookbookPdf={handleExportLookbookPdf}
          onSelectScene={(scene) => {
            updateActiveBundle((b) => ({ ...b, mockupScene: scene }));
            setMockupScale(1);
            setMockupOffsetX(0);
            setMockupOffsetY(0);
            setActivePrintZone('front');
            if (isUkOohSceneId(scene)) {
              setUkOohGuideOpen(true);
            }
          }}
          onSelectTshirtShade={(shade) =>
            updateActiveBundle((b) => ({ ...b, tshirtShade: shade }))
          }
          onSelectInkMode={(mode) =>
            updateActiveBundle((b) => ({ ...b, mockupInkMode: mode }))
          }
          onChangeScale={setMockupScale}
          onChangeOffsetX={setMockupOffsetX}
          onChangeOffsetY={setMockupOffsetY}
          onResetPlacement={() => {
            setMockupScale(1);
            setMockupOffsetX(0);
            setMockupOffsetY(0);
          }}
          onExportMockupPng={() => handleExportMockupPng()}
          onGenerateLiveUkipoPdf={handleGenerateLiveUkipoPdf}
          onOpenTemplateHub={() => handleSelectTab('hub')}
        />
      )}

      {activeTab === 'brandkit' && (
        <BrandKitPanel
          brand={brand}
          artworkModeLabel={artworkModeLabel}
          layerCount={activeDoc.layers.length}
          isZipping={isZipping}
          subView={brandKitSubView}
          preflightPassText={`${preflightReport.passCount}/${preflightReport.checks.length}`}
          onChangeSubView={setBrandKitSubView}
          onGenerateLiveUkipoPdf={handleGenerateLiveUkipoPdf}
          onExportGuidelinesPdf={handleExportGuidelinesPdf}
          onExportPrintReadyCmykPdf={handleExportPrintReadyCmykPdf}
          onExportBulkZip={handleExportBulkZip}
          onDownloadFilmSvg={handleDownloadFilmSvg}
        />
      )}

      {activeTab === 'sheets' && (
        <PdfSheetsPanel
          brand={brand}
          pdfSourceMode={pdfSourceMode}
          pdfPages={pdfPages}
          pdfLoading={pdfLoading}
          pdfError={pdfError}
          selectedPage={selectedPage}
          customSourceName={customSourceName}
          customSourceUrl={customSourceUrl}
          prompt={prompt}
          aspectRatio={aspectRatio}
          isGenerating={isGenerating}
          shortcuts={customShortcuts}
          onOpenShortcuts={() => setShowKeyboardShortcutsModal(true)}
          onChangePdfSourceMode={(mode) => {
            setPdfSourceMode(mode);
            setCustomSourceName(null);
            setCustomSourceUrl(null);
          }}
          onSelectPage={(page) => {
            handleSelectPage(page);
            if (viewMode === 'svg' || viewMode === 'gallery') {
              setViewMode('pdf');
            }
            setMobileDrawer('none');
          }}
          onLoadSheetPreset={(presetId) => {
            handleApplyPreset(presetId);
            setActiveTab('layers');
            setMobileDrawer('none');
          }}
          onPromptChange={setPrompt}
          onAspectRatioChange={setAspectRatio}
          onUploadFile={handleUploadFile}
          onGenerateSvgLayers={handleGenerateSvgLayers}
          onGenerateRasterLayers={handleGenerateRasterLayers}
          onGenerateCutout={handleGenerateCutout}
          onGenerateLiveUkipoPdf={handleGenerateLiveUkipoPdf}
        />
      )}

      {activeTab === 'text' && (
        <TextCopyPanel
          brand={brand}
          artworkMode={artworkMode}
          textItems={activeDoc.textItems}
          layers={activeDoc.layers}
          onSwitchArtworkMode={setArtworkMode}
          onUpdateText={handleUpdateText}
          onUpdateFontSize={handleUpdateFontSize}
          onSelectLayer={handleSelectLayer}
        />
      )}
    </>
  );

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#F6F7F8] text-[#11181C] lg:overflow-hidden">
      <StudioHeader
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onExportSvg={handleExportSvg}
        onOpenGuide={() => setShowStudioGuide(true)}
        onOpenAbout={() => setShowAboutStrata(true)}
        onOpenShortcuts={() => setShowKeyboardShortcutsModal(true)}
      />

      {/* Read-Only Shared Client Review Banner (#review=) or Invalid Token Guard */}
      {sharedReview && (
        <div
          data-testid="shared-review-banner"
          className="bg-[#11181C] text-white px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2 shrink-0"
        >
          <span>
            <strong>Read-Only Client Proof:</strong> {sharedReview.brandName} · Status:{' '}
            <span className="uppercase font-mono">{sharedReview.approvalStatus}</span> · Preflight{' '}
            {sharedReview.preflightPass}/{sharedReview.preflightTotal} · Classes{' '}
            {sharedReview.niceClasses.join(', ') || 'Pending'}
          </span>
          <button
            type="button"
            onClick={() => {
              window.location.hash = '';
              setSharedReview(null);
            }}
            className="px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-[11px] font-medium"
          >
            Dismiss Proof
          </button>
        </div>
      )}
      {sharedReviewError && (
        <div
          role="alert"
          data-testid="shared-review-error"
          className="bg-[#FDF2F2] border-b border-[#E5B8B9] text-[#7D1416] px-4 py-2 text-xs flex items-center justify-between gap-2 shrink-0"
        >
          <span>Invalid client review link: {sharedReviewError}</span>
          <button
            type="button"
            onClick={() => {
              window.location.hash = '';
              setSharedReviewError(null);
            }}
            className="px-2 py-0.5 rounded bg-[#7D1416]/10 hover:bg-[#7D1416]/20 text-[11px] font-medium"
          >
            Clear Link
          </button>
        </div>
      )}

      {/* Mobile-First In-Flow Drawer Trigger Strip (non-sticky so fixed chrome stays <=15%) */}
      {activeTab !== 'hub' && activeTab !== 'interiors' && (
        <div
          aria-label="Mobile workspace panels"
          className="lg:hidden bg-white border-b border-[#E4E6E8] px-3 py-1.5 flex items-center gap-2 shrink-0"
        >
          <button
            type="button"
            data-testid="mobile-open-tools"
            onClick={() => setMobileDrawer('tools')}
            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-3 rounded-lg bg-[#F2F4F6] hover:bg-[#E4E6E8] text-xs font-semibold text-[#11181C] transition-colors whitespace-nowrap"
          >
            <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{mobileToolsLabel}</span>
          </button>
          {showRightInspector && (
            <button
              type="button"
              data-testid="mobile-open-inspector"
              onClick={() => setMobileDrawer('inspector')}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-3 rounded-lg border border-[#D4D8DC] bg-white hover:bg-[#F6F7F8] text-xs font-semibold text-[#11181C] transition-colors whitespace-nowrap"
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Inspector</span>
            </button>
          )}
        </div>
      )}

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
        {/* Desktop Left Navigation / Tool Panel (hidden in full-width Hub & Interiors Studio) */}
        {activeTab !== 'hub' && activeTab !== 'interiors' && (
          <aside
            aria-label="Workspace tools"
            className="hidden lg:flex w-[292px] xl:w-[310px] bg-white border-r border-[#E4E6E8] flex-col shrink-0 overflow-hidden"
          >
            {sidebarPanelContent}
          </aside>
        )}

        {/* Center Main Viewport */}
        {activeTab === 'hub' ? (
          <TemplateMarketplaceHub
            brands={allBrands}
            activeBrand={brand}
            activeBrandCompiledSvg={exportableLiveSvg}
            guestSubmissions={guestHubSubmissions}
            onSwitchBrandAndTab={handleSwitchBrandAndTab}
            onApplyMockupToActiveBrand={handleApplyMockupToActiveBrand}
            onCreateDecomposedBrand={handleCreateDecomposedBrandFromHub}
            onPublishActiveBrandToHub={handlePublishActiveBrandToHub}
            onOpenInteriorsStudio={() => handleSelectTab('interiors')}
          />
        ) : activeTab === 'interiors' ? (
          <InteriorsWallpaperStudio
            onOpenTm3Pack={() => {
              setBrandKitSubView('tm3-preflight');
              handleSelectTab('brandkit');
            }}
            onCompleteMilestone={markChecklistMilestone}
            pendingTour={pendingInteriorsTour}
            onClearPendingTour={() => setPendingInteriorsTour(null)}
          />
        ) : activeTab === 'evidence' ? (
          <>
            <HumanContributionMap brandId={brand.id} brandName={brand.name} accentHex={brand.accentHex} />
            <UkipoSourceLibrary />
          </>
        ) : activeTab === 'mockups' ? (
          <MockupViewport
            brand={brand}
            activeScene={mockupScene}
            tshirtShade={tshirtShade}
            inkMode={mockupInkMode}
            crestScale={mockupScale}
            offsetX={mockupOffsetX}
            offsetY={mockupOffsetY}
            mockupMode={mockupMode}
            activePrintZone={activePrintZone}
            warp={mockupWarp}
            baseSvg={activeDoc.baseSvg}
            layers={activeDoc.layers}
            textItems={activeDoc.textItems}
            liveCompiledSvg={exportableLiveSvg}
            artworkModeLabel={artworkModeLabel}
            isExporting={isExportingMockup}
            onSelectScene={(scene) => {
              updateActiveBundle((b) => ({ ...b, mockupScene: scene }));
              setMockupScale(1);
              setMockupOffsetX(0);
              setMockupOffsetY(0);
              setActivePrintZone('front');
              if (isUkOohSceneId(scene)) {
                setUkOohGuideOpen(true);
              }
            }}
            onChangeScale={setMockupScale}
            onChangeOffsetX={setMockupOffsetX}
            onChangeOffsetY={setMockupOffsetY}
            onExportMockupPng={(svg) => handleExportMockupPng(svg)}
            onGenerateLiveUkipoPdf={handleGenerateLiveUkipoPdf}
            ukOohGuideOpen={ukOohGuideOpen}
            ukOohAudienceMode={ukOohAudienceMode}
            ukOohSafeZones={ukOohSafeZones}
            onToggleUkOohGuide={() => setUkOohGuideOpen((prev) => !prev)}
            onChangeUkOohAudienceMode={setUkOohAudienceMode}
            onToggleUkOohSafeZones={() => setUkOohSafeZones((prev) => !prev)}
            onLaunchUkOohTour={(mode) => {
              setUkOohAudienceMode(mode);
              setUkOohGuideOpen(true);
              if (!isUkOohSceneId(mockupScene)) {
                updateActiveBundle((b) => ({ ...b, mockupScene: 'uk-tube-16sheet' }));
              }
              void startUkOohTour(mode, {
                onSelectTab: handleSelectTab,
                onEnsureUkOohOpen: () => setUkOohGuideOpen(true),
                onCompleteMilestone: markChecklistMilestone,
              });
            }}
          />
        ) : activeTab === 'brandkit' ? (
          <BrandKitViewport
            brand={brand}
            baseSvg={activeDoc.baseSvg}
            layers={activeDoc.layers}
            textItems={activeDoc.textItems}
            artworkModeLabel={artworkModeLabel}
            isZipping={isZipping}
            subView={brandKitSubView}
            tm3Meta={activeTm3}
            preflightReport={preflightReport}
            citations={citations}
            onChangeSubView={setBrandKitSubView}
            onUpdateTm3={(patch) =>
              setTm3ByBrand((prev) => ({
                ...prev,
                [brand.id]: { ...(prev[brand.id] ?? buildFallbackTm3(brand)), ...patch },
              }))
            }
            onUpdateCitations={setCitations}
            onGenerateLiveUkipoPdf={handleGenerateLiveUkipoPdf}
            onExportBulkZip={handleExportBulkZip}
            onDownloadFilmSvg={handleDownloadFilmSvg}
            onDownloadFilmPng={handleDownloadFilmPng}
          />
        ) : (
          <ArtboardCanvas
            brand={brand}
            baseSvg={activeDoc.baseSvg}
            layers={activeDoc.layers}
            textItems={activeDoc.textItems}
            selectedLayerId={activeDoc.selectedLayerId}
            selectedLayerIds={effectiveSelectedLayerIds}
            settings={settings}
            viewMode={viewMode}
            artworkMode={artworkMode}
            exactPdfLoading={exactLoadingForBrand}
            exactPdfPathCount={exactDoc?.pathCount ?? null}
            zoom={zoom}
            canUndo={canUndo}
            canRedo={canRedo}
            sourcePreviewUrl={sourcePreviewUrl}
            sourceTitle={
              customSourceName ||
              (pdfSourceMode === 'site-reference' && brand.referencePdfLabel
                ? `${brand.referencePdfLabel} · Page ${selectedPage}`
                : currentSheetMeta.fullTitle)
            }
            rasterLayers={rasterLayers}
            isGenerating={isGenerating}
            errorBanner={errorBanner}
            onDismissError={() => setErrorBanner(null)}
            onChangeViewMode={(nextMode) => {
              setViewMode(nextMode);
              if (nextMode === 'gallery') {
                markChecklistMilestone('compare-gallery');
              }
            }}
            onChangeArtworkMode={setArtworkMode}
            onChangeZoom={setZoom}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onSelectBackdrop={handleSelectBackdrop}
            onResetWorkspace={handleResetWorkspace}
            onCanvasSelectLayer={handleSelectLayer}
            onDragTransformDelta={handleDragTransformDelta}
            onResizeTransformScale={handleResizeTransformScale}
            onReportBounds={(bounds, artboard) => {
              layerBoundsRef.current = { bounds, artboard };
            }}
            onApplyPresetFromGallery={(presetId) => {
              handleApplyPreset(presetId);
              setViewMode('svg');
            }}
          />
        )}

        {/* Desktop Right Layer Inspector & Export Panel (active on Layers, PDF Sheets, and Text Copy) */}
        {showRightInspector && (
          <div className="hidden lg:flex shrink-0">
            <LayerInspectorPanel
              brand={brand}
              selectedLayer={selectedLayer}
              selectedLayerIndex={selectedLayerIndex}
              totalLayers={activeDoc.layers.length}
              layerTexts={selectedLayerTexts}
              settings={settings}
              dropShadowVisible={dropShadowVisible}
              isZipping={isZipping}
              onUpdateLayer={handleUpdateLayer}
              onReorderLayer={handleMoveLayer}
              onUpdateText={handleUpdateText}
              onToggleWireframe={handleToggleWireframe}
              onToggleUkipoMonochrome={handleToggleUkipoMonochrome}
              onToggleDropShadow={handleToggleDropShadow}
              onExportSvg={handleExportSvg}
              onExportPng={handleExportPng}
              onExportBulkZip={handleExportBulkZip}
              onGenerateLiveUkipoPdf={handleGenerateLiveUkipoPdf}
              onCopySvgCode={handleCopySvgCode}
            />
          </div>
        )}
      </div>

      {/* Mobile Slide-Up Bottom Sheets (Tools & Inspector) */}
      {mobileDrawer !== 'none' && activeTab !== 'hub' && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={mobileDrawer === 'tools' ? mobileToolsLabel : 'Layer Inspector'}
          data-testid="mobile-bottom-sheet"
        >
          <button
            type="button"
            aria-label="Close panel backdrop"
            onClick={() => setMobileDrawer('none')}
            className="absolute inset-0 bg-[#11181C]/45 backdrop-blur-[1px]"
          />
          <div className="relative z-10 w-full max-h-[84dvh] bg-white rounded-t-3xl shadow-2xl flex flex-col overflow-hidden strata-sheet-enter pb-safe">
            {/* Grab Handle */}
            <div className="pt-2.5 pb-1 flex justify-center shrink-0" aria-hidden="true">
              <span className="w-10 h-1 rounded-full bg-[#D0D5DA]" />
            </div>
            {/* Sheet Header */}
            <div className="px-4 py-2 border-b border-[#E4E6E8] flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-[#11181C] truncate">
                  {mobileDrawer === 'tools' ? mobileToolsLabel : 'Layer Inspector & Export'}
                </h2>
                <p className="text-[11px] text-[#5A6570] truncate">{brand.name}</p>
              </div>
              <button
                type="button"
                data-testid="mobile-close-sheet"
                onClick={() => setMobileDrawer('none')}
                aria-label="Close panel"
                className="w-11 h-11 inline-flex items-center justify-center rounded-xl text-[#5A6570] hover:text-[#11181C] hover:bg-[#F2F4F6] shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            {/* Sheet Body */}
            <div className="flex-1 min-h-0 flex flex-col overflow-y-auto">
              {mobileDrawer === 'tools' ? (
                <>
                  {sidebarPanelContent}
                  <div className="p-4 border-t border-[#E4E6E8] shrink-0 empty:hidden">
                    <PWAInstallButton variant="compact" />
                  </div>
                </>
              ) : (
                <LayerInspectorPanel
                  embedded
                  brand={brand}
                  selectedLayer={selectedLayer}
                  selectedLayerIndex={selectedLayerIndex}
                  totalLayers={activeDoc.layers.length}
                  layerTexts={selectedLayerTexts}
                  settings={settings}
                  dropShadowVisible={dropShadowVisible}
                  isZipping={isZipping}
                  onUpdateLayer={handleUpdateLayer}
                  onReorderLayer={handleMoveLayer}
                  onUpdateText={handleUpdateText}
                  onToggleWireframe={handleToggleWireframe}
                  onToggleUkipoMonochrome={handleToggleUkipoMonochrome}
                  onToggleDropShadow={handleToggleDropShadow}
                  onExportSvg={handleExportSvg}
                  onExportPng={handleExportPng}
                  onExportBulkZip={handleExportBulkZip}
                  onGenerateLiveUkipoPdf={handleGenerateLiveUkipoPdf}
                  onCopySvgCode={handleCopySvgCode}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modals: PNG Auto-Trace Brand Onboarding, Restore Points/.strata, Client Pitch, Driver.js Guide */}
      <BrandOnboardingWizardModal
        open={showNewBrandWizard}
        onClose={() => setShowNewBrandWizard(false)}
        onComplete={handleOnboardBrandComplete}
      />

      <RestorePointModal
        open={showRestoreModal}
        restorePoints={restorePoints}
        currentSnapshot={showRestoreModal ? buildCurrentSnapshot() : null}
        lastAutoSavedAt={lastAutoSavedAt}
        totalBrandCount={allBrands.length}
        customBrandCount={customBrands.length}
        onClose={() => setShowRestoreModal(false)}
        onCreateRestorePoint={handleCreateRestorePoint}
        onRestorePoint={handleRestorePoint}
        onDeleteRestorePoint={handleDeleteRestorePoint}
        onExportStrataFile={handleExportStrataFile}
        onImportStrataFile={handleImportStrataFile}
      />

      <ClientPitchModal
        open={showClientPitch}
        brand={brand}
        baseSvg={activeDoc.baseSvg}
        layers={activeDoc.layers}
        textItems={activeDoc.textItems}
        tm3Meta={activeTm3}
        preflightReport={preflightReport}
        approval={activeApproval}
        onClose={() => setShowClientPitch(false)}
        onSaveApproval={(next) =>
          setApprovalsByBrand((prev) => ({ ...prev, [brand.id]: next }))
        }
        onGenerateLiveUkipoPdf={handleGenerateLiveUkipoPdf}
      />

      <StudioGuideModal
        open={showStudioGuide}
        accentHex={brand.accentHex}
        completedChecklistIds={completedChecklistIds}
        onClose={() => setShowStudioGuide(false)}
        onSelectTab={handleSelectTab}
        onToggleChecklistItem={(id) =>
          setCompletedChecklistIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
          )
        }
        onResetChecklist={() => setCompletedChecklistIds([])}
        onLaunchUkOohTour={(mode) => {
          setUkOohAudienceMode(mode);
          setUkOohGuideOpen(true);
          if (!isUkOohSceneId(mockupScene)) {
            updateActiveBundle((b) => ({ ...b, mockupScene: 'uk-tube-16sheet' }));
          }
          void startUkOohTour(mode, {
            onSelectTab: handleSelectTab,
            onEnsureUkOohOpen: () => setUkOohGuideOpen(true),
            onCompleteMilestone: markChecklistMilestone,
          });
        }}
        onLaunchInteriorsWizard={(mode) => {
          handleSelectTab('interiors');
          setPendingInteriorsTour({ kind: 'interiors', mode, nonce: Date.now() });
        }}
        onLaunchIpSequenceTour={(mode) => {
          handleSelectTab('interiors');
          setPendingInteriorsTour({ kind: 'ip', mode, nonce: Date.now() });
        }}
      />

      <AboutStrataModal
        open={showAboutStrata}
        onClose={() => setShowAboutStrata(false)}
        onOpenGuide={() => setShowStudioGuide(true)}
      />

      <KeyboardShortcutsModal
        open={showKeyboardShortcutsModal}
        shortcuts={customShortcuts}
        onClose={() => setShowKeyboardShortcutsModal(false)}
        onUpdateShortcuts={setCustomShortcuts}
      />

      <OfflineIndicator />
    </div>
  );
}
