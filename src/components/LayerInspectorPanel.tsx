import { useState } from 'react';
import {
  Archive,
  ArrowDownToLine,
  ArrowUpToLine,
  Check,
  Copy,
  Download,
  FileCheck2,
  FileCode2,
  ImageDown,
  RotateCcw,
} from 'lucide-react';
import type { BrandProfile } from '../data/brandProfiles';
import type {
  CanvasRenderSettings,
  SvgLayerItem,
  SvgTextItem,
} from '../utils/svgLayerEngine';
import { StudioTooltip } from './StudioTooltip';

interface LayerInspectorPanelProps {
  brand: BrandProfile;
  selectedLayer: SvgLayerItem | null;
  selectedLayerIndex: number;
  totalLayers: number;
  layerTexts: SvgTextItem[];
  settings: CanvasRenderSettings;
  dropShadowVisible: boolean;
  isZipping: boolean;
  onUpdateLayer: (
    layerId: string,
    patch: Partial<Pick<SvgLayerItem, 'label' | 'opacity' | 'fillOverride' | 'strokeOverride' | 'visible'>>
  ) => void;
  onReorderLayer: (layerId: string, direction: 'up' | 'down' | 'top' | 'bottom') => void;
  onUpdateText: (textId: string, nextText: string) => void;
  onToggleWireframe: () => void;
  onToggleUkipoMonochrome: () => void;
  onToggleDropShadow: () => void;
  onExportSvg: () => void;
  onExportPng: (transparent: boolean) => void;
  onExportBulkZip: () => void;
  onGenerateLiveUkipoPdf: () => void;
  onCopySvgCode: () => Promise<void>;
  embedded?: boolean;
}

