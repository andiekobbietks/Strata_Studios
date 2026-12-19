import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BRAND_PALETTE_SPECS,
  SEPARATION_FILM_DEFS,
  buildBrandSpecsText,
  hexToCmyk,
  hexToRgb,
} from './productionPackExporter.ts';

test('hexToRgb converts official Nostalgia D\'Italia brand hex codes accurately', () => {
  assert.deepEqual(hexToRgb('#1C381D'), {
    r: 28,
    g: 56,
    b: 29,
    formatted: 'rgb(28, 56, 29)',
  });
  assert.deepEqual(hexToRgb('#7D1416'), {
    r: 125,
    g: 20,
    b: 22,
    formatted: 'rgb(125, 20, 22)',
  });
  assert.equal(hexToRgb('#FFF').formatted, 'rgb(255, 255, 255)');
});

test('hexToCmyk computes print CMYK approximations without NaN', () => {
  const forest = hexToCmyk('#1C381D');
  assert.equal(forest.c, 50);
  assert.equal(forest.m, 0);
  assert.equal(forest.y, 48);
  assert.equal(forest.k, 78);
  assert.equal(forest.formatted, 'C50 M0 Y48 K78');

  const pureBlack = hexToCmyk('#000000');
  assert.equal(pureBlack.formatted, 'C0 M0 Y0 K100');
});

test('buildBrandSpecsText lists all official colours, 9 editions, and 4 black separation films', () => {
  const specs = buildBrandSpecsText('Exact PDF Vectors', 11);
  assert.ok(specs.includes('#1C381D'));
  assert.ok(specs.includes('#7D1416'));
  assert.ok(specs.includes('#DFD2BF'));
  assert.ok(specs.includes('01-billboard-full.svg'));
  assert.ok(specs.includes('09-ukipo-bw.svg'));
  assert.ok(specs.includes('plates/plate-1-forest-green-1C381D.svg'));
  assert.ok(specs.includes('plates/plate-4-gold-accents-C7B9A5.svg'));
  assert.equal(BRAND_PALETTE_SPECS.length, 9);
  assert.equal(SEPARATION_FILM_DEFS.length, 4);
});
