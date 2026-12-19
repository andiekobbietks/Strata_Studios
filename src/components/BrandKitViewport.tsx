import { useMemo, useState } from 'react';
import {
  Archive,
  BookOpen,
  Check,
  Copy,
  Download,
  FileCheck2,
  ImageDown,
  Palette,
  ShieldCheck,
} from 'lucide-react';
import type { BrandProfile } from '../data/brandProfiles';
import type { CitationEntry, UkipoTm3FilingMeta } from '../data/ukipoKnowledgeHub';
import type { PrintPreflightReport } from '../utils/printPreflightEngine';
import { hexToCmyk, hexToRgb } from '../utils/productionPackExporter';
import { compileBlackFilmSvg } from '../utils/svgDomBridge';
import type { SvgLayerItem, SvgTextItem } from '../utils/svgLayerEngine';
import { getPalettePrintSpec } from '../utils/pantoneMatcher';
import { PaletteSwatchTooltip } from './PaletteSwatchTooltip';
import { StudioTooltip } from './StudioTooltip';
import { UkipoPreflightHubView } from './UkipoPreflightHubView';
import { UkipoComplianceAcademy } from './UkipoComplianceAcademy';
import {
  STRATA_LOGO_VARIATIONS,
  STRATA_UKIPO_PDF_URL,
} from '../data/strataBrand';
import { triggerSvgDownload } from '../utils/svgDomBridge';

export type BrandKitSubView = 'kit' | 'tm3-preflight' | 'reference-hub' | 'compliance-academy';

interface BrandKitViewportProps {
  brand: BrandProfile;
  baseSvg: string;
  layers: SvgLayerItem[];
  textItems: SvgTextItem[];
  artworkModeLabel: string;
  isZipping: boolean;
  subView: BrandKitSubView;
  tm3Meta: UkipoTm3FilingMeta;
  preflightReport: PrintPreflightReport;
  citations: CitationEntry[];
  onChangeSubView: (view: BrandKitSubView) => void;
  onUpdateTm3: (patch: Partial<UkipoTm3FilingMeta>) => void;
  onUpdateCitations: (next: CitationEntry[]) => void;
  onGenerateLiveUkipoPdf: () => void;
  onExportBulkZip: () => void;
  onDownloadFilmSvg: (plate: 'green' | 'burgundy' | 'ink' | 'gold') => void;
  onDownloadFilmPng: (plate: 'green' | 'burgundy' | 'ink' | 'gold') => void;
}


