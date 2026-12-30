import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyEditionPreset,
  applySpotPlateIsolation,
  buildStandaloneLayerFilename,
  countVisibleLayers,
  formatSvgBlendModeStyle,
  humanizeLayerId,
  moveLayerIndex,
  normalizeHexColor,
  normalizeLayerBlendMode,
  removeLayersByIds,
  reorderLayer,
  resolveExportableSelectedLayers,
  shouldReorderLayerIds,
  toggleLayerLock,
  toggleLayerVisibility,
  updateLayerProperties,
  updateTextCopy,
  type SvgLayerItem,
  type SvgTextItem,
} from './svgLayerEngine';

const sampleLayers: SvgLayerItem[] = [
  {
    id: 'layer-crest-backing',
    label: 'Crest Backing',
    visible: true,
    locked: false,
    opacity: 1,
    fillOverride: null,
    strokeOverride: null,
    pathCount: 1,
    textCount: 0,
    plateTag: 'backing',
  },
  {
    id: 'layer-outer-frame',
    label: 'Outer Forest Frame',
    visible: true,
    locked: false,
    opacity: 1,
    fillOverride: null,
    strokeOverride: null,
    pathCount: 1,
    textCount: 0,
    plateTag: 'green',
  },
  {
    id: 'layer-inner-trim',
    label: 'Inner Burgundy Trim',
    visible: true,
    locked: false,
    opacity: 1,
    fillOverride: null,
    strokeOverride: null,
    pathCount: 1,
    textCount: 0,
    plateTag: 'burgundy',
  },
  {
    id: 'layer-gold-shadow',
    label: 'Warm Gold Drop Shadow',
    visible: true,
    locked: false,
    opacity: 0.65,
    fillOverride: null,
    strokeOverride: null,
    pathCount: 0,
    textCount: 2,
    plateTag: 'gold',
  },
];

const sampleTexts: SvgTextItem[] = [
  {
    id: 'text-nostalgia',
    layerId: 'layer-wordmark-nostalgia',
    originalText: 'Nostalgia',
    text: 'Nostalgia',
    fontSize: 136,
    fill: '#1C381D',
  },
  {
    id: 'text-ribbon',
    layerId: 'layer-ribbon-banner',
    originalText: 'IN-STORE & ONLINE',
    text: 'IN-STORE & ONLINE',
    fontSize: 20,
    fill: '#FAF6EE',
  },
];

test('humanizeLayerId formats raw SVG group ids cleanly', () => {
  assert.equal(humanizeLayerId('layer-tuscan_village', 0), 'Tuscan Village');
  assert.equal(humanizeLayerId('', 2), 'Vector Layer 3');
  assert.equal(humanizeLayerId('ribbon_banner', 1), 'Ribbon Banner');
});

test('normalizeHexColor validates and normalizes 3 and 6 digit hex values', () => {
  assert.equal(normalizeHexColor('#1c381d'), '#1C381D');
  assert.equal(normalizeHexColor('#f0a'), '#FF00AA');
  assert.equal(normalizeHexColor('not-a-color'), null);
});

test('toggleLayerVisibility and toggleLayerLock only mutate targeted layer', () => {
  const hidden = toggleLayerVisibility(sampleLayers, 'layer-inner-trim');
  assert.equal(hidden[2].visible, false);
  assert.equal(hidden[1].visible, true);
  assert.equal(countVisibleLayers(hidden), 3);

  const locked = toggleLayerLock(hidden, 'layer-outer-frame');
  assert.equal(locked[1].locked, true);
  assert.equal(locked[2].locked, false);
});

test('reorderLayer and moveLayerIndex preserve all layers and update paint order', () => {
  const movedUp = reorderLayer(sampleLayers, 'layer-outer-frame', 'up');
  assert.deepEqual(
    movedUp.map((l) => l.id),
    ['layer-crest-backing', 'layer-inner-trim', 'layer-outer-frame', 'layer-gold-shadow']
  );

  const movedToTop = reorderLayer(sampleLayers, 'layer-crest-backing', 'top');
  assert.equal(movedToTop[movedToTop.length - 1].id, 'layer-crest-backing');

  const movedDirect = moveLayerIndex(sampleLayers, 3, 0);
  assert.equal(movedDirect[0].id, 'layer-gold-shadow');
  assert.equal(movedDirect.length, 4);
});

test('updateLayerProperties clamps opacity between 0 and 1', () => {
  const over = updateLayerProperties(sampleLayers, 'layer-outer-frame', { opacity: 1.8 });
  assert.equal(over[1].opacity, 1);

  const under = updateLayerProperties(sampleLayers, 'layer-outer-frame', { opacity: -0.4 });
  assert.equal(under[1].opacity, 0);

  const colored = updateLayerProperties(sampleLayers, 'layer-outer-frame', {
    fillOverride: '#7D1416',
  });
  assert.equal(colored[1].fillOverride, '#7D1416');
});

