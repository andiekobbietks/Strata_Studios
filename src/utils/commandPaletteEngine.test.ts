import assert from 'node:assert/strict';
import test from 'node:test';
import {
  TAB_COMMAND_META,
  filterCommandItems,
  groupCommandsByCategory,
  wrapSelectedIndex,
  type CommandPaletteItem,
} from './commandPaletteEngine';

const noop = () => {};

const SAMPLE_ITEMS: CommandPaletteItem[] = [
  ...TAB_COMMAND_META.map((t) => ({
    id: `tab-${t.tab}`,
    label: t.label,
    description: t.description,
    category: 'Navigation' as const,
    keywords: t.keywords,
    run: noop,
  })),
  {
    id: 'brand-sharon',
    label: 'Switch to Sharon Kostini',
    description: 'Editorial & Gallery mark',
    category: 'Brands',
    keywords: ['ks', 'house of us'],
    run: noop,
  },
  {
    id: 'action-pack',
    label: 'Export PNG + SVG Layer Pack (.zip)',
    description: 'Download all visible layers as separate SVGs and 2x PNGs',
    category: 'Actions',
    keywords: ['zip', 'batch', 'figma'],
    run: noop,
  },
  {
    id: 'mode-easy',
    label: 'Switch to Easy Mode',
    description: 'Hide dense specialist controls',
    category: 'Workspace Mode',
    run: noop,
  },
];

test('filterCommandItems matches multi-token queries across labels, keywords, and categories', () => {
  assert.equal(filterCommandItems(SAMPLE_ITEMS, '').length, SAMPLE_ITEMS.length);

  const sharon = filterCommandItems(SAMPLE_ITEMS, 'house of us');
  assert.equal(sharon.length, 1);
  assert.equal(sharon[0].id, 'brand-sharon');

  const pack = filterCommandItems(SAMPLE_ITEMS, 'figma zip');
  assert.equal(pack.length, 1);
  assert.equal(pack[0].id, 'action-pack');

  assert.equal(filterCommandItems(SAMPLE_ITEMS, 'nonexistent-xyz').length, 0);
});

test('groupCommandsByCategory orders categories consistently and wrapSelectedIndex wraps cleanly', () => {
  const grouped = groupCommandsByCategory(SAMPLE_ITEMS);
  assert.deepEqual(
    grouped.map((g) => g.category),
    ['Navigation', 'Brands', 'Actions', 'Workspace Mode']
  );

  assert.equal(wrapSelectedIndex(0, -1, 4), 3);
  assert.equal(wrapSelectedIndex(3, 1, 4), 0);
  assert.equal(wrapSelectedIndex(1, 1, 4), 2);
  assert.equal(wrapSelectedIndex(0, 1, 0), 0);
});
