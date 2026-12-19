import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpenCheck,
  CheckCircle2,
  Compass,
  Download,
  FileCheck2,
  Frame,
  Grid2x2,
  Home,
  Layers,
  Loader2,
  Ruler,
  ShieldCheck,
  Sparkles,
  SplitSquareHorizontal,
} from 'lucide-react';
import {
  INTERIOR_ROOMS,
  PAINTING_FRAMES,
  PAINTING_SIZES,
  PRELOADED_SHOWCASE_ARTWORK,
  REPEAT_MODES,
  type InteriorDisplayMode,
  type InteriorRoomId,
  type PaintingFrameId,
  type PaintingSizeId,
} from '../data/interiorScenes';
import {
  analyzeFileForensics,
  computeSha256Hex,
  type ForensicMetadataReport,
} from '../utils/forensicExifEngine';
import {
  applyArtworkPlateVisibility,
  calculateUkWallpaperRolls,
  renderSeamlessTileDataUrl,
  traceArtworkImageUrlToMultiPlateSvg,
  type ArtworkVectorPlate,
  type WallpaperRepeatMode,
} from '../utils/wallpaperInteriorEngine';
import {
  buildArtworkIpAuditPdfBytes,
  buildWallpaperTechSpecPdfBytes,
  imageUrlToEmbeddedJpeg,
  triggerPdfBytesDownload,
} from '../utils/artworkIpPdfBuilder';
import { triggerSvgDownload } from '../utils/svgDomBridge';
import {
  ArtworkBeforeAfterComparator,
  type ArtworkVisualState,
} from './ArtworkBeforeAfterComparator';
import { ForensicExifInspectorPanel } from './ForensicExifInspectorPanel';
import { StudioTooltip } from './StudioTooltip';
import { ImageProvenanceBadge } from './ImageProvenanceBadge';
import {
  startInteriorsWallpaperWizard,
  startIpProtectionSequenceTour,
} from '../utils/driverTourEngine';

export type InteriorsSubTab = 'interiors' | 'artwork' | 'forensics' | 'ip-pdfs';

export interface PendingInteriorsTourRequest {
  kind: 'interiors' | 'ip';
  mode: 'teen' | 'pro';
  nonce: number;
}

interface InteriorsWallpaperStudioProps {
  onOpenTm3Pack: () => void;
  onCompleteMilestone?: (id: string) => void;
  pendingTour?: PendingInteriorsTourRequest | null;
  onClearPendingTour?: () => void;
}

const STORAGE_KEY = 'strata_interiors_studio_prefs_v1';

interface SavedInteriorsPrefs {
  roomId: InteriorRoomId;
  displayMode: InteriorDisplayMode;
  repeatMode: WallpaperRepeatMode;
  patternRepeatCm: number;
  frameId: PaintingFrameId;
  sizeId: PaintingSizeId;
  audienceMode: 'teen' | 'pro';
}

function loadSavedPrefs(): Partial<SavedInteriorsPrefs> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<SavedInteriorsPrefs>) : {};
  } catch {
    return {};
  }
}

