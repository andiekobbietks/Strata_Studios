import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  Layers,
  Loader2,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  SplitSquareHorizontal,
  Upload,
} from 'lucide-react';
import {
  applyArtworkPlateVisibility,
  type ArtworkVectorPlate,
} from '../utils/wallpaperInteriorEngine';
import { PaletteSwatchTooltip } from './PaletteSwatchTooltip';
import { StudioTooltip } from './StudioTooltip';

export type ArtworkVisualState = 'original' | 'split' | 'restored' | 'vector';

interface ArtworkBeforeAfterComparatorProps {
  artworkTitle: string;
  originalImageUrl: string;
  restoredImageUrl: string;
  vectorSvg: string | null;
  plates: ArtworkVectorPlate[];
  visualState: ArtworkVisualState;
  splitCompareTarget: 'restored' | 'vector';
  plateCount: number;
  isVectorizing: boolean;
  isAiRestoring: boolean;
  aiError: string | null;
  audienceMode: 'teen' | 'pro';
  onChangeVisualState: (state: ArtworkVisualState) => void;
  onChangeSplitCompareTarget: (target: 'restored' | 'vector') => void;
  onChangePlateCount: (count: number) => void;
  onTogglePlateVisibility: (plateId: string) => void;
  onUploadArtwork: (file: File) => void;
  onTriggerAiRestore: () => void;
  onRevectorizeLocal: () => void;
  onDownloadVectorSvg: () => void;
}

