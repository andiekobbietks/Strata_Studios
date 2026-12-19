import {
  BookOpen,
  Download,
  FileText,
  LayoutGrid,
  Layers,
  Shirt,
} from 'lucide-react';
import { StudioTooltip } from './StudioTooltip';

export type WorkspaceTab = 'hub' | 'layers' | 'mockups' | 'brandkit' | 'sheets' | 'text';

interface StudioHeaderProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onExportSvg: () => void;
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
    hint: 'Canva-style AI decomposer & 14 HD mockup templates',
    Icon: LayoutGrid,
  },
  {
    id: 'layers',
    label: 'Layers',
    shortLabel: 'Layers',
    hint: 'Inspect & edit SVG layer groups & live text',
    Icon: Layers,
  },
  {
    id: 'mockups',
    label: 'Mockups',
    shortLabel: 'Mockups',
    hint: 'Male & Female techwear, storefront, web & gear previews',
    Icon: Shirt,
  },
  {
    id: 'brandkit',
    label: 'Brand Kit',
    shortLabel: 'Brand Kit',
    hint: 'HEX/RGB/CMYK codes, UKIPO TM3, 4 black films & ZIP pack',
    Icon: BookOpen,
  },
  {
    id: 'sheets',
    label: 'PDF Sheets',
    shortLabel: 'Sheets',
    hint: '9 production sheets, upload & AI layer tools',
    Icon: FileText,
  },
];

export function StudioHeader({
  activeTab,
  onSelectTab,
  onExportSvg,
}: StudioHeaderProps) {
  return (
    <>
      {/* Strict 3-zone sticky top bar (desktop + mobile) */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-[#E4E6E8] px-4 lg:px-6 flex items-center justify-between gap-4 lg:gap-8 shrink-0">
        {/* Zone 1: Single-line brand title */}
        <a
          href="#artboard"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('hub');
          }}
          className="font-display text-lg font-bold tracking-tight text-[#11181C] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C381D]"
        >
          Strata Studio
        </a>

        {/* Zone 2: Clean 5-link single-line navigation (desktop) */}
        <nav
          aria-label="Workspace sections"
          className="hidden md:flex items-center gap-5 lg:gap-7"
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
                      : item.id === 'mockups'
                        ? 'mockup-nav'
                        : item.id === 'brandkit'
                          ? 'brandkit-nav'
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

        {/* Zone 3: Single primary action (40px+ mobile touch target) */}
        <div className="flex items-center shrink-0">
          <StudioTooltip
            label="Export current layered SVG"
            hint="Downloads sanitized infinite-scale vector (.svg)"
            side="bottom"
            align="end"
          >
            <button
              type="button"
              onClick={onExportSvg}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 md:px-4 py-2 text-xs font-semibold text-white bg-[#1C381D] hover:bg-[#152B16] rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C381D]"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export SVG</span>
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
        <div className="grid grid-cols-5 h-[60px]">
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
