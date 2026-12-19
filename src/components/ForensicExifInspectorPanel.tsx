import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  FileCode2,
  Globe,
  MapPin,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import type {
  CampaignCategory,
  ForensicMetadataReport,
  ReadinessStatus,
} from '../utils/forensicExifEngine';
import { StudioTooltip } from './StudioTooltip';

interface ForensicExifInspectorPanelProps {
  report: ForensicMetadataReport | null;
  loading: boolean;
  audienceMode: 'teen' | 'pro';
  stripExifOnExport: boolean;
  onToggleStripExif: () => void;
}

const CATEGORY_TABS: Array<{ id: CampaignCategory; label: string }> = [
  { id: 'all', label: 'All (10)' },
  { id: 'print-fashion', label: 'Fashion & Print' },
  { id: 'broadcast-ooh', label: 'Super Bowl & OOH' },
  { id: 'interiors-textile', label: 'Interiors' },
  { id: 'digital-social', label: 'Social' },
];

function statusBadgeStyle(status: ReadinessStatus): {
  label: string;
  classes: string;
} {
  switch (status) {
    case 'optimal':
      return {
        label: 'OPTIMAL',
        classes: 'bg-[#E8F5EC] text-[#14532D] border-[#B7E1C4]',
      };
    case 'vector-solved':
      return {
        label: 'VECTOR SOLVED',
        classes: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
      };
    case 'upscale':
      return {
        label: 'UPSCALE',
        classes: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
      };
    default:
      return {
        label: 'LOW RES',
        classes: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
      };
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ForensicExifInspectorPanel({
  report,
  loading,
  audienceMode,
  stripExifOnExport,
  onToggleStripExif,
}: ForensicExifInspectorPanelProps) {
  const [category, setCategory] = useState<CampaignCategory>('all');
  const [expandedChannelId, setExpandedChannelId] = useState<string | null>(
    'vogue-fashion-editorial'
  );
  const [copiedHash, setCopiedHash] = useState(false);
  const [sectionsOpen, setSectionsOpen] = useState({
    camera: true,
    geometry: true,
    privacy: true,
    campaigns: true,
  });

  const filteredCampaigns = useMemo(() => {
    if (!report) return [];
    if (category === 'all') return report.campaigns;
    return report.campaigns.filter((c) => c.category === category);
  }, [report, category]);

  const handleCopySha = () => {
    if (!report) return;
    navigator.clipboard?.writeText(report.sha256).then(() => {
      setCopiedHash(true);
      window.setTimeout(() => setCopiedHash(false), 1800);
    });
  };

  if (loading && !report) {
    return (
      <div
        data-tour="forensic-exif-panel"
        className="bg-white border border-[#E4E6E8] rounded-lg p-4 space-y-3"
      >
        <div className="h-4 w-44 bg-[#ECEEF0] rounded animate-pulse" />
        <div className="h-24 w-full bg-[#F6F7F8] rounded animate-pulse" />
        <div className="h-32 w-full bg-[#F6F7F8] rounded animate-pulse" />
      </div>
    );
  }

  if (!report) {
    return (
      <div
        data-tour="forensic-exif-panel"
        className="bg-white border border-[#E4E6E8] rounded-lg p-5 text-xs text-[#5A6570]"
      >
        Upload any photo, scan, or PDF to inspect full EXIF, camera origin, ICC color profile, and
        global marketing campaign readiness.
      </div>
    );
  }

  return (
    <section
      aria-label="Forensic File Info, EXIF and Commercial Campaign Readiness"
      data-tour="forensic-exif-panel"
      data-testid="forensic-exif-panel"
      className="bg-white border border-[#E4E6E8] rounded-lg overflow-hidden flex flex-col"
    >
      {/* Adobe Bridge-inspired Dark Architectural Header Strip (Flat, Zero Gradients) */}
      <div className="bg-[#18181B] text-white px-4 py-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#A1A1AA]">
            <FileCode2 className="w-3.5 h-3.5 text-[#60A5FA]" aria-hidden="true" />
            <span>Forensic File Info · EXIF & Campaign Audit</span>
          </div>
          <h3 className="text-sm font-semibold text-white truncate mt-0.5">
            {report.image.fileName}
          </h3>
        </div>
        <StudioTooltip
          label="Raw vs. Vector Campaign Score"
          hint="Shows how many of the 10 commercial channels pass raw vs. after Strata vector layering."
          side="left"
        >
          <div className="shrink-0 bg-[#27272A] border border-[#3F3F46] rounded px-2.5 py-1.5 text-right">
            <div className="text-[9px] font-mono uppercase text-[#A1A1AA]">Campaign Fit</div>
            <div className="text-xs font-mono font-bold tabular-nums text-white">
              {report.overallRawScorePct}% →{' '}
              <span className="text-[#4ADE80]">{report.overallUpgradedScorePct}%</span>
            </div>
          </div>
        </StudioTooltip>
      </div>

      {/* 1. Device Origin & EXIF Camera Forensics */}
      <div className="border-b border-[#E4E6E8]">
        <button
          type="button"
          onClick={() => setSectionsOpen((s) => ({ ...s, camera: !s.camera }))}
          aria-expanded={sectionsOpen.camera}
          className="w-full px-4 py-2.5 bg-[#F7F6F2] hover:bg-[#EFECE6] flex items-center justify-between text-left transition-colors min-h-[44px]"
        >
          <span className="flex items-center gap-2 text-xs font-semibold text-[#18181B]">
            {report.camera.isIphoneOrigin ? (
              <Smartphone className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
            ) : (
              <Camera className="w-3.5 h-3.5 text-[#18181B]" aria-hidden="true" />
            )}
            Origin & Camera EXIF Metadata
          </span>
          {sectionsOpen.camera ? (
            <ChevronDown className="w-4 h-4 text-[#5A6570]" aria-hidden="true" />
          ) : (
            <ChevronRight className="w-4 h-4 text-[#5A6570]" aria-hidden="true" />
          )}
        </button>

        {sectionsOpen.camera && (
          <div className="p-4 space-y-3 text-xs">
            <div
              className={`p-3 rounded border ${
                report.camera.isIphoneOrigin
                  ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1E3A8A]'
                  : 'bg-[#F8F9FA] border-[#E4E6E8] text-[#18181B]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{report.camera.originBadge}</span>
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-current/20">
                  {report.camera.isIphoneOrigin ? 'iOS / iPhone' : report.image.exifPresent ? 'EXIF Verified' : 'No Camera EXIF'}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed opacity-90">
                {report.camera.originReasoning}
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-[11px]">
              <div className="border-b border-[#F1F2F4] pb-1.5">
                <dt className="text-[#68737D] text-[10px] uppercase font-mono">Make / Model</dt>
                <dd className="font-medium text-[#18181B] mt-0.5 truncate">
                  {[report.camera.make, report.camera.model].filter(Boolean).join(' ') ||
                    (report.camera.isIphoneOrigin ? 'Apple iPhone (iOS PDF)' : 'Not embedded')}
                </dd>
              </div>
              <div className="border-b border-[#F1F2F4] pb-1.5">
                <dt className="text-[#68737D] text-[10px] uppercase font-mono">Capture Timestamp</dt>
                <dd className="font-mono text-[#18181B] mt-0.5 truncate">
                  {report.camera.captureDate || 'Stripped by export'}
                </dd>
              </div>
              <div className="border-b border-[#F1F2F4] pb-1.5">
                <dt className="text-[#68737D] text-[10px] uppercase font-mono">Lens / Focal</dt>
                <dd className="font-mono text-[#18181B] mt-0.5 truncate">
                  {report.camera.lensModel || report.camera.focalLengthMm || '—'}
                </dd>
              </div>
              <div className="border-b border-[#F1F2F4] pb-1.5">
                <dt className="text-[#68737D] text-[10px] uppercase font-mono">Exposure / ISO</dt>
                <dd className="font-mono text-[#18181B] mt-0.5 truncate">
                  {[report.camera.aperture, report.camera.exposureTime, report.camera.iso ? `ISO ${report.camera.iso}` : null]
                    .filter(Boolean)
                    .join(' · ') || '—'}
                </dd>
              </div>
              {report.image.pdfProducer && (
                <div className="col-span-2 border-b border-[#F1F2F4] pb-1.5">
                  <dt className="text-[#68737D] text-[10px] uppercase font-mono">
                    PDF Producer / Creator
                  </dt>
                  <dd className="font-mono text-[#18181B] mt-0.5 break-all">
                    {report.image.pdfProducer}
                    {report.image.pdfCreator ? ` · ${report.image.pdfCreator}` : ''}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        )}
      </div>

      {/* 2. Resolution, Color Space & Compression Telemetry */}
      <div className="border-b border-[#E4E6E8]">
        <button
          type="button"
          onClick={() => setSectionsOpen((s) => ({ ...s, geometry: !s.geometry }))}
          aria-expanded={sectionsOpen.geometry}
          className="w-full px-4 py-2.5 bg-[#F7F6F2] hover:bg-[#EFECE6] flex items-center justify-between text-left transition-colors min-h-[44px]"
        >
          <span className="text-xs font-semibold text-[#18181B]">
            Resolution, Color Space & Bit Depth
          </span>
          {sectionsOpen.geometry ? (
            <ChevronDown className="w-4 h-4 text-[#5A6570]" aria-hidden="true" />
          ) : (
            <ChevronRight className="w-4 h-4 text-[#5A6570]" aria-hidden="true" />
          )}
        </button>

        {sectionsOpen.geometry && (
          <div className="p-4 space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-[#F8F9FA] border border-[#E4E6E8] rounded p-2">
                <div className="text-[9px] font-mono uppercase text-[#68737D]">Dimensions</div>
                <div className="text-xs font-mono font-bold tabular-nums text-[#18181B] mt-0.5">
                  {report.image.widthPx}×{report.image.heightPx}
                </div>
              </div>
              <div className="bg-[#F8F9FA] border border-[#E4E6E8] rounded p-2">
                <div className="text-[9px] font-mono uppercase text-[#68737D]">Megapixels</div>
                <div className="text-xs font-mono font-bold tabular-nums text-[#18181B] mt-0.5">
                  {report.image.megapixels} MP
                </div>
              </div>
              <div className="bg-[#F8F9FA] border border-[#E4E6E8] rounded p-2">
                <div className="text-[9px] font-mono uppercase text-[#68737D]">File Size</div>
                <div className="text-xs font-mono font-bold tabular-nums text-[#18181B] mt-0.5">
                  {formatBytes(report.image.fileSizeBytes)}
                </div>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
              <div>
                <dt className="text-[#68737D] text-[10px] font-mono uppercase">Color Space</dt>
                <dd className="font-medium text-[#18181B]">{report.image.colorSpace}</dd>
              </div>
              <div>
                <dt className="text-[#68737D] text-[10px] font-mono uppercase">Aspect Ratio</dt>
                <dd className="font-mono text-[#18181B]">{report.image.aspectRatioLabel}</dd>
              </div>
              <div>
                <dt className="text-[#68737D] text-[10px] font-mono uppercase">Depth / Channels</dt>
                <dd className="font-mono text-[#18181B]">
                  {report.image.bitDepth}-bit × {report.image.channels} ch
                </dd>
              </div>
              <div>
                <dt className="text-[#68737D] text-[10px] font-mono uppercase">Embedded DPI</dt>
                <dd className="font-mono text-[#18181B]">
                  {report.image.dpiX ? `${report.image.dpiX} × ${report.image.dpiY} DPI` : '72 DPI (Screen default)'}
                </dd>
              </div>
            </dl>

            <p className="text-[11px] text-[#5A6570] bg-[#FAF9F6] border border-[#E4E6E8] rounded p-2.5 leading-relaxed">
              {report.image.compressionNote}
            </p>
          </div>
        )}
      </div>

      {/* 3. SHA-256 Cryptographic Fingerprint & GPS Privacy Control */}
      <div className="border-b border-[#E4E6E8]">
        <button
          type="button"
          onClick={() => setSectionsOpen((s) => ({ ...s, privacy: !s.privacy }))}
          aria-expanded={sectionsOpen.privacy}
          className="w-full px-4 py-2.5 bg-[#F7F6F2] hover:bg-[#EFECE6] flex items-center justify-between text-left transition-colors min-h-[44px]"
        >
          <span className="flex items-center gap-2 text-xs font-semibold text-[#18181B]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#1C381D]" aria-hidden="true" />
            SHA-256 Provenance & GPS Privacy
          </span>
          {sectionsOpen.privacy ? (
            <ChevronDown className="w-4 h-4 text-[#5A6570]" aria-hidden="true" />
          ) : (
            <ChevronRight className="w-4 h-4 text-[#5A6570]" aria-hidden="true" />
          )}
        </button>

        {sectionsOpen.privacy && (
          <div className="p-4 space-y-2.5 text-[11px]">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-mono text-[10px] uppercase text-[#68737D]">
                  Original File SHA-256 Fingerprint
                </span>
                <button
                  type="button"
                  onClick={handleCopySha}
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#1D4ED8] hover:underline"
                >
                  {copiedHash ? (
                    <>
                      <Check className="w-3 h-3" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" aria-hidden="true" />
                      Copy Hash
                    </>
                  )}
                </button>
              </div>
              <code className="block font-mono text-[10px] bg-[#F6F7F8] border border-[#E4E6E8] rounded px-2.5 py-1.5 text-[#18181B] break-all select-all">
                {report.sha256}
              </code>
            </div>

            <div
              className={`p-2.5 rounded border flex items-start gap-2 ${
                report.gps.hasGps
                  ? 'bg-[#FEF3C7] border-[#FDE68A] text-[#92400E]'
                  : 'bg-[#F0FDF4] border-[#BBF7D0] text-[#14532D]'
              }`}
            >
              {report.gps.hasGps ? (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <MapPin className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <div className="font-semibold">
                  {report.gps.hasGps
                    ? `GPS Coordinates Embedded (${report.gps.latitude}, ${report.gps.longitude})`
                    : 'GPS Location Clean (Not Embedded)'}
                </div>
                <p className="text-[11px] opacity-90 mt-0.5">{report.gps.privacySummary}</p>
              </div>
            </div>

            <label className="flex items-center justify-between gap-2 pt-1 cursor-pointer">
              <span className="text-[11px] font-medium text-[#18181B]">
                Strip EXIF & GPS tags on exported PNG/Tiles
              </span>
              <input
                type="checkbox"
                checked={stripExifOnExport}
                onChange={onToggleStripExif}
                className="w-4 h-4 accent-[#1C381D]"
              />
            </label>
          </div>
        )}
      </div>

      {/* 4. Global Commercial & Marketing Campaign Readiness Matrix */}
      <div>
        <button
          type="button"
          onClick={() => setSectionsOpen((s) => ({ ...s, campaigns: !s.campaigns }))}
          aria-expanded={sectionsOpen.campaigns}
          className="w-full px-4 py-2.5 bg-[#F7F6F2] hover:bg-[#EFECE6] flex items-center justify-between text-left transition-colors min-h-[44px]"
        >
          <span className="flex items-center gap-2 text-xs font-semibold text-[#18181B]">
            <Globe className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
            Commercial Campaign Matrix (Fashion, Super Bowl, OOH & Print)
          </span>
          {sectionsOpen.campaigns ? (
            <ChevronDown className="w-4 h-4 text-[#5A6570]" aria-hidden="true" />
          ) : (
            <ChevronRight className="w-4 h-4 text-[#5A6570]" aria-hidden="true" />
          )}
        </button>

        {sectionsOpen.campaigns && (
          <div className="p-4 space-y-3">
            {/* Flat visual progress comparison */}
            <div className="bg-[#FAF9F6] border border-[#E4E6E8] rounded p-3 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#5A6570]">Raw Phone Photo Readiness</span>
                <span className="font-mono font-semibold tabular-nums text-[#18181B]">
                  {report.overallRawScorePct}%
                </span>
              </div>
              <div className="w-full h-2 bg-[#E4E6E8] rounded overflow-hidden">
                <div
                  className="h-full bg-[#B45309]"
                  style={{ width: `${Math.max(4, report.overallRawScorePct)}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] pt-1">
                <span className="font-semibold text-[#1C381D] flex items-center gap-1">
                  <Sparkles className="w-3 h-3" aria-hidden="true" />
                  With Strata Layered Vector Master
                </span>
                <span className="font-mono font-bold tabular-nums text-[#1C381D]">
                  {report.overallUpgradedScorePct}%
                </span>
              </div>
              <div className="w-full h-2 bg-[#E4E6E8] rounded overflow-hidden">
                <div
                  className="h-full bg-[#1C381D]"
                  style={{ width: `${report.overallUpgradedScorePct}%` }}
                />
              </div>
            </div>

            {/* Category filter tabs */}
            <div
              role="tablist"
              aria-label="Filter campaign channels"
              className="flex flex-wrap gap-1.5"
            >
              {CATEGORY_TABS.map((tab) => {
                const active = category === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(tab.id)}
                    className={`px-2.5 py-1.5 rounded text-[11px] font-medium border transition-colors min-h-[34px] ${
                      active
                        ? 'bg-[#18181B] text-white border-[#18181B]'
                        : 'bg-white text-[#5A6570] border-[#D8DCE0] hover:text-[#18181B]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Channel readiness accordion rows */}
            <div className="space-y-2">
              {filteredCampaigns.map((item) => {
                const isExpanded = expandedChannelId === item.id;
                const rawBadge = statusBadgeStyle(item.rawStatus);
                const upgBadge = statusBadgeStyle(item.upgradedStatus);
                return (
                  <div
                    key={item.id}
                    data-testid={`campaign-row-${item.id}`}
                    className="border border-[#E4E6E8] rounded-md overflow-hidden bg-white"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedChannelId(isExpanded ? null : item.id)
                      }
                      aria-expanded={isExpanded}
                      className="w-full px-3 py-2.5 flex items-start justify-between gap-2 text-left hover:bg-[#FAF9F6] transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#18181B] leading-snug">
                          {item.channel}
                        </div>
                        <div className="text-[10px] text-[#68737D] truncate mt-0.5">
                          {item.industryExample}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 pt-0.5">
                        <span
                          className={`text-[9px] font-mono font-semibold px-1.5 py-0.5 rounded border ${rawBadge.classes}`}
                        >
                          Raw: {rawBadge.label}
                        </span>
                        <span
                          className={`text-[9px] font-mono font-semibold px-1.5 py-0.5 rounded border ${upgBadge.classes}`}
                        >
                          {upgBadge.label}
                        </span>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="px-3 pb-3 pt-2 border-t border-[#F1F2F4] bg-[#FAF9F6] space-y-2 text-[11px]">
                        <p className="text-[#18181B] leading-relaxed">
                          {audienceMode === 'teen' ? item.summaryPlain : item.summaryPro}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 font-mono text-[10px] text-[#5A6570]">
                          <div>
                            <strong className="text-[#18181B]">Min Spec:</strong>{' '}
                            {item.requiredMinPx}
                          </div>
                          <div>
                            <strong className="text-[#18181B]">Color:</strong>{' '}
                            {item.requiredColorSpace}
                          </div>
                        </div>
                        <div className="flex items-start gap-1.5 text-[11px] font-medium text-[#1C381D] bg-[#E8F5EC] border border-[#B7E1C4] rounded px-2.5 py-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{item.recommendedAction}</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