export function ArtworkBeforeAfterComparator({
  artworkTitle,
  originalImageUrl,
  restoredImageUrl,
  vectorSvg,
  plates,
  visualState,
  splitCompareTarget,
  plateCount,
  isVectorizing,
  isAiRestoring,
  aiError,
  audienceMode,
  onChangeVisualState,
  onChangeSplitCompareTarget,
  onChangePlateCount,
  onTogglePlateVisibility,
  onUploadArtwork,
  onTriggerAiRestore,
  onRevectorizeLocal,
  onDownloadVectorSvg,
}: ArtworkBeforeAfterComparatorProps) {
  const [splitPct, setSplitPct] = useState<number>(50);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const liveVectorSvg = useMemo(() => {
    if (!vectorSvg) return null;
    return applyArtworkPlateVisibility(vectorSvg, plates);
  }, [vectorSvg, plates]);

  const vectorDataUrl = useMemo(() => {
    if (!liveVectorSvg) return null;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(liveVectorSvg)}`;
  }, [liveVectorSvg]);

  const updateSplitFromClientX = useCallback((clientX: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(Math.max(4, Math.min(96, Math.round(pct))));
  }, []);

  const afterSrc =
    splitCompareTarget === 'vector' && vectorDataUrl ? vectorDataUrl : restoredImageUrl;
  const afterLabel =
    splitCompareTarget === 'vector'
      ? 'AFTER: Layered Flat Vector'
      : 'AFTER: Restored Authentic Master';

  return (
    <div className="space-y-4">
      {/* 3-Mode + Split Toggle Bar (Hick's Law <= 4 primary pills, zero gradients) */}
      <div
        data-tour="artwork-mode-bar"
        className="bg-white border border-[#E4E6E8] rounded-lg p-3 flex flex-wrap items-center justify-between gap-2.5"
      >
        <div
          role="tablist"
          aria-label="Artwork visual modes"
          className="flex flex-wrap items-center gap-1.5"
        >
          {(
            [
              {
                id: 'split',
                label: 'Before / After Split',
                hint: 'Drag slider to compare raw phone photo against restored master or flat vector',
              },
              {
                id: 'original',
                label: '1. Original Photo',
                hint: 'Unaltered raw phone photo preserved as legal provenance evidence',
              },
              {
                id: 'restored',
                label: '2. Restored Authentic',
                hint: 'De-skewed, play icon removed, true hand-drawn marker pigment fidelity',
              },
              {
                id: 'vector',
                label: '3. Layered Vector',
                hint: 'Crisp flat geometric SVG separated into toggleable Pantone/CMYK plates',
              },
            ] as const
          ).map((mode) => {
            const active = visualState === mode.id;
            return (
              <StudioTooltip key={mode.id} label={mode.label} hint={mode.hint} side="bottom">
                <button
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`artwork-mode-${mode.id}`}
                  onClick={() => onChangeVisualState(mode.id)}
                  className={`min-h-[40px] px-3 py-1.5 rounded text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-[#18181B] text-white border-[#18181B]'
                      : 'bg-white text-[#5A6570] border-[#D8DCE0] hover:text-[#18181B] hover:bg-[#F7F6F2]'
                  }`}
                >
                  {mode.label}
                </button>
              </StudioTooltip>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,application/pdf"
            aria-label="Upload hand drawing photo or PDF"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUploadArtwork(file);
              e.target.value = '';
            }}
          />
          <StudioTooltip
            label="Upload Your Own Hand Drawing"
            hint="Supports phone JPG/PNG/WebP photos or iOS PDFs. Runs instant offline EXIF audit & layered vectorization."
            side="bottom"
          >
            <button
              type="button"
              data-tour="artwork-upload-btn"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#D8DCE0] bg-white hover:bg-[#F7F6F2] text-xs font-semibold text-[#18181B]"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Upload Photo / PDF</span>
            </button>
          </StudioTooltip>

          <StudioTooltip
            label="Optional Studio AI Photo Cleanup"
            hint="Uses server-side Gemini Nano Banana 3 to remove perspective tilt, shadows & video play icons while keeping hand-drawn texture."
            side="bottom"
          >
            <button
              type="button"
              data-tour="artwork-ai-restore-btn"
              disabled={isAiRestoring}
              onClick={onTriggerAiRestore}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-xs font-semibold text-white"
            >
              {isAiRestoring ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{isAiRestoring ? 'Restoring...' : 'Studio AI Cleanup'}</span>
            </button>
          </StudioTooltip>
        </div>
      </div>

      {aiError && (
        <div
          role="alert"
          className="bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E] rounded-lg px-3.5 py-2.5 text-xs"
        >
          <strong>Studio AI Cleanup note:</strong> {aiError}
        </div>
      )}

      {/* Main Artwork Viewport Stage */}
      <div className="bg-white border border-[#E4E6E8] rounded-lg overflow-hidden">
        {/* Sub-bar when in split comparison mode */}
        {visualState === 'split' && (
          <div className="px-4 py-2 bg-[#F7F6F2] border-b border-[#E4E6E8] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-[#18181B] font-medium">
              <SplitSquareHorizontal className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
              <span>Drag handle to inspect Before vs. After fidelity ({splitPct}%)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-[#5A6570]">Right side:</span>
              <button
                type="button"
                onClick={() => onChangeSplitCompareTarget('restored')}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold border ${
                  splitCompareTarget === 'restored'
                    ? 'bg-[#18181B] text-white border-[#18181B]'
                    : 'bg-white text-[#5A6570] border-[#D8DCE0]'
                }`}
              >
                Restored Master
              </button>
              <button
                type="button"
                onClick={() => onChangeSplitCompareTarget('vector')}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold border ${
                  splitCompareTarget === 'vector'
                    ? 'bg-[#18181B] text-white border-[#18181B]'
                    : 'bg-white text-[#5A6570] border-[#D8DCE0]'
                }`}
              >
                Layered Vector
              </button>
            </div>
          </div>
        )}

        <div className="p-4 bg-[#F7F6F2] flex items-center justify-center">
          <div
            ref={stageRef}
            data-testid="artwork-comparator-stage"
            onPointerDown={(e) => {
              if (visualState !== 'split') return;
              draggingRef.current = true;
              updateSplitFromClientX(e.clientX);
            }}
            onPointerMove={(e) => {
              if (!draggingRef.current || visualState !== 'split') return;
              updateSplitFromClientX(e.clientX);
            }}
            onPointerUp={() => {
              draggingRef.current = false;
            }}
            onPointerLeave={() => {
              draggingRef.current = false;
            }}
            className="relative w-full max-w-[520px] aspect-[3/4] bg-[#FAF7F0] border border-[#D8DCE0] rounded overflow-hidden select-none touch-none"
          >
            {visualState === 'original' && (
              <>
                <img
                  src={originalImageUrl}
                  alt={`${artworkTitle} — Original unaltered raw photo`}
                  className="w-full h-full object-contain bg-[#18181B]"
                />
                <span className="absolute top-3 left-3 bg-[#18181B] text-white text-[10px] font-mono uppercase px-2 py-1 rounded">
                  BEFORE: Unaltered Raw Photo (Provenance Original)
                </span>
              </>
            )}

            {visualState === 'restored' && (
              <>
                <img
                  src={restoredImageUrl}
                  alt={`${artworkTitle} — Restored authentic hand-drawn master`}
                  className="w-full h-full object-contain bg-[#FAF7F0]"
                />
                <span className="absolute top-3 left-3 bg-[#1C381D] text-white text-[10px] font-mono uppercase px-2 py-1 rounded">
                  RESTORED: Authentic Hand-Drawn Master
                </span>
              </>
            )}

            {visualState === 'vector' && (
              <div className="w-full h-full flex items-center justify-center bg-[#FAF7F0] p-2">
                {isVectorizing ? (
                  <div className="flex flex-col items-center gap-2 text-xs text-[#5A6570]">
                    <Loader2 className="w-6 h-6 animate-spin text-[#1C381D]" aria-hidden="true" />
                    <span>Tracing multi-plate Bezier vector layers...</span>
                  </div>
                ) : vectorDataUrl ? (
                  <img
                    src={vectorDataUrl}
                    alt={`${artworkTitle} — Layered flat geometric vector edition`}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="text-xs text-[#5A6570]">Preparing layered vector plates...</div>
                )}
                <span className="absolute top-3 left-3 bg-[#1D4ED8] text-white text-[10px] font-mono uppercase px-2 py-1 rounded">
                  VECTOR EDITION: {plates.filter((p) => p.visible).length}/{plates.length} Plates Active
                </span>
              </div>
            )}

            {visualState === 'split' && (
              <>
                {/* Right (After) full layer */}
                <img
                  src={afterSrc}
                  alt={afterLabel}
                  className="absolute inset-0 w-full h-full object-cover bg-[#FAF7F0]"
                />
                {/* Left (Before) clipped layer */}
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
                >
                  <img
                    src={originalImageUrl}
                    alt="BEFORE: Unaltered raw phone photo"
                    className="w-full h-full object-cover bg-[#18181B]"
                  />
                </div>

                {/* Vertical flat divider handle */}
                <div
                  aria-hidden="true"
                  className="absolute top-0 bottom-0 w-0.5 bg-[#18181B] pointer-events-none"
                  style={{ left: `${splitPct}%` }}
                >
                  <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#18181B] text-white border-2 border-white flex items-center justify-center shadow-md">
                    <SplitSquareHorizontal className="w-4 h-4" />
                  </div>
                </div>

                {/* Corner Provenance Chips */}
                <span className="absolute top-3 left-3 bg-[#18181B] text-white text-[10px] font-mono uppercase px-2 py-1 rounded pointer-events-none">
                  BEFORE: Raw Photo
                </span>
                <span className="absolute top-3 right-3 bg-[#1C381D] text-white text-[10px] font-mono uppercase px-2 py-1 rounded pointer-events-none">
                  {afterLabel}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Accessible keyboard range slider for Split mode */}
        {visualState === 'split' && (
          <div className="px-4 py-2.5 bg-white border-t border-[#E4E6E8] flex items-center gap-3">
            <label htmlFor="before-after-range" className="text-[11px] font-mono text-[#5A6570] shrink-0">
              Before
            </label>
            <input
              id="before-after-range"
              type="range"
              min={4}
              max={96}
              value={splitPct}
              onChange={(e) => setSplitPct(Number(e.target.value))}
              aria-label="Before and After split position percentage"
              className="flex-1 accent-[#18181B]"
            />
            <span className="text-[11px] font-mono text-[#1C381D] font-semibold shrink-0">
              After
            </span>
          </div>
        )}
      </div>

      {/* Multi-Plate Color Vectorizer Controls & Pantone/CMYK Swatch Plate List */}
      <div
        data-tour="artwork-vector-plates"
        className="bg-white border border-[#E4E6E8] rounded-lg p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-semibold text-[#18181B] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
              Layered Color Plates (Hover any swatch for Pantone PMS & CMYK)
            </h4>
            <p className="text-[11px] text-[#5A6570] mt-0.5">
              {audienceMode === 'teen'
                ? 'Every marker color in your drawing is split onto its own toggleable layer—just like professional print plates.'
                : 'Client-side K-means + Marching Squares cubic Bezier color separation with automatic Pantone PMS Coated & FOGRA39 CMYK matching.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 bg-[#F7F6F2] border border-[#E4E6E8] rounded px-2.5 py-1">
              <SlidersHorizontal className="w-3 h-3 text-[#5A6570]" aria-hidden="true" />
              <label htmlFor="plate-count-select" className="text-[11px] text-[#5A6570]">
                Plates:
              </label>
              <select
                id="plate-count-select"
                value={plateCount}
                onChange={(e) => onChangePlateCount(Number(e.target.value))}
                className="text-xs font-mono font-semibold text-[#18181B] bg-transparent focus:outline-none"
              >
                {[4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    {n} colors
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={onRevectorizeLocal}
              disabled={isVectorizing}
              className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#D8DCE0] bg-white hover:bg-[#F7F6F2] text-[11px] font-semibold text-[#18181B]"
            >
              <RefreshCw className={`w-3 h-3 ${isVectorizing ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Re-Trace</span>
            </button>
            <button
              type="button"
              onClick={onDownloadVectorSvg}
              disabled={!vectorSvg}
              className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#1C381D] hover:bg-[#152B16] disabled:opacity-50 text-[11px] font-semibold text-white"
            >
              <Download className="w-3 h-3" aria-hidden="true" />
              <span>Export Layered SVG</span>
            </button>
          </div>
        </div>

        {plates.length === 0 ? (
          <div className="text-xs text-[#5A6570] py-3">
            {isVectorizing ? 'Extracting color plates...' : 'Click Re-Trace to extract layered vector plates.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {plates.map((plate, idx) => (
              <div
                key={plate.id}
                className={`flex items-center justify-between gap-2 p-2 rounded border transition-colors ${
                  plate.visible
                    ? 'bg-white border-[#E4E6E8]'
                    : 'bg-[#F7F6F2] border-[#E4E6E8] opacity-60'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <PaletteSwatchTooltip
                    swatchId={plate.id}
                    swatchName={plate.label}
                    hex={plate.hex}
                    plateNumber={idx + 1}
                    pinOnClick
                  >
                    <button
                      type="button"
                      aria-label={`Inspect Pantone and CMYK for ${plate.label}`}
                      className="w-7 h-7 rounded border border-[#18181B]/20 shrink-0"
                      style={{ backgroundColor: plate.hex }}
                    />
                  </PaletteSwatchTooltip>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#18181B] truncate">
                      {plate.label}
                    </div>
                    <div className="text-[10px] font-mono text-[#5A6570] truncate">
                      {plate.printSpec.pantone.code} · {plate.hex}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onTogglePlateVisibility(plate.id)}
                  aria-label={`${plate.visible ? 'Hide' : 'Show'} ${plate.label}`}
                  className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded border border-[#E4E6E8] hover:bg-[#F7F6F2] text-[#18181B]"
                >
                  {plate.visible ? (
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5 text-[#8A949E]" aria-hidden="true" />
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
