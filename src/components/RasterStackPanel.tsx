import { Download, Eye, EyeOff, Layers, Loader2, Scissors } from 'lucide-react';
import {
  LAYER_BLEND_MODES,
  normalizeLayerBlendMode,
  type LayerBlendMode,
} from '../utils/svgLayerEngine';

export interface RasterLayerItem {
  index: number;
  name: string;
  dataUrl: string;
  mimeType: string;
  visible: boolean;
  opacity: number;
  blendMode?: LayerBlendMode;
}

interface RasterStackPanelProps {
  rasterLayers: RasterLayerItem[];
  cutoutDataUrl: string | null;
  isGenerating: 'svg' | 'raster' | 'cutout' | null;
  onToggleLayer: (index: number) => void;
  onChangeOpacity: (index: number, opacity: number) => void;
  onChangeBlendMode?: (index: number, blendMode: LayerBlendMode) => void;
  onGenerateRasterLayers: () => void;
  onGenerateCutout: () => void;
}

function downloadDataUrl(dataUrl: string, filename: string) {
  const anchor = document.createElement('a');
  anchor.href = dataUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export function RasterStackPanel({
  rasterLayers,
  cutoutDataUrl,
  isGenerating,
  onToggleLayer,
  onChangeOpacity,
  onChangeBlendMode,
  onGenerateRasterLayers,
  onGenerateCutout,
}: RasterStackPanelProps) {
  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-[#E4E6E8]">
        <h2 className="text-xs font-semibold text-[#11181C]">
          RGBA Raster Layers &amp; Cutout
        </h2>
        <p className="text-[11px] text-[#68737D] mt-0.5">
          Full-canvas transparent PNG layers decomposed via Nano Banana 3.
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {cutoutDataUrl && (
          <div className="border border-[#E4E6E8] rounded-md overflow-hidden bg-white">
            <div className="px-3 py-2 border-b border-[#E4E6E8] flex items-center justify-between">
              <span className="text-xs font-medium text-[#11181C]">
                Transparent Alpha Cutout
              </span>
              <button
                type="button"
                onClick={() =>
                  downloadDataUrl(cutoutDataUrl, 'nostalgia-d-italia-cutout.png')
                }
                aria-label="Download transparent cutout PNG"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1C381D] hover:underline"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                PNG
              </button>
            </div>
            <div className="p-3 artboard-checkerboard">
              <img
                src={cutoutDataUrl}
                alt="Transparent alpha cutout output"
                className="w-full h-40 object-contain"
              />
            </div>
          </div>
        )}

        {rasterLayers.length === 0 ? (
          <div className="py-6 text-center space-y-3">
            <Layers className="w-6 h-6 mx-auto text-[#9AA3AC]" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#11181C]">
                No raster layers decomposed yet
              </p>
              <p className="text-[11px] text-[#68737D] leading-relaxed">
                Select any sheet from the PDF Sheets tab and extract 5 full-canvas transparent PNG layers or an alpha cutout.
              </p>
            </div>
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                disabled={isGenerating !== null}
                onClick={onGenerateRasterLayers}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white bg-[#1C381D] hover:bg-[#152B16] disabled:opacity-60 rounded-md transition-colors"
              >
                {isGenerating === 'raster' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                Decompose Current Sheet
              </button>
              <button
                type="button"
                disabled={isGenerating !== null}
                onClick={onGenerateCutout}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#11181C] bg-[#F2F4F6] hover:bg-[#E6E9EC] disabled:opacity-60 rounded-md transition-colors"
              >
                {isGenerating === 'cutout' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Scissors className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                Extract Transparent Cutout
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {rasterLayers.map((layer) => {
              const activeBlend = normalizeLayerBlendMode(layer.blendMode);
              return (
                <div
                  key={layer.index}
                  className="border border-[#E4E6E8] rounded-md bg-white overflow-hidden"
                >
                  <div className="px-2.5 py-2 flex items-center gap-2 border-b border-[#EFEFEF]">
                    <button
                      type="button"
                      onClick={() => onToggleLayer(layer.index)}
                      aria-label={
                        layer.visible ? `Hide ${layer.name}` : `Show ${layer.name}`
                      }
                      className="p-1 text-[#1C381D] hover:bg-black/5 rounded"
                    >
                      {layer.visible ? (
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5 text-[#9AA3AC]" aria-hidden="true" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-[#11181C] truncate">
                        {layer.index}. {layer.name}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        downloadDataUrl(
                          layer.dataUrl,
                          `layer-${layer.index}-${layer.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`
                        )
                      }
                      aria-label={`Download ${layer.name} PNG`}
                      className="p-1 text-[#5A6570] hover:text-[#11181C] rounded"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="p-2 space-y-2">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 shrink-0 artboard-checkerboard border border-[#E4E6E8] rounded-xs overflow-hidden">
                        <img
                          src={layer.dataUrl}
                          alt={layer.name}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between text-[11px] text-[#68737D] mb-1">
                          <span>Opacity</span>
                          <span className="font-mono tabular-nums">
                            {Math.round(layer.opacity * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={Math.round(layer.opacity * 100)}
                          onChange={(e) =>
                            onChangeOpacity(layer.index, Number(e.target.value) / 100)
                          }
                          aria-label={`${layer.name} opacity`}
                          className="w-full accent-[#1C381D]"
                        />
                      </div>
                    </div>
                    {onChangeBlendMode && (
                      <div
                        role="group"
                        aria-label={`${layer.name} blend mode`}
                        className="grid grid-cols-4 gap-1 p-0.5 bg-[#F2F4F6] rounded-md"
                      >
                        {LAYER_BLEND_MODES.map((mode) => (
                          <button
                            key={mode.id}
                            type="button"
                            aria-pressed={activeBlend === mode.id}
                            onClick={() => onChangeBlendMode(layer.index, mode.id)}
                            className={`px-1 py-0.5 text-[10px] font-medium rounded-xs transition-colors whitespace-nowrap ${
                              activeBlend === mode.id
                                ? 'bg-[#11181C] text-white'
                                : 'text-[#5A6570] hover:text-[#11181C]'
                            }`}
                          >
                            {mode.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
