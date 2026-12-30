import assert from 'node:assert/strict';
import test from 'node:test';
import {
  EXCLUDED_SIDE_PRESETS,
  applyMaterialGradeRgba,
  buildVariantsProofPdfBinary,
  getMaterialFinishSpec,
  selectMeaningfulSignVariants,
  validateVariantsPdfSpec,
  type VariantCropTile,
} from './signVariantsPdf';
import { buildWelcomeSignPrintSopSteps } from './driverTourEngine';

test('buildWelcomeSignPrintSopSteps defines 6 ordered SOP steps covering upload, PDF, Trace Lab, calibration, safe margins, and print ordering', () => {
  const steps = buildWelcomeSignPrintSopSteps();
  assert.equal(steps.length, 6);
  for (const step of steps) {
    assert.ok(step.title.length > 5);
    assert.ok(step.description.length > 20);
    assert.ok(step.expandLabel.length > 5);
    assert.ok(step.useCases.length >= 2);
    assert.ok(step.sequenceTip.length > 10);
  }
  const combined = steps.map((s) => `${s.title} ${s.description} ${s.useCases.join(' ')}`).join(' ');
  assert.match(combined, /UV Gloss S-Curve/i);
  assert.match(combined, /WhiteWall|Printed\.com/i);
  assert.match(combined, /25 mm/i);
});

test('getMaterialFinishSpec returns print-ready metadata for UV Gloss S-Curve and Cotton Canvas', () => {
  const acrylic = getMaterialFinishSpec('acrylic-gloss');
  assert.equal(acrylic.badgeLabel, 'UV Gloss S-Curve');
  assert.equal(acrylic.filenameSlug, 'acrylic-gloss-uv');
  assert.match(acrylic.printSpec, /Acrylic|Perspex/i);
  assert.match(acrylic.note, /Gloss S-Curve/i);

  const canvas = getMaterialFinishSpec('cotton-canvas');
  assert.equal(canvas.badgeLabel, 'Cotton Canvas Lift');
  assert.equal(canvas.filenameSlug, 'cotton-canvas-srgb');

  const standard = getMaterialFinishSpec('standard');
  assert.equal(standard.badgeLabel, '');
  assert.equal(standard.filenameSlug, 'standard');
});

test('selectMeaningfulSignVariants includes engine & material passes and excludes low-value side presets', () => {
  const variants = selectMeaningfulSignVariants(true);
  assert.equal(variants.length, 9);

  const ids = variants.map((v) => v.id);
  for (const excluded of EXCLUDED_SIDE_PRESETS) {
    assert.ok(!ids.includes(excluded), `Excluded side preset ${excluded} must not appear`);
  }
  assert.ok(ids.includes('hybrid-a1'));
  assert.ok(ids.includes('inkscape-balanced-26'));
  assert.ok(ids.includes('inkscape-silk-34'));
  assert.ok(ids.includes('inkscape-bold-18'));
  assert.ok(ids.includes('vtracer-ultra-32'));
  assert.ok(ids.includes('material-foamex-easel'));
  assert.ok(ids.includes('material-acrylic-gloss'));
  assert.ok(ids.includes('material-canvas-mobile'));
});

test('applyMaterialGradeRgba calibrates acrylic contrast and cotton canvas warm lift within bounds', () => {
  // Pixel 0: deep dark shadow (12, 10, 8, 255)
  // Pixel 1: bright warm ivory highlight (245, 240, 232, 200)
  const src = new Uint8ClampedArray([12, 10, 8, 255, 245, 240, 232, 200]);

  const acrylic = applyMaterialGradeRgba(src, 'acrylic-gloss');
  // Gloss S-curve deepens shadows below source and preserves alpha
  assert.ok(acrylic[0] <= src[0]);
  assert.equal(acrylic[3], 255);
  assert.equal(acrylic[7], 200);
  // Highlight contrast stays higher than shadow
  assert.ok(acrylic[4] - acrylic[0] > src[4] - src[0]);

  const canvas = applyMaterialGradeRgba(src, 'cotton-canvas');
  // Uncoated cotton lifts deep blacks slightly (+9) so hair/suits do not crush
  assert.ok(canvas[0] > src[0]);
  assert.ok(canvas[1] > src[1]);
  assert.equal(canvas[3], 255);
  assert.equal(canvas[7], 200);
  for (let i = 0; i < canvas.length; i++) {
    assert.ok(canvas[i] >= 0 && canvas[i] <= 255);
  }
});

