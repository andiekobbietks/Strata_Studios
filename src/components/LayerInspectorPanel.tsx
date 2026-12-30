import { useEffect, useRef, useState } from 'react';
import {
  Archive,
  ArrowDownToLine,
  ArrowUpToLine,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileCheck2,
  FileCode2,
  FileDown,
  ImageDown,
  ImagePlus,
  Layers,
  RotateCcw,
  Scissors,
  Sparkles,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import type { BrandProfile } from '../data/brandProfiles';
import {
  LAYER_BLEND_MODES,
  normalizeLayerBlendMode,
  type CanvasRenderSettings,
  type RasterCompositeLayerState,
  type SvgLayerItem,
  type SvgTextItem,
} from '../utils/svgLayerEngine';
import {
  LIVE_FONT_OPTIONS,
  suggestLiveTextForLayerLabel,
  type LiveTextReplacementOptions,
} from '../utils/vectorCleanup';
import { StudioTooltip } from './StudioTooltip';

interface LayerInspectorPanelProps {
  brand: BrandProfile;
  selectedLayer: SvgLayerItem | null;
  selectedLayerCount?: number;
  selectedLayerIndex: number;
  totalLayers: number;
  layerTexts: SvgTextItem[];
  settings: CanvasRenderSettings;
  dropShadowVisible: boolean;
  isZipping: boolean;
  rasterComposite?: RasterCompositeLayerState;
  onUpdateRasterComposite?: (patch: Partial<RasterCompositeLayerState>) => void;
  onUploadRasterComposite?: (file: File) => void;
  onClearRasterComposite?: () => void;
  onUpdateLayer: (
    layerId: string,
    patch: Partial<
      Pick<
        SvgLayerItem,
        'label' | 'opacity' | 'blendMode' | 'fillOverride' | 'strokeOverride' | 'visible'
      >
    >
  ) => void;
  onReorderLayer: (layerId: string, direction: 'up' | 'down' | 'top' | 'bottom') => void;
  onSplitLayerShapes?: (layerId: string) => void;
  onRemoveLayer?: (layerId: string) => void;
  onCleanStrayFlecks?: (layerId: string, minSizePx: number) => void;
  onReplaceWithLiveText?: (layerId: string, options: LiveTextReplacementOptions) => void;
  onUpdateText: (textId: string, nextText: string) => void;
  onToggleWireframe: () => void;
  onToggleUkipoMonochrome: () => void;
  onToggleDropShadow: () => void;
  onExportSvg: () => void;
  onExportSelectedLayerSvgs?: () => void;
  onExportPng: (transparent: boolean) => void;
  onExportBulkZip: () => void;
  onGenerateLiveUkipoPdf: () => void;
  onCopySvgCode: () => Promise<void>;
  embedded?: boolean;
  experienceMode?: 'easy' | 'pro';
}

export function LayerInspectorPanel({
  brand,
  selectedLayer,
  selectedLayerCount,
  selectedLayerIndex,
  totalLayers,
  layerTexts,
  settings,
  dropShadowVisible,
  isZipping,
  rasterComposite,
  onUpdateRasterComposite,
  onUploadRasterComposite,
  onClearRasterComposite,
  onUpdateLayer,
  onReorderLayer,
  onSplitLayerShapes,
  onRemoveLayer,
  onCleanStrayFlecks,
  onReplaceWithLiveText,
  onUpdateText,
  onToggleWireframe,
  onToggleUkipoMonochrome,
  onToggleDropShadow,
  onExportSvg,
  onExportSelectedLayerSvgs,
  onExportPng,
  onExportBulkZip,
  onGenerateLiveUkipoPdf,
  onCopySvgCode,
  embedded = false,
  experienceMode = 'pro',
}: LayerInspectorPanelProps) {
  const [copied, setCopied] = useState(false);
  const [fleckMinPx, setFleckMinPx] = useState<number>(12);
  const [liveFontPanelOpen, setLiveFontPanelOpen] = useState<boolean>(false);
  const [liveFontText, setLiveFontText] = useState<string>('');
  const [liveFontId, setLiveFontId] = useState<string>(LIVE_FONT_OPTIONS[0].id);
  const [liveFontSize, setLiveFontSize] = useState<number>(36);
  const [liveFontSpacing, setLiveFontSpacing] = useState<number>(2);
  const rasterUploadInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!selectedLayer) return;
    const suggested = suggestLiveTextForLayerLabel(selectedLayer.label);
    const existingText = layerTexts[0]?.text;
    setLiveFontText(existingText || suggested);
    if (layerTexts[0]?.fontSize && Number.isFinite(layerTexts[0].fontSize)) {
      setLiveFontSize(Math.round(layerTexts[0].fontSize));
    }
  }, [selectedLayer?.id, selectedLayer?.label, layerTexts]);

  const isEasyMode = experienceMode === 'easy';
  const exportableSelectedCount =
    typeof selectedLayerCount === 'number'
      ? selectedLayerCount
      : selectedLayer
        ? 1
        : 0;
  const activeLayerBlend = normalizeLayerBlendMode(selectedLayer?.blendMode);
  const activeLayerBlendMeta =
    LAYER_BLEND_MODES.find((m) => m.id === activeLayerBlend) ?? LAYER_BLEND_MODES[0];
  const activeRasterBlend = normalizeLayerBlendMode(rasterComposite?.blendMode);
  const activeRasterBlendMeta =
    LAYER_BLEND_MODES.find((m) => m.id === activeRasterBlend) ?? LAYER_BLEND_MODES[1];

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
            Select any layer from the stack or click an element on the canvas to edit its opacity, blend mode, colour, paint order, or copy.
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
              {(onSplitLayerShapes || onRemoveLayer) && (
                <div className="grid grid-cols-2 gap-1.5 mt-1.5">
                  {onSplitLayerShapes && (
                    <StudioTooltip
                      label="Break Apart Shapes"
                      hint="Split multi-shape group into individually editable & removable layers"
                    >
                      <button
                        type="button"
                        data-testid="inspector-split-layer-btn"
                        disabled={selectedLayer.locked || selectedLayer.pathCount <= 1}
                        onClick={() => onSplitLayerShapes(selectedLayer.id)}
                        className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-[#11181C] bg-[#F2F4F6] hover:bg-[#E6E9EC] disabled:opacity-40 rounded-md transition-colors whitespace-nowrap"
                      >
                        <Scissors className="w-3.5 h-3.5" aria-hidden="true" />
                        Break Apart
                      </button>
                    </StudioTooltip>
                  )}
                  {onRemoveLayer && (
                    <StudioTooltip
                      label="Remove Layer"
                      hint="Delete this element from live SVG & PDFs (Ctrl+Z to undo)"
                    >
                      <button
                        type="button"
                        data-testid="inspector-remove-layer-btn"
                        disabled={selectedLayer.locked}
                        onClick={() => onRemoveLayer(selectedLayer.id)}
                        className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-[#7D1416] bg-[#FDF2F2] hover:bg-[#FAE2E2] border border-[#E5B8B9] disabled:opacity-40 rounded-md transition-colors whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    </StudioTooltip>
                  )}
                </div>
              )}

              {/* Stray-Fleck Cleanup Control */}
              {onCleanStrayFlecks && (
                <div className="mt-2.5 p-2.5 rounded-md bg-[#FAF9F6] border border-[#E4E6E8] space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <label htmlFor="inspector-fleck-threshold" className="font-medium text-[#11181C]">
                      Stray-fleck threshold
                    </label>
                    <span className="font-mono tabular-nums text-[#5A6570]">
                      &le; {fleckMinPx}px
                    </span>
                  </div>
                  <input
                    id="inspector-fleck-threshold"
                    data-testid="inspector-fleck-threshold"
                    type="range"
                    min={6}
                    max={28}
                    step={1}
                    disabled={selectedLayer.locked || selectedLayer.pathCount <= 1}
                    value={fleckMinPx}
                    onChange={(e) => setFleckMinPx(Number(e.target.value))}
                    className="w-full accent-[#752C2D]"
                  />
                  <StudioTooltip
                    label="Clean Stray Flecks"
                    hint="Deletes tiny dust paths inside this layer while keeping the largest main shape"
                  >
                    <button
                      type="button"
                      data-testid="inspector-clean-flecks-btn"
                      disabled={selectedLayer.locked || selectedLayer.pathCount <= 1}
                      onClick={() => onCleanStrayFlecks(selectedLayer.id, fleckMinPx)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-[#11181C] bg-white hover:bg-[#ECEAE4] border border-[#D8DCE0] disabled:opacity-40 rounded-md transition-colors whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#752C2D]" aria-hidden="true" />
                      Clean Flecks ({selectedLayer.pathCount} paths)
                    </button>
                  </StudioTooltip>
                </div>
              )}

              {/* Replace Fragmented Paths with Crisp Live Font */}
              {onReplaceWithLiveText && (
                <div className="mt-2.5 rounded-md border border-[#E4E6E8] bg-[#FAF9F6] overflow-hidden">
                  <button
                    type="button"
                    data-testid="inspector-live-font-toggle"
                    aria-expanded={liveFontPanelOpen}
                    onClick={() => setLiveFontPanelOpen((prev) => !prev)}
                    className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-[11px] font-semibold text-[#11181C] hover:bg-[#ECEAE4] transition-colors"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Type className="w-3.5 h-3.5 text-[#1C381D]" aria-hidden="true" />
                      Replace with Live Font
                    </span>
                    <span className="font-mono text-[10px] text-[#5A6570]">
                      {liveFontPanelOpen ? 'Hide' : 'TTF Sharp'}
                    </span>
                  </button>

                  {liveFontPanelOpen && (
                    <div className="px-2.5 pb-2.5 pt-1 border-t border-[#E4E6E8] space-y-2.5 bg-white">
                      <div>
                        <label
                          htmlFor="inspector-live-font-text"
                          className="block text-[10.5px] font-medium text-[#5A6570] mb-1"
                        >
                          Replacement text
                        </label>
                        <input
                          id="inspector-live-font-text"
                          data-testid="inspector-live-font-text"
                          type="text"
                          disabled={selectedLayer.locked}
                          value={liveFontText}
                          onChange={(e) => setLiveFontText(e.target.value)}
                          placeholder="e.g. THE"
                          className="w-full h-8 px-2 text-xs text-[#11181C] bg-[#FAF9F6] border border-[#D8DCE0] rounded focus:outline-none focus:border-[#1C381D]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="inspector-live-font-select"
                          className="block text-[10.5px] font-medium text-[#5A6570] mb-1"
                        >
                          Font family
                        </label>
                        <select
                          id="inspector-live-font-select"
                          data-testid="inspector-live-font-select"
                          disabled={selectedLayer.locked}
                          value={liveFontId}
                          onChange={(e) => setLiveFontId(e.target.value)}
                          className="w-full h-8 px-2 text-xs text-[#11181C] bg-[#FAF9F6] border border-[#D8DCE0] rounded focus:outline-none focus:border-[#1C381D]"
                        >
                          {LIVE_FONT_OPTIONS.map((font) => (
                            <option key={font.id} value={font.id}>
                              {font.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <div className="flex justify-between text-[10px] text-[#5A6570] mb-0.5">
                            <label htmlFor="inspector-live-font-size">Size</label>
                            <span className="font-mono">{liveFontSize}px</span>
                          </div>
                          <input
                            id="inspector-live-font-size"
                            data-testid="inspector-live-font-size"
                            type="range"
                            min={10}
                            max={160}
                            disabled={selectedLayer.locked}
                            value={liveFontSize}
                            onChange={(e) => setLiveFontSize(Number(e.target.value))}
                            className="w-full accent-[#1C381D]"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-[10px] text-[#5A6570] mb-0.5">
                            <label htmlFor="inspector-live-font-spacing">Tracking</label>
                            <span className="font-mono">{liveFontSpacing}px</span>
                          </div>
                          <input
                            id="inspector-live-font-spacing"
                            data-testid="inspector-live-font-spacing"
                            type="range"
                            min={-4}
                            max={24}
                            disabled={selectedLayer.locked}
                            value={liveFontSpacing}
                            onChange={(e) => setLiveFontSpacing(Number(e.target.value))}
                            className="w-full accent-[#1C381D]"
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        data-testid="inspector-apply-live-font-btn"
                        disabled={selectedLayer.locked || !liveFontText.trim()}
                        onClick={() =>
                          onReplaceWithLiveText(selectedLayer.id, {
                            text: liveFontText.trim(),
                            fontId: liveFontId,
                            fontSize: liveFontSize,
                            letterSpacing: liveFontSpacing,
                            fill: selectedLayer.fillOverride ?? undefined,
                          })
                        }
                        className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-white bg-[#1C381D] hover:bg-[#152B16] disabled:opacity-40 rounded-md transition-colors whitespace-nowrap"
                      >
                        <Type className="w-3.5 h-3.5" aria-hidden="true" />
                        Apply Live Font
                      </button>
                    </div>
                  )}
                </div>
              )}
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

            {/* Vector Layer Blend Mode (Pro mode) */}
            {!isEasyMode && (
              <div className="space-y-1.5" data-testid="inspector-blend-mode-section">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[#5A6570]">
                    Blend mode
                  </span>
                  <span className="text-[10px] font-mono text-[#68737D] capitalize">
                    {activeLayerBlend}
                  </span>
                </div>
                <div
                  role="group"
                  aria-label="Vector layer blend mode"
                  className="grid grid-cols-4 gap-1 p-0.5 bg-[#F2F4F6] rounded-md"
                >
                  {LAYER_BLEND_MODES.map((mode) => {
                    const active = activeLayerBlend === mode.id;
                    return (
                      <StudioTooltip
                        key={mode.id}
                        label={mode.label}
                        hint={mode.outcomeHint}
                      >
                        <button
                          type="button"
                          data-testid={`inspector-blend-${mode.id}`}
                          disabled={selectedLayer.locked}
                          aria-pressed={active}
                          onClick={() =>
                            onUpdateLayer(selectedLayer.id, { blendMode: mode.id })
                          }
                          className={`px-1.5 py-1 text-[11px] font-medium rounded-xs transition-colors disabled:opacity-40 whitespace-nowrap ${
                            active
                              ? 'bg-[#11181C] text-white'
                              : 'text-[#5A6570] hover:text-[#11181C] hover:bg-white/80'
                          }`}
                        >
                          {mode.label}
                        </button>
                      </StudioTooltip>
                    );
                  })}
                </div>
                <p
                  data-testid="inspector-blend-hint"
                  className="text-[10.5px] leading-snug text-[#68737D]"
                >
                  {activeLayerBlendMeta.outcomeHint}
                </p>
              </div>
            )}

            {/* Color Restyling (Pro mode) */}
            {!isEasyMode && (
              <div className="space-y-2.5" data-testid="inspector-spot-color-section">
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
            )}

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

      {/* Raster ChatGPT Image Composite & Blend Modes (Pro mode) */}
      {!isEasyMode && onUpdateRasterComposite && (
        <div
          data-testid="inspector-raster-composite-section"
          className="p-4 border-b border-[#E4E6E8] space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Layers className="w-3.5 h-3.5 text-[#5A6570] shrink-0" aria-hidden="true" />
              <h2 className="text-xs font-semibold text-[#11181C] truncate">
                Raster ChatGPT Composite
              </h2>
            </div>
            {rasterComposite?.imageUrl && onClearRasterComposite && (
              <button
                type="button"
                data-testid="inspector-raster-clear-btn"
                onClick={onClearRasterComposite}
                aria-label="Remove attached raster image"
                className="p-1 text-[#68737D] hover:text-[#7D1416] hover:bg-[#FDF2F2] rounded transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <input
            ref={rasterUploadInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            data-testid="inspector-raster-upload-input"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file && onUploadRasterComposite) {
                onUploadRasterComposite(file);
              }
              e.target.value = '';
            }}
          />

          {!rasterComposite?.imageUrl ? (
            <div className="space-y-2">
              <p className="text-[11px] leading-relaxed text-[#68737D]">
                Attach any PNG or JPG (e.g. a ChatGPT render or texture) to blend above or behind your vector layers with Multiply, Overlay, or Screen.
              </p>
              {onUploadRasterComposite && (
                <button
                  type="button"
                  data-testid="inspector-raster-upload-btn"
                  onClick={() => rasterUploadInputRef.current?.click()}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#11181C] bg-[#F2F4F6] hover:bg-[#E6E9EC] border border-[#D8DCE0] rounded-md transition-colors whitespace-nowrap"
                >
                  <ImagePlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  Attach Raster PNG / JPG
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {/* Thumbnail + Show/Hide + Replace */}
              <div className="flex items-center gap-2.5 p-2 rounded-md bg-[#F8F9FA] border border-[#E4E6E8]">
                <div className="w-10 h-10 rounded-xs artboard-checkerboard border border-[#D8DCE0] overflow-hidden shrink-0">
                  <img
                    src={rasterComposite.imageUrl}
                    alt={rasterComposite.label}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-medium text-[#11181C] truncate">
                    {rasterComposite.label}
                  </div>
                  <div className="text-[10px] font-mono text-[#68737D] truncate">
                    {rasterComposite.visible ? `${activeRasterBlend} · ${Math.round(rasterComposite.opacity * 100)}%` : 'Hidden on artboard'}
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="inspector-raster-toggle-btn"
                  aria-pressed={rasterComposite.visible}
                  onClick={() =>
                    onUpdateRasterComposite({ visible: !rasterComposite.visible })
                  }
                  className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                    rasterComposite.visible
                      ? 'bg-[#11181C] text-white border-[#11181C]'
                      : 'bg-white text-[#5A6570] border-[#D8DCE0] hover:text-[#11181C]'
                  }`}
                >
                  {rasterComposite.visible ? (
                    <>
                      <Eye className="w-3 h-3" aria-hidden="true" />
                      Shown
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3 h-3" aria-hidden="true" />
                      Show
                    </>
                  )}
                </button>
              </div>

              {/* Placement: Above vs Behind Vector Layers */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  data-testid="inspector-raster-place-above"
                  aria-pressed={rasterComposite.placement === 'above'}
                  onClick={() => onUpdateRasterComposite({ placement: 'above', visible: true })}
                  className={`px-2 py-1.5 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap ${
                    rasterComposite.placement === 'above'
                      ? 'bg-[#11181C] text-white border-[#11181C]'
                      : 'bg-white text-[#5A6570] border-[#D8DCE0] hover:bg-[#F8F9FA]'
                  }`}
                >
                  Above Vectors
                </button>
                <button
                  type="button"
                  data-testid="inspector-raster-place-below"
                  aria-pressed={rasterComposite.placement === 'below'}
                  onClick={() => onUpdateRasterComposite({ placement: 'below', visible: true })}
                  className={`px-2 py-1.5 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap ${
                    rasterComposite.placement === 'below'
                      ? 'bg-[#11181C] text-white border-[#11181C]'
                      : 'bg-white text-[#5A6570] border-[#D8DCE0] hover:bg-[#F8F9FA]'
                  }`}
                >
                  Behind Vectors
                </button>
              </div>

              {/* Raster Blend Mode */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[#5A6570]">
                    Raster blend mode
                  </span>
                  {onUploadRasterComposite && (
                    <button
                      type="button"
                      onClick={() => rasterUploadInputRef.current?.click()}
                      className="text-[10.5px] font-medium text-[#1C381D] hover:underline"
                    >
                      Replace PNG
                    </button>
                  )}
                </div>
                <div
                  role="group"
                  aria-label="Raster composite blend mode"
                  className="grid grid-cols-4 gap-1 p-0.5 bg-[#F2F4F6] rounded-md"
                >
                  {LAYER_BLEND_MODES.map((mode) => {
                    const active = activeRasterBlend === mode.id;
                    return (
                      <StudioTooltip
                        key={mode.id}
                        label={`Raster ${mode.label}`}
                        hint={mode.bestForHint}
                      >
                        <button
                          type="button"
                          data-testid={`inspector-raster-blend-${mode.id}`}
                          aria-pressed={active}
                          onClick={() =>
                            onUpdateRasterComposite({
                              blendMode: mode.id,
                              visible: true,
                            })
                          }
                          className={`px-1.5 py-1 text-[11px] font-medium rounded-xs transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-[#11181C] text-white'
                              : 'text-[#5A6570] hover:text-[#11181C] hover:bg-white/80'
                          }`}
                        >
                          {mode.label}
                        </button>
                      </StudioTooltip>
                    );
                  })}
                </div>
                <p
                  data-testid="inspector-raster-blend-hint"
                  className="text-[10.5px] leading-snug text-[#68737D]"
                >
                  {activeRasterBlendMeta.outcomeHint}
                </p>
              </div>

              {/* Raster Opacity */}
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <label htmlFor="inspector-raster-opacity" className="font-medium text-[#5A6570]">
                    Raster opacity
                  </label>
                  <span className="font-mono tabular-nums text-[#11181C]">
                    {Math.round(rasterComposite.opacity * 100)}%
                  </span>
                </div>
                <input
                  id="inspector-raster-opacity"
                  data-testid="inspector-raster-opacity"
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(rasterComposite.opacity * 100)}
                  onChange={(e) =>
                    onUpdateRasterComposite({
                      opacity: Number(e.target.value) / 100,
                      visible: true,
                    })
                  }
                  style={{ accentColor: brand.accentHex }}
                  className="w-full"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Trademark & Output Overrides (Pro mode) */}
      {!isEasyMode && (
      <div className="p-4 border-b border-[#E4E6E8] space-y-2.5" data-testid="inspector-proof-modes-section">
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
      )}

      {/* Export Production Files */}
      <div className="p-4 space-y-2">
        <h2 className="text-xs font-semibold text-[#11181C] mb-2">
          Export Production Assets
        </h2>
        <StudioTooltip
          label="Preview & Download Layered SVG"
          hint="Opens export preview with SVG, PNG, JPEG & WebP options"
        >
          <button
            type="button"
            onClick={onExportSvg}
            style={{ backgroundColor: brand.accentHex }}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white hover:opacity-90 rounded-md transition-opacity"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export Layered SVG (.svg)
          </button>
        </StudioTooltip>

        {onExportSelectedLayerSvgs && (
          <StudioTooltip
            label={
              exportableSelectedCount > 1
                ? `Export ${exportableSelectedCount} Selected Standalone SVGs`
                : 'Export Selected Layer as Standalone SVG'
            }
            hint={
              exportableSelectedCount > 1
                ? `Downloads ${exportableSelectedCount} separate .svg files (one per selected vector layer)`
                : selectedLayer
                  ? `Downloads "${selectedLayer.label}" alone as its own .svg file`
                  : 'Select 1 or more vector layers in the Layer Stack first'
            }
          >
            <button
              type="button"
              data-testid="inspector-export-selected-svg-btn"
              disabled={exportableSelectedCount === 0}
              onClick={onExportSelectedLayerSvgs}
              aria-label={
                exportableSelectedCount > 1
                  ? `Export ${exportableSelectedCount} selected vector layers as standalone SVG files`
                  : selectedLayer
                    ? `Export selected layer ${selectedLayer.label} as standalone SVG file`
                    : 'Export selected vector layer as standalone SVG file'
              }
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#11181C] bg-[#F7F6F2] hover:bg-[#ECEAE4] border border-[#D8DCE0] disabled:opacity-45 disabled:pointer-events-none rounded-md transition-colors whitespace-nowrap tabular-nums"
            >
              <FileDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {exportableSelectedCount > 1
                  ? `Export ${exportableSelectedCount} Selected SVGs (.svg)`
                  : 'Export Selected Layer (.svg)'}
              </span>
            </button>
          </StudioTooltip>
        )}

        <div className="grid grid-cols-2 gap-1.5">
          <StudioTooltip label="Transparent PNG Preview" hint="Tune resolution & format before downloading">
            <button
              type="button"
              onClick={() => onExportPng(true)}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-[11px] font-medium text-[#11181C] bg-[#F2F4F6] hover:bg-[#E6E9EC] rounded-md transition-colors whitespace-nowrap"
            >
              <ImageDown className="w-3.5 h-3.5" aria-hidden="true" />
              PNG Alpha
            </button>
          </StudioTooltip>
          <StudioTooltip label="Solid Proof PNG Preview" hint="Tune background, resolution & quality before downloading">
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

        {!isEasyMode && (
          <StudioTooltip label="Copy sanitized SVG XML" hint="Ready to paste into Figma, Illustrator, or HTML">
            <button
              type="button"
              data-testid="inspector-copy-svg-code-btn"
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
        )}

        {isEasyMode && (
          <p
            data-testid="inspector-easy-mode-note"
            className="text-[11px] text-[#5A6570] pt-1 leading-snug"
          >
            Easy Mode hides blend modes, spot overrides, raster composites, proof modes, and raw XML. Switch to <strong>Pro</strong> in the header to unlock them.
          </p>
        )}
      </div>
    </aside>
  );
}