export function BrandKitViewport({
  brand,
  baseSvg,
  layers,
  textItems,
  artworkModeLabel,
  isZipping,
  subView,
  tm3Meta,
  preflightReport,
  citations,
  onChangeSubView,
  onUpdateTm3,
  onUpdateCitations,
  onGenerateLiveUkipoPdf,
  onExportBulkZip,
  onDownloadFilmSvg,
  onDownloadFilmPng,
}: BrandKitViewportProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [highlightedCitationId, setHighlightedCitationId] = useState<string | null>(null);

  const handleCopy = async (key: string, value: string) => {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    }
  };

  const handleJumpToCitation = (citationId: string) => {
    setHighlightedCitationId(citationId);
    onChangeSubView('reference-hub');
    window.setTimeout(() => {
      document.getElementById(`citation-${citationId}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 80);
  };

  // Pre-compile live 100%-black exposure film SVGs for all 4 spot plates
  const filmPreviews = useMemo(() => {
    const map: Record<'green' | 'burgundy' | 'ink' | 'gold', string> = {
      green: compileBlackFilmSvg(baseSvg, layers, textItems, 'green'),
      burgundy: compileBlackFilmSvg(baseSvg, layers, textItems, 'burgundy'),
      ink: compileBlackFilmSvg(baseSvg, layers, textItems, 'ink'),
      gold: compileBlackFilmSvg(baseSvg, layers, textItems, 'gold'),
    };
    return map;
  }, [baseSvg, layers, textItems]);

  return (
    <main
      id="artboard"
      className="flex-1 min-w-0 flex flex-col bg-[#F6F7F8] overflow-y-auto"
    >
      <div className="max-w-5xl w-full mx-auto px-4 lg:px-8 py-6 pb-24 lg:pb-8 space-y-6">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#E4E6E8]">
          <div>
            <h1 className="font-display text-xl font-bold text-[#11181C] tracking-tight">
              {brand.name} — Brand Kit &amp; UKIPO Studio
            </h1>
            <p className="text-xs text-[#5A6570] mt-1">
              Spot-colour specifications, 100% black exposure films, editable UKIPO TM3 filing metadata, and cited print preflight compiled from{' '}
              <span className="font-medium text-[#11181C]">{artworkModeLabel}</span>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <StudioTooltip
              label="Generate Live 9-Sheet UKIPO PDF"
              hint="Compiles live canvas layers & TM3 metadata into pure cubic Bezier A4 PDF"
            >
              <button
                type="button"
                onClick={onGenerateLiveUkipoPdf}
                data-testid="brandkit-ukipo-pdf-btn"
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] sm:min-h-0 text-xs font-semibold text-white bg-[#11181C] hover:bg-[#242F36] rounded-md transition-colors whitespace-nowrap"
              >
                <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                Live UKIPO PDF (9 pp.)
              </button>
            </StudioTooltip>
            <StudioTooltip
              label="Export complete production pack (.zip)"
              hint="All 9 edition SVGs + 4 black exposure films + UKIPO PDF + brand-specs.txt"
            >
              <button
                type="button"
                disabled={isZipping}
                onClick={onExportBulkZip}
                data-testid="brandkit-bulk-zip-btn"
                style={{ backgroundColor: brand.accentHex }}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] sm:min-h-0 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60 rounded-md transition-opacity whitespace-nowrap"
              >
                <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                {isZipping ? 'Packaging ZIP...' : 'Download Complete Pack (.zip)'}
              </button>
            </StudioTooltip>
          </div>
        </div>

        {/* Sub-View Switcher: Palette & Films | UKIPO TM3 & Preflight | Reference Hub */}
        <div
          role="tablist"
          aria-label="Brand kit and UKIPO views"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#E9ECEF] rounded-md"
        >
          {[
            { id: 'kit' as const, label: 'Palette & Separation Films', icon: Palette },
            {
              id: 'tm3-preflight' as const,
              label: `UKIPO TM3 & Preflight (${preflightReport.passCount}/${preflightReport.checks.length})`,
              icon: ShieldCheck,
            },
            {
              id: 'reference-hub' as const,
              label: `Reference Hub (${citations.length} Citations)`,
              icon: BookOpen,
            },
            { id: 'compliance-academy' as const, label: 'Compliance Academy', icon: ShieldCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`brandkit-tab-${tab.id}`}
                onClick={() => onChangeSubView(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xs transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#11181C] shadow-xs'
                    : 'text-[#5A6570] hover:text-[#11181C]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {subView === 'compliance-academy' ? (
          <UkipoComplianceAcademy />
        ) : subView !== 'kit' ? (
          <UkipoPreflightHubView
            brand={brand}
            mode={subView}
            tm3Meta={tm3Meta}
            preflightReport={preflightReport}
            citations={citations}
            highlightedCitationId={highlightedCitationId}
            onUpdateTm3={onUpdateTm3}
            onGenerateLiveUkipoPdf={onGenerateLiveUkipoPdf}
            onJumpToCitation={handleJumpToCitation}
            onUpdateCitations={onUpdateCitations}
          />
        ) : (
          <>
            {/* UKIPO Readiness Spec Strip */}
            <div
              className="px-4 py-3 rounded-md border flex flex-wrap items-center justify-between gap-3 text-xs"
              style={{
                backgroundColor: brand.accentSoftBg,
                borderColor: brand.accentSoftBorder,
              }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <FileCheck2
                  className="w-4 h-4 shrink-0"
                  style={{ color: brand.accentHex }}
                  aria-hidden="true"
                />
                <span className="font-medium text-[#11181C]">
                  {tm3Meta.jurisdiction} · Classes {tm3Meta.niceClasses.join(', ')} ({tm3Meta.markType})
                </span>
              </div>
              <button
                type="button"
                onClick={() => onChangeSubView('tm3-preflight')}
                style={{ color: brand.accentHex }}
                className="font-semibold hover:underline whitespace-nowrap shrink-0"
              >
                Edit TM3 &amp; Run Preflight →
              </button>
            </div>

            {/* Strata Studio Self-Dogfooded 4-Mark Gallery Identity Study */}
            {brand.id === 'strata' && (
              <section
                aria-labelledby="strata-variations-heading"
                data-testid="strata-variations-gallery"
                className="space-y-4 pt-1"
              >
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <h2
                      id="strata-variations-heading"
                      className="text-sm font-semibold text-[#0D1114]"
                    >
                      4 Defensible Logo Variations — Gallery Identity System
                    </h2>
                    <p className="text-xs text-[#5B6670] mt-0.5">
                      Each mark is built on an exact 2:1 isometric lattice (26.565°) with zero embedded rasters and survives solid #0B0B0B UKIPO monochrome.
                    </p>
                  </div>
                  <a
                    href={STRATA_UKIPO_PDF_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-semibold text-[#0D1114] bg-white border border-[#D8DCE0] hover:border-[#0D1114] rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Inspect Static 9-Sheet Audit PDF
                  </a>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {STRATA_LOGO_VARIATIONS.map((variation) => {
                    const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(variation.svg)}`;
                    return (
                      <article
                        key={variation.id}
                        data-testid={`strata-variation-${variation.id}`}
                        className="bg-white border border-[#D8DCE0] rounded-lg overflow-hidden flex flex-col"
                      >
                        <div className="h-1 bg-[#B38B4D]" aria-hidden="true" />
                        <div className="px-4 pt-3.5 pb-2 flex items-start justify-between gap-2">
                          <div>
                            <p className="text-[11px] font-mono font-semibold text-[#C4422C]">
                              {variation.indexLabel} · {variation.role}
                            </p>
                            <h3 className="text-sm font-semibold text-[#0D1114] mt-0.5">
                              {variation.name}
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => triggerSvgDownload(`${variation.id}.svg`, variation.svg)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#0D1114] bg-[#F7F5F0] hover:bg-[#ECE8DF] border border-[#D8DCE0] rounded shrink-0 whitespace-nowrap"
                          >
                            <Download className="w-3 h-3" aria-hidden="true" />
                            SVG
                          </button>
                        </div>

                        <div className="mx-4 my-2 rounded-md bg-[#F7F5F0] border border-[#ECE8DF] aspect-[5/4] flex items-center justify-center p-4">
                          <img
                            src={svgDataUrl}
                            alt={`Strata Studio ${variation.name} pure vector preview`}
                            className="w-full h-full object-contain"
                          />
                        </div>

                        <div className="px-4 pb-4 pt-1 space-y-2 flex-1 flex flex-col justify-between text-xs">
                          <p className="text-[#4A5560] leading-relaxed">
                            {variation.defenseRationale}
                          </p>
                          <div className="pt-2 border-t border-[#ECEFF1] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#5B6670]">
                            <span>Min {variation.minPrintMm}mm / {variation.minDigitalPx}px</span>
                            <span className="text-[#1C381D] font-medium truncate">
                              {variation.primaryUse.split(',')[0]}
                            </span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Section 1: 4 Individual 100% Black Screenprint Exposure Films (Matches Sheet 7) */}
            <section aria-labelledby="films-heading" className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h2
                id="films-heading"
                className="text-sm font-semibold text-[#11181C]"
              >
                Screenprint &amp; Foil Separation Plates (100% Black Film)
              </h2>
              <p className="text-xs text-[#68737D] mt-0.5">
                Each plate outputs pure <span className="font-mono">#000000</span> artwork ready for silkscreen UV exposure or hot-foil dies.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#68737D] shrink-0">
              Sheet 7 · 4 plates
            </span>
          </div>

          <div
            data-testid="separation-films-grid"
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            {brand.separationFilms.map((film) => {
              const svgPreview = filmPreviews[film.plate];
              const plateLayersCount = layers.filter(
                (l) => l.plateTag === film.plate
              ).length;

              return (
                <div
                  key={film.plate}
                  data-testid={`film-card-${film.plate}`}
                  className="bg-white border border-[#E4E6E8] rounded-md overflow-hidden flex flex-col"
                >
                  <div className="px-3.5 py-2.5 border-b border-[#EFEFEF] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-xs border border-black/20 shrink-0"
                        style={{ backgroundColor: film.hex }}
                      />
                      <span className="text-xs font-semibold text-[#11181C] truncate">
                        {film.title}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-[#68737D] shrink-0">
                      {film.hex} · {plateLayersCount} {plateLayersCount === 1 ? 'layer' : 'layers'}
                    </span>
                  </div>

                  {/* Pure White Film Preview with 100% Solid Black Vector */}
                  <div className="bg-white p-4 flex items-center justify-center">
                    <div
                      className="strata-svg-stage w-full max-w-[300px] aspect-[5/4] flex items-center justify-center"
                      dangerouslySetInnerHTML={{ __html: svgPreview }}
                    />
                  </div>

                  <div className="px-3.5 py-2.5 bg-[#FAFBFC] border-t border-[#EFEFEF] flex items-center justify-between gap-2">
                    <p className="text-[11px] text-[#5A6570] truncate">
                      {film.description}
                    </p>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <StudioTooltip
                        label={`Download ${film.title} SVG`}
                        hint={`${film.filename}.svg (100% #000000)`}
                      >
                        <button
                          type="button"
                          onClick={() => onDownloadFilmSvg(film.plate)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-white bg-[#11181C] hover:bg-[#242F36] rounded transition-colors"
                        >
                          <Download className="w-3 h-3" aria-hidden="true" />
                          SVG
                        </button>
                      </StudioTooltip>
                      <StudioTooltip
                        label={`Download ${film.title} PNG`}
                        hint="High-res 2x solid black film on white"
                      >
                        <button
                          type="button"
                          onClick={() => onDownloadFilmPng(film.plate)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#11181C] bg-white border border-[#D8DCE0] hover:bg-[#F2F4F6] rounded transition-colors"
                        >
                          <ImageDown className="w-3 h-3" aria-hidden="true" />
                          PNG
                        </button>
                      </StudioTooltip>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 2: Official Colour Palette with Interactive CMYK & Pantone PMS Coated Chips */}
        <section aria-labelledby="palette-heading" className="space-y-3 pb-4">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h2
                id="palette-heading"
                className="text-sm font-semibold text-[#11181C]"
              >
                Official Spot-Colour Palette
              </h2>
              <p className="text-xs text-[#68737D] mt-0.5">
                Hover, focus, or click any colour chip to inspect exact CMYK channels and Pantone PMS Coated matches, or click any code below to copy.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#68737D] shrink-0">
              {brand.paletteSpecs.length} swatches
            </span>
          </div>

          <div
            data-testid="brand-palette-grid"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
          >
            {brand.paletteSpecs.map((swatch) => {
              const rgb = hexToRgb(swatch.hex).formatted;
              const cmyk = hexToCmyk(swatch.hex).formatted;
              const printSpec = getPalettePrintSpec(swatch.hex);
              const hexKey = `${swatch.id}-hex`;
              const rgbKey = `${swatch.id}-rgb`;
              const cmykKey = `${swatch.id}-cmyk`;
              const pmsKey = `${swatch.id}-pms`;
              const isLight = printSpec.preferDarkInkOnChip;

              return (
                <div
                  key={swatch.id}
                  data-testid={`palette-card-${swatch.id}`}
                  className="bg-white border border-[#E4E6E8] rounded-md overflow-hidden flex flex-col"
                >
                  <PaletteSwatchTooltip
                    swatchId={swatch.id}
                    swatchName={swatch.name}
                    hex={swatch.hex}
                    plateNumber={swatch.plateNumber}
                    side="top"
                    pinOnClick
                  >
                    <button
                      type="button"
                      data-testid={`palette-chip-${swatch.id}`}
                      aria-label={`Inspect ${swatch.name} (${swatch.hex}) CMYK ${printSpec.cmyk.formatted} and ${printSpec.pantone.code} coated match`}
                      className="w-full h-16 border-b border-black/10 flex flex-col justify-between px-3 py-2 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#196BE6] transition-opacity hover:opacity-95"
                      style={{ backgroundColor: swatch.hex }}
                    >
                      <div className="w-full flex items-center justify-between gap-2">
                        <span
                          className={`text-[10px] font-mono ${
                            isLight ? 'text-[#11181C]/75' : 'text-white/80'
                          }`}
                        >
                          {printSpec.pantone.code}
                        </span>
                        {swatch.plateNumber ? (
                          <span
                            className={`text-[10px] font-mono ${
                              isLight ? 'text-[#11181C]/80' : 'text-white/85'
                            }`}
                          >
                            Plate {swatch.plateNumber}
                          </span>
                        ) : (
                          <span
                            className={`text-[10px] font-mono ${
                              isLight ? 'text-[#11181C]/70' : 'text-white/75'
                            }`}
                          >
                            CMYK · PMS
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-xs font-semibold truncate ${
                          isLight ? 'text-[#11181C]' : 'text-white'
                        }`}
                      >
                        {swatch.name}
                      </span>
                    </button>
                  </PaletteSwatchTooltip>

                  <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                    <p className="text-[11px] text-[#5A6570] leading-snug">
                      {swatch.role}
                    </p>

                    <div className="space-y-1 pt-1">
                      {[
                        { key: hexKey, label: 'HEX', val: swatch.hex },
                        { key: rgbKey, label: 'RGB', val: rgb },
                        { key: cmykKey, label: 'CMYK', val: cmyk },
                        { key: pmsKey, label: 'PMS', val: printSpec.pantone.code },
                      ].map((row) => {
                        const copied = copiedKey === row.key;
                        return (
                          <StudioTooltip
                            key={row.key}
                            label={`Copy ${row.label} value`}
                            hint={
                              row.label === 'PMS'
                                ? `${printSpec.pantone.code} · ${printSpec.pantone.name} (ΔE ${printSpec.pantone.deltaE})`
                                : row.val
                            }
                          >
                            <button
                              type="button"
                              onClick={() => handleCopy(row.key, row.val)}
                              className="w-full flex items-center justify-between px-2 py-1 rounded bg-[#F8F9FA] hover:bg-[#EFEFEF] text-[11px] font-mono transition-colors"
                            >
                              <span className="text-[#68737D]">{row.label}</span>
                              <span className="inline-flex items-center gap-1.5 text-[#11181C]">
                                {copied ? (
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
                                    {row.val}
                                    <Copy className="w-3 h-3 text-[#9AA3AC]" aria-hidden="true" />
                                  </>
                                )}
                              </span>
                            </button>
                          </StudioTooltip>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
          </>
        )}
      </div>
    </main>
  );
}
