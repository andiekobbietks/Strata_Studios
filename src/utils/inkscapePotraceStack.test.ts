import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assemblePotraceStackedSvg,
  buildCumulativeStackedMasks,
  extractPotraceScanPaths,
  fillCumulativePotraceMask,
  quantizeMedianCutPalette,
} from './inkscapePotraceStack';

test('quantizeMedianCutPalette isolates distinct regions without losing minority accents', () => {
  const w = 10;
  const h = 10;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    if (i < 60) {
      rgba[o] = 240;
      rgba[o + 1] = 230;
      rgba[o + 2] = 215;
    } else if (i < 90) {
      rgba[o] = 175;
      rgba[o + 1] = 105;
      rgba[o + 2] = 65;
    } else {
      rgba[o] = 18;
      rgba[o + 1] = 64;
      rgba[o + 2] = 32;
    }
    rgba[o + 3] = 255;
  }

  const palette = quantizeMedianCutPalette(rgba, w, h, 3);
  assert.equal(palette.length, 3);

  const plan = buildCumulativeStackedMasks(rgba, w, h, 3);
  assert.equal(plan.palette.length, 3);
  // Area-descending order means most frequent base (60 px) is index 0
  assert.ok(plan.counts[0] >= plan.counts[1] && plan.counts[1] >= plan.counts[2]);
  assert.equal(plan.counts[0], 60);
  assert.equal(plan.counts[1], 30);
  assert.equal(plan.counts[2], 10);

  // Cumulative mask for layer 1 covers both index 1 and 2 (30 + 10 = 40 pixels)
  const maskBuf = new Uint8ClampedArray(w * h * 4);
  const fg1 = fillCumulativePotraceMask(plan.labels, 1, maskBuf);
  const fg2 = fillCumulativePotraceMask(plan.labels, 2, maskBuf);
  assert.equal(fg1, 40);
  assert.equal(fg2, 10);
});

test('extractPotraceScanPaths and assemblePotraceStackedSvg preserve transform and overlay count', () => {
  const samplePotraceSvg = `<svg viewBox="0 0 100 100"><g transform="translate(0,100) scale(0.1,-0.1)"><path d="M10 10 L90 10 Z"/><path d="M20 20 L80 20 Z"/></g></svg>`;
  const parsed = extractPotraceScanPaths(samplePotraceSvg);
  assert.equal(parsed.transform, 'translate(0,100) scale(0.1,-0.1)');
  assert.equal(parsed.pathsD.length, 2);

  const built = assemblePotraceStackedSvg({
    width: 100,
    height: 100,
    baseHex: '#F0E6D7',
    layers: [{ hex: '#AF6941', transform: parsed.transform, pathsD: parsed.pathsD }],
    overlayInnerMarkup: '<line x1="0" y1="5" x2="100" y2="5" /><path d="M0 0 Z" />',
    overlayScaleX: 0.5,
    overlayScaleY: 0.5,
  });

  assert.equal(built.pathCount, 4);
  assert.ok(built.svg.includes('<rect width="100" height="100" fill="#F0E6D7" />'));
  assert.ok(built.svg.includes('scale(0.500000 0.500000)'));
});