export function InteriorsWallpaperStudio({
  onOpenTm3Pack,
  onCompleteMilestone,
  pendingTour,
  onClearPendingTour,
}: InteriorsWallpaperStudioProps) {
  const initialPrefs = useMemo(() => loadSavedPrefs(), []);

  // Sub-view & audience depth mode
  const [subTab, setSubTab] = useState<InteriorsSubTab>('interiors');
  const [audienceMode, setAudienceMode] = useState<'teen' | 'pro'>(
    initialPrefs.audienceMode ?? 'teen'
  );

  // Artwork & 3-Mode Restoration State (preloaded with user's attached drawing!)
  const [artworkTitle, setArtworkTitle] = useState<string>(PRELOADED_SHOWCASE_ARTWORK.title);
  const [creatorName, setCreatorName] = useState<string>('Sharonita Kostini / Strata Studio');
  const [originalImageUrl, setOriginalImageUrl] = useState<string>(
    PRELOADED_SHOWCASE_ARTWORK.originalImageUrl
  );
  const [restoredImageUrl, setRestoredImageUrl] = useState<string>(
    PRELOADED_SHOWCASE_ARTWORK.restoredImageUrl
  );
  const [originalSha256, setOriginalSha256] = useState<string | null>(null);
  const [restoredSha256, setRestoredSha256] = useState<string | null>(null);
  const [restorationProvenance, setRestorationProvenance] = useState<'restored-unverified' | 'ai-restored' | 'same-as-source'>('restored-unverified');
  const [sourceProvenance, setSourceProvenance] = useState<'source-export' | 'uploaded-source'>('source-export');
  const [visualState, setVisualState] = useState<ArtworkVisualState>('split');
  const [splitCompareTarget, setSplitCompareTarget] = useState<'restored' | 'vector'>('restored');
  const [stagingSource, setStagingSource] = useState<'restored' | 'vector'>('restored');

  // Vectorization state
  const [plateCount, setPlateCount] = useState<number>(7);
  const [vectorSvg, setVectorSvg] = useState<string | null>(null);
  const [plates, setPlates] = useState<ArtworkVectorPlate[]>([]);
  const [isVectorizing, setIsVectorizing] = useState<boolean>(false);

  // Optional AI Cleanup state
  const [isAiRestoring, setIsAiRestoring] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Forensic EXIF & Campaign Readiness state
  const [forensics, setForensics] = useState<ForensicMetadataReport | null>(null);
  const [forensicsLoading, setForensicsLoading] = useState<boolean>(true);
  const [stripExifOnExport, setStripExifOnExport] = useState<boolean>(true);

  // Interior Room, Wallpaper Repeat & Framed Painting state
  const [roomId, setRoomId] = useState<InteriorRoomId>(
    initialPrefs.roomId ?? 'nursery-school'
  );
  const [displayMode, setDisplayMode] = useState<InteriorDisplayMode>(
    initialPrefs.displayMode ?? 'wallpaper'
  );
  const [repeatMode, setRepeatMode] = useState<WallpaperRepeatMode>(
    initialPrefs.repeatMode ?? 'half-drop'
  );
  const [patternRepeatCm, setPatternRepeatCm] = useState<number>(
    initialPrefs.patternRepeatCm ?? 42
  );
  const [rollWidthCm, setRollWidthCm] = useState<number>(53);
  const [wallWidthM, setWallWidthM] = useState<number>(4.4);
  const [wallHeightM, setWallHeightM] = useState<number>(2.7);
  const [showSeamGrid, setShowSeamGrid] = useState<boolean>(false);
  const [frameId, setFrameId] = useState<PaintingFrameId>(initialPrefs.frameId ?? 'oak');
  const [sizeId, setSizeId] = useState<PaintingSizeId>(initialPrefs.sizeId ?? 'a1');

  // Seamless tile generated data URL for crisp live wallpaper rendering + PNG export
  const [seamlessTileUrl, setSeamlessTileUrl] = useState<string | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<'ip' | 'wallpaper' | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  const activeRoom = useMemo(
    () => INTERIOR_ROOMS.find((r) => r.id === roomId) ?? INTERIOR_ROOMS[0],
    [roomId]
  );
  const activeFrame = useMemo(
    () => PAINTING_FRAMES.find((f) => f.id === frameId) ?? PAINTING_FRAMES[1],
    [frameId]
  );
  const activeSize = useMemo(
    () => PAINTING_SIZES.find((s) => s.id === sizeId) ?? PAINTING_SIZES[1],
    [sizeId]
  );

  // Persist user preferences locally
  useEffect(() => {
    try {
      const payload: SavedInteriorsPrefs = {
        roomId,
        displayMode,
        repeatMode,
        patternRepeatCm,
        frameId,
        sizeId,
        audienceMode,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota issues
    }
  }, [roomId, displayMode, repeatMode, patternRepeatCm, frameId, sizeId, audienceMode]);

  const showToast = useCallback((msg: string) => {
    setStatusToast(msg);
    window.setTimeout(() => {
      setStatusToast((prev) => (prev === msg ? null : prev));
    }, 3400);
  }, []);

  // Launch requested tour when triggered externally from the universal Guide Modal
  useEffect(() => {
    if (!pendingTour) return;
    setAudienceMode(pendingTour.mode);
    if (pendingTour.kind === 'interiors') {
      setSubTab('interiors');
      void startInteriorsWallpaperWizard(pendingTour.mode, {
        onSelectSubTab: setSubTab,
      });
    } else {
      void startIpProtectionSequenceTour(pendingTour.mode, {
        onSelectSubTab: setSubTab,
      });
    }
    onClearPendingTour?.();
  }, [pendingTour, onClearPendingTour]);

  // Live visible SVG compiled from current plate toggles
  const liveCompiledVectorSvg = useMemo(() => {
    if (!vectorSvg) return null;
    return applyArtworkPlateVisibility(vectorSvg, plates);
  }, [vectorSvg, plates]);

  const liveVectorDataUrl = useMemo(() => {
    if (!liveCompiledVectorSvg) return null;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(liveCompiledVectorSvg)}`;
  }, [liveCompiledVectorSvg]);

  const activeStagingImageUrl =
    stagingSource === 'vector' && liveVectorDataUrl ? liveVectorDataUrl : restoredImageUrl;

  // Run local 8-plate vectorization helper
  const runLocalVectorTrace = useCallback(
    async (imageUrl: string, count: number, title: string) => {
      setIsVectorizing(true);
      try {
        const res = await traceArtworkImageUrlToMultiPlateSvg(imageUrl, {
          plateCount: count,
          title,
        });
        setVectorSvg(res.svg);
        setPlates(res.plates);
      } catch {
        // Keep existing state on decode edge case
      } finally {
        setIsVectorizing(false);
      }
    },
    []
  );

  // On mount: analyze authentic preloaded Photo.pdf binary + hash restored master + trace vector plates
  useEffect(() => {
    let cancelled = false;
    setForensicsLoading(true);

    (async () => {
      try {
        const [pdfRes, restoredRes] = await Promise.all([
          fetch(PRELOADED_SHOWCASE_ARTWORK.originalPdfUrl),
          fetch(PRELOADED_SHOWCASE_ARTWORK.restoredImageUrl),
        ]);

        if (pdfRes.ok) {
          const pdfBytes = new Uint8Array(await pdfRes.arrayBuffer());
          const report = await analyzeFileForensics({
            bytes: pdfBytes,
            fileName: PRELOADED_SHOWCASE_ARTWORK.fileName,
            mimeType: 'application/pdf',
            fallbackWidth: 1290,
            fallbackHeight: 1822,
            hasVectorMaster: true,
            hasRestoredMaster: true,
            knownPdfContext: PRELOADED_SHOWCASE_ARTWORK.knownPdfContext,
          });
          if (!cancelled) setForensics(report);
        }

        if (restoredRes.ok) {
          const restBytes = new Uint8Array(await restoredRes.arrayBuffer());
          const hash = await computeSha256Hex(restBytes);
          if (!cancelled) setRestoredSha256(hash);
        }
      } catch {
        // Graceful fallback if offline
      } finally {
        if (!cancelled) setForensicsLoading(false);
      }
    })();

    void runLocalVectorTrace(
      PRELOADED_SHOWCASE_ARTWORK.restoredImageUrl,
      7,
      PRELOADED_SHOWCASE_ARTWORK.title
    );

    return () => {
      cancelled = true;
    };
  }, [runLocalVectorTrace]);

  // Rebuild seamless repeat tile whenever source image or repeat mode changes
  useEffect(() => {
    let cancelled = false;
    renderSeamlessTileDataUrl({
      sourceUrl: activeStagingImageUrl,
      repeatMode,
      tileSizePx: 640,
    })
      .then((url) => {
        if (!cancelled) setSeamlessTileUrl(url);
      })
      .catch(() => {
        if (!cancelled) setSeamlessTileUrl(activeStagingImageUrl);
      });
    return () => {
      cancelled = true;
    };
  }, [activeStagingImageUrl, repeatMode]);

  // UK Standard Wallpaper Roll Calculation
  const rollCalc = useMemo(
    () =>
      calculateUkWallpaperRolls({
        wallWidthM,
        wallHeightM,
        rollWidthCm,
        rollLengthM: 10.05,
        patternRepeatCm,
        repeatMode,
        wastagePct: 10,
      }),
    [wallWidthM, wallHeightM, rollWidthCm, patternRepeatCm, repeatMode]
  );

  // Switch interior room and update default display mode & wall size
  const handleSelectRoom = (nextRoomId: InteriorRoomId) => {
    const next = INTERIOR_ROOMS.find((r) => r.id === nextRoomId);
    setRoomId(nextRoomId);
    if (next) {
      setWallWidthM(next.defaultWallWidthM);
      setWallHeightM(next.defaultWallHeightM);
      setDisplayMode(next.defaultDisplayMode);
    }
  };

  // Upload any new phone drawing (JPG, PNG, WebP, or PDF) -> immediate EXIF + local cleanup + layered vector!
  const handleUploadArtwork = useCallback(
    async (file: File) => {
      setAiError(null);
      setForensicsLoading(true);
      try {
        const buf = new Uint8Array(await file.arrayBuffer());
        const report = await analyzeFileForensics({
          bytes: buf,
          fileName: file.name,
          mimeType: file.type || 'image/jpeg',
          hasVectorMaster: true,
          hasRestoredMaster: true,
        });
        setForensics(report);
        setArtworkTitle(file.name.replace(/\.[^.]+$/, '') || 'Uploaded Hand Drawing');

        if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
          // Extract embedded JPEG if present or render page 1 via pdfRenderer
          const { renderAllPdfThumbnails } = await import('../utils/pdfRenderer');
          const rendered = await renderAllPdfThumbnails(buf, 1.4);
          const firstUrl = rendered.pages[0]?.thumbnailUrl;
          if (!firstUrl) throw new Error('Could not render the uploaded PDF source page.');
          if (firstUrl) {
            setSourceProvenance('uploaded-source');
            setRestorationProvenance('same-as-source');
            setOriginalSha256(report.sha256);
            setOriginalImageUrl(firstUrl);
            setRestoredImageUrl(firstUrl);
            setRestoredSha256(report.sha256);
            await runLocalVectorTrace(firstUrl, plateCount, file.name);
            showToast('PDF analyzed! Original EXIF/provenance locked & layered vector plates ready.');
          }
        } else {
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error('Could not read uploaded file.'));
            reader.readAsDataURL(file);
          });
          setSourceProvenance('uploaded-source');
          setRestorationProvenance('same-as-source');
          setOriginalSha256(report.sha256);
          setOriginalImageUrl(dataUrl);
          setRestoredImageUrl(dataUrl);
          setRestoredSha256(report.sha256);
          await runLocalVectorTrace(dataUrl, plateCount, file.name);
          showToast('Drawing analyzed! Inspect EXIF & Campaign Readiness or run optional Studio AI Cleanup.');
        }
      } catch (err) {
        setAiError(err instanceof Error ? err.message : 'Unable to parse uploaded artwork.');
      } finally {
        setForensicsLoading(false);
      }
    },
    [plateCount, runLocalVectorTrace, showToast]
  );

  // Optional Server-Side Studio AI Cleanup (Gemini Nano Banana 3)
  const handleTriggerAiRestore = useCallback(async () => {
    setAiError(null);
    setIsAiRestoring(true);
    try {
      const jpeg = await imageUrlToEmbeddedJpeg(originalImageUrl, 1280);
      if (!jpeg) throw new Error('Unable to encode original artwork for Studio AI Cleanup.');
      let bin = '';
      for (let i = 0; i < jpeg.bytes.length; i++) bin += String.fromCharCode(jpeg.bytes[i]);
      const base64 = btoa(bin);

      const res = await fetch('/api/artwork/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: 'image/jpeg',
          aspectRatio: '3:4',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.dataUrl) {
        throw new Error(
          data.error ||
            'Studio AI Cleanup is unavailable right now. Your offline restored & layered vector masters remain fully active.'
        );
      }
      setRestoredImageUrl(data.dataUrl);
      setRestorationProvenance('ai-restored');
      const rawOut = data.dataUrl.split(',')[1] || '';
      const rawBin = atob(rawOut);
      const outBytes = new Uint8Array(rawBin.length);
      for (let i = 0; i < rawBin.length; i++) outBytes[i] = rawBin.charCodeAt(i);
      setRestoredSha256(await computeSha256Hex(outBytes));
      await runLocalVectorTrace(data.dataUrl, plateCount, artworkTitle);
      setVisualState('split');
      showToast('Studio AI Cleanup complete! Compare Before/After and re-traced color plates.');
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Studio AI Cleanup could not complete. Local offline cleanup remains active.'
      );
    } finally {
      setIsAiRestoring(false);
    }
  }, [originalImageUrl, plateCount, artworkTitle, runLocalVectorTrace, showToast]);

  // Export Seamless Tile PNG (EXIF-stripped via Canvas re-encode automatically!)
  const handleDownloadSeamlessTilePng = useCallback(async () => {
    try {
      const hiResTile = await renderSeamlessTileDataUrl({
        sourceUrl: activeStagingImageUrl,
        repeatMode,
        tileSizePx: 1400,
      });
      const a = document.createElement('a');
      a.href = hiResTile;
      const slug = artworkTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32);
      a.download = `${slug}-${repeatMode}-seamless-tile${stripExifOnExport ? '-clean' : ''}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast(`Downloaded high-res ${repeatMode} seamless tile PNG (EXIF/GPS stripped).`);
    } catch {
      showToast('Could not generate seamless PNG tile.');
    }
  }, [activeStagingImageUrl, repeatMode, artworkTitle, stripExifOnExport, showToast]);

  // Export Layered Vector SVG
  const handleDownloadVectorSvg = useCallback(() => {
    if (!liveCompiledVectorSvg) return;
    const slug = artworkTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32);
    triggerSvgDownload(liveCompiledVectorSvg, `${slug}-layered-vector-${plates.length}plates.svg`);
    showToast('Downloaded layered multi-plate SVG master.');
  }, [liveCompiledVectorSvg, artworkTitle, plates.length, showToast]);

  // Export 1: UKIPO Registered Design (DF2A) & Copyright Provenance Audit PDF
  const handleDownloadIpAuditPdf = useCallback(async () => {
    if (!forensics) return;
    setIsGeneratingPdf('ip');
    try {
      const [origJpeg, restJpeg] = await Promise.all([
        imageUrlToEmbeddedJpeg(originalImageUrl, 800),
        imageUrlToEmbeddedJpeg(restoredImageUrl, 800),
      ]);
      const bytes = buildArtworkIpAuditPdfBytes({
        artworkTitle,
        creatorName,
        forensics,
        restoredSha256,
        plates,
        originalJpeg: origJpeg,
        restoredJpeg: restJpeg,
      });
      const slug = artworkTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32);
      triggerPdfBytesDownload(bytes, `${slug}-UKIPO-DF2A-Copyright-Audit.pdf`);
      showToast('Downloaded 3-sheet UKIPO DF2A & Copyright Provenance Audit PDF.');
      onCompleteMilestone?.('live-ukipo-pdf');
    } finally {
      setIsGeneratingPdf(null);
    }
  }, [
    forensics,
    originalImageUrl,
    restoredImageUrl,
    artworkTitle,
    creatorName,
    restoredSha256,
    plates,
    showToast,
    onCompleteMilestone,
  ]);

  // Export 2: Commercial Seamless Wallpaper Technical Spec Sheet PDF
  const handleDownloadWallpaperSpecPdf = useCallback(async () => {
    setIsGeneratingPdf('wallpaper');
    try {
      const tileJpeg = seamlessTileUrl
        ? await imageUrlToEmbeddedJpeg(seamlessTileUrl, 720)
        : null;
      const bytes = buildWallpaperTechSpecPdfBytes({
        artworkTitle,
        creatorName,
        roomName: activeRoom.name,
        repeatMode,
        patternRepeatCm,
        rollWidthCm,
        rollLengthM: 10.05,
        wallWidthM,
        wallHeightM,
        rollCalc,
        plates,
        forensicsSha256: forensics?.sha256 ?? 'pending',
        tilePreviewJpeg: tileJpeg,
      });
      const slug = artworkTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32);
      triggerPdfBytesDownload(bytes, `${slug}-Wallpaper-BS-EN-15102-Tech-Spec.pdf`);
      showToast('Downloaded 2-sheet Commercial Wallpaper Technical Spec PDF.');
    } finally {
      setIsGeneratingPdf(null);
    }
  }, [
    seamlessTileUrl,
    artworkTitle,
    creatorName,
    activeRoom.name,
    repeatMode,
    patternRepeatCm,
    rollWidthCm,
    wallWidthM,
    wallHeightM,
    rollCalc,
    plates,
    forensics?.sha256,
    showToast,
  ]);

  // Calculate wallpaper CSS background tile size in % relative to wall width & repeat scale
  const tileBgWidthPct = useMemo(() => {
    const repeatUnitsPerWall = Math.max(1.2, (wallWidthM * 100) / Math.max(15, patternRepeatCm));
    const multiplier = repeatMode === 'full-drop' ? 1 : 2; // 2x2 super-tile
    return Math.max(12, Math.min(100, (100 / repeatUnitsPerWall) * multiplier));
  }, [wallWidthM, patternRepeatCm, repeatMode]);

  return (
    <main
      aria-label="Artwork Restoration, Interiors, Wallpaper and IP Studio"
      className="flex-1 min-h-0 overflow-y-auto bg-[#F7F6F2] pb-24 md:pb-8"
    >
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 py-4 space-y-4">
        {/* Top Studio Bar: Title + Guided Driver.js Wizards + Audience Depth Switch */}
        <div className="bg-white border border-[#E4E6E8] rounded-lg p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#18181B] text-white text-[10px] font-mono uppercase tracking-wider">
                Artwork · Interiors · IP Suite
              </span>
              <span className="text-[11px] font-mono text-[#1C381D] bg-[#E8F5EC] border border-[#B7E1C4] px-2 py-0.5 rounded">
                Preloaded: Your Attached Hand Drawing
              </span>
            </div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-[#18181B] mt-1 truncate">
              {artworkTitle}
            </h1>
            <p className="text-xs text-[#5A6570] mt-0.5">
              {audienceMode === 'teen'
                ? 'Turn any phone photo of your drawing into nursery & kids wallpaper, funky adult paintings, forensic camera checks, and UK IP proof sheets.'
                : 'End-to-end archival photo restoration, K-means Bezier plate separation, BS EN 15102 repeat staging, EXIF/Campaign readiness audit, and UKIPO DF2A dossier export.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Simple / Pro Audience Mode Switch */}
            <div
              data-tour="interiors-audience-toggle"
              role="group"
              aria-label="Explanation depth mode"
              className="inline-flex items-center bg-[#F7F6F2] border border-[#D8DCE0] rounded p-0.5"
            >
              <button
                type="button"
                onClick={() => setAudienceMode('teen')}
                aria-pressed={audienceMode === 'teen'}
                className={`min-h-[36px] px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
                  audienceMode === 'teen'
                    ? 'bg-[#18181B] text-white'
                    : 'text-[#5A6570] hover:text-[#18181B]'
                }`}
              >
                Plain English
              </button>
              <button
                type="button"
                onClick={() => setAudienceMode('pro')}
                aria-pressed={audienceMode === 'pro'}
                className={`min-h-[36px] px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
                  audienceMode === 'pro'
                    ? 'bg-[#18181B] text-white'
                    : 'text-[#5A6570] hover:text-[#18181B]'
                }`}
              >
                Pro Agency
              </button>
            </div>

            {/* Full Driver.js Wizard 1: Interiors & Wallpaper Creation Wizard */}
            <StudioTooltip
              label="Launch Interiors & Wallpaper Guided Wizard"
              hint="Interactive step-by-step walkthrough with expandable real-world use cases & Skip control."
              side="bottom"
            >
              <button
                type="button"
                data-testid="launch-interiors-wizard-btn"
                onClick={() => {
                  setSubTab('interiors');
                  void startInteriorsWallpaperWizard(audienceMode, {
                    onSelectSubTab: setSubTab,
                  });
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] text-xs font-semibold text-white"
              >
                <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Interiors Wizard</span>
              </button>
            </StudioTooltip>

            {/* Full Driver.js Wizard 2: IP Protection Sequence Walkthrough */}
            <StudioTooltip
              label="Launch IP Protection Filing Sequence Walkthrough"
              hint="Teaches the exact step-by-step order to protect your drawing & wallpaper with expandable use cases and Skip."
              side="bottom"
            >
              <button
                type="button"
                data-testid="launch-ip-walkthrough-btn"
                onClick={() => {
                  void startIpProtectionSequenceTour(audienceMode, {
                    onSelectSubTab: setSubTab,
                  });
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1C381D] hover:bg-[#152B16] text-xs font-semibold text-white"
              >
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>IP Sequence Tour</span>
              </button>
            </StudioTooltip>
          </div>
        </div>

        {/* Status Toast */}
        {statusToast && (
          <div
            role="status"
            className="bg-[#18181B] text-white text-xs px-4 py-2.5 rounded-lg flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" aria-hidden="true" />
            <span>{statusToast}</span>
          </div>
        )}

        {/* 4-Tab Workspace Rail (Hick's Law <= 4 choices, >= 44px mobile touch targets) */}
        <nav
          aria-label="Interiors and Artwork Studio sections"
          data-tour="interiors-subtabs"
          className="grid grid-cols-2 sm:grid-cols-4 gap-2"
        >
          {(
            [
              {
                id: 'interiors',
                label: 'Interiors & Wallpaper',
                sub: '5 rooms · Repeat & Frames',
                Icon: Home,
              },
              {
                id: 'artwork',
                label: 'Before / After & Vectors',
                sub: 'Original · Restored · Plates',
                Icon: SplitSquareHorizontal,
              },
              {
                id: 'forensics',
                label: 'EXIF & Campaign Info',
                sub: 'iPhone · Vogue · Super Bowl',
                Icon: BookOpenCheck,
              },
              {
                id: 'ip-pdfs',
                label: 'IP Protection PDFs',
                sub: 'DF2A · Wallpaper · TM3',
                Icon: FileCheck2,
              },
            ] as const
          ).map(({ id, label, sub, Icon }) => {
            const active = subTab === id;
            return (
              <button
                key={id}
                type="button"
                data-testid={`interiors-subtab-${id}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => setSubTab(id)}
                className={`min-h-[52px] px-3.5 py-2.5 rounded-lg border text-left transition-colors flex items-center gap-2.5 ${
                  active
                    ? 'bg-[#18181B] text-white border-[#18181B]'
                    : 'bg-white text-[#18181B] border-[#E4E6E8] hover:bg-[#FAF9F6]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-[#60A5FA]' : 'text-[#5A6570]'}`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{label}</div>
                  <div
                    className={`text-[10px] truncate ${
                      active ? 'text-[#D4D4D8]' : 'text-[#68737D]'
                    }`}
                  >
                    {sub}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Main Responsive Grid: Primary Stage (Left 8 cols) + Docked Forensic Inspector (Right 4 cols on xl) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <div className={subTab === 'forensics' ? 'xl:col-span-12' : 'xl:col-span-8 space-y-4'}>
            {/* ══ SUBTAB 1: INTERIORS, SEAMLESS WALLPAPER & FRAMED PAINTINGS ══ */}
            {subTab === 'interiors' && (
              <div className="space-y-4">
                {/* 5 Real Interior Rooms Selector (Sharon's exact WhatsApp brief) */}
                <div
                  data-tour="interiors-room-picker"
                  className="bg-white border border-[#E4E6E8] rounded-lg p-3.5 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-xs font-semibold text-[#18181B] uppercase tracking-wider font-mono">
                      1. Choose Interior Scene (5 Real UK Environments)
                    </h2>
                    <span className="text-[11px] text-[#5A6570]">
                      Active: <strong className="text-[#18181B]">{activeRoom.name}</strong>
                    </span>
                  </div>

                  <div className="flex overflow-x-auto gap-2 pb-1 sm:grid sm:grid-cols-5 sm:overflow-visible sm:pb-0">
                    {INTERIOR_ROOMS.map((room) => {
                      const active = room.id === roomId;
                      return (
                        <StudioTooltip
                          key={room.id}
                          label={room.name}
                          hint={audienceMode === 'teen' ? room.teenTip : room.proSpec}
                          side="top"
                        >
                          <button
                            type="button"
                            data-testid={`room-btn-${room.id}`}
                            aria-pressed={active}
                            onClick={() => handleSelectRoom(room.id)}
                            className={`w-[136px] shrink-0 sm:w-auto rounded-md overflow-hidden border text-left transition-colors flex flex-col ${
                              active
                                ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/25 bg-[#EFF6FF]'
                                : 'border-[#E4E6E8] bg-white hover:border-[#A1A1AA]'
                            }`}
                          >
                            <div className="w-full aspect-[16/10] bg-[#E4E6E8] overflow-hidden">
                              <img
                                src={room.imageUrl}
                                alt={room.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="p-2">
                              <div className="text-[11px] font-semibold text-[#18181B] truncate">
                                {room.shortLabel}
                              </div>
                              <div className="text-[9px] font-mono text-[#5A6570] truncate">
                                {room.audienceTag}
                              </div>
                              <div className="mt-1">
                                <ImageProvenanceBadge kind="unverified-source" compact />
                              </div>
                            </div>
                          </button>
                        </StudioTooltip>
                      );
                    })}
                  </div>
                </div>

                {/* Live Interior Staging Viewport */}
                <div className="bg-white border border-[#E4E6E8] rounded-lg overflow-hidden">
                  {/* Display Mode + Artwork Source Toolbar */}
                  <div
                    data-tour="interiors-modality-bar"
                    className="px-3.5 py-2.5 bg-[#FAF9F6] border-b border-[#E4E6E8] flex flex-wrap items-center justify-between gap-2"
                  >
                    <div
                      role="group"
                      aria-label="Staging modality"
                      className="inline-flex items-center gap-1.5"
                    >
                      <button
                        type="button"
                        data-testid="modality-wallpaper-btn"
                        aria-pressed={displayMode === 'wallpaper'}
                        onClick={() => setDisplayMode('wallpaper')}
                        className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold border ${
                          displayMode === 'wallpaper'
                            ? 'bg-[#18181B] text-white border-[#18181B]'
                            : 'bg-white text-[#5A6570] border-[#D8DCE0] hover:text-[#18181B]'
                        }`}
                      >
                        <Grid2x2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Seamless Wallpaper</span>
                      </button>
                      <button
                        type="button"
                        data-testid="modality-painting-btn"
                        aria-pressed={displayMode === 'painting'}
                        onClick={() => setDisplayMode('painting')}
                        className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold border ${
                          displayMode === 'painting'
                            ? 'bg-[#18181B] text-white border-[#18181B]'
                            : 'bg-white text-[#5A6570] border-[#D8DCE0] hover:text-[#18181B]'
                        }`}
                      >
                        <Frame className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Framed Fine-Art Painting</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px]">
                      <span className="text-[#5A6570] font-medium">Art finish:</span>
                      <button
                        type="button"
                        onClick={() => setStagingSource('restored')}
                        className={`px-2.5 py-1.5 rounded border font-semibold ${
                          stagingSource === 'restored'
                            ? 'bg-[#1C381D] text-white border-[#1C381D]'
                            : 'bg-white text-[#5A6570] border-[#D8DCE0]'
                        }`}
                      >
                        Authentic Marker
                      </button>
                      <button
                        type="button"
                        onClick={() => setStagingSource('vector')}
                        className={`px-2.5 py-1.5 rounded border font-semibold ${
                          stagingSource === 'vector'
                            ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                            : 'bg-white text-[#5A6570] border-[#D8DCE0]'
                        }`}
                      >
                        Flat Vector
                      </button>
                    </div>
                  </div>

                  {/* Interactive Real-Interior Composite Frame */}
                  <div
                    data-testid="interior-room-stage"
                    className="relative w-full aspect-[16/9] bg-[#18181B] overflow-hidden"
                  >
                    <img
                      src={activeRoom.imageUrl}
                      alt={activeRoom.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-3 right-3 z-20">
                      <ImageProvenanceBadge kind="unverified-source" />
                    </div>

                    {/* WALLPAPER OVERLAY — multiplied softly onto real room wall lighting */}
                    {displayMode === 'wallpaper' && seamlessTileUrl && (
                      <div
                        data-testid="wallpaper-wall-overlay"
                        className="absolute overflow-hidden transition-all duration-200"
                        style={{
                          left: `${activeRoom.wallPlane.leftPct}%`,
                          top: `${activeRoom.wallPlane.topPct}%`,
                          width: `${activeRoom.wallPlane.widthPct}%`,
                          height: `${activeRoom.wallPlane.heightPct}%`,
                          backgroundImage: `url("${seamlessTileUrl}")`,
                          backgroundRepeat: 'repeat',
                          backgroundSize: `${tileBgWidthPct}% auto`,
                          mixBlendMode: 'multiply',
                          opacity: 0.94,
                        }}
                      >
                        {showSeamGrid && (
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 pointer-events-none"
                            style={{
                              backgroundSize: `${tileBgWidthPct}% ${tileBgWidthPct}%`,
                              backgroundImage:
                                'linear-gradient(to right, rgba(29,78,216,0.55) 1px, transparent 1px), linear-gradient(to bottom, rgba(29,78,216,0.55) 1px, transparent 1px)',
                            }}
                          />
                        )}
                      </div>
                    )}

                    {/* FRAMED FINE-ART PAINTING OVERLAY */}
                    {displayMode === 'painting' && (
                      <div
                        data-testid="framed-painting-overlay"
                        className="absolute flex items-center justify-center pointer-events-none"
                        style={{
                          left: `${activeRoom.paintingPlacement.leftPct}%`,
                          top: `${activeRoom.paintingPlacement.topPct}%`,
                          width: `${activeRoom.paintingPlacement.widthPct}%`,
                          height: `${activeRoom.paintingPlacement.heightPct}%`,
                        }}
                      >
                        <div
                          className="transition-all duration-200 flex items-center justify-center"
                          style={{
                            height: `${Math.min(100, Math.round(activeSize.scaleFactor * 92))}%`,
                            aspectRatio: '3 / 4',
                            backgroundColor: activeFrame.innerMatBg,
                            border: `${activeFrame.frameThicknessPx}px solid ${activeFrame.borderColor}`,
                            padding: `${activeFrame.matPaddingPx}px`,
                            boxShadow: activeFrame.shadowCss,
                          }}
                        >
                          <img
                            src={activeStagingImageUrl}
                            alt={`${artworkTitle} framed as ${activeFrame.name}`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                    )}

                    {/* Flat corner architectural spec badge */}
                    <div className="absolute bottom-3 left-3 bg-[#18181B]/90 text-white px-2.5 py-1 rounded text-[10px] font-mono">
                      {displayMode === 'wallpaper'
                        ? `${activeRoom.shortLabel} · ${repeatMode.toUpperCase()} · ${patternRepeatCm} cm repeat · ${rollCalc.rollsRecommended} UK rolls`
                        : `${activeRoom.shortLabel} · ${activeFrame.shortLabel} · ${activeSize.dimensionsCm}`}
                    </div>
                  </div>

                  {/* Contextual Educational Strip (Dual-Mode Teen / Pro) */}
                  <div className="px-4 py-3 bg-[#FAF9F6] border-t border-[#E4E6E8] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <p className="text-[#18181B] leading-relaxed">
                      <strong className="font-semibold">
                        {audienceMode === 'teen' ? 'Why this room works: ' : 'Production Spec: '}
                      </strong>
                      {audienceMode === 'teen' ? activeRoom.teenTip : activeRoom.proSpec}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSubTab('ip-pdfs')}
                      className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline"
                    >
                      <span>Download IP & Spec PDFs →</span>
                    </button>
                  </div>
                </div>

                {/* Modality-Specific Pro Controls */}
                {displayMode === 'wallpaper' ? (
                  <div
                    data-tour="wallpaper-repeat-builder"
                    className="grid grid-cols-1 md:grid-cols-2 gap-4"
                  >
                    {/* Repeat Pattern Builder Card */}
                    <div className="bg-white border border-[#E4E6E8] rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-semibold text-[#18181B] flex items-center gap-1.5">
                          <Grid2x2 className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                          Seamless Wallpaper Repeat Builder
                        </h3>
                        <button
                          type="button"
                          onClick={() => setShowSeamGrid((v) => !v)}
                          aria-pressed={showSeamGrid}
                          className={`px-2 py-1 rounded text-[10px] font-mono font-semibold border ${
                            showSeamGrid
                              ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                              : 'bg-white text-[#5A6570] border-[#D8DCE0]'
                          }`}
                        >
                          {showSeamGrid ? 'Seam Grid ON' : 'Seam Grid OFF'}
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        {REPEAT_MODES.map((rm) => {
                          const active = repeatMode === rm.id;
                          return (
                            <StudioTooltip
                              key={rm.id}
                              label={rm.label}
                              hint={audienceMode === 'teen' ? rm.teenSummary : rm.proSummary}
                              side="top"
                            >
                              <button
                                type="button"
                                data-testid={`repeat-mode-${rm.id}`}
                                aria-pressed={active}
                                onClick={() => setRepeatMode(rm.id)}
                                className={`min-h-[40px] px-2.5 py-2 rounded border text-left text-xs font-semibold transition-colors ${
                                  active
                                    ? 'bg-[#18181B] text-white border-[#18181B]'
                                    : 'bg-white text-[#18181B] border-[#D8DCE0] hover:bg-[#F7F6F2]'
                                }`}
                              >
                                {rm.shortLabel}
                              </button>
                            </StudioTooltip>
                          );
                        })}
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center justify-between text-xs">
                          <label htmlFor="repeat-scale-range" className="font-medium text-[#18181B]">
                            Physical Pattern Repeat Height
                          </label>
                          <span className="font-mono font-bold tabular-nums text-[#1D4ED8]">
                            {patternRepeatCm} cm ({patternRepeatCm * 10} mm)
                          </span>
                        </div>
                        <input
                          id="repeat-scale-range"
                          type="range"
                          min={18}
                          max={68}
                          step={2}
                          value={patternRepeatCm}
                          onChange={(e) => setPatternRepeatCm(Number(e.target.value))}
                          className="w-full accent-[#1D4ED8]"
                        />
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={handleDownloadSeamlessTilePng}
                          className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded bg-[#1C381D] hover:bg-[#152B16] text-xs font-semibold text-white"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Export Seamless Tile PNG</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadWallpaperSpecPdf}
                          disabled={isGeneratingPdf !== null}
                          className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded border border-[#18181B] bg-white hover:bg-[#F7F6F2] text-xs font-semibold text-[#18181B]"
                        >
                          {isGeneratingPdf === 'wallpaper' ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>Spec PDF</span>
                        </button>
                      </div>
                    </div>

                    {/* UK Standard 53cm x 10.05m Roll Calculator Card */}
                    <div
                      data-tour="uk-roll-calculator"
                      className="bg-white border border-[#E4E6E8] rounded-lg p-4 space-y-3"
                    >
                      <h3 className="text-xs font-semibold text-[#18181B] flex items-center gap-1.5">
                        <Ruler className="w-3.5 h-3.5 text-[#1C381D]" aria-hidden="true" />
                        UK Commercial Wallpaper Roll Calculator
                      </h3>

                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <label htmlFor="wall-width-input" className="block text-[10px] font-mono uppercase text-[#68737D] mb-1">
                            Wall Width (m)
                          </label>
                          <input
                            id="wall-width-input"
                            type="number"
                            min={1}
                            max={30}
                            step={0.1}
                            value={wallWidthM}
                            onChange={(e) => setWallWidthM(Number(e.target.value) || 1)}
                            className="w-full min-h-[38px] px-2.5 rounded border border-[#D8DCE0] font-mono text-xs text-[#18181B]"
                          />
                        </div>
                        <div>
                          <label htmlFor="wall-height-input" className="block text-[10px] font-mono uppercase text-[#68737D] mb-1">
                            Wall Height (m)
                          </label>
                          <input
                            id="wall-height-input"
                            type="number"
                            min={1.5}
                            max={8}
                            step={0.1}
                            value={wallHeightM}
                            onChange={(e) => setWallHeightM(Number(e.target.value) || 2.4)}
                            className="w-full min-h-[38px] px-2.5 rounded border border-[#D8DCE0] font-mono text-xs text-[#18181B]"
                          />
                        </div>
                        <div>
                          <label htmlFor="roll-width-select" className="block text-[10px] font-mono uppercase text-[#68737D] mb-1">
                            Roll Width
                          </label>
                          <select
                            id="roll-width-select"
                            value={rollWidthCm}
                            onChange={(e) => setRollWidthCm(Number(e.target.value))}
                            className="w-full min-h-[38px] px-2 rounded border border-[#D8DCE0] font-mono text-xs text-[#18181B] bg-white"
                          >
                            <option value={53}>53 cm (UK/EU)</option>
                            <option value={52}>52 cm (Heritage)</option>
                            <option value={70}>70 cm (Contract)</option>
                          </select>
                        </div>
                      </div>

                      <div
                        data-testid="roll-calculator-summary"
                        className="grid grid-cols-3 gap-2 bg-[#F7F6F2] border border-[#E4E6E8] rounded p-2.5"
                      >
                        <div>
                          <div className="text-[9px] font-mono uppercase text-[#68737D]">Order Qty</div>
                          <div className="text-base font-mono font-bold tabular-nums text-[#1C381D]">
                            {rollCalc.rollsRecommended} rolls
                          </div>
                        </div>
                        <div>
                          <div className="text-[9px] font-mono uppercase text-[#68737D]">Wall Drops</div>
                          <div className="text-sm font-mono font-semibold tabular-nums text-[#18181B]">
                            {rollCalc.dropsRequired} drops
                          </div>
                          <div className="text-[10px] text-[#68737D]">
                            {rollCalc.dropsPerRoll}/roll
                          </div>
                        </div>
                        <div>
                          <div className="text-[9px] font-mono uppercase text-[#68737D]">Area / Match</div>
                          <div className="text-sm font-mono font-semibold tabular-nums text-[#18181B]">
                            {rollCalc.wallAreaSqM} m²
                          </div>
                          <div className="text-[10px] text-[#68737D]">
                            +{rollCalc.matchWasteCmPerDrop}cm match
                          </div>
                        </div>
                      </div>

                      <p className="text-[11px] text-[#5A6570] leading-relaxed">
                        {rollCalc.complianceNote}
                      </p>
                    </div>
                  </div>
                ) : (
                  /* Framed Fine-Art Painting Controls */
                  <div
                    data-tour="painting-frame-builder"
                    className="bg-white border border-[#E4E6E8] rounded-lg p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[#18181B] flex items-center gap-1.5">
                        <Frame className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                        Framed Fine-Art Painting Studio (Adult & Gallery Interiors)
                      </h3>
                      <span className="text-[11px] font-mono text-[#5A6570]">
                        {activeSize.printSpec}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {PAINTING_FRAMES.map((fr) => {
                        const active = frameId === fr.id;
                        return (
                          <StudioTooltip
                            key={fr.id}
                            label={fr.name}
                            hint={audienceMode === 'teen' ? fr.teenTip : fr.proSpec}
                            side="top"
                          >
                            <button
                              type="button"
                              data-testid={`frame-btn-${fr.id}`}
                              aria-pressed={active}
                              onClick={() => setFrameId(fr.id)}
                              className={`min-h-[44px] px-3 py-2 rounded border text-left transition-colors flex items-center gap-2 ${
                                active
                                  ? 'bg-[#18181B] text-white border-[#18181B]'
                                  : 'bg-white text-[#18181B] border-[#D8DCE0] hover:bg-[#F7F6F2]'
                              }`}
                            >
                              <span
                                aria-hidden="true"
                                className="w-4 h-4 rounded-sm border border-black/20 shrink-0"
                                style={{ backgroundColor: fr.borderColor }}
                              />
                              <span className="text-xs font-semibold truncate">
                                {fr.shortLabel}
                              </span>
                            </button>
                          </StudioTooltip>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] text-[#5A6570] font-medium">Canvas size:</span>
                        {PAINTING_SIZES.map((sz) => (
                          <button
                            key={sz.id}
                            type="button"
                            onClick={() => setSizeId(sz.id)}
                            aria-pressed={sizeId === sz.id}
                            className={`min-h-[34px] px-2.5 py-1 rounded border text-[11px] font-mono font-semibold ${
                              sizeId === sz.id
                                ? 'bg-[#1C381D] text-white border-[#1C381D]'
                                : 'bg-white text-[#5A6570] border-[#D8DCE0]'
                            }`}
                          >
                            {sz.label} ({sz.dimensionsCm})
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ══ SUBTAB 2: BEFORE / AFTER & LAYERED VECTOR PLATES ══ */}
            {subTab === 'artwork' && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 rounded-md border border-[#E4E6E8] bg-white px-3 py-2">
                  <span className="text-[10px] font-mono uppercase tracking-wide text-[#5A6570]">Artwork lineage</span>
                  <ImageProvenanceBadge kind={sourceProvenance} />
                  <span className="text-[#68737D]" aria-hidden="true">→</span>
                  <ImageProvenanceBadge kind={restorationProvenance} />
                  <span className="text-[10px] text-[#68737D]">Vector plates are local derivatives, not camera photographs.</span>
                  <span className="w-full text-[9px] font-mono text-[#68737D]">
                    Parent: {sourceProvenance === 'source-export' ? 'preloaded-photos-export' : 'uploaded-source'}
                    {originalSha256 ? ' · source SHA-256 ' + originalSha256.slice(0, 12) + '…' : ''}
                    {restoredSha256 ? ' · output SHA-256 ' + restoredSha256.slice(0, 12) + '…' : ''}
                  </span>
                </div>
                <ArtworkBeforeAfterComparator
                artworkTitle={artworkTitle}
                originalImageUrl={originalImageUrl}
                restoredImageUrl={restoredImageUrl}
                vectorSvg={vectorSvg}
                plates={plates}
                visualState={visualState}
                splitCompareTarget={splitCompareTarget}
                plateCount={plateCount}
                isVectorizing={isVectorizing}
                isAiRestoring={isAiRestoring}
                aiError={aiError}
                audienceMode={audienceMode}
                onChangeVisualState={setVisualState}
                onChangeSplitCompareTarget={setSplitCompareTarget}
                onChangePlateCount={(nextCount) => {
                  setPlateCount(nextCount);
                  void runLocalVectorTrace(restoredImageUrl, nextCount, artworkTitle);
                }}
                onTogglePlateVisibility={(plateId) => {
                  setPlates((prev) =>
                    prev.map((p) => (p.id === plateId ? { ...p, visible: !p.visible } : p))
                  );
                }}
                onUploadArtwork={handleUploadArtwork}
                onTriggerAiRestore={handleTriggerAiRestore}
                onRevectorizeLocal={() =>
                  void runLocalVectorTrace(restoredImageUrl, plateCount, artworkTitle)
                }
                onDownloadVectorSvg={handleDownloadVectorSvg}
                />
              </div>
            )}

            {/* ══ SUBTAB 3: FULL-WIDTH FORENSIC EXIF & CAMPAIGN MATRIX ══ */}
            {subTab === 'forensics' && (
              <ForensicExifInspectorPanel
                report={forensics}
                loading={forensicsLoading}
                audienceMode={audienceMode}
                stripExifOnExport={stripExifOnExport}
                onToggleStripExif={() => setStripExifOnExport((v) => !v)}
              />
            )}

            {/* ══ SUBTAB 4: COMPLETE IP PROTECTION & SPEC PDF HUB ══ */}
            {subTab === 'ip-pdfs' && (
              <div data-tour="ip-pdf-hub" className="space-y-4">
                <div className="bg-white border border-[#E4E6E8] rounded-lg p-4 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-base font-bold text-[#18181B]">
                        Complete IP Protection & Commercial Spec PDF Suite
                      </h2>
                      <p className="text-xs text-[#5A6570] mt-0.5">
                        {audienceMode === 'teen'
                          ? 'Follow steps 1 → 3 below to lock proof that you drew this first, give wallpaper factories exact print rules, and protect your brand name.'
                          : 'Generates UKIPO Form DF2A Registered Design + CDPA 1988 SHA-256 Provenance Audits, BS EN 15102 Wallpaper Spec Sheets, and UKIPO TM3 Trademark 9-Sheet Packs.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        void startIpProtectionSequenceTour(audienceMode, {
                          onSelectSubTab: setSubTab,
                        });
                      }}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1C381D] hover:bg-[#152B16] text-xs font-semibold text-white shrink-0"
                    >
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Start Step-by-Step IP Tour</span>
                    </button>
                  </div>

                  {/* Rights Holder & Artwork Title inputs stamped onto every generated PDF */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#F7F6F2] border border-[#E4E6E8] rounded p-3">
                    <div>
                      <label htmlFor="ip-artwork-title" className="block text-[10px] font-mono uppercase text-[#68737D] mb-1">
                        Registered Artwork / Pattern Title
                      </label>
                      <input
                        id="ip-artwork-title"
                        type="text"
                        value={artworkTitle}
                        onChange={(e) => setArtworkTitle(e.target.value)}
                        className="w-full min-h-[38px] px-2.5 rounded border border-[#D8DCE0] bg-white text-xs text-[#18181B]"
                      />
                    </div>
                    <div>
                      <label htmlFor="ip-creator-name" className="block text-[10px] font-mono uppercase text-[#68737D] mb-1">
                        Author / Rights Holder Name (UKIPO Applicant)
                      </label>
                      <input
                        id="ip-creator-name"
                        type="text"
                        value={creatorName}
                        onChange={(e) => setCreatorName(e.target.value)}
                        className="w-full min-h-[38px] px-2.5 rounded border border-[#D8DCE0] bg-white text-xs text-[#18181B]"
                      />
                    </div>
                  </div>

                  {/* The 3 Core IP & Production PDF Pack Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* PDF 1: UKIPO Registered Design (DF2A) + Copyright Provenance Audit */}
                    <div
                      data-tour="ip-card-df2a"
                      className="border border-[#18181B] rounded-lg p-4 bg-white flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <span className="inline-block text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#18181B] text-white">
                          Step 1 · Design & Copyright
                        </span>
                        <h3 className="text-sm font-bold text-[#18181B]">
                          UKIPO DF2A & Copyright Provenance Audit PDF
                        </h3>
                        <p className="text-xs text-[#5A6570] leading-relaxed">
                          3-sheet A4 dossier embedding your unaltered Before photo, Restored Master,
                          SHA-256 fingerprint, iOS EXIF audit, Locarno Class 05-06 checklist, and
                          10-channel Campaign Matrix.
                        </p>
                      </div>
                      <button
                        type="button"
                        data-testid="download-df2a-pdf-btn"
                        disabled={!forensics || isGeneratingPdf !== null}
                        onClick={handleDownloadIpAuditPdf}
                        className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded bg-[#18181B] hover:bg-[#27272A] disabled:opacity-50 text-xs font-semibold text-white"
                      >
                        {isGeneratingPdf === 'ip' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>Download DF2A & Audit PDF</span>
                      </button>
                    </div>

                    {/* PDF 2: Commercial Wallpaper Repeat Tile Technical Spec Sheet */}
                    <div
                      data-tour="ip-card-wallpaper-spec"
                      className="border border-[#D8DCE0] rounded-lg p-4 bg-white flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <span className="inline-block text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]">
                          Step 2 · Mill & Nursery Spec
                        </span>
                        <h3 className="text-sm font-bold text-[#18181B]">
                          Wallpaper Repeat & BS EN 15102 Tech Spec PDF
                        </h3>
                        <p className="text-xs text-[#5A6570] leading-relaxed">
                          2-sheet factory-ready print sheet containing your {repeatMode} repeat
                          tile proof, {rollCalc.rollsRecommended}-roll UK calculator math, Pantone
                          PMS Coated & CMYK colorways, and Euroclass B-s1,d0 fire safety notes.
                        </p>
                      </div>
                      <button
                        type="button"
                        data-testid="download-wallpaper-spec-pdf-btn"
                        disabled={isGeneratingPdf !== null}
                        onClick={handleDownloadWallpaperSpecPdf}
                        className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-50 text-xs font-semibold text-white"
                      >
                        {isGeneratingPdf === 'wallpaper' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>Download Wallpaper Spec PDF</span>
                      </button>
                    </div>

                    {/* PDF 3: Existing UKIPO TM3 Trademark 9-Sheet Pack */}
                    <div
                      data-tour="ip-card-tm3"
                      className="border border-[#D8DCE0] rounded-lg p-4 bg-white flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <span className="inline-block text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#E8F5EC] text-[#1C381D] border border-[#B7E1C4]">
                          Step 3 · Brand Trademark
                        </span>
                        <h3 className="text-sm font-bold text-[#18181B]">
                          UKIPO TM3 Trademark 9-Sheet Pack
                        </h3>
                        <p className="text-xs text-[#5A6570] leading-relaxed">
                          Protect your brand name, studio logo, and wallpaper collection label in
                          Classes 27 (Wallpapers), 16 (Art Prints), and 42 (Design) using Strata’s
                          9-sheet pure-vector TM3 builder.
                        </p>
                      </div>
                      <button
                        type="button"
                        data-testid="open-tm3-pack-btn"
                        onClick={onOpenTm3Pack}
                        className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded bg-[#1C381D] hover:bg-[#152B16] text-xs font-semibold text-white"
                      >
                        <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Open UKIPO TM3 Hub</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Docked Adobe-Style Forensic EXIF & Campaign Inspector (Desktop xl visible alongside Interiors/Artwork/IP!) */}
          {subTab !== 'forensics' && (
            <div className="xl:col-span-4">
              <ForensicExifInspectorPanel
                report={forensics}
                loading={forensicsLoading}
                audienceMode={audienceMode}
                stripExifOnExport={stripExifOnExport}
                onToggleStripExif={() => setStripExifOnExport((v) => !v)}
              />
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
