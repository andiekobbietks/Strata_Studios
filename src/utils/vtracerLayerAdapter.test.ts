import assert from 'node:assert/strict';
import test from 'node:test';
import { convertPixels } from '@visioncortex/vtracer';
import {
  buildVTracerOptions,
  normalizeVTracerSvgToStrataLayers,
} from './vtracerLayerAdapter.ts';

test('buildVTracerOptions clamps numeric parameters and selects adaptive bw or color options', () => {
  const colorOpts = buildVTracerOptions({
    clustering: 'color-cluster',
    hierarchical: 'cutout',
    mode: 'spline',
    maxColors: 99,
    filterSpeckle: -5,
    cornerThreshold: 250,
  });
  assert.equal(colorOpts.clustering, 'color-cluster');
  assert.equal(colorOpts.hierarchical, 'cutout');
  assert.equal(colorOpts.mode, 'spline');
  assert.equal(colorOpts.maxColors, 32);
  assert.equal(colorOpts.filterSpeckle, 0);
  assert.equal(colorOpts.cornerThreshold, 180);

  const bwOpts = buildVTracerOptions({
    clustering: 'bw',
    mode: 'lineart',
    adaptiveThreshold: true,
  });
  assert.equal(bwOpts.clustering, 'bw');
  assert.equal(bwOpts.mode, 'lineart');
  assert.equal(bwOpts.adaptive, true);
  assert.equal(bwOpts.maxColors, undefined);
});

test('normalizeVTracerSvgToStrataLayers wraps real @visioncortex/vtracer 1.1.0 WASM output into layered 800x640 SVG and strips white backdrop', () => {
  const width = 96;
  const height = 96;
  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    rgba[i * 4] = 255;
    rgba[i * 4 + 1] = 255;
    rgba[i * 4 + 2] = 255;
    rgba[i * 4 + 3] = 255;
  }
  // Draw Forest Green square
  for (let y = 16; y < 56; y++) {
    for (let x = 16; x < 56; x++) {
      const o = (y * width + x) * 4;
      rgba[o] = 28;
      rgba[o + 1] = 56;
      rgba[o + 2] = 29;
      rgba[o + 3] = 255;
    }
  }
  // Draw Burgundy square
  for (let y = 42; y < 82; y++) {
    for (let x = 42; x < 82; x++) {
      const o = (y * width + x) * 4;
      rgba[o] = 125;
      rgba[o + 1] = 20;
      rgba[o + 2] = 22;
      rgba[o + 3] = 255;
    }
  }

  const rawSvg = convertPixels(rgba, width, height, buildVTracerOptions({ maxColors: 4 }));
  const normalized = normalizeVTracerSvgToStrataLayers(rawSvg, {
    brandName: 'Test Crest',
    stripBackground: true,
  });

  assert.equal(normalized.strippedBackgroundHex, '#FFFFFF');
  assert.ok(normalized.totalPathCount >= 2, 'Should keep foreground color paths');
  assert.equal(normalized.plates.length, 2, 'Should group into 2 spot plates');
  assert.ok(normalized.svg.includes('viewBox="0 0 800 640"'));
  assert.ok(normalized.svg.includes('id="layer-vt-1-'));
  assert.ok(!normalized.svg.includes('<image'));
  assert.ok(normalized.svg.includes('data-layer-label="VTracer 1:'));
});

test('normalizeVTracerSvgToStrataLayers preserves full-canvas path when stripBackground is false', () => {
  const raw = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><path d="M0,0 L100,0 L100,100 L0,100 Z" fill="#FFFFFF"/><path d="M20,20 L80,20 L80,80 L20,80 Z" fill="#11181C"/></svg>`;
  const res = normalizeVTracerSvgToStrataLayers(raw, {
    brandName: 'Keep BG',
    stripBackground: false,
  });
  assert.equal(res.strippedBackgroundHex, null);
  assert.equal(res.totalPathCount, 2);
});
