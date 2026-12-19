import {
  CheckCircle2,
  Circle,
  Compass,
  Focus,
  ListChecks,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import type { WorkspaceTab } from './StudioHeader';
import {
  ONBOARDING_CHECKLIST_ITEMS,
  STUDIO_FEATURE_HINTS,
  runSimpleHighlight,
  startFullProductTour,
} from '../utils/driverTourEngine';

import type { UkOohAudienceMode } from '../data/ukOohGuide';

interface StudioGuideModalProps {
  open: boolean;
  accentHex: string;
  completedChecklistIds: string[];
  onClose: () => void;
  onSelectTab: (tab: WorkspaceTab) => void;
  onToggleChecklistItem: (id: string) => void;
  onResetChecklist: () => void;
  onLaunchUkOohTour?: (mode: UkOohAudienceMode) => void;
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
}: StudioGuideModalProps) {
  if (!open) return null;

  const completedCount = completedChecklistIds.length;
  const totalCount = ONBOARDING_CHECKLIST_ITEMS.length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="studio-guide-title"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="bg-white border border-[#D8DCE0] rounded-lg max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E4E6E8] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2
              id="studio-guide-title"
              className="font-display text-lg font-bold text-[#11181C]"
            >
              Interactive Studio Walkthrough &amp; Onboarding Hub
            </h2>
            <p className="text-xs text-[#5A6570] mt-0.5">
              Powered by Driver.js (MIT · Zero-dependency · Accessible · Desktop &amp; Mobile) — launch full tours, feature hints, simple highlights, or track your onboarding checklist.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close studio guide"
            className="p-1.5 text-[#5A6570] hover:text-[#11181C] hover:bg-[#F2F4F6] rounded-md"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Primary Tour Launch Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="border border-[#E4E6E8] rounded-md p-4 bg-[#FAFBFB] flex flex-col justify-between gap-3">
              <div>
                <h3 className="text-xs font-semibold text-[#11181C] flex items-center gap-1.5">
                  <Compass className="w-4 h-4" style={{ color: accentHex }} aria-hidden="true" />
                  1. Full Interactive Product Tour (10 Steps)
                </h3>
                <p className="text-[11px] text-[#5A6570] mt-1 leading-relaxed">
                  Guided step-by-step walkthrough across the multi-brand switcher, PNG auto-tracer, drag layers, 9-edition gallery, live UKIPO PDFs, preflight footnotes, mockups, pitch mode &amp; .strata restore points.
                </p>
              </div>
              <button
                type="button"
                data-testid="launch-full-tour-btn"
                onClick={() => {
                  onClose();
                  window.setTimeout(() => {
                    startFullProductTour({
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
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 rounded-md transition-opacity"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                Start Full Product Tour
              </button>
            </div>

            <div className="border border-[#E4E6E8] rounded-md p-4 bg-white flex flex-col justify-between gap-3">
              <div>
                <h3 className="text-xs font-semibold text-[#11181C] flex items-center gap-1.5">
                  <Focus className="w-4 h-4 text-[#11181C]" aria-hidden="true" />
                  2. Simple Spotlight Highlight Demo
                </h3>
                <p className="text-[11px] text-[#5A6570] mt-1 leading-relaxed">
                  Isolate a single workspace element with a crisp Driver.js focus ring—ideal for spotlighting the live vector canvas or Export button during live client calls.
                </p>
              </div>
              <button
                type="button"
                data-testid="launch-simple-highlight-btn"
                onClick={() => {
                  onClose();
                  window.setTimeout(() => {
                    runSimpleHighlight(
                      '[data-testid="editable-svg-stage"]',
                      'Live Interactive Cubic Bezier Artboard',
                      'Click any vector group directly on the canvas to inspect spot colours, opacity, stacking depth, or toggle wireframe & UKIPO monochrome.',
                      'layers',
                      { onSelectTab }
                    );
                  }, 120);
                }}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#11181C] bg-[#F2F4F6] hover:bg-[#E6E9EC] rounded-md transition-colors"
              >
                <Focus className="w-3.5 h-3.5" aria-hidden="true" />
                Spotlight Live Artboard
              </button>
            </div>
          </div>

          {/* UK OOH & Transit Dual-Mode Walkthrough */}
          {onLaunchUkOohTour && (
            <div className="border border-[#D8DCE0] rounded-md p-4 bg-[#F7F5F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-semibold text-[#11181C]">
                  UK Billboards &amp; London Transit Guided Tour (6 UK Locations)
                </h3>
                <p className="text-[11px] text-[#5A6570] mt-0.5 leading-relaxed">
                  Walk through Tube 16-Sheet, Overground 6-Sheet, Roadside 48-Sheet, Bus Shelter, Red London Bus &amp; Canary Wharf 96-Sheet in either plain-English Teen mode or Agency ICP print spec mode.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-testid="modal-uk-ooh-tour-teen"
                  onClick={() => {
                    onClose();
                    window.setTimeout(() => onLaunchUkOohTour('teen'), 120);
                  }}
                  className="px-3 py-2 text-xs font-semibold text-white bg-[#1C381D] hover:bg-[#142915] rounded-md transition-colors whitespace-nowrap"
                >
                  Simple / Teen Tour
                </button>
                <button
                  type="button"
                  data-testid="modal-uk-ooh-tour-pro"
                  onClick={() => {
                    onClose();
                    window.setTimeout(() => onLaunchUkOohTour('pro'), 120);
                  }}
                  className="px-3 py-2 text-xs font-semibold text-[#11181C] bg-white border border-[#D8DCE0] hover:border-[#11181C] rounded-md transition-colors whitespace-nowrap"
                >
                  Advanced ICP Tour
                </button>
              </div>
            </div>
          )}

          {/* 3. Feature Hints */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#11181C] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#5A6570]" aria-hidden="true" />
                3. Feature Hints (Click Any Control to Highlight)
              </h3>
              <span className="text-[11px] text-[#68737D]">6 targeted hints</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {STUDIO_FEATURE_HINTS.map((hint) => (
                <button
                  key={hint.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    window.setTimeout(() => {
                      runSimpleHighlight(
                        hint.selector,
                        hint.title,
                        hint.description,
                        hint.tab,
                        { onSelectTab }
                      );
                    }, 120);
                  }}
                  className="p-2.5 text-left border border-[#E4E6E8] hover:border-[#11181C] bg-white rounded-md transition-colors"
                >
                  <div className="text-xs font-semibold text-[#11181C]">{hint.label}</div>
                  <div className="text-[11px] text-[#68737D] mt-0.5 leading-snug">
                    {hint.summary}
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* 4. Interactive Onboarding Checklist */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#11181C] flex items-center gap-1.5">
                <ListChecks className="w-3.5 h-3.5 text-[#5A6570]" aria-hidden="true" />
                4. Interactive Onboarding Checklist ({completedCount}/{totalCount})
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
                          runSimpleHighlight(
                            item.targetSelector,
                            item.title,
                            item.description,
                            item.tab,
                            { onSelectTab }
                          );
                        }, 120);
                      }}
                      className="px-2.5 py-1 text-[11px] font-medium text-[#11181C] bg-[#F2F4F6] hover:bg-[#E4E8EC] rounded whitespace-nowrap shrink-0"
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
