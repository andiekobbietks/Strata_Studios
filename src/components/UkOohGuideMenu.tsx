import { useMemo } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Compass,
  Frame,
  GraduationCap,
  HelpCircle,
  MapPin,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import {
  UK_OOH_FORMAT_SPECS,
  evaluateBrandForUkOoh,
  type UkOohAudienceMode,
  type UkOohFormatSpec,
  type UkOohSceneId,
} from '../data/ukOohGuide';
import type { BrandProfile } from '../data/brandProfiles';
import type { MockupSceneId } from '../data/mockupScenes';
import { StudioTooltip } from './StudioTooltip';

interface UkOohGuideMenuProps {
  brand: BrandProfile;
  activeScene: MockupSceneId;
  audienceMode: UkOohAudienceMode;
  showSafeZones: boolean;
  isPureVector: boolean;
  pathCount: number;
  layerCount: number;
  onChangeAudienceMode: (mode: UkOohAudienceMode) => void;
  onSelectUkScene: (sceneId: UkOohSceneId) => void;
  onToggleSafeZones: () => void;
  onLaunchUkOohTour: (mode: UkOohAudienceMode) => void;
}

export function UkOohGuideMenu({
  brand,
  activeScene,
  audienceMode,
  showSafeZones,
  isPureVector,
  pathCount,
  layerCount,
  onChangeAudienceMode,
  onSelectUkScene,
  onToggleSafeZones,
  onLaunchUkOohTour,
}: UkOohGuideMenuProps) {
  const isTeen = audienceMode === 'teen';

  const activeSpec: UkOohFormatSpec =
    UK_OOH_FORMAT_SPECS.find((s) => s.id === activeScene) ?? UK_OOH_FORMAT_SPECS[0];

  const readiness = useMemo(
    () =>
      evaluateBrandForUkOoh({
        formatId: activeSpec.id,
        brandName: brand.name,
        primaryHexes: brand.paletteSpecs.slice(0, 4).map((p) => p.hex),
        isPureVector,
        pathCount,
        maxLayerCount: layerCount,
      }),
    [activeSpec.id, brand.name, brand.paletteSpecs, isPureVector, pathCount, layerCount]
  );

  return (
    <aside
      data-tour="uk-ooh-panel"
      data-testid="uk-ooh-guide-menu"
      aria-label="UK Out-of-Home Billboards and Transit Guide"
      className="w-full xl:w-[360px] shrink-0 bg-white border-t xl:border-t-0 xl:border-l border-[#D8DCE0] flex flex-col xl:overflow-y-auto pb-24 xl:pb-6"
    >
      {/* Header & Knowledge Level Switcher (Cognitive Load Progressive Disclosure) */}
      <div className="p-4 border-b border-[#E4E6E8] bg-[#F7F5F0]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium text-[#5A6570]">
              UK Out-of-Home &amp; London Transit
            </p>
            <h2 className="font-display text-base font-bold text-[#11181C] leading-snug mt-0.5">
              UK Billboard &amp; Station Guide
            </h2>
          </div>
          <StudioTooltip
            label={isTeen ? 'Launch Plain-English Walkthrough' : 'Launch Agency Spec Walkthrough'}
            hint={
              isTeen
                ? 'Interactive Driver.js tour explaining every UK billboard rule in simple words'
                : 'Interactive Driver.js tour covering UK mm trim, 1:10 DPI, FOGRA39 & TfL rules'
            }
          >
            <button
              type="button"
              data-tour="uk-ooh-tour-btn"
              data-testid="uk-ooh-tour-btn"
              onClick={() => onLaunchUkOohTour(audienceMode)}
              className="inline-flex items-center gap-1.5 min-h-[38px] md:min-h-[32px] px-2.5 py-1.5 text-[11px] font-semibold text-white bg-[#1C381D] hover:bg-[#142915] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              Guide Tour
            </button>
          </StudioTooltip>
        </div>

        {/* Simple / Teen vs Advanced ICP Mode Segmented Control */}
        <div
          data-tour="uk-ooh-mode-toggle"
          role="group"
          aria-label="Guide explanation complexity mode"
          className="mt-3 grid grid-cols-2 gap-1 p-1 bg-[#E6E9EC] rounded-md"
        >
          <StudioTooltip
            label="Simple / Teen Mode"
            hint="Zero jargon · Everyday size analogies · 3-second readability tips"
          >
            <button
              type="button"
              data-testid="uk-ooh-mode-teen"
              aria-pressed={isTeen}
              onClick={() => onChangeAudienceMode('teen')}
              className={`min-h-[40px] md:min-h-[34px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                isTeen
                  ? 'bg-white text-[#11181C] border border-[#D8DCE0]'
                  : 'text-[#5A6570] hover:text-[#11181C]'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Simple / Teen
            </button>
          </StudioTooltip>
          <StudioTooltip
            label="Advanced ICP Mode"
            hint="UK media-owner specs · mm trim, 1:10 DPI, FOGRA39 TAC & TfL rules"
          >
            <button
              type="button"
              data-testid="uk-ooh-mode-pro"
              aria-pressed={!isTeen}
              onClick={() => onChangeAudienceMode('pro')}
              className={`min-h-[40px] md:min-h-[34px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                !isTeen
                  ? 'bg-[#11181C] text-white'
                  : 'text-[#5A6570] hover:text-[#11181C]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Advanced ICP
            </button>
          </StudioTooltip>
        </div>

        <p className="mt-2 text-[11px] text-[#5A6570] leading-relaxed">
          {isTeen
            ? 'Explains every UK poster, Tube wall, and bus ad like a friend walking you through London—hover any item for instant tips.'
            : 'Full UK OOH production tolerances (Global/TfL, JCDecaux, Clear Channel, Ocean Outdoor) calibrated for print buyers & brand studios.'}
        </p>
      </div>

      {/* Descriptive UK Locations Menu (Hick's Law: 6 clear scannable choices) */}
      <div className="p-4 border-b border-[#E4E6E8]" data-tour="uk-ooh-menu-list">
        <div className="flex items-baseline justify-between gap-2 mb-2.5">
          <h3 className="text-xs font-semibold text-[#11181C]">
            UK Locations &amp; Standard Formats
          </h3>
          <span className="text-[11px] font-mono tabular-nums text-[#68737D]">
            6 UK scenes
          </span>
        </div>

        <div
          role="listbox"
          aria-label="UK Out-of-Home billboard and transit locations"
          className="space-y-1.5"
        >
          {UK_OOH_FORMAT_SPECS.map((spec) => {
            const isActive = activeScene === spec.id;
            return (
              <StudioTooltip
                key={spec.id}
                label={`${spec.title} (${spec.ukCode})`}
                hint={isTeen ? spec.teenTooltip : spec.proTooltip}
                side="left"
              >
                <button
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  data-testid={`uk-ooh-menu-${spec.id}`}
                  onClick={() => onSelectUkScene(spec.id)}
                  className={`w-full text-left p-2.5 rounded-md border transition-colors ${
                    isActive
                      ? 'border-[#1C381D] bg-[#F4F7F4]'
                      : 'border-[#E4E6E8] bg-white hover:border-[#9AA3AC] hover:bg-[#FAFBFB]'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold text-[#11181C] truncate">
                      {spec.title}
                    </span>
                    <span className="text-[10px] font-mono tabular-nums text-[#5A6570] whitespace-nowrap shrink-0">
                      {spec.ukCode}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#5A6570] flex items-center gap-1.5 flex-wrap">
                    <MapPin className="w-3 h-3 shrink-0 text-[#68737D]" aria-hidden="true" />
                    <span className="truncate">{spec.locationLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-[10px]">{spec.avgDwellTime}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#3F4A54] leading-snug line-clamp-2">
                    {isTeen ? spec.teenSizeAnalogy : `${spec.physicalMm.width}×${spec.physicalMm.height} mm · ${spec.scale1to10Spec}`}
                  </p>
                </button>
              </StudioTooltip>
            );
          })}
        </div>

        {/* Safe Zone Overlay Toggle */}
        <div className="mt-3 pt-3 border-t border-[#EFEFEF] flex items-center justify-between gap-2">
          <StudioTooltip
            label={isTeen ? 'Show the Green Safe Box on the Billboard' : 'Toggle Trim & Safe-Margin Aperture Overlay'}
            hint={
              isTeen
                ? 'Draws the exact dashed box so you can see where the real metal frame sits'
                : `Displays ${activeSpec.visibleMm.width}×${activeSpec.visibleMm.height} mm visible aperture & ${activeSpec.safeZoneMm} mm safe margin`
            }
          >
            <button
              type="button"
              data-tour="uk-ooh-safezone-btn"
              data-testid="uk-ooh-safezone-toggle"
              aria-pressed={showSafeZones}
              onClick={onToggleSafeZones}
              className={`w-full min-h-[40px] md:min-h-[34px] inline-flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap ${
                showSafeZones
                  ? 'bg-[#1C381D] text-white border-[#1C381D]'
                  : 'bg-white text-[#11181C] border-[#D8DCE0] hover:bg-[#F7F5F0]'
              }`}
            >
              <Frame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {showSafeZones
                ? isTeen
                  ? 'Hide Safe Zone Box'
                  : `Safe Margin Active (${activeSpec.safeZoneMm} mm)`
                : isTeen
                  ? 'Show Safe Zone Box'
                  : `Show UK Safe Margin (${activeSpec.safeZoneMm} mm)`}
            </button>
          </StudioTooltip>
        </div>
      </div>

      {/* Selected Format Deep-Dive (Mode-Adapted: Simple/Teen vs Advanced ICP) */}
      <div className="p-4 border-b border-[#E4E6E8] space-y-3" data-tour="uk-ooh-spec-card">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-[#11181C] flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-[#1C381D]" aria-hidden="true" />
            {isTeen ? `How ${activeSpec.shortTitle} Works` : `${activeSpec.ukCode} Technical Spec`}
          </h3>
          <span className="text-[11px] font-mono tabular-nums text-[#68737D]">
            {activeSpec.physicalMm.width / 1000}m × {activeSpec.physicalMm.height / 1000}m
          </span>
        </div>

        {isTeen ? (
          <div className="space-y-2.5 text-xs leading-relaxed text-[#2C353D]">
            <p>{activeSpec.teenSummary}</p>

            <div className="p-3 rounded-md bg-[#F7F5F0] border border-[#E4E6E8] space-y-2">
              <div>
                <div className="text-[11px] font-semibold text-[#11181C]">
                  Real-life size comparison
                </div>
                <p className="text-[11px] text-[#3F4A54] mt-0.5">{activeSpec.teenSizeAnalogy}</p>
              </div>
              <div className="pt-2 border-t border-[#E4E6E8]">
                <div className="text-[11px] font-semibold text-[#1C381D]">
                  Golden design rule
                </div>
                <p className="text-[11px] text-[#3F4A54] mt-0.5">{activeSpec.teenGoldenRule}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="p-2.5 rounded-md border border-[#E4E6E8] bg-white">
                <div className="text-[#68737D]">How far away?</div>
                <div className="font-mono tabular-nums font-semibold text-[#11181C] mt-0.5">
                  {activeSpec.viewingDistanceM}
                </div>
              </div>
              <div className="p-2.5 rounded-md border border-[#E4E6E8] bg-white">
                <div className="text-[#68737D]">How long seen?</div>
                <div className="font-mono tabular-nums font-semibold text-[#11181C] mt-0.5">
                  {activeSpec.avgDwellTime}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3 text-xs text-[#2C353D]">
            <p className="leading-relaxed">{activeSpec.proSummary}</p>

            {/* Tabular UK Media Spec Table */}
            <dl className="divide-y divide-[#EFEFEF] border border-[#E4E6E8] rounded-md bg-[#FAFBFB] text-[11px]">
              <div className="px-3 py-2 flex items-baseline justify-between gap-2">
                <dt className="text-[#5A6570]">Physical Trim</dt>
                <dd className="font-mono tabular-nums font-semibold text-[#11181C] text-right">
                  {activeSpec.physicalMm.width} × {activeSpec.physicalMm.height} mm
                </dd>
              </div>
              <div className="px-3 py-2 flex items-baseline justify-between gap-2">
                <dt className="text-[#5A6570]">Visible Aperture</dt>
                <dd className="font-mono tabular-nums font-semibold text-[#11181C] text-right">
                  {activeSpec.visibleMm.width} × {activeSpec.visibleMm.height} mm
                </dd>
              </div>
              <div className="px-3 py-2 flex items-baseline justify-between gap-2">
                <dt className="text-[#5A6570]">Bleed / Safe Margin</dt>
                <dd className="font-mono tabular-nums font-semibold text-[#11181C] text-right">
                  {activeSpec.bleedMm} mm / {activeSpec.safeZoneMm} mm
                </dd>
              </div>
              <div className="px-3 py-2 flex items-baseline justify-between gap-2">
                <dt className="text-[#5A6570]">1:10 Print Setup</dt>
                <dd className="font-mono tabular-nums font-semibold text-[#11181C] text-right">
                  {activeSpec.scale1to10Spec}
                </dd>
              </div>
              <div className="px-3 py-2 flex items-baseline justify-between gap-2">
                <dt className="text-[#5A6570]">Digital Parity</dt>
                <dd className="font-mono tabular-nums text-[#11181C] text-right">
                  {activeSpec.digitalEquivalentPx}
                </dd>
              </div>
              <div className="px-3 py-2 flex items-baseline justify-between gap-2">
                <dt className="text-[#5A6570]">Colour / Max TAC</dt>
                <dd className="font-mono tabular-nums text-[#11181C] text-right">
                  {activeSpec.maxTacPct}% · FOGRA39
                </dd>
              </div>
              <div className="px-3 py-2 flex items-baseline justify-between gap-2">
                <dt className="text-[#5A6570]">UK Media Owners</dt>
                <dd className="text-[#11181C] font-medium text-right">{activeSpec.mediaOwners}</dd>
              </div>
            </dl>

            {/* Cognitive Science & Neuromarketing Rationale */}
            <div className="p-3 rounded-md bg-[#F7F5F0] border border-[#E4E6E8]">
              <div className="text-[11px] font-semibold text-[#11181C]">
                Cognitive &amp; Viewing-Distance Rationale
              </div>
              <p className="mt-1 text-[11px] text-[#3F4A54] leading-relaxed">
                {activeSpec.proCognitiveNote}
              </p>
            </div>

            {/* Print Buyer Pre-Press Checklist */}
            <div>
              <div className="text-[11px] font-semibold text-[#11181C] mb-1.5">
                Pre-Press Delivery Checklist
              </div>
              <ul className="space-y-1.5 text-[11px] text-[#3F4A54] list-disc pl-4">
                {activeSpec.proPrintChecklist.map((line) => (
                  <li key={line} className="leading-snug">
                    {line}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[10px] text-[#68737D] leading-snug">
                Compliance: {activeSpec.complianceNotes}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Live Automated Brand Readiness Check for Current Active Brand */}
      <div className="p-4 space-y-2.5" data-tour="uk-ooh-readiness">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-[#11181C]">
            {isTeen
              ? `Is ${brand.shortName} Ready for This Spot?`
              : `Live OOH Audit · ${brand.shortName}`}
          </h3>
          <StudioTooltip
            label="Automated UK OOH Readiness Check"
            hint={
              isTeen
                ? 'Checks sharpness, contrast on rainy days, and the 3-second rule automatically'
                : 'Evaluates vector scalability, WCAG AA luminance ratio, and Route UK viewing complexity'
            }
          >
            <span className="inline-flex items-center gap-1 text-[11px] font-mono tabular-nums font-semibold text-[#1C381D]">
              <HelpCircle className="w-3 h-3 text-[#68737D]" aria-hidden="true" />
              {readiness.contrastRatioOnWhite}:1
            </span>
          </StudioTooltip>
        </div>

        <div className="space-y-2">
          {readiness.checks.map((chk) => {
            const Icon =
              chk.status === 'pass'
                ? CheckCircle2
                : chk.status === 'warn'
                  ? AlertTriangle
                  : ShieldAlert;
            const statusText =
              chk.status === 'pass' ? 'Pass' : chk.status === 'warn' ? 'Tip' : 'Fix';
            const colorClass =
              chk.status === 'pass'
                ? 'text-[#1C381D]'
                : chk.status === 'warn'
                  ? 'text-[#9A5B13]'
                  : 'text-[#B42318]';

            return (
              <div
                key={chk.id}
                className="p-2.5 rounded-md border border-[#E4E6E8] bg-white space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#11181C] flex items-center gap-1.5">
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${colorClass}`} aria-hidden="true" />
                    {chk.label}
                  </span>
                  <span className={`text-[10px] font-mono font-semibold uppercase ${colorClass}`}>
                    {statusText}
                  </span>
                </div>
                <p className="text-[11px] text-[#4A5560] leading-snug">
                  {isTeen ? chk.teenMessage : chk.proMessage}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
