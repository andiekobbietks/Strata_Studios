import {
  BookOpen,
  Command,
  Compass,
  Download,
  FileText,
  Film,
  Home,
  LayoutGrid,
  Layers,
  Search,
  Shirt,
} from 'lucide-react';
import { StudioTooltip } from './StudioTooltip';

export type WorkspaceTab =
  | 'hub'
  | 'interiors'
  | 'layers'
  | 'scrollytelling'
  | 'mockups'
  | 'brandkit'
  | 'sheets'
  | 'text';

export type ExperienceMode = 'easy' | 'pro';

interface StudioHeaderProps {
  activeTab: WorkspaceTab;
  experienceMode?: ExperienceMode;
  onChangeExperienceMode?: (mode: ExperienceMode) => void;
  onSelectTab: (tab: WorkspaceTab) => void;
  onExportSvg: () => void;
  onOpenGuide?: () => void;
  onOpenAbout?: () => void;
  onOpenShortcuts?: () => void;
  onOpenCommandPalette?: () => void;
}

const NAV_ITEMS: Array<{
  id: WorkspaceTab;
  label: string;
  shortLabel: string;
  hint: string;
  Icon: typeof LayoutGrid;
}> = [
  {
    id: 'hub',
    label: 'Hub',
    shortLabel: 'Hub',
    hint: 'AI logo decomposer, personal showcases & 20 HD mockup templates',
    Icon: LayoutGrid,
  },
  {
    id: 'interiors',
    label: 'Interiors',
    shortLabel: 'Interiors',
    hint: 'Hand-drawing restoration, 5 UK rooms, wallpaper repeat builder, EXIF & IP PDFs',
    Icon: Home,
  },
  {
    id: 'layers',
    label: 'Layers',
    shortLabel: 'Layers',
    hint: 'Inspect & edit SVG layer groups, spot plates, live text & 9-edition gallery',
    Icon: Layers,
  },
  {
    id: 'scrollytelling',
    label: 'Scrollytelling',
    shortLabel: 'Story',
    hint: 'Albino Tonnina-style d3-interpolate scroll story, debugger & GSAP/CSS code export',
    Icon: Film,
  },
  {
    id: 'mockups',
    label: 'Mockups',
    shortLabel: 'Mockups',
    hint: 'Apparel, UK billboards, London Tube/Overground & storefront previews',
    Icon: Shirt,
  },
  {
    id: 'brandkit',
    label: 'Brand Kit',
    shortLabel: 'Kit',
    hint: 'Interactive Pantone PMS/CMYK swatch chips, UKIPO TM3, 4 black films & ZIP pack',
    Icon: BookOpen,
  },
  {
    id: 'sheets',
    label: 'PDF Sheets',
    shortLabel: 'PDFs',
    hint: '9 production sheets, PDF vector extraction & AI layer tools',
    Icon: FileText,
  },
];

