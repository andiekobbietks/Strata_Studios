import { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  FileCheck2,
  MessageSquare,
  Share2,
  X,
} from 'lucide-react';
import { buildShareReviewUrl } from '../utils/shareReviewLink';
import type { BrandProfile } from '../data/brandProfiles';
import type {
  ClientApprovalRecord,
  UkipoTm3FilingMeta,
} from '../data/ukipoKnowledgeHub';
import type { PrintPreflightReport } from '../utils/printPreflightEngine';
import {
  applyEditionPreset,
  type SvgLayerItem,
  type SvgTextItem,
} from '../utils/svgLayerEngine';
import { buildCompiledSvg } from '../utils/svgDomBridge';

interface ClientPitchModalProps {
  open: boolean;
  brand: BrandProfile;
  baseSvg: string;
  layers: SvgLayerItem[];
  textItems: SvgTextItem[];
  tm3Meta: UkipoTm3FilingMeta;
  preflightReport: PrintPreflightReport;
  approval: ClientApprovalRecord;
  onClose: () => void;
  onSaveApproval: (next: ClientApprovalRecord) => void;
  onGenerateLiveUkipoPdf: () => void;
}

export function ClientPitchModal({
  open,
  brand,
  baseSvg,
  layers,
  textItems,
  tm3Meta,
  preflightReport,
  approval,
  onClose,
  onSaveApproval,
  onGenerateLiveUkipoPdf,
}: ClientPitchModalProps) {
  const [reviewerName, setReviewerName] = useState(approval.reviewerName);
  const [reviewerRole, setReviewerRole] = useState(approval.reviewerRole);
  const [notes, setNotes] = useState(approval.notes);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);

  const defaultPlate = brand.id === 'sharon' || brand.isCustom ? 'ink' : 'green';

  const proofSvgs = useMemo(() => {
    if (!open) return null;
    const masterApplied = applyEditionPreset(
      layers,
      'billboard-full',
      brand.editionPresets,
      defaultPlate
    );
    const darkApplied = applyEditionPreset(
      layers,
      'tee-forest',
      brand.editionPresets,
      defaultPlate
    );
    const ukipoApplied = applyEditionPreset(
      layers,
      'ukipo-bw',
      brand.editionPresets,
      defaultPlate
    );
    return {
      master: buildCompiledSvg(baseSvg, masterApplied.layers, textItems, masterApplied.settings, null, true),
      dark: buildCompiledSvg(baseSvg, darkApplied.layers, textItems, darkApplied.settings, null, true),
      darkBg: darkApplied.settings.canvasBg,
      ukipo: buildCompiledSvg(baseSvg, ukipoApplied.layers, textItems, ukipoApplied.settings, null, true),
    };
  }, [open, baseSvg, layers, textItems, brand.editionPresets, defaultPlate]);

  if (!open || !proofSvgs) return null;

  const commitApproval = (status: ClientApprovalRecord['status']) => {
    const next: ClientApprovalRecord = {
      status,
      reviewerName: reviewerName.trim() || `${brand.name} Client Reviewer`,
      reviewerRole: reviewerRole.trim() || 'Brand Owner',
      notes: notes.trim(),
      updatedAt: new Date().toISOString(),
    };
    onSaveApproval(next);
    setSavedBanner(
      status === 'approved'
        ? 'Client sign-off recorded as Approved for Print & UKIPO Filing.'
        : 'Revision notes saved to brand project.'
    );
  };

  const handleCopyReviewLink = async () => {
    setShareError(null);
    try {
      const mappedStatus =
        approval.status === 'approved'
          ? 'approved'
          : approval.status === 'revisions'
            ? 'changes-requested'
            : 'pending';
      const url = buildShareReviewUrl(window.location.href, {
        v: 1,
        brandId: brand.id,
        brandName: brand.name,
        subtitle: brand.tagline,
        approvalStatus: mappedStatus,
        tm3Applicant: tm3Meta.applicantName,
        tm3MarkTitle: tm3Meta.markTitle,
        niceClasses: tm3Meta.niceClasses,
        preflightPass: preflightReport.passCount,
        preflightTotal: preflightReport.checks.length,
        primaryHex: brand.accentHex,
        accentHex: brand.accentHex,
        sharedAt: new Date().toISOString(),
        note: notes.trim() || undefined,
      });
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      }
      setShareCopied(true);
      setSavedBanner('Read-only client review link copied. Opening this URL displays a read-only proof banner.');
      setTimeout(() => setShareCopied(false), 2400);
    } catch (err) {
      setShareError(err instanceof Error ? err.message : 'Could not build share link.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="client-pitch-title"
      className="fixed inset-0 z-50 bg-[#F6F7F8] overflow-y-auto flex flex-col"
    >
      {/* Clean Presentation Header */}
      <div className="sticky top-0 z-10 h-14 bg-white border-b border-[#E4E6E8] px-4 lg:px-8 flex items-center justify-between gap-4 shrink-0">
        <div className="min-w-0">
          <h1
            id="client-pitch-title"
            className="font-display text-lg font-bold text-[#11181C] truncate"
          >
            {brand.name} · Client Presentation &amp; Sign-Off
          </h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="copy-review-link-btn"
            onClick={handleCopyReviewLink}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#11181C] bg-white border border-[#CBD2D9] hover:border-[#11181C] rounded-md whitespace-nowrap"
          >
            {shareCopied ? (
              <Check className="w-3.5 h-3.5 text-[#1C381D]" aria-hidden="true" />
            ) : (
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            {shareCopied ? 'Link Copied' : 'Copy Review Link'}
          </button>
          <button
            type="button"
            onClick={onGenerateLiveUkipoPdf}
            style={{ backgroundColor: brand.accentHex }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 rounded-md whitespace-nowrap"
          >
            <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
            Download Live UKIPO PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Exit client presentation"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#11181C] bg-[#F2F4F6] hover:bg-[#E4E8EC] rounded-md"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            Exit Pitch
          </button>
        </div>
      </div>

      {/* Presentation Deck Body */}
      <div className="max-w-5xl w-full mx-auto px-4 lg:px-8 py-8 space-y-10">
        {/* Hero Intro */}
        <section className="space-y-2">
          <p className="text-xs font-mono text-[#68737D]">
            Brand Identity Proof · {tm3Meta.jurisdiction} · Classes {tm3Meta.niceClasses.join(', ')}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#11181C] tracking-tight text-balance">
            {brand.name} Production &amp; Trademark Filing Showcase
          </h2>
          <p className="text-sm text-[#5A6570] max-w-2xl leading-relaxed">
            {brand.tagline}. Every mark below renders live from pure cubic Bezier vector paths—verified for screenprint separations, studio mockups, and UKIPO TM3 submission.
          </p>
        </section>

        {/* 1. Light, Dark & UKIPO Monochrome Lockup Triptych */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-[#E4E6E8] rounded-md overflow-hidden flex flex-col">
            <div className="h-56 p-6 flex items-center justify-center bg-white">
              <div
                className="strata-svg-stage w-full h-full flex items-center justify-center"
                dangerouslySetInnerHTML={{ __html: proofSvgs.master }}
              />
            </div>
            <div className="px-4 py-3 border-t border-[#EFEFEF]">
              <div className="text-xs font-semibold text-[#11181C]">Sheet 1 · Full-Colour Master</div>
              <div className="text-[11px] text-[#68737D]">Primary print &amp; editorial identity</div>
            </div>
          </div>

          <div className="bg-white border border-[#E4E6E8] rounded-md overflow-hidden flex flex-col">
            <div
              className="h-56 p-6 flex items-center justify-center"
              style={{ backgroundColor: proofSvgs.darkBg }}
            >
              <div
                className="strata-svg-stage w-full h-full flex items-center justify-center"
                dangerouslySetInnerHTML={{ __html: proofSvgs.dark }}
              />
            </div>
            <div className="px-4 py-3 border-t border-[#EFEFEF]">
              <div className="text-xs font-semibold text-[#11181C]">Sheet 3 · Reversed Dark Apparel</div>
              <div className="text-[11px] text-[#68737D]">1-screen plastisol / DTF garment proof</div>
            </div>
          </div>

          <div className="bg-white border border-[#E4E6E8] rounded-md overflow-hidden flex flex-col">
            <div className="h-56 p-6 flex items-center justify-center bg-white">
              <div
                className="strata-svg-stage w-full h-full flex items-center justify-center"
                dangerouslySetInnerHTML={{ __html: proofSvgs.ukipo }}
              />
            </div>
            <div className="px-4 py-3 border-t border-[#EFEFEF]">
              <div className="text-xs font-semibold text-[#11181C]">Sheet 9 · UKIPO TM3 Solid B&amp;W</div>
              <div className="text-[11px] text-[#68737D]">100% black zero-raster filing vector</div>
            </div>
          </div>
        </section>

        {/* 2. Studio Applications Strip */}
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-[#11181C]">Real-World Brand Applications</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {brand.mockupScenes
              .filter((s) => !s.isWebReplica)
              .slice(0, 4)
              .map((scene) => (
                <div
                  key={scene.id}
                  className="bg-white border border-[#E4E6E8] rounded-md overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-[4/3] bg-[#E6E2DC] overflow-hidden">
                    <img
                      src={scene.imageSrc}
                      alt={scene.label}
                      className="w-full h-full object-cover"
                    />
                    <div
                      className="strata-svg-stage absolute pointer-events-none"
                      style={{
                        left: `${scene.placement.centerX}%`,
                        top: `${scene.placement.centerY}%`,
                        width: `${scene.placement.widthPct}%`,
                        transform: `translate(-50%, -50%)${
                          scene.placement.rotateDeg ? ` rotate(${scene.placement.rotateDeg}deg)` : ''
                        }`,
                        mixBlendMode: scene.blendMode === 'multiply' ? 'multiply' : 'normal',
                        opacity: scene.crestOpacity,
                      }}
                      dangerouslySetInnerHTML={{ __html: proofSvgs.master }}
                    />
                  </div>
                  <div className="px-3 py-2.5 border-t border-[#EFEFEF]">
                    <div className="text-xs font-semibold text-[#11181C] truncate">
                      {scene.shortLabel}
                    </div>
                    <div className="text-[11px] text-[#68737D] truncate">{scene.subtitle}</div>
                  </div>
                </div>
              ))}
          </div>
        </section>

        {/* 3. Preflight & UKIPO Filing Summary */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white border border-[#E4E6E8] rounded-md p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#11181C]">UKIPO TM3 Filing Summary</h3>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between gap-4 py-1 border-b border-[#F2F4F6]">
                <dt className="text-[#68737D]">Applicant</dt>
                <dd className="font-medium text-[#11181C] text-right">{tm3Meta.applicantName}</dd>
              </div>
              <div className="flex justify-between gap-4 py-1 border-b border-[#F2F4F6]">
                <dt className="text-[#68737D]">Mark Type</dt>
                <dd className="font-medium text-[#11181C] text-right">{tm3Meta.markType}</dd>
              </div>
              <div className="flex justify-between gap-4 py-1 border-b border-[#F2F4F6]">
                <dt className="text-[#68737D]">Nice Classes</dt>
                <dd className="font-mono font-semibold text-[#11181C] text-right">
                  {tm3Meta.niceClasses.join(', ')}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-1">
                <dt className="text-[#68737D]">Preflight Status</dt>
                <dd className="font-mono text-[#1C381D] text-right">
                  {preflightReport.passCount}/{preflightReport.checks.length} Checks Passed · Contrast {preflightReport.contrastRatio.toFixed(1)}:1
                </dd>
              </div>
            </dl>
          </div>

          {/* 4. Client Approval & Sign-Off Form */}
          <div className="bg-white border border-[#E4E6E8] rounded-md p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#11181C]">Client Approval Sign-Off</h3>
              <span className="text-[11px] font-mono text-[#5A6570]">
                {approval.status === 'approved'
                  ? 'Approved'
                  : approval.status === 'revisions'
                    ? 'Revisions Requested'
                    : 'Pending Review'}
              </span>
            </div>

            {savedBanner && (
              <div className="px-3 py-2 bg-[#EEF3EE] border border-[#C6DBC7] rounded text-xs text-[#1C381D]">
                {savedBanner}
              </div>
            )}
            {shareError && (
              <div className="px-3 py-2 bg-[#FDF2F2] border border-[#E5B8B9] rounded text-xs text-[#7D1416]">
                {shareError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Reviewer name"
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                className="h-8 px-2.5 text-xs bg-[#F8F9FA] border border-[#D8DCE0] rounded-md"
              />
              <input
                type="text"
                placeholder="Role / Title"
                value={reviewerRole}
                onChange={(e) => setReviewerRole(e.target.value)}
                className="h-8 px-2.5 text-xs bg-[#F8F9FA] border border-[#D8DCE0] rounded-md"
              />
            </div>

            <textarea
              rows={2}
              placeholder="Client sign-off notes or revision requests..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-2.5 text-xs bg-[#F8F9FA] border border-[#D8DCE0] rounded-md"
            />

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                data-testid="pitch-approve-btn"
                onClick={() => commitApproval('approved')}
                style={{ backgroundColor: brand.accentHex }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white hover:opacity-90 rounded-md"
              >
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                Approve for Print &amp; UKIPO
              </button>
              <button
                type="button"
                onClick={() => commitApproval('revisions')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#11181C] bg-[#F2F4F6] hover:bg-[#E4E8EC] rounded-md"
              >
                <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                Request Revisions
              </button>
            </div>

            {approval.updatedAt && (
              <div className="text-[11px] font-mono text-[#68737D] flex items-center gap-1.5">
                <Clock className="w-3 h-3" aria-hidden="true" />
                Last recorded by {approval.reviewerName || 'Reviewer'} on{' '}
                {new Date(approval.updatedAt).toLocaleString()}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
