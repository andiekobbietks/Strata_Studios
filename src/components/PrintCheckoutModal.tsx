import { useState } from 'react';
import { Check, Copy, ShieldCheck, X } from 'lucide-react';

interface PrintCheckoutModalProps {
  open: boolean;
  onClose: () => void;
  currentSignLabel?: string;
  isHybrid?: boolean;
}

export type PrintTierId = 'foamex-a2' | 'acrylic-a1' | 'whitewall-gallery';

interface PrintTier {
  id: PrintTierId;
  name: string;
  size: string;
  substrate: string;
  wholesaleEst: string;
  retailPrice: string;
  marginText: string;
  provider: string;
  badge?: string;
  description: string;
  specs: string[];
}

const PRINT_TIERS: PrintTier[] = [
  {
    id: 'foamex-a2',
    name: 'A2 Matte Foamex Board',
    size: '420 × 594 mm (A2)',
    substrate: '5mm Rigid PVC Foam Board (Matte Finish)',
    wholesaleEst: '£18 – £24',
    retailPrice: '£45 – £65',
    marginText: '2.5× Markup (~£35 net profit)',
    provider: 'Solopress / Prodigi API (Direct UK)',
    description: 'Lightweight, glare-free matte finish ideal for indoor venue easels and smaller greeting displays.',
    specs: ['Size: 420x594mm', 'Substrate: 5mm Foamex', 'Laminate: Anti-glare matte', 'Bleed: 3mm wrap'],
  },
  {
    id: 'acrylic-a1',
    name: 'A1 5mm Gloss Acrylic + White Ink Backing',
    size: '594 × 841 mm (A1) — Recommended',
    substrate: '5mm Clear Perspex Acrylic + Solid White UV Backing',
    wholesaleEst: '£42 – £58',
    retailPrice: '£130 – £175',
    marginText: '3× Markup (~£85–£115 net profit)',
    provider: 'Prodigi API / Strata Direct Checkout',
    description: 'Stunning glass-like museum shine with solid white ink backing so gold script and portraits pop vividly.',
    badge: 'Recommended',
    specs: ['Size: 594x841mm', 'Substrate: 5mm Clear Acrylic', 'Backing: Full White Ink Layer', 'Safe Margin: 25mm border'],
  },
  {
    id: 'whitewall-gallery',
    name: 'Gallery-Grade Museum Mounted Acrylic',
    size: 'A1 or Custom Large Format',
    substrate: 'UltraHD Photo Print Under Acrylic Glass + Aluminium Dibond',
    wholesaleEst: '£85 – £120',
    retailPrice: '£220 – £310',
    marginText: 'Affiliate Partner Commission (6%–10%)',
    provider: 'WhiteWall B2B Partner Handoff',
    description: 'The ultimate collector-grade presentation with diamond-polished edges and museum-grade UV protection.',
    badge: 'Partner Handoff',
    specs: ['Substrate: UltraHD Acrylic & Dibond', 'Edges: Diamond polished', 'Hanging: Aluminium rails', 'Packaging: Custom wooden crate'],
  },
];

