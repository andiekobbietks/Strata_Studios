import type { WorkspaceTab } from '../components/StudioHeader';

export type CommandCategory = 'Navigation' | 'Brands' | 'Actions' | 'Workspace Mode';

export interface CommandPaletteItem {
  id: string;
  label: string;
  description: string;
  category: CommandCategory;
  shortcut?: string;
  keywords?: string[];
  accentHex?: string;
  run: () => void;
}

export function filterCommandItems(
  items: CommandPaletteItem[],
  query: string
): CommandPaletteItem[] {
  const clean = query.trim().toLowerCase();
  if (!clean) return items;

  const tokens = clean.split(/\s+/).filter(Boolean);

  const scored: Array<{ item: CommandPaletteItem; score: number }> = [];
  for (const item of items) {
    const labelLower = item.label.toLowerCase();
    const descLower = item.description.toLowerCase();
    const catLower = item.category.toLowerCase();
    const kwLower = (item.keywords ?? []).join(' ').toLowerCase();
    const haystack = `${labelLower} ${descLower} ${catLower} ${kwLower}`;

    if (!tokens.every((tok) => haystack.includes(tok))) continue;

    let score = 0;
    if (labelLower === clean) score += 100;
    else if (labelLower.startsWith(clean)) score += 60;
    else if (labelLower.includes(clean)) score += 35;
    if (kwLower.includes(clean)) score += 20;
    if (catLower.includes(clean)) score += 10;
    score -= item.label.length * 0.05;

    scored.push({ item, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.map((entry) => entry.item);
}

export function groupCommandsByCategory(
  items: CommandPaletteItem[]
): Array<{ category: CommandCategory; items: CommandPaletteItem[] }> {
  const order: CommandCategory[] = ['Navigation', 'Brands', 'Actions', 'Workspace Mode'];
  const map = new Map<CommandCategory, CommandPaletteItem[]>();

  for (const item of items) {
    const list = map.get(item.category);
    if (list) list.push(item);
    else map.set(item.category, [item]);
  }

  return order
    .filter((cat) => (map.get(cat)?.length ?? 0) > 0)
    .map((category) => ({ category, items: map.get(category) ?? [] }));
}

export function wrapSelectedIndex(current: number, delta: number, count: number): number {
  if (count <= 0) return 0;
  return (current + delta + count) % count;
}

export const TAB_COMMAND_META: Array<{
  tab: WorkspaceTab;
  label: string;
  description: string;
  keywords: string[];
}> = [
  {
    tab: 'hub',
    label: 'Go to Template Hub',
    description: 'Browse brands, presets, and mockup marketplace',
    keywords: ['home', 'templates', 'gallery', 'marketplace'],
  },
  {
    tab: 'interiors',
    label: 'Go to Interiors Studio',
    description: 'Wallpaper patterns, paintings, EXIF and IP PDFs',
    keywords: ['wallpaper', 'art', 'exif', 'room'],
  },
  {
    tab: 'layers',
    label: 'Go to Layers Workbench',
    description: 'Edit vector layers, clean flecks, swap live fonts',
    keywords: ['svg', 'vector', 'inspector', 'cleanup', 'break apart'],
  },
  {
    tab: 'scrollytelling',
    label: 'Go to Scrollytelling Stage',
    description: 'Preview scroll assembly, timing, easing & HTML export',
    keywords: ['scroll', 'animation', 'gsap', 'd3', 'story'],
  },
  {
    tab: 'mockups',
    label: 'Go to HD Mockups',
    description: 'Preview artwork on apparel, packaging, and UK billboards',
    keywords: ['3d', 'tshirt', 'billboard', 'hoodie', 'ooh'],
  },
  {
    tab: 'brandkit',
    label: 'Go to Brand Kit & UKIPO',
    description: 'Spot colours, pantones, TM3 preflight & client pitch',
    keywords: ['pantone', 'colors', 'trademark', 'tm3', 'guidelines'],
  },
  {
    tab: 'sheets',
    label: 'Go to PDF Sheets',
    description: 'Extract exact cubic Bezier paths from PDF pages',
    keywords: ['pdf', 'extract', 'pages', 'bezier'],
  },
];
