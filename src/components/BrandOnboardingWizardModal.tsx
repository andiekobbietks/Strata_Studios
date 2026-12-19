import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ImagePlus,
  Layers,
  Loader2,
  Sliders,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { NICE_CLASS_CATALOG, type UkipoTm3FilingMeta } from '../data/ukipoKnowledgeHub';
import type { BrandProfile } from '../data/brandProfiles';
import { buildCustomBrandProfile } from '../utils/customBrandFactory';
import {
  traceImageUrlToLayeredSvg,
  type RasterTraceResult,
  type TraceOptions,
} from '../utils/rasterVectorTracer';
import { applyEditionPreset } from '../utils/svgLayerEngine';
import { buildCompiledSvg, parseEditableSvgDocument } from '../utils/svgDomBridge';

interface BrandOnboardingWizardModalProps {
  open: boolean;
  onClose: () => void;
  onComplete: (result: {
    profile: BrandProfile;
    tm3Meta: UkipoTm3FilingMeta;
    tracedSvg: string;
    totalPathCount: number;
  }) => void;
}

const SAMPLE_LOGO_URL = '/assets/aistudio/image_2aadfdf1.png';

export function BrandOnboardingWizardModal({
  open,
  onClose,
  onComplete,
}: BrandOnboardingWizardModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [brandName, setBrandName] = useState<string>('');
  const [tagline, setTagline] = useState<string>('Independent Brand · Studio Edition');
  const [niceClasses, setNiceClasses] = useState<number[]>([25, 35, 42]);

  const [sourceImageUrl, setSourceImageUrl] = useState<string | null>(null);
  const [sourceFileName, setSourceFileName] = useState<string>('');
  const [rawUploadedSvg, setRawUploadedSvg] = useState<string | null>(null);

  const [traceOpts, setTraceOpts] = useState<TraceOptions>({
    plateCount: 3,
    bgThreshold: 235,
    denoiseMinPoints: 8,
    smoothness: 1.1,
  });

  const [isTracing, setIsTracing] = useState<boolean>(false);
  const [traceError, setTraceError] = useState<string | null>(null);
  const [traceResult, setTraceResult] = useState<RasterTraceResult | null>(null);

  const runTrace = useCallback(
    async (imgUrl: string, opts: TraceOptions, name: string) => {
      setIsTracing(true);
      setTraceError(null);
      try {
        const res = await traceImageUrlToLayeredSvg(imgUrl, {
          ...opts,
          brandName: name || 'Client Brand',
        });
        setTraceResult(res);
      } catch (err) {
        setTraceError(
          err instanceof Error ? err.message : 'Unable to trace image into cubic Bezier paths.'
        );
      } finally {
        setIsTracing(false);
      }
    },
    []
  );

  // Re-run trace live when user adjusts calibration sliders on Step 2
  useEffect(() => {
    if (!open || step !== 2 || !sourceImageUrl || rawUploadedSvg) return;
    const timer = window.setTimeout(() => {
      runTrace(sourceImageUrl, traceOpts, brandName);
    }, 160);
    return () => window.clearTimeout(timer);
  }, [open, step, sourceImageUrl, rawUploadedSvg, traceOpts, brandName, runTrace]);

  const handleFileChange = async (file: File) => {
    setTraceError(null);
    setSourceFileName(file.name);
    if (!brandName.trim()) {
      const clean = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      setBrandName(clean.slice(0, 32) || 'New Client Brand');
    }

    if (file.name.toLowerCase().endsWith('.svg') || file.type === 'image/svg+xml') {
      const text = await file.text();
      setRawUploadedSvg(text);
      setSourceImageUrl(null);
      const parsed = parseEditableSvgDocument(text);
      const totalPaths = parsed.layers.reduce((sum, l) => sum + l.pathCount, 0);
      setTraceResult({
        svg: parsed.sanitizedSvg,
        plates: parsed.layers.slice(0, 4).map((l, idx) => ({
          plateId: (['ink', 'green', 'burgundy', 'gold'][idx % 4] as 'ink' | 'green' | 'burgundy' | 'gold'),
          layerId: l.id,
          label: l.label,
          hex: l.fillOverride || ['#0B0B0B', '#1C381D', '#7D1416', '#C7B9A5'][idx % 4],
          pathCount: l.pathCount,
          pixelSharePct: Math.round(100 / Math.max(1, Math.min(4, parsed.layers.length))),
        })),
        totalPathCount: Math.max(1, totalPaths),
        sourceWidth: 800,
        sourceHeight: 640,
      });
      setStep(2);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setRawUploadedSvg(null);
      setSourceImageUrl(dataUrl);
      setStep(2);
    };
    reader.readAsDataURL(file);
  };

  const handleLoadSample = () => {
    setTraceError(null);
    setRawUploadedSvg(null);
    setSourceImageUrl(SAMPLE_LOGO_URL);
    setSourceFileName('sample-monogram-raster.png');
    if (!brandName.trim()) {
      setBrandName('Atelier Kostini Demo');
    }
    setStep(2);
  };

  const toggleClass = (cls: number) => {
    setNiceClasses((prev) =>
      prev.includes(cls) ? prev.filter((c) => c !== cls) : [...prev, cls].sort((a, b) => a - b)
    );
  };

  // Build preview 9-sheet pack on Step 3
  const previewBrand = useMemo(() => {
    if (!traceResult) return null;
    return buildCustomBrandProfile({
      name: brandName.trim() || 'New Client Brand',
      tagline: tagline.trim() || 'Custom Client Brand',
      tracedSvg: traceResult.svg,
      plates: traceResult.plates,
      totalPathCount: traceResult.totalPathCount,
      niceClasses,
    });
  }, [traceResult, brandName, tagline, niceClasses]);

  const previewMiniSheets = useMemo(() => {
    if (!previewBrand || !traceResult || step !== 3) return [];
    const parsed = parseEditableSvgDocument(traceResult.svg);
    return previewBrand.profile.editionPresets.map((preset) => {
      const applied = applyEditionPreset(
        parsed.layers,
        preset.id,
        previewBrand.profile.editionPresets,
        'ink'
      );
      const compiledSvg = buildCompiledSvg(
        parsed.sanitizedSvg,
        applied.layers,
        parsed.textItems,
        applied.settings,
        null,
        true
      );
      return { preset, compiledSvg, settings: applied.settings };
    });
  }, [previewBrand, traceResult, step]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboard-wizard-title"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="bg-white border border-[#D8DCE0] rounded-lg max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-[#E4E6E8] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2
              id="onboard-wizard-title"
              className="font-display text-lg font-bold text-[#11181C]"
            >
              Onboard New Brand &amp; Auto-Trace Logo
            </h2>
            <p className="text-xs text-[#5A6570] mt-0.5">
              Step {step} of 3 ·{' '}
              {step === 1
                ? 'Upload raster logo & set brand identity'
                : step === 2
                  ? 'Calibrate cubic Bezier trace & spot-colour plates'
                  : 'Preview 9-sheet production & UKIPO pack before editing'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close onboarding wizard"
            className="p-1.5 text-[#5A6570] hover:text-[#11181C] hover:bg-[#F2F4F6] rounded-md"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Step Indicator Strip */}
        <div className="px-5 py-2.5 bg-[#FAFBFB] border-b border-[#E4E6E8] grid grid-cols-3 gap-3 text-xs shrink-0">
          {[
            { num: 1, label: '1. Brand & Source Logo' },
            { num: 2, label: '2. Spot-Plate Auto-Trace' },
            { num: 3, label: '3. 9-Sheet Preview' },
          ].map((item) => {
            const active = step === item.num;
            const done = step > item.num;
            return (
              <div
                key={item.num}
                className={`flex items-center gap-2 font-medium ${
                  active ? 'text-[#11181C]' : done ? 'text-[#1C381D]' : 'text-[#8C96A0]'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-mono ${
                    active
                      ? 'bg-[#11181C] text-white'
                      : done
                        ? 'bg-[#1C381D] text-white'
                        : 'bg-[#E4E6E8] text-[#5A6570]'
                  }`}
                >
                  {done ? <Check className="w-3 h-3" /> : item.num}
                </span>
                <span className="truncate">{item.label}</span>
              </div>
            );
          })}
        </div>

        {/* Step Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {step === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label htmlFor="wizard-brand-name" className="block text-xs font-semibold text-[#11181C] mb-1">
                    Client Brand Name
                  </label>
                  <input
                    id="wizard-brand-name"
                    type="text"
                    placeholder="e.g. Studio Valetta or Cardiff Roasters"
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    className="w-full h-9 px-3 text-xs bg-[#F8F9FA] border border-[#D8DCE0] rounded-md focus:outline-none focus:border-[#11181C]"
                  />
                </div>
                <div>
                  <label htmlFor="wizard-tagline" className="block text-xs font-semibold text-[#11181C] mb-1">
                    Brand Descriptor / Tagline
                  </label>
                  <input
                    id="wizard-tagline"
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    className="w-full h-9 px-3 text-xs bg-[#F8F9FA] border border-[#D8DCE0] rounded-md focus:outline-none focus:border-[#11181C]"
                  />
                </div>
                <div>
                  <span className="block text-xs font-semibold text-[#11181C] mb-1.5">
                    UKIPO Nice Classes (Optional)
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {NICE_CLASS_CATALOG.map((nc) => {
                      const active = niceClasses.includes(nc.classNumber);
                      return (
                        <button
                          key={nc.classNumber}
                          type="button"
                          onClick={() => toggleClass(nc.classNumber)}
                          aria-pressed={active}
                          className={`px-2 py-1.5 text-left rounded border text-[11px] transition-colors ${
                            active
                              ? 'bg-[#EEF3EE] border-[#1C381D] text-[#1C381D] font-semibold'
                              : 'bg-white border-[#D8DCE0] text-[#5A6570] hover:bg-[#F8F9FA]'
                          }`}
                        >
                          <span className="font-mono">Cl. {nc.classNumber}</span> · {nc.shortLabel.split(' ')[0]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-4">
                <div className="border-2 border-dashed border-[#CFD5DC] rounded-lg p-6 bg-[#FAFBFB] flex flex-col items-center justify-center text-center flex-1">
                  <ImagePlus className="w-8 h-8 text-[#5A6570] mb-2.5" aria-hidden="true" />
                  <p className="text-sm font-semibold text-[#11181C]">
                    Drop a PNG, JPG, WebP, or SVG logo
                  </p>
                  <p className="text-xs text-[#68737D] mt-1 max-w-xs leading-relaxed">
                    Runs our offline Nostalgia-pipeline sub-pixel cubic Bezier tracer to strip paper backgrounds &amp; faint watermarks and separate clean spot-colour plates.
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileChange(f);
                      e.target.value = '';
                    }}
                  />
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#11181C] hover:bg-[#242F36] rounded-md transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      Choose Logo File
                    </button>
                    <button
                      type="button"
                      data-testid="wizard-load-sample-btn"
                      onClick={handleLoadSample}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#11181C] bg-white border border-[#D8DCE0] hover:bg-[#F2F4F6] rounded-md transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      Try Sample PNG Trace
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              {traceError && (
                <div className="px-3.5 py-2.5 bg-[#FDF2F2] border border-[#E5B8B9] rounded-md text-xs text-[#7D1416]">
                  {traceError}
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
                {/* Calibration Controls */}
                <div className="bg-[#FAFBFB] border border-[#E4E6E8] rounded-md p-4 space-y-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#11181C]">
                    <Sliders className="w-3.5 h-3.5" aria-hidden="true" />
                    Trace &amp; Watermark Cleanup
                  </div>

                  {!rawUploadedSvg ? (
                    <>
                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-[#5A6570]">Spot-colour plates</span>
                          <span className="font-mono font-semibold">{traceOpts.plateCount} plates</span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={4}
                          value={traceOpts.plateCount}
                          onChange={(e) =>
                            setTraceOpts((o) => ({ ...o, plateCount: Number(e.target.value) }))
                          }
                          className="w-full accent-[#1C381D]"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-[#5A6570]">Background / watermark strip</span>
                          <span className="font-mono font-semibold">{traceOpts.bgThreshold}</span>
                        </div>
                        <input
                          type="range"
                          min={180}
                          max={250}
                          value={traceOpts.bgThreshold}
                          onChange={(e) =>
                            setTraceOpts((o) => ({ ...o, bgThreshold: Number(e.target.value) }))
                          }
                          className="w-full accent-[#1C381D]"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-[#5A6570]">Speckle denoise threshold</span>
                          <span className="font-mono font-semibold">{traceOpts.denoiseMinPoints} pts</span>
                        </div>
                        <input
                          type="range"
                          min={4}
                          max={28}
                          value={traceOpts.denoiseMinPoints}
                          onChange={(e) =>
                            setTraceOpts((o) => ({
                              ...o,
                              denoiseMinPoints: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-[#1C381D]"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-[#5A6570]">Bezier curve smoothness</span>
                          <span className="font-mono font-semibold">{traceOpts.smoothness.toFixed(1)} px</span>
                        </div>
                        <input
                          type="range"
                          min={0.6}
                          max={2.4}
                          step={0.1}
                          value={traceOpts.smoothness}
                          onChange={(e) =>
                            setTraceOpts((o) => ({ ...o, smoothness: Number(e.target.value) }))
                          }
                          className="w-full accent-[#1C381D]"
                        />
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-[#5A6570] leading-relaxed">
                      Native SVG detected ({sourceFileName}). Vector paths and groups were preserved directly with zero re-rasterization.
                    </p>
                  )}

                  {/* Extracted Spot Plates List */}
                  {traceResult && (
                    <div className="pt-2 border-t border-[#E4E6E8] space-y-1.5">
                      <span className="text-[11px] font-semibold text-[#11181C]">
                        Detected Layers ({traceResult.plates.length})
                      </span>
                      {traceResult.plates.map((p) => (
                        <div
                          key={p.layerId}
                          className="flex items-center justify-between gap-2 text-[11px]"
                        >
                          <span className="inline-flex items-center gap-1.5 truncate">
                            <span
                              className="w-3 h-3 rounded-xs border border-black/20 shrink-0"
                              style={{ backgroundColor: p.hex }}
                            />
                            <span className="truncate text-[#11181C]">{p.label}</span>
                          </span>
                          <span className="font-mono text-[#68737D] shrink-0">
                            {p.pathCount} paths
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Live Side-by-Side Comparison */}
                <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="border border-[#E4E6E8] rounded-md p-3 flex flex-col bg-white">
                    <div className="flex items-center justify-between text-[11px] text-[#68737D] pb-2 mb-2 border-b border-[#EFEFEF]">
                      <span className="font-medium text-[#11181C] truncate">
                        Source ({sourceFileName || 'Raster'})
                      </span>
                      <span className="font-mono">Original</span>
                    </div>
                    <div className="flex-1 min-h-[240px] flex items-center justify-center bg-[#F6F7F8] rounded p-3">
                      {sourceImageUrl ? (
                        <img
                          src={sourceImageUrl}
                          alt="Uploaded source logo"
                          className="max-h-56 w-auto object-contain"
                        />
                      ) : (
                        <span className="text-xs text-[#68737D]">Direct SVG Upload</span>
                      )}
                    </div>
                  </div>

                  <div className="border border-[#E4E6E8] rounded-md p-3 flex flex-col bg-white">
                    <div className="flex items-center justify-between text-[11px] text-[#68737D] pb-2 mb-2 border-b border-[#EFEFEF]">
                      <span className="font-medium text-[#1C381D]">Layered Cubic Bezier SVG</span>
                      <span className="font-mono tabular-nums">
                        {traceResult ? `${traceResult.totalPathCount} paths` : 'Tracing...'}
                      </span>
                    </div>
                    <div className="flex-1 min-h-[240px] flex items-center justify-center artboard-checkerboard rounded p-3 relative">
                      {isTracing && (
                        <div className="absolute inset-0 bg-white/75 flex items-center justify-center gap-2 text-xs text-[#11181C]">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Tracing contours...
                        </div>
                      )}
                      {traceResult && (
                        <div
                          className="strata-svg-stage w-full h-56 flex items-center justify-center"
                          dangerouslySetInnerHTML={{ __html: traceResult.svg }}
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 3 && previewBrand && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4E6E8]">
                <div>
                  <h3 className="text-sm font-semibold text-[#11181C]">
                    {previewBrand.profile.name} — 9-Sheet Production &amp; UKIPO Preview
                  </h3>
                  <p className="text-xs text-[#5A6570]">
                    {previewBrand.profile.ipoClassesSummary} · Auto-saved to Guest Browser Storage
                  </p>
                </div>
                <span className="text-xs font-mono text-[#68737D]">
                  {traceResult?.totalPathCount ?? 0} cubic Bezier paths · 4 studio mockups ready
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {previewMiniSheets.map(({ preset, compiledSvg, settings }) => (
                  <div
                    key={preset.id}
                    className="border border-[#E4E6E8] rounded-md overflow-hidden bg-white flex flex-col"
                  >
                    <div
                      className={`h-28 p-2 flex items-center justify-center ${
                        settings.checkerboard ? 'artboard-checkerboard' : ''
                      }`}
                      style={
                        settings.checkerboard ? undefined : { backgroundColor: settings.canvasBg }
                      }
                    >
                      <div
                        className="strata-svg-stage w-full h-full flex items-center justify-center"
                        dangerouslySetInnerHTML={{ __html: compiledSvg }}
                      />
                    </div>
                    <div className="px-2.5 py-2 border-t border-[#EFEFEF]">
                      <div className="text-[11px] font-semibold text-[#11181C] truncate">
                        {preset.sheetNumber}. {preset.label}
                      </div>
                      <div className="text-[10px] text-[#68737D] truncate">{preset.subtitle}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-[#E4E6E8] bg-[#FAFBFB] flex items-center justify-between gap-3 shrink-0">
          <div>
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#5A6570] hover:text-[#11181C] hover:bg-[#ECEFF1] rounded-md"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Back
              </button>
            ) : (
              <span className="text-[11px] text-[#68737D]">
                Guest mode · Saved locally &amp; portable via .strata
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs font-medium text-[#5A6570] hover:text-[#11181C] rounded-md"
            >
              Cancel
            </button>

            {step === 2 && (
              <button
                type="button"
                disabled={!traceResult || isTracing}
                data-testid="wizard-next-preview-btn"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#11181C] hover:bg-[#242F36] disabled:opacity-50 rounded-md"
              >
                Preview 9-Sheet Pack
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}

            {step === 3 && previewBrand && traceResult && (
              <button
                type="button"
                data-testid="wizard-create-brand-btn"
                onClick={() => {
                  onComplete({
                    profile: previewBrand.profile,
                    tm3Meta: previewBrand.tm3Meta,
                    tracedSvg: traceResult.svg,
                    totalPathCount: traceResult.totalPathCount,
                  });
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1C381D] hover:bg-[#152B16] rounded-md"
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                Open Brand in Studio
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
