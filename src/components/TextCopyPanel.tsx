import { PenTool, RotateCcw, Type } from 'lucide-react';
import type { BrandProfile } from '../data/brandProfiles';
import type { SvgLayerItem, SvgTextItem } from '../utils/svgLayerEngine';
import type { ArtworkMode } from './ArtboardCanvas';
import { StudioTooltip } from './StudioTooltip';

interface TextCopyPanelProps {
  brand: BrandProfile;
  artworkMode: ArtworkMode;
  textItems: SvgTextItem[];
  layers: SvgLayerItem[];
  onSwitchArtworkMode: (mode: ArtworkMode) => void;
  onUpdateText: (textId: string, nextText: string) => void;
  onUpdateFontSize: (textId: string, fontSize: number) => void;
  onSelectLayer: (layerId: string) => void;
}

export function TextCopyPanel({
  brand,
  artworkMode,
  textItems,
  layers,
  onSwitchArtworkMode,
  onUpdateText,
  onUpdateFontSize,
  onSelectLayer,
}: TextCopyPanelProps) {
  const layerNameMap = new Map(layers.map((l) => [l.id, l.label]));
  const editableTexts = textItems.filter(
    (item) => !item.id.endsWith('-shadow')
  );

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="px-4 py-3 border-b border-[#E4E6E8]">
        <h2 className="text-xs font-semibold text-[#11181C]">
          Editable SVG Text Copy
        </h2>
        <p className="text-[11px] text-[#68737D] mt-0.5">
          Edit &lt;text&gt; copy live across {brand.name}.
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {artworkMode === 'exact-pdf' ? (
          <div
            className="p-4 border rounded-md space-y-3"
            style={{
              backgroundColor: brand.accentSoftBg,
              borderColor: brand.accentSoftBorder,
            }}
          >
            <div className="flex items-start gap-2.5">
              <PenTool
                className="w-4 h-4 shrink-0 mt-0.5"
                style={{ color: brand.accentHex }}
                aria-hidden="true"
              />
              <div className="space-y-1">
                <div className="text-xs font-semibold text-[#11181C]">
                  Viewing Exact Bezier Vector Paths
                </div>
                <p className="text-[11px] text-[#5A6570] leading-relaxed">
                  Exact vector mode outlines every letter as cubic Bezier curves for 1:1 print fidelity. Switch to Editable Text Mode to rewrite headings or resize copy—your exact vector layer edits stay preserved when you switch back.
                </p>
              </div>
            </div>
            <StudioTooltip
              label="Switch to Editable Text Mode"
              hint="Enables live typing on wordmarks & editorial subtitles"
            >
              <button
                type="button"
                onClick={() => onSwitchArtworkMode('editable-text')}
                style={{ backgroundColor: brand.accentHex }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white hover:opacity-90 rounded-md transition-opacity"
              >
                <Type className="w-3.5 h-3.5" aria-hidden="true" />
                Switch to Editable Text Mode
              </button>
            </StudioTooltip>
          </div>
        ) : editableTexts.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#68737D]">
            <Type className="w-5 h-5 mx-auto mb-2 text-[#9AA3AC]" aria-hidden="true" />
            No editable &lt;text&gt; elements found in this SVG.
          </div>
        ) : (
          editableTexts.map((item) => {
            const layerLabel = layerNameMap.get(item.layerId) || item.layerId;
            const isModified = item.text !== item.originalText;

            return (
              <div
                key={item.id}
                className="pb-4 border-b border-[#EFEFEF] last:border-b-0 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectLayer(item.layerId)}
                    className="text-xs font-medium text-[#11181C] hover:text-[#1C381D] truncate"
                  >
                    {layerLabel}
                  </button>
                  {isModified && (
                    <StudioTooltip label="Restore original copy" hint={item.originalText}>
                      <button
                        type="button"
                        onClick={() => onUpdateText(item.id, item.originalText)}
                        aria-label={`Reset ${layerLabel} text`}
                        className="inline-flex items-center gap-1 text-[11px] text-[#5A6570] hover:text-[#11181C] shrink-0"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        Reset
                      </button>
                    </StudioTooltip>
                  )}
                </div>

                <label htmlFor={`text-edit-${item.id}`} className="sr-only">
                  {layerLabel} copy
                </label>
                <input
                  id={`text-edit-${item.id}`}
                  type="text"
                  value={item.text}
                  onChange={(e) => onUpdateText(item.id, e.target.value)}
                  className="w-full h-9 px-2.5 text-xs text-[#11181C] bg-[#F8F9FA] border border-[#D8DCE0] rounded-md focus:outline-none focus:border-[#1C381D]"
                />

                {item.fontSize !== null && (
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <label
                      htmlFor={`font-size-${item.id}`}
                      className="text-[11px] text-[#68737D]"
                    >
                      Size
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id={`font-size-${item.id}`}
                        type="range"
                        min={12}
                        max={170}
                        step={1}
                        value={Math.round(item.fontSize)}
                        onChange={(e) =>
                          onUpdateFontSize(item.id, Number(e.target.value))
                        }
                        className="w-28 accent-[#1C381D]"
                      />
                      <span className="w-10 text-right text-[11px] font-mono tabular-nums text-[#5A6570]">
                        {Math.round(item.fontSize)}px
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