export function LayerInspectorPanel({
  brand,
  selectedLayer,
  selectedLayerIndex,
  totalLayers,
  layerTexts,
  settings,
  dropShadowVisible,
  isZipping,
  onUpdateLayer,
  onReorderLayer,
  onUpdateText,
  onToggleWireframe,
  onToggleUkipoMonochrome,
  onToggleDropShadow,
  onExportSvg,
  onExportPng,
  onExportBulkZip,
  onGenerateLiveUkipoPdf,
  onCopySvgCode,
  embedded = false,
}: LayerInspectorPanelProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await onCopySvgCode();
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <aside
      aria-label="Layer properties and export"
      className={
        embedded
          ? 'w-full bg-white flex flex-col flex-1 min-h-0 overflow-y-auto pb-8'
          : 'w-full lg:w-[296px] xl:w-[312px] bg-white border-t lg:border-t-0 lg:border-l border-[#E4E6E8] flex flex-col shrink-0 overflow-y-auto'
      }
    >
      {/* Selected Layer Inspector */}
      <div className="p-4 border-b border-[#E4E6E8] space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-xs font-semibold text-[#11181C]">
            Layer Inspector
          </h2>
          {selectedLayer && (
            <span className="text-[11px] font-mono tabular-nums text-[#68737D]">
              Z {selectedLayerIndex + 1}/{totalLayers}
            </span>
          )}
        </div>

        {!selectedLayer ? (
          <p className="text-xs text-[#68737D]">
            Select any layer from the stack or click an element on the canvas to edit its opacity, colour, paint order, or copy.
          </p>
        ) : (
          <div className="space-y-4">
            {/* Layer Name */}
            <div>
              <label
                htmlFor="inspector-layer-name"
                className="block text-[11px] font-medium text-[#5A6570] mb-1"
              >
                Layer name
              </label>
              <input
                id="inspector-layer-name"
                type="text"
                disabled={selectedLayer.locked}
                value={selectedLayer.label}
                onChange={(e) =>
                  onUpdateLayer(selectedLayer.id, { label: e.target.value })
                }
                className="w-full h-8 px-2.5 text-xs text-[#11181C] bg-[#F8F9FA] border border-[#D8DCE0] rounded-md disabled:opacity-60 focus:outline-none focus:border-[#1C381D]"
              />
            </div>

            {/* Paint Order Controls */}
            <div>
              <span className="block text-[11px] font-medium text-[#5A6570] mb-1.5">
                Layer stacking order
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <StudioTooltip label="Bring to Front" hint="Paint this group above all others">
                  <button
                    type="button"
                    disabled={selectedLayerIndex >= totalLayers - 1}
                    onClick={() => onReorderLayer(selectedLayer.id, 'top')}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-[#11181C] bg-[#F2F4F6] hover:bg-[#E6E9EC] disabled:opacity-40 rounded-md transition-colors"
                  >
                    <ArrowUpToLine className="w-3.5 h-3.5" aria-hidden="true" />
                    Bring to Front
                  </button>
                </StudioTooltip>
                <StudioTooltip label="Send to Back" hint="Paint this group behind all others">
                  <button
                    type="button"
                    disabled={selectedLayerIndex <= 0}
                    onClick={() => onReorderLayer(selectedLayer.id, 'bottom')}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-[#11181C] bg-[#F2F4F6] hover:bg-[#E6E9EC] disabled:opacity-40 rounded-md transition-colors"
                  >
                    <ArrowDownToLine className="w-3.5 h-3.5" aria-hidden="true" />
                    Send to Back
                  </button>
                </StudioTooltip>
              </div>
            </div>

            {/* Opacity Slider */}
            <div>
              <div className="flex items-center justify-between text-[11px] mb-1">
                <label htmlFor="inspector-opacity" className="font-medium text-[#5A6570]">
                  Opacity
                </label>
                <span className="font-mono tabular-nums text-[#11181C]">
                  {Math.round(selectedLayer.opacity * 100)}%
                </span>
              </div>
              <input
                id="inspector-opacity"
                type="range"
                min={0}
                max={100}
                disabled={selectedLayer.locked}
                value={Math.round(selectedLayer.opacity * 100)}
                onChange={(e) =>
                  onUpdateLayer(selectedLayer.id, {
                    opacity: Number(e.target.value) / 100,
                  })
                }
                style={{ accentColor: brand.accentHex }}
                className="w-full"
              />
            </div>

            {/* Color Restyling */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#5A6570]">
                  Spot colour override
                </span>
                {(selectedLayer.fillOverride || selectedLayer.strokeOverride) && (
                  <StudioTooltip label="Reset spot colour" hint="Restore original PDF vector ink">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLayer(selectedLayer.id, {
                          fillOverride: null,
                          strokeOverride: null,
                        })
                      }
                      className="inline-flex items-center gap-1 text-[11px] text-[#7D1416] hover:underline"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      Reset
                    </button>
                  </StudioTooltip>
                )}
              </div>

              {/* Brand Swatch Palette */}
              <div className="grid grid-cols-8 gap-1.5">
                {brand.brandSwatches.map((swatch) => {
                  const active =
                    selectedLayer.fillOverride?.toUpperCase() === swatch.hex ||
                    selectedLayer.strokeOverride?.toUpperCase() === swatch.hex;
                  return (
                    <StudioTooltip
                      key={swatch.hex}
                      label={swatch.name}
                      hint={`${swatch.hex} · Apply to ${selectedLayer.label}`}
                    >
                      <button
                        type="button"
                        disabled={selectedLayer.locked}
                        aria-label={`Apply ${swatch.name} to ${selectedLayer.label}`}
                        onClick={() =>
                          onUpdateLayer(selectedLayer.id, {
                            fillOverride: swatch.hex,
                            strokeOverride: swatch.hex,
                          })
                        }
                        className={`h-6 rounded-xs border transition-transform disabled:opacity-40 ${
                          active
                            ? 'border-[#11181C] ring-2 ring-[#11181C]/30 scale-105'
                            : 'border-black/15 hover:scale-105'
                        }`}
                        style={{ backgroundColor: swatch.hex }}
                      />
                    </StudioTooltip>
                  );
                })}
              </div>

              {/* Custom Fill & Stroke Color Pickers */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <label className="flex items-center gap-2 px-2 py-1.5 bg-[#F8F9FA] border border-[#D8DCE0] rounded-md text-[11px] text-[#5A6570]">
                  <input
                    type="color"
                    disabled={selectedLayer.locked}
                    value={selectedLayer.fillOverride || brand.accentHex}
                    onChange={(e) =>
                      onUpdateLayer(selectedLayer.id, {
                        fillOverride: e.target.value.toUpperCase(),
                      })
                    }
                    aria-label={`Fill colour for ${selectedLayer.label}`}
                    className="w-5 h-5 rounded-xs border-0 bg-transparent cursor-pointer"
                  />
                  <span className="font-mono text-[#11181C] truncate">
                    {selectedLayer.fillOverride || 'Fill'}
                  </span>
                </label>

                <label className="flex items-center gap-2 px-2 py-1.5 bg-[#F8F9FA] border border-[#D8DCE0] rounded-md text-[11px] text-[#5A6570]">
                  <input
                    type="color"
                    disabled={selectedLayer.locked}
                    value={selectedLayer.strokeOverride || brand.brandSwatches[2]?.hex || brand.accentHex}
                    onChange={(e) =>
                      onUpdateLayer(selectedLayer.id, {
                        strokeOverride: e.target.value.toUpperCase(),
                      })
                    }
                    aria-label={`Stroke colour for ${selectedLayer.label}`}
                    className="w-5 h-5 rounded-xs border-0 bg-transparent cursor-pointer"
                  />
                  <span className="font-mono text-[#11181C] truncate">
                    {selectedLayer.strokeOverride || 'Stroke'}
                  </span>
                </label>
              </div>
            </div>

            {/* Inline Text Editor if selected layer has text nodes */}
            {layerTexts.length > 0 && (
              <div className="pt-2 border-t border-[#EFEFEF] space-y-2">
                <span className="block text-[11px] font-medium text-[#5A6570]">
                  Layer text copy
                </span>
                {layerTexts.map((t) => (
                  <div key={t.id}>
                    <label htmlFor={`inline-text-${t.id}`} className="sr-only">
                      Edit text in {selectedLayer.label}
                    </label>
                    <input
                      id={`inline-text-${t.id}`}
                      type="text"
                      disabled={selectedLayer.locked}
                      value={t.text}
                      onChange={(e) => onUpdateText(t.id, e.target.value)}
                      className="w-full h-8 px-2.5 text-xs text-[#11181C] bg-[#F8F9FA] border border-[#D8DCE0] rounded-md focus:outline-none focus:border-[#1C381D]"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Trademark & Output Overrides */}
      <div className="p-4 border-b border-[#E4E6E8] space-y-2.5">
        <h2 className="text-xs font-semibold text-[#11181C]">
          Trademark &amp; Proof Modes
        </h2>
        <div className="grid grid-cols-3 gap-1.5">
          <StudioTooltip
            label="Wireframe Line Drawing"
            hint="Sheet 8 · Pure stroke-only cubic Bezier contours"
          >
            <button
              type="button"
              onClick={onToggleWireframe}
              aria-pressed={settings.wireframe}
              className={`px-2 py-2 text-[11px] font-medium rounded-md border transition-colors ${
                settings.wireframe
                  ? 'bg-[#11181C] text-white border-[#11181C]'
                  : 'bg-white text-[#11181C] border-[#D8DCE0] hover:bg-[#F8F9FA]'
              }`}
            >
              Wireframe
            </button>
          </StudioTooltip>
          <StudioTooltip
            label="UKIPO Monochrome B&W"
            hint="Sheet 9 · Solid #0B0B0B trademark filing vector"
          >
            <button
              type="button"
              onClick={onToggleUkipoMonochrome}
              aria-pressed={settings.monochromeInk === '#0B0B0B'}
              className={`px-2 py-2 text-[11px] font-medium rounded-md border transition-colors ${
                settings.monochromeInk === '#0B0B0B'
                  ? 'bg-[#11181C] text-white border-[#11181C]'
                  : 'bg-white text-[#11181C] border-[#D8DCE0] hover:bg-[#F8F9FA]'
              }`}
            >
              UKIPO B&amp;W
            </button>
          </StudioTooltip>
          <StudioTooltip
            label={dropShadowVisible ? 'Hide Drop Shadow' : 'Show Drop Shadow'}
            hint={
              brand.id === 'sharon'
                ? 'Toggle #DFD6C8 monogram relief shadow'
                : 'Toggle #DFD2BF drop-shadow slivers'
            }
          >
            <button
              type="button"
              onClick={onToggleDropShadow}
              aria-pressed={dropShadowVisible}
              style={
                dropShadowVisible
                  ? {
                      backgroundColor: brand.accentSoftBg,
                      color: brand.accentHex,
                      borderColor: brand.accentHex,
                    }
                  : undefined
              }
              className={`px-2 py-2 text-[11px] font-medium rounded-md border transition-colors ${
                dropShadowVisible
                  ? ''
                  : 'bg-white text-[#5A6570] border-[#D8DCE0] hover:bg-[#F8F9FA]'
              }`}
            >
              Shadow
            </button>
          </StudioTooltip>
        </div>
      </div>

      {/* Export Production Files */}
      <div className="p-4 space-y-2">
        <h2 className="text-xs font-semibold text-[#11181C] mb-2">
          Export Production Assets
        </h2>
        <StudioTooltip
          label="Download Layered SVG"
          hint="Infinite-scale editable .svg preserving all <g> groups"
        >
          <button
            type="button"
            onClick={onExportSvg}
            style={{ backgroundColor: brand.accentHex }}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white hover:opacity-90 rounded-md transition-opacity"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download Layered SVG (.svg)
          </button>
        </StudioTooltip>

        <div className="grid grid-cols-2 gap-1.5">
          <StudioTooltip label="Transparent PNG (2x)" hint="Crisp alpha PNG for web & apparel DTF">
            <button
              type="button"
              onClick={() => onExportPng(true)}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-[11px] font-medium text-[#11181C] bg-[#F2F4F6] hover:bg-[#E6E9EC] rounded-md transition-colors whitespace-nowrap"
            >
              <ImageDown className="w-3.5 h-3.5" aria-hidden="true" />
              PNG Alpha
            </button>
          </StudioTooltip>
          <StudioTooltip label="Solid Proof PNG (2x)" hint="Includes current artboard backdrop colour">
            <button
              type="button"
              onClick={() => onExportPng(false)}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-[11px] font-medium text-[#11181C] bg-[#F2F4F6] hover:bg-[#E6E9EC] rounded-md transition-colors whitespace-nowrap"
            >
              <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
              PNG Proof
            </button>
          </StudioTooltip>
        </div>

        <StudioTooltip
          label="Generate Live 9-Sheet UKIPO PDF"
          hint="Compiles your live layer edits & editable UKIPO TM3 metadata into a pure-vector A4 PDF"
        >
          <button
            type="button"
            data-tour="live-pdf-btn"
            data-testid="inspector-live-ukipo-pdf-btn"
            onClick={onGenerateLiveUkipoPdf}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#11181C] hover:bg-[#242F36] rounded-md transition-colors"
          >
            <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
            Generate Live UKIPO PDF (9 pp.)
          </button>
        </StudioTooltip>

        {brand.ipoPdfUrl && (
          <StudioTooltip
            label="Download Pre-Built Exemplar PDF"
            hint={brand.ipoClassesSummary}
          >
            <a
              href={brand.ipoPdfUrl}
              download={brand.ipoPdfFilename}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#11181C] bg-[#F2F4F6] hover:bg-[#E6E9EC] rounded-md transition-colors"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Exemplar UKIPO PDF (9 pp.)
            </a>
          </StudioTooltip>
        )}

        <StudioTooltip
          label="Download Bulk Production ZIP"
          hint="All 9 edition SVGs + 4 100%-black exposure films + UKIPO PDF + brand specs"
        >
          <button
            type="button"
            disabled={isZipping}
            onClick={onExportBulkZip}
            style={{ backgroundColor: brand.accentSoftBg, color: brand.accentHex }}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium hover:opacity-90 disabled:opacity-60 rounded-md transition-opacity"
          >
            <Archive className="w-3.5 h-3.5" aria-hidden="true" />
            {isZipping ? 'Packaging ZIP...' : 'Export Complete Pack (.zip)'}
          </button>
        </StudioTooltip>

        <StudioTooltip label="Copy sanitized SVG XML" hint="Ready to paste into Figma, Illustrator, or HTML">
          <button
            type="button"
            onClick={handleCopy}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#5A6570] hover:text-[#11181C] border border-[#D8DCE0] hover:bg-[#F8F9FA] rounded-md transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#1C381D]" aria-hidden="true" />
                SVG Markup Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                Copy Sanitized SVG Code
              </>
            )}
          </button>
        </StudioTooltip>
      </div>
    </aside>
  );
}
