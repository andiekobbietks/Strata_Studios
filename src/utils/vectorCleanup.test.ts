import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeLiveTextPlacement,
  computeStrayFleckIndices,
  estimatePathBoundsFromD,
  mergePathBounds,
  suggestLiveTextForLayerLabel,
} from './vectorCleanup';

test('estimatePathBoundsFromD calculates tight bounding box for M/L/C/Z commands', () => {
  const bounds = estimatePathBoundsFromD('M 100 50 L 180 50 C 190 60 190 80 180 90 L 100 90 Z');
  assert.ok(bounds);
  assert.equal(bounds.minX, 100);
  assert.equal(bounds.maxX, 190);
  assert.equal(bounds.minY, 50);
  assert.equal(bounds.maxY, 90);
  assert.equal(bounds.width, 90);
  assert.equal(bounds.height, 40);
  assert.equal(bounds.maxDim, 90);
  assert.equal(bounds.centerX, 145);
  assert.equal(bounds.centerY, 70);
});

test('computeStrayFleckIndices flags specks below threshold and always protects largest shape', () => {
  const shapes = [
    estimatePathBoundsFromD('M 10 10 L 14 10 L 14 13 L 10 13 Z'), // 4x3 speck
    estimatePathBoundsFromD('M 100 100 L 220 100 L 220 160 L 100 160 Z'), // 120x60 hero
    estimatePathBoundsFromD('M 50 50 L 58 50 L 58 59 L 50 59 Z'), // 8x9 speck
    estimatePathBoundsFromD('M 300 300 L 325 300 L 325 318 L 300 318 Z'), // 25x18 detail
  ];

  const flecks12 = computeStrayFleckIndices(shapes, 12);
  assert.deepEqual(flecks12, [0, 2]);

  // Even with a huge threshold, the largest hero path (index 1) is NEVER deleted
  const flecks999 = computeStrayFleckIndices(shapes, 999);
  assert.ok(!flecks999.includes(1));
  assert.deepEqual(flecks999, [0, 2, 3]);
});

test('suggestLiveTextForLayerLabel strips Wordmark prefix cleanly', () => {
  assert.equal(suggestLiveTextForLayerLabel('Wordmark: THE'), 'THE');
  assert.equal(suggestLiveTextForLayerLabel('Wordmark: HOUSE OF US'), 'HOUSE OF US');
  assert.equal(suggestLiveTextForLayerLabel('Tagline Flourishes'), 'Tagline Flourishes');
});

test('computeLiveTextPlacement anchors crisp SVG text inside merged path bounds', () => {
  const merged = mergePathBounds([
    estimatePathBoundsFromD('M 250 140 L 260 140 L 260 166 L 250 166 Z'),
    estimatePathBoundsFromD('M 320 140 L 330 140 L 330 166 L 320 166 Z'),
  ]);
  const placement = computeLiveTextPlacement(
    merged,
    { text: 'THE', fontId: 'playfair', letterSpacing: 4 },
    '#070606'
  );

  assert.equal(placement.text, 'THE');
  assert.equal(placement.x, 290);
  assert.equal(placement.fontSize, 27);
  assert.equal(placement.letterSpacing, 4);
  assert.equal(placement.fill, '#070606');
  assert.ok(placement.fontFamily.includes('Playfair Display'));
});
