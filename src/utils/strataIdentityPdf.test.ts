import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  STRATA_EDITABLE_TEXT_SVG,
  STRATA_EXACT_VECTOR_SVG,
  STRATA_LOGO_VARIATIONS,
} from '../data/strataBrand';
import { buildStrataIdentityAuditPdf } from './strataIdentityPdf';

describe('BDD: Strata Studio Self-Dogfooded Identity & 9-Sheet UKIPO/Audit PDF', () => {
  it('Happy Path: Provides 4 pure-vector gallery logo variations with defensible rationale and zero embedded rasters', () => {
    assert.equal(STRATA_LOGO_VARIATIONS.length, 4);
    const ids = STRATA_LOGO_VARIATIONS.map((v) => v.id);
    assert.deepEqual(ids, ['strata-master', 'strata-seal', 'strata-monogram', 'strata-wordmark']);
    for (const v of STRATA_LOGO_VARIATIONS) {
      assert.ok(v.svg.includes('<svg'), `${v.id} should be valid SVG`);
      assert.ok(!v.svg.includes('<image'), `${v.id} must have zero embedded rasters`);
      assert.ok(v.defenseRationale.length > 60, `${v.id} must include defensible rationale`);
      assert.ok(v.minPrintMm > 0 && v.minDigitalPx >= 16);
    }
    assert.ok(STRATA_EXACT_VECTOR_SVG.includes('layer-stratum-top'));
    assert.ok(STRATA_EDITABLE_TEXT_SVG.includes('data-text-id="text-strata-wordmark"'));
  });

  it('Happy Path: Builds valid 9-sheet A4 pure-vector PDF 1.4 with construction grid, 4 variations, spot films, Pantone/WCAG, scaling ladder, wireframe & 80x80mm TM3 boxes', () => {
    const bytes = buildStrataIdentityAuditPdf({
      applicantName: 'Strata Studio',
      niceClasses: [9, 16, 25, 35, 42],
      filingDate: '2026-12-18',
    });
    const text = Buffer.from(bytes).toString('latin1');
    assert.ok(text.startsWith('%PDF-1.4'));
    assert.ok(text.trimEnd().endsWith('%%EOF'));
    assert.ok(text.includes('/Count 9'));
    assert.ok(!text.includes('/Subtype /Image'), 'PDF must contain zero embedded raster images');
    assert.ok(text.includes('26.565 deg'));
    assert.ok(text.includes('VAR. 01'));
    assert.ok(text.includes('VAR. 02'));
    assert.ok(text.includes('VAR. 03'));
    assert.ok(text.includes('VAR. 04'));
    assert.ok(text.includes('Pantone 5535 C'));
    assert.ok(text.includes('Pantone 1797 C'));
    assert.ok(text.includes('80 x 80 mm'));
    assert.ok(text.includes('Production Sheet 9 / 9'));
    assert.ok(bytes.length > 25_000, 'PDF should carry full vector artwork across all 9 sheets');
  });

  it('Unhappy Path: Throws descriptive error when supplied invalid Nice Classification numbers', () => {
    assert.throws(
      () => buildStrataIdentityAuditPdf({ niceClasses: [0, 99] }),
      /Nice Classification numbers must be integers between 1 and 45/
    );
  });
});
