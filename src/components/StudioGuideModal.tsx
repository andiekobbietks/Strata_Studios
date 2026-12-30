import { useEffect, useMemo, useState } from 'react';
import {
  BookOpenCheck,
  CheckCircle2,
  Circle,
  Compass,
  Focus,
  Home,
  ListChecks,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { WorkspaceTab } from './StudioHeader';
import {
  ONBOARDING_CHECKLIST_ITEMS,
  runExpandableSpotlight,
  runSimpleHighlight,
  startSocietalStudioTour,
} from '../utils/driverTourEngine';
import {
  PERSONAL_TOOLTIP_LIBRARY,
  SOCIETAL_USER_LEVELS,
  TOOLTIP_LIBRARY_CATEGORIES,
  type SocietalUserLevel,
  type TooltipLibraryCategory,
} from '../data/societalTooltipLibrary';
import type { UkOohAudienceMode } from '../data/ukOohGuide';

const LEVEL_STORAGE_KEY = 'strata_societal_guide_level_v1';

function loadSavedSocietalLevel(): SocietalUserLevel {
  if (typeof window === 'undefined') return 'everyday';
  try {
    const val = window.localStorage.getItem(LEVEL_STORAGE_KEY);
    if (val === 'everyday' || val === 'builder' || val === 'specialist') {
      return val;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'everyday';
}

interface StudioGuideModalProps {
  open: boolean;
  accentHex: string;
  completedChecklistIds: string[];
  onClose: () => void;
  onSelectTab: (tab: WorkspaceTab) => void;
  onToggleChecklistItem: (id: string) => void;
  onResetChecklist: () => void;
  onLaunchUkOohTour?: (mode: UkOohAudienceMode) => void;
  onLaunchInteriorsWizard?: (mode: 'teen' | 'pro') => void;
  onLaunchIpSequenceTour?: (mode: 'teen' | 'pro') => void;
  onLaunchVectorTraceTour?: () => void;
  onLaunchSignPrintSopTour?: () => void;
}

export function StudioGuideModal({
  open,
  accentHex,
  completedChecklistIds,
  onClose,
  onSelectTab,
  onToggleChecklistItem,
  onResetChecklist,
  onLaunchUkOohTour,
  onLaunchInteriorsWizard,
  onLaunchIpSequenceTour,
  onLaunchVectorTraceTour,
  onLaunchSignPrintSopTour,
}: StudioGuideModalProps) {
  const [societalLevel, setSocietalLevel] = useState<SocietalUserLevel>(loadSavedSocietalLevel);
  const [category, setCategory] = useState<TooltipLibraryCategory>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    try {
      window.localStorage.setItem(LEVEL_STORAGE_KEY, societalLevel);
    } catch {
      // Ignore storage write errors
    }
  }, [societalLevel]);

  const activeLevelMeta = useMemo(
    () =>
      SOCIETAL_USER_LEVELS.find((l) => l.id === societalLevel) ?? SOCIETAL_USER_LEVELS[0],
    [societalLevel]
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PERSONAL_TOOLTIP_LIBRARY.filter((entry) => {
      if (category !== 'all' && entry.category !== category) return false;
      if (!q) return true;
      const copy = entry.byLevel[societalLevel];
      return (
        entry.title.toLowerCase().includes(q) ||
        copy.headline.toLowerCase().includes(q) ||
        copy.explanation.toLowerCase().includes(q) ||
        entry.useCases.some((u) => u.toLowerCase().includes(q))
      );
    });
  }, [category, searchQuery, societalLevel]);

  if (!open) return null;

  const completedCount = completedChecklistIds.length;
  const totalCount = ONBOARDING_CHECKLIST_ITEMS.length;
  const binaryMode: 'teen' | 'pro' = societalLevel === 'specialist' ? 'pro' : 'teen';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="studio-guide-title"
      data-testid="studio-guide-modal"
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3 sm:p-4"
    >
      <div className="bg-white border border-[#D8DCE0] rounded-lg max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        {/* Flat Editorial Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E4E6E8] bg-[#FAF9F6] flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#18181B] text-white text-[10px] font-mono uppercase tracking-wider">
                Personal Tooltip &amp; Walkthrough Library
              </span>
              <span className="text-[11px] font-mono text-[#1C381D] bg-[#E8F5EC] border border-[#B7E1C4] px-2 py-0.5 rounded">
                12 Modules · 3 Societal Levels · Driver.js
              </span>
            </div>
            <h2
              id="studio-guide-title"
              className="font-display text-base sm:text-lg font-bold text-[#11181C] mt-1"
            >
              How Strata Studio Works — Explained for Every User
            </h2>
            <p className="text-xs text-[#5A6570] mt-0.5">
              Choose your comfort level below. Every interactive tour, tooltip spotlight, and expandable real-world guide adapts immediately—with Skip available on every step.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close studio guide"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center text-[#5A6570] hover:text-[#11181C] hover:bg-[#ECEAE4] rounded-md shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-6">
          {/* 1. Universal 3-Level Societal Audience Selector */}
          <section
            aria-label="Choose explanation depth level"
            className="border border-[#D8DCE0] rounded-lg p-3.5 bg-[#F7F6F2] space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-[#11181C] flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                Step 1: Choose Who You Are Reading As (Adapts All Tooltips &amp; Tours)
              </h3>
              <span className="text-[11px] font-mono text-[#5A6570]">
                Active: <strong className="text-[#11181C]">{activeLevelMeta.label}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" role="group" aria-label="Societal user level">
              {SOCIETAL_USER_LEVELS.map((lvl) => {
                const active = lvl.id === societalLevel;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    data-testid={`societal-level-${lvl.id}`}
                    aria-pressed={active}
                    onClick={() => setSocietalLevel(lvl.id)}
                    className={`min-h-[68px] p-3 rounded-md border text-left transition-colors ${
                      active
                        ? 'bg-[#18181B] text-white border-[#18181B]'
                        : 'bg-white text-[#11181C] border-[#D8DCE0] hover:border-[#18181B]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{lvl.label}</div>
                    <div
                      className={`text-[10px] font-mono mt-0.5 ${
                        active ? 'text-[#93C5FD]' : 'text-[#1D4ED8]'
                      }`}
                    >
                      {lvl.audienceTag}
                    </div>
                    <div
                      className={`text-[11px] mt-1 leading-snug ${
                        active ? 'text-[#E4E4E7]' : 'text-[#5A6570]'
                      }`}
                    >
                      {lvl.summary}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Guided Driver.js Interactive Walkthroughs (5 Complete Tours) */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold text-[#11181C] flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-[#1C381D]" aria-hidden="true" />
              Step 2: Launch an Interactive Walkthrough (Expandable Use Cases + Skip Anytime)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Featured Tour: Logo Upload, 1440px Ultra, Color-to-Alpha & Plate Cleanup */}
              {onLaunchVectorTraceTour && (
                <div className="sm:col-span-2 border-2 border-[#18181B] rounded-lg p-3.5 bg-[#F7F6F2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="text-xs font-semibold text-[#11181C] flex items-center gap-1.5">
                      <Sliders className="w-4 h-4 text-[#1C381D]" aria-hidden="true" />
                      Logo Upload, 2048px TTF &amp; Color-to-Alpha Guide (5 Steps · Plain English)
                    </h4>
                    <p className="text-[11px] text-[#3F4852] mt-1 leading-relaxed">
                      Shows you the exact buttons on the Hub to re-upload your raster logo, keep <strong>2048px TTF</strong> (or <strong>1440px Ultra</strong>), keep <strong>Color-to-Alpha matte ON</strong>, pick <strong>2 or 3 Plates</strong>, and clean stray marks—plus simple everyday explanations for why each setting traces thin letters like crisp fonts.
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="modal-launch-trace-tour"
                    onClick={() => {
                      onClose();
                      window.setTimeout(() => {
                        onLaunchVectorTraceTour();
                      }, 120);
                    }}
                    className="shrink-0 min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#18181B] hover:bg-[#27272A] rounded-md transition-colors whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    Show Me Where to Trace
                  </button>
                </div>
              )}

              {onLaunchSignPrintSopTour && (
                <div className="sm:col-span-2 border border-[#1C381D]/45 rounded-lg p-3.5 bg-[#EEF3EE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="text-xs font-semibold text-[#11181C] flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[#1C381D]" aria-hidden="true" />
                      Welcome Sign High-Res Print, UV Gloss &amp; Ordering SOP (6 Steps · Driver.js)
                    </h4>
                    <p className="text-[11px] text-[#3F4852] mt-1 leading-relaxed">
                      Walks end-to-end through <strong>Upload</strong> → <strong>9-Pass Proof PDF</strong> → <strong>Hybrid 3× vs Inkscape α/β / VTracer</strong> → <strong>UV Gloss S-Curve Acrylic / Cotton Canvas / Foamex</strong> → <strong>Safe A1 25 mm Box</strong> → <strong>Online UK Ordering Checklist</strong>.
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="modal-launch-sign-print-sop"
                    onClick={() => {
                      onClose();
                      window.setTimeout(() => {
                        onLaunchSignPrintSopTour();
                      }, 120);
                    }}
                    className="shrink-0 min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1C381D] hover:bg-[#152B16] rounded-md transition-colors whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    Start Sign Print SOP
                  </button>
                </div>
              )}

              {/* Tour 1: Complete Societal Platform Tour */}
              <div className="border border-[#D8DCE0] rounded-lg p-3.5 bg-white flex flex-col justify-between gap-3">
                <div>
                  <h4 className="text-xs font-semibold text-[#11181C] flex items-center gap-1.5">
                    <Compass className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
                    Complete Platform Tour (8 Steps · {activeLevelMeta.shortLabel})
                  </h4>
                  <p className="text-[11px] text-[#5A6570] mt-1 leading-relaxed">
                    Walks step-by-step across the Hub, Interiors &amp; Wallpaper, Forensic EXIF, Vector Layers, UK Billboards, Pantone Brand Kit, and `.strata` backups tailored to <strong>{activeLevelMeta.label}</strong>.
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="launch-full-tour-btn"
                  onClick={() => {
                    onClose();
                    window.setTimeout(() => {
                      void startSocietalStudioTour(societalLevel, {
                        onSelectTab,
                        onCompleteMilestone: (id) => {
                          if (!completedChecklistIds.includes(id)) {
                            onToggleChecklistItem(id);
                          }
                        },
                      });
                    }, 120);
                  }}
                  style={{ backgroundColor: accentHex }}
                  className="min-h-[40px] inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 rounded-md transition-opacity"
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  Start {activeLevelMeta.shortLabel} Tour
                </button>
              </div>

              {/* Tour 2: Interiors & Wallpaper Wizard */}
              <div className="border border-[#D8DCE0] rounded-lg p-3.5 bg-white flex flex-col justify-between gap-3">
                <div>
                  <h4 className="text-xs font-semibold text-[#11181C] flex items-center gap-1.5">
                    <Home className="w-4 h-4 text-[#1C381D]" aria-hidden="true" />
                    Interiors, Wallpaper &amp; Paintings Wizard (6 Steps)
                  </h4>
                  <p className="text-[11px] text-[#5A6570] mt-1 leading-relaxed">
                    Teaches all 5 UK rooms (Nursery, Kids Bedroom, Kids Café, Playgroup, Adult Living), Half-Drop &amp; Mirror repeats, UK 53 cm roll math, and framed paintings.
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="modal-launch-interiors-wizard"
                  onClick={() => {
                    onClose();
                    window.setTimeout(() => {
                      if (onLaunchInteriorsWizard) {
                        onLaunchInteriorsWizard(binaryMode);
                      } else {
                        onSelectTab('interiors');
                      }
                    }, 120);
                  }}
                  className="min-h-[40px] inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors"
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  Launch Interiors Wizard
                </button>
              </div>

              {/* Tour 3: IP Protection 5-Step Sequence */}
              <div className="border border-[#D8DCE0] rounded-lg p-3.5 bg-white flex flex-col justify-between gap-3">
                <div>
                  <h4 className="text-xs font-semibold text-[#11181C] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#1C381D]" aria-hidden="true" />
                    IP Protection Filing Sequence (6 Steps · Zero Assumptions)
                  </h4>
                  <p className="text-[11px] text-[#5A6570] mt-1 leading-relaxed">
                    Explains the exact legal order: Before/After provenance lock → SHA-256 EXIF audit → Pantone plates → UKIPO DF2A PDF → BS EN 15102 Mill Spec → TM3 Trademark.
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="modal-launch-ip-tour"
                  onClick={() => {
                    onClose();
                    window.setTimeout(() => {
                      if (onLaunchIpSequenceTour) {
                        onLaunchIpSequenceTour(binaryMode);
                      } else {
                        onSelectTab('interiors');
                      }
                    }, 120);
                  }}
                  className="min-h-[40px] inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#1C381D] hover:bg-[#152B16] rounded-md transition-colors"
                >
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  Start IP Filing Sequence
                </button>
              </div>

              {/* Tour 4: UK Billboards & London Transit Tour */}
              <div className="border border-[#D8DCE0] rounded-lg p-3.5 bg-white flex flex-col justify-between gap-3">
                <div>
                  <h4 className="text-xs font-semibold text-[#11181C] flex items-center gap-1.5">
                    <Focus className="w-4 h-4 text-[#11181C]" aria-hidden="true" />
                    UK Billboards &amp; London Transit Tour (6 UK Sites)
                  </h4>
                  <p className="text-[11px] text-[#5A6570] mt-1 leading-relaxed">
                    London Tube 16-Sheet, Overground 6-Sheet, Roadside 48-Sheet, Bus Shelter, Red London Bus &amp; Canary Wharf 96-Sheet with safe-zone overlays.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {onLaunchUkOohTour && (
                    <>
                      <button
                        type="button"
                        data-testid="modal-uk-ooh-tour-teen"
                        onClick={() => {
                          onClose();
                          window.setTimeout(() => onLaunchUkOohTour('teen'), 120);
                        }}
                        className="flex-1 min-h-[40px] px-3 py-2 text-xs font-semibold text-[#11181C] bg-[#F7F6F2] hover:bg-[#ECEAE4] border border-[#D8DCE0] rounded-md transition-colors whitespace-nowrap"
                      >
                        Simple Tour
                      </button>
                      <button
                        type="button"
                        data-testid="modal-uk-ooh-tour-pro"
                        onClick={() => {
                          onClose();
                          window.setTimeout(() => onLaunchUkOohTour('pro'), 120);
                        }}
                        className="flex-1 min-h-[40px] px-3 py-2 text-xs font-semibold text-white bg-[#18181B] hover:bg-[#27272A] rounded-md transition-colors whitespace-nowrap"
                      >
                        Pro ICP Tour
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* 3. Complete 12-Module Personal Tooltip Library (Searchable + Category Filter + Spotlight) */}
          <section className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-[#11181C] flex items-center gap-1.5">
                <BookOpenCheck className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                Step 3: Complete Personal Tooltip Library ({filteredEntries.length}/12 Modules)
              </h3>
              <div className="relative w-full sm:w-64">
                <Search
                  className="w-3.5 h-3.5 text-[#68737D] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search wallpaper, EXIF, Pantone, IP..."
                  aria-label="Search personal tooltip library"
                  className="w-full min-h-[36px] pl-8 pr-3 py-1.5 text-xs bg-white border border-[#D8DCE0] rounded-md text-[#11181C] focus:outline-2 focus:outline-[#1D4ED8]"
                />
              </div>
            </div>

            {/* Category Filter Strip */}
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter tooltip modules">
              {TOOLTIP_LIBRARY_CATEGORIES.map((cat) => {
                const active = cat.id === category;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategory(cat.id)}
                    className={`min-h-[34px] px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors ${
                      active
                        ? 'bg-[#18181B] text-white border-[#18181B]'
                        : 'bg-white text-[#5A6570] border-[#D8DCE0] hover:border-[#18181B] hover:text-[#11181C]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {/* 12 Personal Library Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredEntries.map((entry) => {
                const copy = entry.byLevel[societalLevel];
                return (
                  <article
                    key={entry.id}
                    data-testid={`tooltip-lib-card-${entry.id}`}
                    className="border border-[#E4E6E8] rounded-lg p-3.5 bg-white flex flex-col justify-between gap-2.5"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] font-mono uppercase tracking-wider text-[#68737D]">
                            #{String(entry.order).padStart(2, '0')} · {entry.tab.toUpperCase()}
                          </span>
                          <h4 className="text-xs font-bold text-[#11181C] leading-snug">
                            {entry.title}
                          </h4>
                        </div>
                        <button
                          type="button"
                          data-testid={`spotlight-entry-${entry.id}`}
                          onClick={() => {
                            onClose();
                            window.setTimeout(() => {
                              void runExpandableSpotlight(entry, societalLevel, { onSelectTab });
                            }, 120);
                          }}
                          className="shrink-0 min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold text-[#1D4ED8] bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#BFDBFE]"
                        >
                          <Sparkles className="w-3 h-3" aria-hidden="true" />
                          <span>Spotlight</span>
                        </button>
                      </div>

                      <p className="text-[11px] font-semibold text-[#1C381D] leading-snug">
                        {copy.headline}
                      </p>
                      <p className="text-[11px] text-[#3F4852] leading-relaxed">
                        {copy.explanation}
                      </p>
                      <p className="text-[11px] text-[#5A6570] bg-[#FAF9F6] border border-[#ECEAE4] rounded px-2.5 py-1.5">
                        <strong className="text-[#11181C]">Pro tip:</strong> {copy.realWorldTip}
                      </p>
                    </div>

                    {/* Expandable Real-World Use Cases & Recommended Order */}
                    <details className="bg-[#F7F6F2] border border-[#E4E6E8] rounded px-2.5 py-1.5 text-[11px]">
                      <summary className="cursor-pointer font-semibold text-[#1D4ED8] select-none">
                        {entry.expandLabel}
                      </summary>
                      <ul className="mt-1.5 pl-4 list-disc space-y-1 text-[#3F4852]">
                        {entry.useCases.map((uc) => (
                          <li key={uc}>{uc}</li>
                        ))}
                      </ul>
                      <div className="mt-2 pt-1.5 border-t border-[#E4E6E8] font-mono text-[10px] text-[#1C381D]">
                        {entry.sequenceTip}
                      </div>
                    </details>
                  </article>
                );
              })}
            </div>
          </section>

          {/* 4. Interactive Onboarding Checklist */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#11181C] flex items-center gap-1.5">
                <ListChecks className="w-3.5 h-3.5 text-[#5A6570]" aria-hidden="true" />
                Step 4: Hands-On Progress Checklist ({completedCount}/{totalCount})
              </h3>
              {completedCount > 0 && (
                <button
                  type="button"
                  onClick={onResetChecklist}
                  className="inline-flex items-center gap-1 text-[11px] text-[#5A6570] hover:text-[#11181C]"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  Reset progress
                </button>
              )}
            </div>

            <div className="h-1.5 w-full bg-[#ECEFF1] rounded-full overflow-hidden">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${Math.round((completedCount / Math.max(1, totalCount)) * 100)}%`,
                  backgroundColor: accentHex,
                }}
              />
            </div>

            <div className="divide-y divide-[#EFEFEF] border border-[#E4E6E8] rounded-md overflow-hidden">
              {ONBOARDING_CHECKLIST_ITEMS.map((item) => {
                const done = completedChecklistIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className="px-3.5 py-2.5 bg-white flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleChecklistItem(item.id)}
                      className="flex items-start gap-2.5 text-left min-w-0 flex-1"
                    >
                      {done ? (
                        <CheckCircle2
                          className="w-4 h-4 shrink-0 mt-0.5"
                          style={{ color: accentHex }}
                          aria-hidden="true"
                        />
                      ) : (
                        <Circle
                          className="w-4 h-4 shrink-0 mt-0.5 text-[#9AA3AC]"
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0">
                        <div
                          className={`text-xs font-medium ${
                            done ? 'line-through text-[#68737D]' : 'text-[#11181C]'
                          }`}
                        >
                          {item.title}
                        </div>
                        <div className="text-[11px] text-[#68737D] truncate">
                          {item.description}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        window.setTimeout(() => {
                          void runSimpleHighlight(
                            item.targetSelector,
                            item.title,
                            item.description,
                            item.tab,
                            { onSelectTab }
                          );
                        }, 120);
                      }}
                      className="px-2.5 py-1.5 text-[11px] font-medium text-[#11181C] bg-[#F2F4F6] hover:bg-[#E4E8EC] rounded whitespace-nowrap shrink-0"
                    >
                      Show Me
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