export function PrintCheckoutModal({
  open,
  onClose,
  currentSignLabel,
  isHybrid = true,
}: PrintCheckoutModalProps) {
  const [selectedTierId, setSelectedTierId] = useState<PrintTierId>('acrylic-a1');
  const [approvedProof, setApprovedProof] = useState<boolean>(false);
  const [checkoutMode, setCheckoutMode] = useState<'direct' | 'affiliate'>('direct');
  const [copiedSpecs, setCopiedSpecs] = useState<boolean>(false);
  const [simulatedSubmitted, setSimulatedSubmitted] = useState<boolean>(false);

  if (!open) return null;

  const selectedTier = PRINT_TIERS.find((t) => t.id === selectedTierId) ?? PRINT_TIERS[1];

  const specTextToCopy = [
    `Product: ${selectedTier.name}`,
    `Substrate: ${selectedTier.substrate}`,
    `Dimensions: ${selectedTier.size}`,
    `Color Profile: CMYK / Spot Plates Verified`,
    `File: 3015x4695 px Calibrated Master (${isHybrid ? 'Hybrid Lossless + Vector Text' : 'Standard Master'})`,
    `Finishing: Full White Ink Backing · Fit / No-Crop · 25mm Safe Margin`,
  ].join('\n');

  const handleCopySpecs = () => {
    navigator.clipboard.writeText(specTextToCopy).catch(() => {});
    setCopiedSpecs(true);
    setTimeout(() => setCopiedSpecs(false), 2500);
  };

  const handleSimulateCheckout = () => {
    if (!approvedProof) return;
    setSimulatedSubmitted(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-checkout-title"
      data-testid="print-checkout-modal"
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-6"
    >
      <div className="bg-white border border-[#D8DCE0] rounded-lg max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E4E6E8] bg-[#FAF9F6] flex items-center justify-between gap-4 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#1C381D] text-white text-[10px] font-mono uppercase tracking-wider">
                Print &amp; Revenue Handoff SOP
              </span>
              <span className="text-[11px] font-mono text-[#5A6570]">
                {currentSignLabel ? `Active: ${currentSignLabel}` : 'Event Welcome Easel · A1 Board'}
              </span>
            </div>
            <h2
              id="print-checkout-title"
              className="text-base font-bold text-[#11181C] mt-1"
            >
              Order Print Master or Send Handoff to Jemima
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close print checkout"
            className="w-9 h-9 inline-flex items-center justify-center text-[#5A6570] hover:text-[#11181C] hover:bg-[#ECEAE4] rounded-md transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 pb-24 sm:pb-6 space-y-5">
          {simulatedSubmitted ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-12 h-12 bg-[#EEF3EE] text-[#1C381D] rounded-full flex items-center justify-center mx-auto">
                <Check className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-[#11181C]">
                Print Order &amp; API Handoff Submitted Successfully
              </h3>
              <p className="text-xs text-[#5A6570] max-w-md mx-auto leading-relaxed">
                The calibrated 3015×4695 master file has been queued for {selectedTier.provider}. Your retail profit margin of <strong>{selectedTier.marginText}</strong> is locked in.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSimulatedSubmitted(false);
                  onClose();
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#11181C] hover:bg-[#232C34] rounded-md transition-colors"
              >
                Return to Studio Studio
              </button>
            </div>
          ) : (
            <>
              {/* DPI & Quality Comparison banner */}
              <div className="border border-[#D8DCE0] bg-[#F7F6F2] rounded-lg p-3.5 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#11181C]">
                  <span>Resolution &amp; Quality Check</span>
                  <span className="font-mono text-[10px] text-[#1C381D] bg-[#EEF3EE] px-1.5 py-0.5 rounded">
                    {isHybrid ? '3015×4695 Master (136+ DPI @ A1)' : 'Standard Export'}
                  </span>
                </div>
                <p className="text-[11px] text-[#5A6570] leading-snug">
                  Original phone screenshots render at ~43 DPI (blurry up close). Strata’s calibrated master ensures crisp text, sharp Akwaaba script, and flawless reverse-printed white ink backing.
                </p>
              </div>

              {/* 3 Tiers Selection */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#11181C]">
                  Select Substrate &amp; Fulfillment Tier
                </label>
                <div className="grid grid-cols-1 gap-2.5">
                  {PRINT_TIERS.map((tier) => {
                    const isSelected = selectedTierId === tier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        data-testid={`print-tier-${tier.id}`}
                        onClick={() => setSelectedTierId(tier.id)}
                        className={`text-left p-3.5 rounded-lg border transition-all ${
                          isSelected
                            ? 'border-[#11181C] bg-[#FAFBFB] ring-1 ring-[#11181C]'
                            : 'border-[#D8DCE0] bg-white hover:border-[#11181C]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-[#11181C]">
                                {tier.name}
                              </span>
                              {tier.badge && (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#EEF3EE] text-[#1C381D]">
                                  {tier.badge}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-[#5A6570] mt-0.5">
                              {tier.size} · <span className="text-[#11181C] font-semibold">{tier.retailPrice} retail</span> ({tier.marginText})
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="text-[10px] font-mono text-[#5A6570]">
                              Wholesale: {tier.wholesaleEst}
                            </span>
                          </div>
                        </div>
                        <p className="text-[11px] text-[#5A6570] mt-1.5 leading-snug">
                          {tier.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Handoff Mode: Direct API vs Guided Affiliate */}
              <div className="border border-[#D8DCE0] rounded-lg p-3.5 bg-[#FAF9F6] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#11181C]">
                    Fulfillment Handoff Route
                  </span>
                  <div className="flex items-center gap-1 bg-[#E4E6E8] p-0.5 rounded-md">
                    <button
                      type="button"
                      onClick={() => setCheckoutMode('direct')}
                      className={`px-2.5 py-1 text-[10px] font-semibold rounded ${
                        checkoutMode === 'direct' ? 'bg-[#11181C] text-white' : 'text-[#374151]'
                      }`}
                    >
                      Direct API (Your Cut)
                    </button>
                    <button
                      type="button"
                      onClick={() => setCheckoutMode('affiliate')}
                      className={`px-2.5 py-1 text-[10px] font-semibold rounded ${
                        checkoutMode === 'affiliate' ? 'bg-[#11181C] text-white' : 'text-[#374151]'
                      }`}
                    >
                      Guided Affiliate / Share Link
                    </button>
                  </div>
                </div>

                <p className="text-[11px] text-[#5A6570] leading-snug">
                  {checkoutMode === 'direct' ? (
                    <span className="inline-flex items-center gap-1 text-[#1C381D] font-semibold">
                      <span className="px-1.5 py-0.5 rounded bg-[#EEF3EE] text-[10px] font-mono">Coming Soon</span>
                      Direct API Automated Dispatch via {selectedTier.provider} (Sandbox Ready). Collect retail funds and lock in {selectedTier.marginText}.
                    </span>
                  ) : (
                    'Copies the exact print specs & Master PNG link so Jemima can order via your tracked affiliate link with zero confusion.'
                  )}
                </p>

                {/* 1-click spec copy */}
                <div className="pt-2 border-t border-[#E4E6E8] flex items-center justify-between gap-3">
                  <div className="text-[10px] font-mono text-[#5A6570] truncate">
                    {selectedTier.substrate} · {selectedTier.size}
                  </div>
                  <button
                    type="button"
                    onClick={handleCopySpecs}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded border border-[#D8DCE0] bg-white text-[#11181C] hover:border-[#11181C] transition-colors"
                  >
                    {copiedSpecs ? <Check className="w-3 h-3 text-[#1C381D]" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedSpecs ? 'Copied Specs!' : 'Copy Printer Specs'}</span>
                  </button>
                </div>
              </div>

              {/* Approve Proof Gate (Commitment & Consistency) */}
              <div className="pt-2 border-t border-[#E4E6E8] space-y-3">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={approvedProof}
                    onChange={(e) => setApprovedProof(e.target.checked)}
                    data-testid="approve-proof-checkbox"
                    className="mt-0.5 rounded border-[#D8DCE0] text-[#11181C] focus:ring-[#11181C]"
                  />
                  <span className="text-xs text-[#11181C] leading-snug">
                    <strong>I have reviewed the proof for Jemima’s sign</strong>: names, wedding date (2/01/27), and 25mm Safe A1 margins are verified correct for printing.
                  </span>
                </label>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3.5 py-2 text-xs font-semibold text-[#5A6570] hover:text-[#11181C] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!approvedProof}
                    onClick={handleSimulateCheckout}
                    data-testid="submit-print-order-btn"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1C381D] hover:bg-[#152B16] disabled:opacity-50 rounded-md transition-colors"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{checkoutMode === 'direct' ? `Confirm & Pay (${selectedTier.retailPrice.split(' ')[0]})` : 'Copy Link & Send to Jemima'}</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
