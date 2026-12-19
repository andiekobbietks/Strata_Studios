import {
  Archive,
  BookOpen,
  Check,
  Copy,
  Download,
  FileCheck2,
  Layers,
  Palette,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import type { BrandProfile } from '../data/brandProfiles';
import { findClosestPantone } from '../utils/pantoneMatcher';
import type { BrandKitSubView } from './BrandKitViewport';
import { PaletteSwatchTooltip } from './PaletteSwatchTooltip';
import { StudioTooltip } from './StudioTooltip';

interface BrandKitPanelProps {
  brand: BrandProfile;
  artworkModeLabel: string;
  layerCount: number;
  isZipping: boolean;
  subView: BrandKitSubView;
  preflightPassText: string;
  onChangeSubView: (view: BrandKitSubView) => void;
  onGenerateLiveUkipoPdf: () => void;
  onExportGuidelinesPdf?: () => void;
  onExportPrintReadyCmykPdf?: () => void;
  onExportBulkZip: () => void;
  onDownloadFilmSvg: (plate: 'green' | 'burgundy' | 'ink' | 'gold') => void;
}

export function BrandKitPanel({
  brand,
  artworkModeLabel,
  layerCount,
  isZipping,
  subView,
  preflightPassText,
  onChangeSubView,
  onGenerateLiveUkipoPdf,
  onExportGuidelinesPdf,
  onExportPrintReadyCmykPdf,
  onExportBulkZip,
  onDownloadFilmSvg,
}: BrandKitPanelProps) {
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const handleQuickCopy = async (hex: string) => {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      setTimeout(() => setCopiedHex(null), 1400);
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Section Switcher */}
      <div className="p-3.5 border-b border-[#E4E6E8] space-y-1">
        {[
          { id: 'kit' as const, label: 'Palette & Exposure Films', icon: Palette },
          { id: 'tm3-preflight' as const, label: `UKIPO TM3 & Preflight`, badge: preflightPassText, icon: ShieldCheck },
          { id: 'reference-hub' as const, label: 'Official Reference Hub', icon: BookOpen },
        ].map((item) => {
          const Icon = item.icon;
          const active = subView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeSubView(item.id)}
              style={
                active
                  ? {
                      backgroundColor: brand.accentSoftBg,
                      color: brand.accentHex,
                      borderColor: brand.accentSoftBorder,
                    }
                  : undefined
              }
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 text-xs font-medium rounded-md border transition-colors ${
                active
                  ? ''
                  : 'bg-white border-transparent text-[#5A6570] hover:bg-[#F6F7F8] hover:text-[#11181C]'
              }`}
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge && (
                <span className="text-[10px] font-mono shrink-0">{item.badge}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Bulk Production Pack Card */}
      <div className="p-4 border-b border-[#E4E6E8] space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-xs font-semibold text-[#11181C]">
            Production Pack Export
          </h2>
          <span className="text-[11px] font-mono tabular-nums text-[#68737D]">
            15 files
          </span>
        </div>
        <p className="text-[11px] text-[#5A6570] leading-relaxed">
          Bundles all 9 edition SVGs, 4 individual 100%-black exposure films, the 9-page UKIPO vector PDF, and a HEX/RGB/CMYK spec sheet.
        </p>
        <StudioTooltip
          label="Download complete production ZIP"
          hint="9 edition SVGs + 4 black separation films + UKIPO PDF + brand-specs.txt"
          side="right"
        >
          <button
            type="button"
            disabled={isZipping}
            onClick={onExportBulkZip}
            data-testid="sidebar-bulk-zip-btn"
            style={{ backgroundColor: brand.accentHex }}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60 rounded-md transition-opacity"
          >
            <Archive className="w-3.5 h-3.5" aria-hidden="true" />
            {isZipping ? 'Building ZIP Archive...' : 'Download All 9 + 4 Films (.zip)'}
          </button>
        </StudioTooltip>
        <StudioTooltip
          label="Generate Live 9-Sheet UKIPO PDF"
          hint="Compiles live edits & UKIPO TM3 metadata into pure cubic Bezier A4 PDF"
          side="right"
        >
          <button
            type="button"
            onClick={onGenerateLiveUkipoPdf}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#11181C] hover:bg-[#242F36] rounded-md transition-colors"
          >
            <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
            Generate Live UKIPO PDF (9 pp.)
          </button>
        </StudioTooltip>
        {onExportGuidelinesPdf && (
          <StudioTooltip
            label="Brand Guidelines PDF Book"
            hint="4-page book with clear-space, Pantone PMS matches, CMYK, WCAG contrast & UKIPO summary"
            side="right"
          >
            <button
              type="button"
              data-testid="export-guidelines-pdf-btn"
              onClick={onExportGuidelinesPdf}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-[#11181C] bg-white border border-[#CBD2D9] hover:border-[#11181C] rounded-md transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              Guidelines Book (Pantone PDF)
            </button>
          </StudioTooltip>
        )}
        {onExportPrintReadyCmykPdf && (
          <StudioTooltip
            label="Print-Ready DeviceCMYK PDF"
            hint="3mm bleed, BleedBox/TrimBox, hairline crop marks, registration targets & CMYK strip"
            side="right"
          >
            <button
              type="button"
              data-testid="export-cmyk-pdf-btn"
              onClick={onExportPrintReadyCmykPdf}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-[#11181C] bg-white border border-[#CBD2D9] hover:border-[#11181C] rounded-md transition-colors"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              Print-Ready CMYK (3mm Bleed)
            </button>
          </StudioTooltip>
        )}
        {brand.ipoPdfUrl && (
          <StudioTooltip
            label="Download Pre-Built Exemplar PDF"
            hint={brand.ipoClassesSummary}
            side="right"
          >
            <a
              href={brand.ipoPdfUrl}
              download={brand.ipoPdfFilename}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-[11px] font-medium text-[#11181C] bg-[#F2F4F6] hover:bg-[#E6E9EC] rounded-md transition-colors"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Exemplar UKIPO PDF
            </a>
          </StudioTooltip>
        )}
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#68737D] pt-0.5">
          <span>Vector source</span>
          <span className="font-mono text-[#11181C] whitespace-nowrap">
            {artworkModeLabel.includes('Exact') ? 'Exact Bezier' : 'Editable Text'} · {layerCount}
          </span>
        </div>
      </div>

      {/* Quick Film Shortcuts */}
      <div className="p-4 border-b border-[#E4E6E8] space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#11181C]">
          <Printer className="w-3.5 h-3.5 text-[#5A6570]" aria-hidden="true" />
          100% Black Exposure Films
        </div>
        <div className="space-y-1.5">
          {brand.separationFilms.map((film) => (
            <StudioTooltip
              key={film.plate}
              label={`Download ${film.title} SVG film`}
              hint={`100% solid #000000 film for ${film.inkName} (${film.hex})`}
              side="right"
            >
              <button
                type="button"
                onClick={() => onDownloadFilmSvg(film.plate)}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border border-[#E4E6E8] hover:border-[#11181C] bg-white text-left transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-3 h-3 rounded-xs border border-black/15 shrink-0"
                    style={{ backgroundColor: film.hex }}
                  />
                  <span className="text-xs font-medium text-[#11181C] truncate">
                    {film.title}
                  </span>
                </div>
                <span
                  className="text-[10px] font-mono shrink-0"
                  style={{ color: brand.accentHex }}
                >
                  .svg
                </span>
              </button>
            </StudioTooltip>
          ))}
        </div>
      </div>

      {/* Quick Hex Swatch Strip */}
      <div className="p-4 flex-1 overflow-y-auto space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#11181C]">
          <Layers className="w-3.5 h-3.5 text-[#5A6570]" aria-hidden="true" />
          Quick Copy Brand HEX
        </div>
        <div className="divide-y divide-[#EFEFEF] border border-[#E4E6E8] rounded-md overflow-hidden">
          {brand.paletteSpecs.slice(0, 6).map((swatch) => {
            const isCopied = copiedHex === swatch.hex;
            const pms = findClosestPantone(swatch.hex);
            return (
              <PaletteSwatchTooltip
                key={swatch.id}
                swatchId={`sidebar-${swatch.id}`}
                swatchName={swatch.name}
                hex={swatch.hex}
                plateNumber={swatch.plateNumber}
                side="right"
              >
                <button
                  type="button"
                  data-testid={`sidebar-palette-chip-${swatch.id}`}
                  onClick={() => handleQuickCopy(swatch.hex)}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-2 bg-white hover:bg-[#F8F9FA] text-left transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-4 h-4 rounded-xs border border-black/15 shrink-0"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs text-[#11181C] truncate">
                        {swatch.name}
                      </div>
                      <div
                        data-testid={`pantone-match-${swatch.id}`}
                        className="text-[10px] font-mono text-[#68737D] truncate"
                      >
                        {pms.swatch.code} · ΔE {pms.deltaE}
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#5A6570] shrink-0">
                    {isCopied ? (
                      <>
                        <Check
                          className="w-3 h-3"
                          style={{ color: brand.accentHex }}
                          aria-hidden="true"
                        />
                        Copied
                      </>
                    ) : (
                      <>
                        {swatch.hex}
                        <Copy className="w-3 h-3 opacity-60" aria-hidden="true" />
                      </>
                    )}
                  </span>
                </button>
              </PaletteSwatchTooltip>
            );
          })}
        </div>
      </div>
    </div>
  );
}
