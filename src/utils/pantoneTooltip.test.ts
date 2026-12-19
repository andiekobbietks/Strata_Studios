import test from 'node:test';
import assert from 'node:assert/strict';
import { getPalettePrintSpec } from './pantoneMatcher';

test('BDD: Brand Kit Palette Print Spec (CMYK & Pantone PMS Coated)', async (t) => {
  await t.test(
    'Happy Path: Given Nostalgia Forest Green #1C381D, Then returns exact CMYK channels, FOGRA39 TAC pass, and PMS 5535 C',
    () => {
      const spec = getPalettePrintSpec('#1C381D');
      assert.equal(spec.hex, '#1C381D');
      assert.equal(spec.cmyk.c, 50);
      assert.equal(spec.cmyk.m, 0);
      assert.equal(spec.cmyk.y, 48);
      assert.equal(spec.cmyk.k, 78);
      assert.equal(spec.cmyk.formatted, 'C50 M0 Y48 K78');
      assert.equal(spec.cmyk.tacPct, 176);
      assert.equal(spec.cmyk.tacStatus, 'pass');
      assert.equal(spec.pantone.code, 'PMS 5535 C');
      assert.equal(spec.pantone.deltaE, 0);
      assert.equal(spec.pantone.confidence, 'Exact');
      assert.equal(spec.pantone.finishLabel, 'Pantone Solid Coated (PMS)');
      assert.equal(spec.preferDarkInkOnChip, false);
    }
  );

  await t.test(
    'Happy Path: Given Strata Architectural Brass #B38B4D and Registration Vermilion #C4422C, Then resolves exact coated PMS matches',
    () => {
      const brass = getPalettePrintSpec('#B38B4D');
      assert.equal(brass.pantone.code, 'PMS 7556 C');
      assert.equal(brass.pantone.confidence, 'Exact');
      assert.equal(brass.cmyk.tacStatus, 'pass');

      const vermilion = getPalettePrintSpec('#C4422C');
      assert.equal(vermilion.pantone.code, 'PMS 7620 C');
      assert.equal(vermilion.pantone.confidence, 'Exact');
    }
  );

  await t.test(
    'Happy Path: Given light swatches like Archival Cotton #F7F5F0 and AKTOps Signal Green #19E660, Then selects dark chip ink for WCAG AA contrast',
    () => {
      const cotton = getPalettePrintSpec('#F7F5F0');
      assert.equal(cotton.preferDarkInkOnChip, true);
      assert.equal(cotton.cmyk.k, 3);

      const green = getPalettePrintSpec('#19E660');
      assert.equal(green.preferDarkInkOnChip, true);
      assert.equal(green.pantone.code, 'PMS 2421 C');
    }
  );

  await t.test(
    'Unhappy Path: Given an invalid hex string, Then degrades gracefully to fallback without throwing',
    () => {
      const invalid = getPalettePrintSpec('not-a-hex');
      assert.equal(invalid.pantone.isFallback, true);
      assert.equal(invalid.cmyk.formatted, 'C0 M0 Y0 K100');
      assert.equal(invalid.pantone.confidence, 'Approximate');
    }
  );
});
