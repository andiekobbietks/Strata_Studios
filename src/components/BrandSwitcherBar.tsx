import {
  Compass,
  FileArchive,
  Plus,
  Presentation,
  Save,
} from 'lucide-react';
import type { BrandId, BrandProfile } from '../data/brandProfiles';
import { StudioTooltip } from './StudioTooltip';

interface BrandSwitcherBarProps {
  brands: BrandProfile[];
  activeBrandId: BrandId;
  checklistDoneCount: number;
  checklistTotalCount: number;
  backupCount?: number;
  undoCount?: number;
  storageLabel?: string;
  storageEngine?: 'indexeddb' | 'localstorage';
  storageRatio?: number | null;
  onQuickSaveBackup?: () => void;
  onSelectBrand: (brandId: BrandId) => void;
  onOpenNewBrandWizard: () => void;
  onOpenClientPitch: () => void;
  onOpenRestorePoints: () => void;
  onOpenStudioGuide: () => void;
}

export function BrandSwitcherBar({
  brands,
  activeBrandId,
  checklistDoneCount,
  checklistTotalCount,
  backupCount = 0,
  undoCount = 0,
  storageLabel,
  storageEngine = 'indexeddb',
  storageRatio = null,
  onQuickSaveBackup,
  onSelectBrand,
  onOpenNewBrandWizard,
  onOpenClientPitch,
  onOpenRestorePoints,
  onOpenStudioGuide,
}: BrandSwitcherBarProps) {
  const activeBrand = brands.find((b) => b.id === activeBrandId) ?? brands[0];

  return (
    <div
      data-tour="brand-switcher"
      className="px-3.5 py-2.5 border-b border-[#E4E6E8] bg-[#FAFBFB] shrink-0 space-y-2"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[#5A6570]">
          Brand Workspace
        </span>
        <span className="text-[10px] font-mono text-[#68737D] truncate">
          {activeBrand.isCustom
            ? 'Custom · Guest Save'
            : activeBrand.id === 'strata'
              ? 'Dogfooded · 4 Marks'
              : activeBrand.id === 'aktops'
                ? 'AKTOps · Male+Female'
                : activeBrand.id === 'sharon'
                  ? 'UKIPO + Web'
                  : '9-Sheet Exemplar'}
        </span>
      </div>

      {/* Multi-Brand Selector Grid (Exemplars + User Onboarded Brands) */}
      <div
        role="group"
        aria-label="Active brand workspace"
        className="grid grid-cols-2 gap-1 p-0.5 bg-[#ECEFF1] rounded-md max-h-[104px] overflow-y-auto"
      >
        {brands.map((profile) => {
          const active = profile.id === activeBrandId;
          return (
            <StudioTooltip
              key={profile.id}
              label={profile.name}
              hint={profile.tagline}
              side="bottom"
            >
              <button
                type="button"
                data-testid={`brand-switch-${profile.id}`}
                aria-pressed={active}
                onClick={() => onSelectBrand(profile.id)}
                className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded text-[11px] font-semibold transition-all duration-150 truncate ${
                  active
                    ? 'bg-white text-[#11181C] shadow-xs'
                    : 'text-[#5A6570] hover:text-[#11181C]'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-xs shrink-0"
                  style={{ backgroundColor: profile.accentHex }}
                  aria-hidden="true"
                />
                <span className="truncate">{profile.shortName}</span>
              </button>
            </StudioTooltip>
          );
        })}
      </div>

      {/* Compact Studio Actions Strip: Onboard Brand | Pitch | .strata | Tour */}
      <div className="grid grid-cols-4 gap-1">
        <StudioTooltip
          label="Onboard New Brand"
          hint="Auto-trace PNG logo into layered Bezier SVG & 9-sheet pack"
          side="bottom"
        >
          <button
            type="button"
            data-tour="new-brand-btn"
            data-testid="open-new-brand-btn"
            onClick={onOpenNewBrandWizard}
            className="inline-flex items-center justify-center gap-1 py-1.5 px-1.5 text-[11px] font-medium text-[#11181C] bg-white border border-[#D8DCE0] hover:border-[#11181C] rounded transition-colors whitespace-nowrap"
          >
            <Plus className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Brand</span>
          </button>
        </StudioTooltip>

        <StudioTooltip
          label="Client Pitch Mode"
          hint="Full-screen approval & UKIPO sign-off deck"
          side="bottom"
        >
          <button
            type="button"
            data-tour="pitch-btn"
            data-testid="open-pitch-btn"
            onClick={onOpenClientPitch}
            className="inline-flex items-center justify-center gap-1 py-1.5 px-1.5 text-[11px] font-medium text-[#11181C] bg-white border border-[#D8DCE0] hover:border-[#11181C] rounded transition-colors whitespace-nowrap"
          >
            <Presentation className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Pitch</span>
          </button>
        </StudioTooltip>

        <StudioTooltip
          label="Restore Points & .strata"
          hint="Save browser restore points or export/import portable .strata archive"
          side="bottom"
        >
          <button
            type="button"
            data-tour="restore-btn"
            data-testid="open-restore-btn"
            onClick={onOpenRestorePoints}
            className="inline-flex items-center justify-center gap-1 py-1.5 px-1.5 text-[11px] font-medium text-[#11181C] bg-white border border-[#D8DCE0] hover:border-[#11181C] rounded transition-colors whitespace-nowrap"
          >
            <FileArchive className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>.strata</span>
          </button>
        </StudioTooltip>

        <StudioTooltip
          label="Interactive Driver.js Guide"
          hint={`Product tour, feature hints & onboarding checklist (${checklistDoneCount}/${checklistTotalCount})`}
          side="bottom"
        >
          <button
            type="button"
            data-testid="open-guide-btn"
            onClick={onOpenStudioGuide}
            style={{
              borderColor: activeBrand.accentSoftBorder,
              backgroundColor: activeBrand.accentSoftBg,
              color: activeBrand.accentHex,
            }}
            className="inline-flex items-center justify-center gap-1 py-1.5 px-1.5 text-[11px] font-semibold border hover:opacity-90 rounded transition-opacity whitespace-nowrap"
          >
            <Compass className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Tour</span>
          </button>
        </StudioTooltip>
      </div>

      {/* Local-First Quick Backup, Undo History & IndexedDB Storage Meter */}
      {onQuickSaveBackup && (
        <div
          data-testid="local-backup-strip"
          className="pt-1.5 border-t border-[#E4E6E8] space-y-1.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span
              data-testid="local-backup-readout"
              className="text-[10.5px] font-mono tabular-nums text-[#5A6570] truncate"
            >
              {backupCount} {backupCount === 1 ? 'backup' : 'backups'} · {undoCount} undo
            </span>
            <button
              type="button"
              data-testid="quick-save-backup-btn"
              onClick={onQuickSaveBackup}
              className="inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-semibold text-[#1C381D] bg-[#F2F6F2] hover:bg-[#E4EDE4] border border-[#C7D7C7] rounded transition-colors whitespace-nowrap shrink-0"
            >
              <Save className="w-3 h-3" aria-hidden="true" />
              <span>Save Backup</span>
            </button>
          </div>
          {storageLabel && (
            <button
              type="button"
              data-testid="sidebar-storage-meter"
              onClick={onOpenRestorePoints}
              className="w-full text-left group"
              title="Open storage meter and backup manager"
            >
              <div className="flex items-center justify-between text-[10px] font-mono text-[#68737D] group-hover:text-[#11181C] transition-colors">
                <span>{storageEngine === 'indexeddb' ? 'IndexedDB' : 'Local Storage'}</span>
                <span className="tabular-nums">{storageLabel}</span>
              </div>
              <div className="mt-1 h-1 w-full rounded-full bg-[#E4E6E8] overflow-hidden">
                <div
                  className={`h-full transition-[width] duration-300 ${
                    storageRatio !== null && storageRatio > 0.8
                      ? 'bg-[#752C2D]'
                      : 'bg-[#1C381D]'
                  }`}
                  style={{
                    width: `${Math.max(4, Math.min(100, Math.round((storageRatio ?? 0.04) * 100)))}%`,
                  }}
                />
              </div>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
