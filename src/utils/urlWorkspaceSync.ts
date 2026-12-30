import type { WorkspaceTab } from '../components/StudioHeader';

export const VALID_WORKSPACE_TABS: readonly WorkspaceTab[] = [
  'hub',
  'interiors',
  'layers',
  'scrollytelling',
  'mockups',
  'brandkit',
  'sheets',
  'text',
] as const;

const VALID_TAB_SET = new Set<string>(VALID_WORKSPACE_TABS);

export interface ParsedWorkspaceUrl {
  tab: WorkspaceTab | null;
  brandId: string | null;
}

export function isValidWorkspaceTab(value: string | null | undefined): value is WorkspaceTab {
  return Boolean(value && VALID_TAB_SET.has(value));
}

export function parseWorkspaceUrl(search: string): ParsedWorkspaceUrl {
  try {
    const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
    const rawTab = params.get('tab')?.trim().toLowerCase() ?? null;
    const rawBrand = params.get('brand')?.trim() ?? null;

    return {
      tab: isValidWorkspaceTab(rawTab) ? rawTab : null,
      brandId: rawBrand && rawBrand.length > 0 && rawBrand.length <= 80 ? rawBrand : null,
    };
  } catch {
    return { tab: null, brandId: null };
  }
}

export function buildWorkspaceUrlSearch(
  currentSearch: string,
  state: { tab: WorkspaceTab; brandId: string }
): string {
  const params = new URLSearchParams(
    currentSearch.startsWith('?') ? currentSearch.slice(1) : currentSearch
  );
  params.set('tab', state.tab);
  if (state.brandId.trim()) {
    params.set('brand', state.brandId.trim());
  }
  const encoded = params.toString();
  return encoded ? `?${encoded}` : '';
}
