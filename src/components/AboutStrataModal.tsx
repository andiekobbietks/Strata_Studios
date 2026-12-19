import {
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  FileCheck,
  Layers,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { STRATA_BRAND } from '../data/strataBrand';

interface AboutStrataModalProps {
  open: boolean;
  onClose: () => void;
  onOpenGuide: () => void;
}

export function AboutStrataModal({ open, onClose, onOpenGuide }: AboutStrataModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-strata-title"
      data-testid="about-strata-modal"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
    >
      <div className="bg-white border border-[#D8DCE0] rounded-lg max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E4E6E8] bg-[#FAF9F6] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-[#1C381D] text-white flex items-center justify-center font-display font-bold text-sm">
              S
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-wider bg-[#18181B] text-white px-2 py-0.5 rounded">
                  About Strata Studio &amp; Brand Identity
                </span>
                <span className="text-[10px] font-mono text-[#1C381D] bg-[#E8F5EC] border border-[#B7E1C4] px-2 py-0.5 rounded">
                  Self-Dogfooded V01–V04 System
                </span>
              </div>
              <h2
                id="about-strata-title"
                className="font-display text-base sm:text-lg font-bold text-[#11181C]"
              >
                {STRATA_BRAND.name} — {STRATA_BRAND.subtitle}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close about dialog"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center text-[#5A6570] hover:text-[#11181C] hover:bg-[#ECEAE4] rounded-md shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6 text-xs text-[#3F4852]">
          {/* Section 1: Strategic Vision & Voice */}
          <section className="space-y-2">
            <h3 className="text-xs font-bold text-[#11181C] uppercase tracking-wider font-mono flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
              1. Brand Voice, Strategic Thesis &amp; Mission
            </h3>
            <p className="leading-relaxed">
              Strata Studio was built to solve a fundamental creative friction: turning raw hand-drawn sketches and AI raster images into immaculate, copyright-defensible production assets without losing authentic marker and paper fidelity.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <div className="bg-[#FAF9F6] border border-[#E4E6E8] rounded p-3 space-y-1">
                <div className="font-semibold text-[#11181C]">Zero-Raster Rigor</div>
                <div className="text-[11px] text-[#5A6570]">
                  Every asset compiles into pure cubic Bezier vector paths on an exact 2:1 isometric lattice (26.565°).
                </div>
              </div>
              <div className="bg-[#FAF9F6] border border-[#E4E6E8] rounded p-3 space-y-1">
                <div className="font-semibold text-[#11181C]">Dual-Layer IP Moat</div>
                <div className="text-[11px] text-[#5A6570]">
                  Combines UKIPO Form DF2A Registered Design protection with TM3 house mark registration.
                </div>
              </div>
              <div className="bg-[#FAF9F6] border border-[#E4E6E8] rounded p-3 space-y-1">
                <div className="font-semibold text-[#11181C]">Societal Accessibility</div>
                <div className="text-[11px] text-[#5A6570]">
                  Built for everyone from students and teens to senior creative directors and IP attorneys.
                </div>
              </div>
            </div>
          </section>

          {/* Section 2: V01–V04 Logo Identity System */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-bold text-[#11181C] uppercase tracking-wider font-mono flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#1C381D]" aria-hidden="true" />
              2. The 4 Gallery Logo Variations (V01–V04)
            </h3>
            <p className="leading-relaxed">
              Strata Studio applies its own self-dogfooded 4-mark identity system across headers, badges, PDF audit headers, and the Template Marketplace Hub:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="border border-[#E4E6E8] rounded p-3 bg-white space-y-1">
                <div className="font-semibold text-[#11181C]">V01 — Monolith Emblem &amp; Lockup</div>
                <div className="text-[11px] text-[#5A6570]">
                  Primary institutional anchor featuring exact isometric lattice alignments for app headers and official DF2A/TM3 headers.
                </div>
              </div>
              <div className="border border-[#E4E6E8] rounded p-3 bg-white space-y-1">
                <div className="font-semibold text-[#11181C]">V02 — Architectural Proof Seal</div>
                <div className="text-[11px] text-[#5A6570]">
                  Circular cryptographic seal stamped onto PDF provenance dossiers and SHA-256 integrity audits.
                </div>
              </div>
              <div className="border border-[#E4E6E8] rounded p-3 bg-white space-y-1">
                <div className="font-semibold text-[#11181C]">V03 — Folded Ribbon &ldquo;S&rdquo; Monogram</div>
                <div className="text-[11px] text-[#5A6570]">
                  Dynamic sculptural mark used on mobile app icons, avatar badges, and interactive mockup watermarks.
                </div>
              </div>
              <div className="border border-[#E4E6E8] rounded p-3 bg-white space-y-1">
                <div className="font-semibold text-[#11181C]">V04 — Horizontal Gallery Wordmark</div>
                <div className="text-[11px] text-[#5A6570]">
                  Clean minimalist typography optimized for top header navigation and high-contrast editorial spreads.
                </div>
              </div>
            </div>
          </section>

          {/* Section 3: Strategic App Placement & Guide Integration */}
          <section className="space-y-2">
            <h3 className="text-xs font-bold text-[#11181C] uppercase tracking-wider font-mono flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
              3. Strategic Placement &amp; Universal Guide Access
            </h3>
            <p className="leading-relaxed">
              The Strata brand identity and &ldquo;i&rdquo; info modal are positioned directly in the sticky top header bar beside the brand wordmark. Clicking this info modal opens this strategic brief instantly, while the adjacent <strong>Guide</strong> button launches the interactive 12-module walkthrough library.
            </p>
            <div className="bg-[#FAF9F6] border border-[#E4E6E8] rounded p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#1C381D] shrink-0" aria-hidden="true" />
                <span className="font-medium text-[#11181C]">
                  Explore all self-dogfooded Strata artifacts and PDF dossiers in the Hub &amp; PDF Sheets tabs.
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenGuide();
                }}
                className="shrink-0 min-h-[36px] px-3 py-1.5 rounded bg-[#1C381D] hover:bg-[#152B16] text-white font-semibold text-xs"
              >
                Open Guide Library →
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