export function StudioHeader({
  activeTab,
  experienceMode = 'pro',
  onChangeExperienceMode,
  onSelectTab,
  onExportSvg,
  onOpenGuide,
  onOpenAbout,
  onOpenShortcuts,
  onOpenCommandPalette,
}: StudioHeaderProps) {
  return (
    <>
      {/* Strict 3-zone sticky top bar (desktop + mobile) */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-[#E4E6E8] px-4 lg:px-6 flex items-center justify-between gap-3 lg:gap-6 shrink-0">
        {/* Zone 1: Single-line brand title + Info trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <a
            href="#artboard"
            onClick={(e) => {
              e.preventDefault();
              onSelectTab('hub');
            }}
            className="font-display text-lg font-bold tracking-tight text-[#11181C] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C381D]"
          >
            Strata Studio
          </a>
          <StudioTooltip
            label="About Strata Studio & Brand Identity"
            hint="Strategic vision, V01–V04 logo system & dual IP protection"
            side="bottom"
            align="start"
          >
            <button
              type="button"
              data-testid="open-about-strata-btn"
              onClick={onOpenAbout}
              aria-label="About Strata Studio and Brand Identity"
              className="w-6 h-6 rounded-full bg-[#FAF9F6] hover:bg-[#ECEAE4] border border-[#D8DCE0] text-[#11181C] text-[11px] font-mono font-bold inline-flex items-center justify-center transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-[#1C381D]"
            >
              i
            </button>
          </StudioTooltip>
        </div>

        {/* Zone 2: Clean 6-link single-line navigation (desktop) */}
        <nav
          aria-label="Workspace sections"
          className="hidden md:flex items-center gap-4 lg:gap-6"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeTab === item.id || (item.id === 'layers' && activeTab === 'text');
            return (
              <StudioTooltip key={item.id} label={item.label} hint={item.hint} side="bottom">
                <button
                  type="button"
                  data-tour={
                    item.id === 'hub'
                      ? 'hub-nav'
                      : item.id === 'interiors'
                        ? 'interiors-nav'
                        : item.id === 'layers'
                          ? 'layers-nav'
                          : item.id === 'scrollytelling'
                            ? 'scrollytelling-nav'
                            : item.id === 'mockups'
                              ? 'mockup-nav'
                              : item.id === 'brandkit'
                                ? 'brandkit-nav'
                                : item.id === 'sheets'
                                  ? 'sheets-nav'
                                  : undefined
                  }
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C381D] ${
                    isActive
                      ? 'text-[#1C381D]'
                      : 'text-[#5A6570] hover:text-[#11181C]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-[#1C381D]"
                    />
                  )}
                </button>
              </StudioTooltip>
            );
          })}
        </nav>

        {/* Zone 3: Easy/Pro Mode + Shortcuts + Guide + Primary Export */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {onChangeExperienceMode && (
            <StudioTooltip
              label="Workspace Complexity"
              hint="Easy hides dense pro tools; Pro shows blend modes, spot overrides, XML & Debugger"
              side="bottom"
              align="end"
            >
              <div
                role="group"
                aria-label="Workspace mode"
                data-testid="experience-mode-toggle"
                className="inline-flex items-center p-0.5 bg-[#F2F4F6] border border-[#D8DCE0] rounded-md shrink-0"
              >
                {(['easy', 'pro'] as const).map((mode) => {
                  const active = experienceMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      data-testid={`experience-mode-${mode}`}
                      aria-pressed={active}
                      onClick={() => onChangeExperienceMode(mode)}
                      className={`px-2 py-1 text-[10.5px] sm:text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                        active
                          ? mode === 'easy'
                            ? 'bg-[#1C381D] text-white'
                            : 'bg-[#11181C] text-white'
                          : 'text-[#5A6570] hover:text-[#11181C]'
                      }`}
                    >
                      {mode === 'easy' ? 'Easy' : 'Pro'}
                    </button>
                  );
                })}
              </div>
            </StudioTooltip>
          )}
          {onOpenCommandPalette && (
            <StudioTooltip
              label="Command Palette"
              hint="Press Ctrl/Cmd + K to jump to any tab, brand, or action"
              side="bottom"
              align="end"
            >
              <button
                type="button"
                data-testid="open-command-palette-btn"
                onClick={onOpenCommandPalette}
                aria-label="Open command palette"
                className="inline-flex items-center gap-1.5 h-9 px-2 sm:px-2.5 text-[#11181C] bg-[#FAF9F6] hover:bg-[#ECEAE4] border border-[#D8DCE0] rounded-md transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C381D]"
              >
                <Search className="w-3.5 h-3.5 text-[#1C381D]" aria-hidden="true" />
                <kbd className="hidden lg:inline text-[10px] font-mono text-[#5A6570]">
                  ⌘K
                </kbd>
              </button>
            </StudioTooltip>
          )}
          {onOpenShortcuts && (
            <StudioTooltip
              label="Keyboard Shortcuts & Quick Presets"
              hint="Press Shift+? or click for cheat sheet"
              side="bottom"
              align="end"
            >
              <button
                type="button"
                data-testid="open-keyboard-shortcuts-btn"
                onClick={onOpenShortcuts}
                aria-label="Open keyboard shortcuts cheat sheet"
                className="hidden sm:inline-flex strata-primary-btn items-center justify-center w-9 h-9 text-[#11181C] bg-[#F7F6F2] hover:bg-[#ECEAE4] border border-[#D8DCE0] rounded-md transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C381D]"
              >
                <Command className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
              </button>
            </StudioTooltip>
          )}
          {onOpenGuide && (
            <StudioTooltip
              label="Universal Tooltip Library & Guided Tours"
              hint="Interactive guides for Everyday, Brand Builder & Pro Specialist levels"
              side="bottom"
              align="end"
            >
              <button
                type="button"
                data-testid="open-studio-guide-btn"
                onClick={onOpenGuide}
                aria-label="Open Studio Guide"
                className="strata-primary-btn inline-flex items-center gap-1.5 min-h-[36px] px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[#11181C] bg-[#F7F6F2] hover:bg-[#ECEAE4] border border-[#D8DCE0] rounded-md whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C381D]"
              >
                <Compass className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                <span className="hidden lg:inline">Guide</span>
              </button>
            </StudioTooltip>
          )}
          <StudioTooltip
            label="Preview & export artwork"
            hint="Adjust format (SVG, PNG, JPEG, WebP), resolution & quality before downloading"
            side="bottom"
            align="end"
          >
            <button
              type="button"
              data-testid="header-export-btn"
              onClick={onExportSvg}
              className="strata-primary-btn inline-flex items-center gap-1.5 min-h-[36px] px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1C381D] hover:bg-[#152B16] rounded-md whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C381D]"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Export</span>
            </button>
          </StudioTooltip>
        </div>
      </header>

      {/* Mobile fixed bottom thumb-zone tab bar (56px top + 60px bottom = 116px <= 15% of 844px) */}
      <nav
        aria-label="Mobile workspace sections"
        data-testid="mobile-bottom-nav"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E4E6E8] pb-safe"
      >
        <div className="grid grid-cols-7 h-[60px]">
          {NAV_ITEMS.map(({ id, label, shortLabel, Icon }) => {
            const isActive =
              activeTab === id || (id === 'layers' && activeTab === 'text');
            return (
              <button
                key={id}
                type="button"
                aria-label={label}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10px] font-medium transition-colors whitespace-nowrap ${
                  isActive ? 'text-[#1C381D] font-semibold' : 'text-[#5A6570]'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-3 h-0.5 rounded-b bg-[#1C381D]"
                  />
                )}
                <Icon className="w-[18px] h-[18px]" strokeWidth={isActive ? 2.25 : 1.75} aria-hidden="true" />
                <span>{shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
