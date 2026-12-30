import { useRef } from 'react';
import {
  Download,
  FileUp,
  Layers,
  Loader2,
  Scissors,
  SlidersHorizontal,
  Wand2,
} from 'lucide-react';
import type { BrandProfile } from '../data/brandProfiles';
import type { EditionPresetId } from '../data/nostalgiaCrest';
import type { RenderedPdfPage } from '../utils/pdfRenderer';
import { StudioTooltip } from './StudioTooltip';
import type { ShortcutBinding, StudioShortcutAction } from '../utils/keyboardShortcuts';

export type PdfSourceMode = 'ukipo-pack' | 'site-reference';

interface PdfSheetsPanelProps {
  brand: BrandProfile;
  pdfSourceMode: PdfSourceMode;
  pdfPages: RenderedPdfPage[];
  pdfLoading: boolean;
  pdfError: string | null;
  selectedPage: number;
  customSourceName: string | null;
  customSourceUrl: string | null;
  prompt: string;
  aspectRatio: string;
  isGenerating: 'svg' | 'raster' | 'cutout' | null;
  shortcuts?: Record<StudioShortcutAction, ShortcutBinding>;
  onOpenShortcuts?: () => void;
  onChangePdfSourceMode: (mode: PdfSourceMode) => void;
  onSelectPage: (pageNumber: number) => void;
  onLoadSheetPreset: (presetId: EditionPresetId) => void;
  onPromptChange: (value: string) => void;
  onAspectRatioChange: (value: string) => void;
  onUploadFile: (file: File) => void;
  onGenerateSvgLayers: () => void;
  onGenerateRasterLayers: () => void;
  onGenerateCutout: () => void;
  onGenerateLiveUkipoPdf?: () => void;
}