test('validateVariantsPdfSpec rejects empty pages or invalid crop counts', () => {
  assert.throws(
    () =>
      validateVariantsPdfSpec({
        signTitle: '',
        sourceSpec: '1005x1565',
        author: 'Strata',
        pages: [],
      }),
    /requires a sign title/
  );
  assert.throws(
    () =>
      validateVariantsPdfSpec({
        signTitle: 'Samuel & Joanita',
        sourceSpec: '1005x1565',
        author: 'Strata',
        pages: [],
      }),
    /zero variant pages/
  );
});

test('buildVariantsProofPdfBinary compiles valid multi-page PDF 1.4 with macro crops and zero NaNs', () => {
  const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0xff, 0xd9]);
  const crops: [VariantCropTile, VariantCropTile, VariantCropTile] = [
    { label: '1. AKWAABA SCRIPT 3X', jpegBytes: fakeJpeg, width: 480, height: 381 },
    { label: '2. COUPLE FACES 3X', jpegBytes: fakeJpeg, width: 480, height: 381 },
    { label: '3. NAMES & KNOT 3.5X', jpegBytes: fakeJpeg, width: 480, height: 381 },
  ];

  const pdfBytes = buildVariantsProofPdfBinary({
    signTitle: 'Samuel & Joanita Welcome Sign',
    sourceSpec: '3015x4695 Master & Stacked Potrace Suite',
    author: 'Strata Studio',
    generatedDate: '2026-12-29',
    pages: [
      {
        id: 'hybrid-a1',
        order: 1,
        category: 'engine',
        title: 'Hybrid A1 Master',
        settingsSummary: 'Lanczos3 3x | De-grain 13 | 63 Vector Paths',
        resolutionSpec: '3015x4695 Master (14.16 MP)',
        substrateFit: 'A1 Foamex, Acrylic & Mobile',
        note: 'Full resolution faces with analytical gold typography.',
        mainJpegBytes: fakeJpeg,
        mainWidth: 1800,
        mainHeight: 2800,
        crops,
      },
      {
        id: 'material-acrylic-gloss',
        order: 2,
        category: 'material',
        title: 'Material Proof - Acrylic Gloss',
        settingsSummary: 'Gloss S-curve + UV highlight check',
        resolutionSpec: '1800x2800 Proof',
        substrateFit: '3mm-5mm Perspex Reverse UV Print',
        note: 'Verifies deep blacks and warm gold foil tone under glossy acrylic.',
        mainJpegBytes: fakeJpeg,
        mainWidth: 1800,
        mainHeight: 2800,
        crops,
      },
    ],
  });

  const text = Buffer.from(pdfBytes).toString('latin1');
  assert.ok(text.startsWith('%PDF-1.4\n'), 'Must start with %PDF-1.4');
  assert.ok(text.trimEnd().endsWith('%%EOF'), 'Must end with %%EOF');
  assert.ok(text.includes('/Count 3'), 'Must have 1 cover page + 2 variant pages = 3');
  assert.ok(!text.includes('NaN'), 'Must contain zero NaN coordinates');
  const dctMatches = text.match(/\/Filter \/DCTDecode/g) ?? [];
  assert.equal(dctMatches.length, 8, '2 pages x (1 main + 3 crop XObjects) = 8 images');
});