test('updateTextCopy updates exact text item without altering siblings', () => {
  const updated = updateTextCopy(sampleTexts, 'text-ribbon', 'MILAN & LONDON');
  assert.equal(updated[1].text, 'MILAN & LONDON');
  assert.equal(updated[1].originalText, 'IN-STORE & ONLINE');
  assert.equal(updated[0].text, 'Nostalgia');
});

test('applyEditionPreset configures T-shirt and Wireframe editions accurately', () => {
  const goldMerch = applyEditionPreset(sampleLayers, 'tee-charcoal-gold');
  assert.equal(goldMerch.settings.canvasBg, '#121212');
  assert.equal(goldMerch.settings.monochromeInk, '#D4B475');
  assert.equal(goldMerch.layers.find((l) => l.id === 'layer-crest-backing')?.visible, false);
  assert.equal(goldMerch.layers.find((l) => l.id === 'layer-gold-shadow')?.visible, false);

  const wireframe = applyEditionPreset(sampleLayers, 'wireframe');
  assert.equal(wireframe.settings.wireframe, true);
  assert.equal(wireframe.settings.canvasBg, '#FFFFFF');
});

test('applySpotPlateIsolation isolates only matching plateTag layers', () => {
  const burgundyOnly = applySpotPlateIsolation(sampleLayers, 'burgundy');
  assert.equal(burgundyOnly.find((l) => l.id === 'layer-inner-trim')?.visible, true);
  assert.equal(burgundyOnly.find((l) => l.id === 'layer-outer-frame')?.visible, false);
  assert.equal(burgundyOnly.find((l) => l.id === 'layer-gold-shadow')?.visible, false);
});

test('shouldReorderLayerIds returns false when DOM order already matches paint order', () => {
  const matchingOrder = sampleLayers.map((l) => l.id);
  assert.equal(shouldReorderLayerIds(matchingOrder, sampleLayers), false);

  const reordered = reorderLayer(sampleLayers, 'layer-outer-frame', 'up');
  assert.equal(shouldReorderLayerIds(matchingOrder, reordered), true);
});

test('removeLayersByIds cleanly deletes targeted artifact layers without mutating others', () => {
  const pruned = removeLayersByIds(sampleLayers, ['layer-gold-shadow', 'layer-inner-trim']);
  assert.deepEqual(
    pruned.map((l) => l.id),
    ['layer-crest-backing', 'layer-outer-frame']
  );
  assert.equal(sampleLayers.length, 4);
});

test('buildStandaloneLayerFilename generates OS-safe slugs and deduplicates collisions', () => {
  const used = new Set<string>();
  const f1 = buildStandaloneLayerFilename('Nostalgia D\'Italia', 'Outer Forest Frame', 'layer-1', used);
  const f2 = buildStandaloneLayerFilename('Nostalgia D\'Italia', 'Outer Forest Frame', 'layer-2', used);
  const f3 = buildStandaloneLayerFilename('Sharon Kostini', '   ', 'layer-custom_9', used);

  assert.equal(f1, 'nostalgia-d-italia-outer-forest-frame.svg');
  assert.equal(f2, 'nostalgia-d-italia-outer-forest-frame-2.svg');
  assert.equal(f3, 'sharon-kostini-layer-custom-9.svg');
});

test('resolveExportableSelectedLayers returns selected layers in stack order with single fallback', () => {
  const multi = resolveExportableSelectedLayers(
    sampleLayers,
    ['layer-gold-shadow', 'layer-outer-frame', 'missing-id'],
    'layer-crest-backing'
  );
  assert.deepEqual(
    multi.map((l) => l.id),
    ['layer-outer-frame', 'layer-gold-shadow']
  );

  const fallback = resolveExportableSelectedLayers(sampleLayers, [], 'layer-inner-trim');
  assert.deepEqual(
    fallback.map((l) => l.id),
    ['layer-inner-trim']
  );

  const empty = resolveExportableSelectedLayers(sampleLayers, [], null);
  assert.equal(empty.length, 0);
});

test('blend mode helpers normalize modes, format inline SVG CSS, and patch layers safely', () => {
  assert.equal(normalizeLayerBlendMode('MULTIPLY'), 'multiply');
  assert.equal(normalizeLayerBlendMode('overlay'), 'overlay');
  assert.equal(normalizeLayerBlendMode('screen'), 'screen');
  assert.equal(normalizeLayerBlendMode('invalid-mode'), 'normal');
  assert.equal(normalizeLayerBlendMode(undefined), 'normal');

  assert.equal(formatSvgBlendModeStyle('normal'), null);
  assert.equal(formatSvgBlendModeStyle('multiply'), 'mix-blend-mode: multiply;');
  assert.equal(formatSvgBlendModeStyle('screen'), 'mix-blend-mode: screen;');

  const updated = updateLayerProperties(sampleLayers, 'layer-inner-trim', {
    blendMode: 'overlay',
  });
  assert.equal(updated[2].blendMode, 'overlay');
  assert.equal(updated[1].blendMode, undefined);

  const sanitizedFallback = updateLayerProperties(updated, 'layer-inner-trim', {
    blendMode: 'color-dodge' as any,
  });
  assert.equal(sanitizedFallback[2].blendMode, 'normal');
});