export function PdfSheetsPanel({
  brand,
  pdfSourceMode,
  pdfPages,
  pdfLoading,
  pdfError,
  selectedPage,
  customSourceName,
  customSourceUrl,
  prompt,
  aspectRatio,
  isGenerating,
  shortcuts,
  onOpenShortcuts,
  onChangePdfSourceMode,
  onSelectPage,
  onLoadSheetPreset,
  onPromptChange,
  onAspectRatioChange,
  onUploadFile,
  onGenerateSvgLayers,
  onGenerateRasterLayers,
  onGenerateCutout,
  onGenerateLiveUkipoPdf,
}: PdfSheetsPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sheets = brand.productionSheets;
  const currentMeta =
    sheets.find((s) => s.pageNumber === selectedPage) ?? sheets[0];
  const showingReference = pdfSourceMode === 'site-reference' && Boolean(brand.referencePdfUrl);

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* AI Layer Extraction & Vector Upload Controls */}
      <div className="p-4 border-b border-[#E4E6E8] space-y-3 bg-white">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-[#11181C]">
            Source &amp; Layer Engine
          </h2>
          <StudioTooltip
            label="Upload PDF, SVG, or Image"
            hint="Vector PDFs & SVGs load directly as editable layers"
          >
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              style={{ color: brand.accentHex }}
              className="inline-flex items-center gap-1.5 text-xs font-medium hover:underline whitespace-nowrap shrink-0"
            >
              <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
              Upload File
            </button>
          </StudioTooltip>
          <input
            ref={fileInputRef}
            type="file"
            accept=".svg,.png,.jpg,.jpeg,.webp,.pdf"
            className="hidden"
            aria-label="Upload SVG, image, or PDF artwork"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onUploadFile(file);
                e.target.value = '';
              }
            }}
          />
        </div>

        <div className="text-[11px] text-[#5A6570]">
          Source:{' '}
          <span className="font-medium text-[#11181C]">
            {customSourceName ||
              (showingReference
                ? `Site Capture · Page ${selectedPage}`
                : `Sheet ${currentMeta.pageNumber} · ${currentMeta.shortTitle}`)}
          </span>
        </div>

        <div>
          <label
            htmlFor="layer-generation-prompt"
            className="block text-[11px] font-medium text-[#5A6570] mb-1"
          >
            Nano Banana 3 layer instruction
          </label>
          <textarea
            id="layer-generation-prompt"
            rows={2}
            value={prompt}
            onChange={(e) => onPromptChange(e.target.value)}
            placeholder="Describe how to split the artwork into editable <g> layers..."
            className="w-full px-2.5 py-2 text-xs text-[#11181C] bg-[#F8F9FA] border border-[#D8DCE0] rounded-md resize-none focus:outline-none focus:border-[#11181C]"
          />
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="aspect-ratio-select"
            className="text-[11px] font-medium text-[#5A6570] whitespace-nowrap"
          >
            Output ratio
          </label>
          <select
            id="aspect-ratio-select"
            value={aspectRatio}
            onChange={(e) => onAspectRatioChange(e.target.value)}
            className="flex-1 h-8 px-2 text-xs font-mono text-[#11181C] bg-[#F8F9FA] border border-[#D8DCE0] rounded-md focus:outline-none focus:border-[#11181C]"
          >
            <option value="1:1">1:1 Square Feed / Post</option>
            <option value="9:16">9:16 Story / Reels / TikTok</option>
            <option value="16:9">16:9 Landscape / Video / OOH</option>
            <option value="4:5">4:5 Portrait Feed</option>
            <option value="3:4">3:4 Standard Print</option>
            <option value="4:3">4:3 Classic Presentation</option>
          </select>
        </div>
        <div className="text-[10px] text-[#5A6570] flex items-center justify-between px-0.5">
          <span>
            Preset shortcuts:{' '}
            <kbd className="px-1 py-0.5 bg-[#E4E6E8] rounded font-mono font-semibold text-[#11181C]">
              {shortcuts?.crop1_1.key ?? '1'}
            </kbd>
            -
            <kbd className="px-1 py-0.5 bg-[#E4E6E8] rounded font-mono font-semibold text-[#11181C]">
              {shortcuts?.crop4_3.key ?? '6'}
            </kbd>
          </span>
          {onOpenShortcuts ? (
            <button
              type="button"
              onClick={onOpenShortcuts}
              className="text-[#1D4ED8] hover:underline font-medium"
            >
              Customize Keys
            </button>
          ) : (
            <span>Undo <kbd className="px-1 py-0.5 bg-[#E4E6E8] rounded font-mono">Ctrl+Z</kbd></span>
          )}
        </div>

        <div className="space-y-1.5 pt-0.5">
          <StudioTooltip
            label="AI SVG Layer Decomposition"
            hint="Uses server-side Nano Banana 3 for raster-to-SVG conversion"
          >
            <button
              type="button"
              disabled={isGenerating !== null}
              onClick={onGenerateSvgLayers}
              style={{ backgroundColor: brand.accentHex }}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60 rounded-md transition-opacity whitespace-nowrap"
            >
              {isGenerating === 'svg' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {isGenerating === 'svg'
                ? 'Generating SVG Layers...'
                : 'AI Create SVG Layers'}
            </button>
          </StudioTooltip>

          <div className="grid grid-cols-2 gap-1.5">
            <StudioTooltip label="Decompose RGBA Raster Layers" hint="3–6 full-canvas transparent PNG layers">
              <button
                type="button"
                disabled={isGenerating !== null}
                onClick={onGenerateRasterLayers}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-[11px] font-medium text-[#11181C] bg-[#F2F4F6] hover:bg-[#E6E9EC] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
              >
                {isGenerating === 'raster' ? (
                  <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                ) : (
                  <Layers className="w-3 h-3" aria-hidden="true" />
                )}
                Raster Layers
              </button>
            </StudioTooltip>
            <StudioTooltip label="Transparent Alpha Cutout" hint="Removes sheet margins & headers">
              <button
                type="button"
                disabled={isGenerating !== null}
                onClick={onGenerateCutout}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-[11px] font-medium text-[#11181C] bg-[#F2F4F6] hover:bg-[#E6E9EC] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
              >
                {isGenerating === 'cutout' ? (
                  <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                ) : (
                  <Scissors className="w-3 h-3" aria-hidden="true" />
                )}
                Alpha Cutout
              </button>
            </StudioTooltip>
          </div>
        </div>
      </div>

      {/* Brand PDF Browser Header + Direct Download */}
      <div className="px-4 py-2.5 border-b border-[#E4E6E8] bg-[#FAFBFC] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#11181C] truncate">
            {brand.name} PDF
          </span>
          {!showingReference && !brand.ipoPdfUrl && onGenerateLiveUkipoPdf ? (
            <button
              type="button"
              onClick={onGenerateLiveUkipoPdf}
              style={{ color: brand.accentHex }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold hover:underline shrink-0"
            >
              <Download className="w-3 h-3" aria-hidden="true" />
              Download Live PDF
            </button>
          ) : (
            <a
              href={showingReference ? brand.referencePdfUrl : brand.ipoPdfUrl}
              download={showingReference ? `${brand.slug}-site-capture.pdf` : brand.ipoPdfFilename}
              style={{ color: brand.accentHex }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold hover:underline shrink-0"
            >
              <Download className="w-3 h-3" aria-hidden="true" />
              Download PDF
            </a>
          )}
        </div>

        {/* Optional Dual-PDF toggle when a brand has a site capture reference PDF (Sharon Kostini) */}
        {brand.referencePdfUrl && (
          <div className="grid grid-cols-2 gap-1 p-0.5 bg-[#ECEFF1] rounded-md">
            <button
              type="button"
              data-testid="pdf-source-ukipo"
              aria-pressed={!showingReference}
              onClick={() => onChangePdfSourceMode('ukipo-pack')}
              className={`px-2 py-1 text-[11px] font-medium rounded transition-colors ${
                !showingReference
                  ? 'bg-white text-[#11181C] shadow-xs'
                  : 'text-[#5A6570] hover:text-[#11181C]'
              }`}
            >
              UKIPO Pack (9 pp.)
            </button>
            <button
              type="button"
              data-testid="pdf-source-reference"
              aria-pressed={showingReference}
              onClick={() => onChangePdfSourceMode('site-reference')}
              className={`px-2 py-1 text-[11px] font-medium rounded transition-colors ${
                showingReference
                  ? 'bg-white text-[#11181C] shadow-xs'
                  : 'text-[#5A6570] hover:text-[#11181C]'
              }`}
            >
              Site PDF (5 pp.)
            </button>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3 pb-28 sm:pb-6 space-y-2.5">
        {customSourceUrl && (
          <div
            className="p-2.5 border rounded-md"
            style={{ borderColor: brand.accentHex, backgroundColor: brand.accentSoftBg }}
          >
            <div
              className="text-[11px] font-semibold truncate mb-1.5"
              style={{ color: brand.accentHex }}
            >
              Uploaded: {customSourceName}
            </div>
            <img
              src={customSourceUrl}
              alt={customSourceName || 'Uploaded source artwork'}
              className="w-full h-28 object-contain bg-white rounded border border-[#E4E6E8]"
            />
          </div>
        )}

        {pdfError && (
          <div className="p-3 text-xs text-[#7D1416] bg-[#FDF2F2] border border-[#F5C6C7] rounded-md">
            {pdfError}
          </div>
        )}

        {pdfLoading && pdfPages.length === 0 ? (
          <div className="space-y-2.5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-24 rounded-md bg-[#ECEEF0] animate-pulse"
              />
            ))}
          </div>
        ) : showingReference ? (
          pdfPages.map((pageRender) => {
            const isSelected = !customSourceUrl && selectedPage === pageRender.pageNumber;
            return (
              <div
                key={pageRender.pageNumber}
                style={
                  isSelected
                    ? { borderColor: brand.accentHex, backgroundColor: brand.accentSoftBg }
                    : undefined
                }
                className={`border rounded-md overflow-hidden transition-colors ${
                  isSelected ? '' : 'border-[#E4E6E8] bg-white hover:border-[#C5CCD2]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectPage(pageRender.pageNumber)}
                  className="w-full flex items-center gap-3 p-2 text-left"
                >
                  <div className="w-14 h-18 shrink-0 bg-[#F4F5F6] border border-[#E4E6E8] rounded-xs overflow-hidden flex items-center justify-center">
                    <img
                      src={pageRender.thumbnailUrl}
                      alt={`The Creative Plug Site PDF Page ${pageRender.pageNumber}`}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#11181C] truncate">
                      Page {pageRender.pageNumber} · Creative Plug Site
                    </div>
                    <p className="text-[11px] text-[#68737D] mt-0.5 leading-snug">
                      Attached reference capture of sharonkostini.com/the-creative-plug-1
                    </p>
                  </div>
                </button>
              </div>
            );
          })
        ) : (
          sheets.map((sheet) => {
            const pageRender = pdfPages.find(
              (p) => p.pageNumber === sheet.pageNumber
            );
            const isSelected = !customSourceUrl && selectedPage === sheet.pageNumber;

            return (
              <div
                key={sheet.pageNumber}
                style={
                  isSelected
                    ? { borderColor: brand.accentHex, backgroundColor: brand.accentSoftBg }
                    : undefined
                }
                className={`border rounded-md overflow-hidden transition-colors ${
                  isSelected ? '' : 'border-[#E4E6E8] bg-white hover:border-[#C5CCD2]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectPage(sheet.pageNumber)}
                  className="w-full flex items-center gap-3 p-2 text-left"
                >
                  <div className="w-14 h-18 shrink-0 bg-[#F4F5F6] border border-[#E4E6E8] rounded-xs overflow-hidden flex items-center justify-center">
                    {pageRender ? (
                      <img
                        src={pageRender.thumbnailUrl}
                        alt={sheet.fullTitle}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <span className="text-[10px] font-mono text-[#68737D]">
                        P{sheet.pageNumber}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#11181C] truncate">
                      {sheet.pageNumber}. {sheet.shortTitle}
                    </div>
                    <p className="text-[11px] text-[#68737D] line-clamp-2 mt-0.5 leading-snug">
                      {sheet.spec}
                    </p>
                  </div>
                </button>
                <div className="px-2 pb-2 flex items-center justify-end">
                  <StudioTooltip
                    label={`Apply Sheet ${sheet.pageNumber} preset`}
                    hint={sheet.spec}
                  >
                    <button
                      type="button"
                      onClick={() => onLoadSheetPreset(sheet.presetId)}
                      style={{ color: brand.accentHex }}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium hover:bg-black/5 rounded transition-colors"
                    >
                      <SlidersHorizontal className="w-3 h-3" aria-hidden="true" />
                      Apply to Editable SVG
                    </button>
                  </StudioTooltip>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
