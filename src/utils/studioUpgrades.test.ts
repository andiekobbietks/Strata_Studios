import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractMarchingSquaresLoops,
  quantizeSpotColors,
  traceRgbaToLayeredSvg,
} from './rasterVectorTracer';
import {
  computeContrastRatio,
  computeMaxTotalInkCoverage,
  runPrintAndUkipoPreflight,
} from './printPreflightEngine';
import {
  STRATA_FORMAT_VERSION,
  packStrataArchive,
  unpackStrataArchive,
  type StrataWorkspaceSnapshot,
} from './strataPackageFormat';
import {
  createHistoryStack,
  pushHistorySnapshot,
  redoHistorySnapshot,
  undoHistorySnapshot,
} from './historyStack';
import {
  DEFAULT_TM3_BY_BRAND,
  DEFAULT_UKIPO_CITATIONS,
  parseCmsCitationsJson,
} from '../data/ukipoKnowledgeHub';
import { BRAND_PROFILES } from '../data/brandProfiles';
import { buildUkipoVectorPdf } from './ukipoPdfBuilder';
import { buildCustomBrandProfile } from './customBrandFactory';

test('rasterVectorTracer quantizes a 2-colour synthetic logo while stripping light background and watermarks', () => {
  const width = 40;
  const height = 40;
  const rgba = new Uint8ClampedArray(width * height * 4);

  // Fill with slightly off-white paper + faint grey watermark noise
  for (let i = 0; i < width * height; i++) {
    const off = i * 4;
    rgba[off] = 248;
    rgba[off + 1] = 246;
    rgba[off + 2] = 242;
    rgba[off + 3] = 255;
  }

  // Draw a Forest Green square (#1C381D) and a Burgundy Red square (#7D1416)
  for (let y = 6; y < 22; y++) {
    for (let x = 6; x < 22; x++) {
      const off = (y * width + x) * 4;
      rgba[off] = 0x1c;
      rgba[off + 1] = 0x38;
      rgba[off + 2] = 0x1d;
    }
  }
  for (let y = 20; y < 34; y++) {
    for (let x = 20; x < 34; x++) {
      const off = (y * width + x) * 4;
      rgba[off] = 0x7d;
      rgba[off + 1] = 0x14;
      rgba[off + 2] = 0x16;
    }
  }

  const quantized = quantizeSpotColors(rgba, width, height, 2, 235);
  assert.equal(quantized.palette.length, 2);

  const mask = new Uint8Array(width * height);
  for (let y = 6; y < 22; y++) {
    for (let x = 6; x < 22; x++) {
      mask[y * width + x] = 1;
    }
  }
  const loops = extractMarchingSquaresLoops(mask, width, height);
  assert.ok(loops.length >= 1, 'Expected at least 1 closed contour loop');

  const traced = traceRgbaToLayeredSvg(rgba, width, height, {
    plateCount: 2,
    bgThreshold: 235,
    denoiseMinPoints: 4,
    smoothness: 1.0,
    brandName: 'Test Crest',
  });
  assert.ok(traced.svg.includes('<svg'), 'Output should be a valid SVG document');
  assert.ok(traced.svg.includes('fill-rule="evenodd"'), 'Should use even-odd fill rule for compound holes');
  assert.ok(traced.totalPathCount >= 2, 'Expected cubic Bezier paths for both colour plates');
  assert.equal(traced.plates.length, 2);

  const built = buildCustomBrandProfile({
    name: 'Atelier Valetta',
    tagline: 'Test Custom Brand',
    tracedSvg: traced.svg,
    plates: traced.plates,
    totalPathCount: traced.totalPathCount,
    niceClasses: [25, 35],
  });
  assert.equal(built.profile.isCustom, true);
  assert.equal(built.profile.editionPresets.length, 9);
  assert.equal(built.profile.separationFilms.length, 4);
  assert.deepEqual(built.tm3Meta.niceClasses, [25, 35]);
});

test('printPreflightEngine computes exact WCAG contrast, CMYK TAC, and UKIPO checks', () => {
  const blackOnWhite = computeContrastRatio('#000000', '#FFFFFF');
  assert.equal(blackOnWhite, 21);

  const greenOnCream = computeContrastRatio('#1C381D', '#FAF6EE');
  assert.ok(greenOnCream > 10, `Expected high contrast >10, got ${greenOnCream}`);

  const { maxTacPct } = computeMaxTotalInkCoverage(['#0B0B0B', '#1C381D', '#7D1416']);
  assert.ok(maxTacPct > 0 && maxTacPct <= 300);

  const report = runPrintAndUkipoPreflight({
    brand: BRAND_PROFILES.nostalgia,
    layers: [
      {
        id: 'layer-wordmark',
        label: 'Wordmark',
        visible: true,
        locked: false,
        opacity: 1,
        fillOverride: null,
        strokeOverride: null,
        pathCount: 12,
        textCount: 0,
        plateTag: 'green',
      },
    ],
    settings: {
      presetId: 'billboard-full',
      canvasBg: '#FFFFFF',
      checkerboard: true,
      wireframe: false,
      monochromeInk: null,
      activePlate: 'all',
    },
    tm3Meta: DEFAULT_TM3_BY_BRAND.nostalgia,
    hasVectorPaths: true,
  });

  assert.equal(report.checks.length, 6);
  assert.equal(report.failCount, 0);
  assert.ok(report.passCount >= 5);
});

test('strataPackageFormat packs and unpacks a portable .strata ZIP container losslessly', async () => {
  const sampleSnapshot: StrataWorkspaceSnapshot = {
    formatVersion: STRATA_FORMAT_VERSION,
    savedAt: '2026-12-18T00:00:00.000Z',
    preferences: {
      activeBrandId: 'sharon',
      completedChecklistIds: ['switch-brand', 'live-ukipo-pdf'],
      preferredExportScale: 2,
      lastSavedAt: '2026-12-18T00:00:00.000Z',
    },
    customBrands: [],
    bundles: {
      sharon: {
        artworkMode: 'exact-pdf',
        editableDoc: {
          baseSvg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g id="g1"><path d="M0 0 L10 10 Z" fill="#0B0B0B"/></g></svg>',
          layers: [],
          textItems: [],
          sourceLabel: 'Sharon Editable',
          selectedLayerId: null,
          pathCount: 1,
        },
        exactDoc: null,
        settings: {
          presetId: 'ukipo-bw',
          canvasBg: '#FFFFFF',
          checkerboard: false,
          wireframe: false,
          monochromeInk: '#0B0B0B',
          activePlate: 'all',
        },
        mockupScene: 'creative-plug-web',
        tshirtShade: 'charcoal',
        mockupInkMode: 'auto',
      },
    },
    tm3ByBrand: DEFAULT_TM3_BY_BRAND,
    approvalsByBrand: {
      sharon: {
        status: 'approved',
        reviewerName: 'Sharon Kostini',
        reviewerRole: 'Founder',
        notes: 'Approved for UKIPO filing.',
        updatedAt: '2026-12-18T00:00:00.000Z',
      },
    },
    citations: DEFAULT_UKIPO_CITATIONS,
  };

  const archiveBytes = await packStrataArchive(sampleSnapshot, 'Pre-UKIPO Submission');
  assert.ok(archiveBytes instanceof Uint8Array);
  assert.ok(archiveBytes.length > 200);
  // ZIP magic header PK\x03\x04
  assert.equal(archiveBytes[0], 0x50);
  assert.equal(archiveBytes[1], 0x4b);

  const { manifest, snapshot } = await unpackStrataArchive(archiveBytes);
  assert.equal(manifest.format, 'strata-open-container');
  assert.equal(manifest.restorePointLabel, 'Pre-UKIPO Submission');
  assert.equal(snapshot.preferences.activeBrandId, 'sharon');
  assert.deepEqual(snapshot.preferences.completedChecklistIds, ['switch-brand', 'live-ukipo-pdf']);
  assert.equal(snapshot.approvalsByBrand.sharon.status, 'approved');
  assert.equal(snapshot.citations.length, DEFAULT_UKIPO_CITATIONS.length);
});

test('historyStack supports push, undo, redo, branch truncation and max limit', () => {
  let stack = createHistoryStack<number>(3);
  stack = pushHistorySnapshot(stack, 1);
  stack = pushHistorySnapshot(stack, 2);
  stack = pushHistorySnapshot(stack, 3);
  stack = pushHistorySnapshot(stack, 4); // limit 3 -> drops 1

  assert.deepEqual(stack.past, [2, 3, 4]);

  const u1 = undoHistorySnapshot(stack, 5);
  assert.equal(u1.restored, 4);
  assert.deepEqual(u1.stack.past, [2, 3]);
  assert.deepEqual(u1.stack.future, [5]);

  const r1 = redoHistorySnapshot(u1.stack, 4);
  assert.equal(r1.restored, 5);
  assert.deepEqual(r1.stack.future, []);

  // Pushing new state clears redo branch
  const u2 = undoHistorySnapshot(r1.stack, 5);
  const branched = pushHistorySnapshot(u2.stack, 99);
  assert.deepEqual(branched.future, []);
});

test('ukipoKnowledgeHub parses pluggable CMS JSON feeds and ukipoPdfBuilder stamps TM3 metadata', () => {
  const json = JSON.stringify({
    schema: 'strata-cms-citations/v1',
    citations: DEFAULT_UKIPO_CITATIONS.slice(0, 2),
  });
  const parsed = parseCmsCitationsJson(json);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].footnoteNumber, 1);

  const pdfBytes = buildUkipoVectorPdf({
    brandTitle: 'Test UKIPO Mark',
    author: 'Strata Studio',
    viewBoxWidth: 100,
    viewBoxHeight: 100,
    layers: [
      {
        id: 'mark',
        plate: 'ink',
        paths: ['M 10 10 L 90 10 L 90 90 L 10 90 Z'],
        fill: '#0B0B0B',
        stroke: null,
        fillRule: 'evenodd',
      },
    ],
    sheets: [
      {
        pageNumber: 9,
        totalPages: 9,
        title: '9. UKIPO SOLID MONOCHROME',
        subtitle: 'Pure vector representation',
        footerLeft: 'Test Mark',
        pageBg: '#FFFFFF',
        headerDark: false,
        mode: 'ukipo-bw',
      },
    ],
    tm3Meta: {
      applicantName: 'Sharon Kostini Studio',
      markTitle: 'SK Interlocking Monogram',
      markType: 'Series of 2',
      niceClasses: [25, 41, 42],
    },
  });

  const pdfText = new TextDecoder('latin1').decode(pdfBytes);
  assert.ok(pdfText.startsWith('%PDF-1.4'));
  assert.ok(pdfText.includes('Sharon Kostini Studio'));
  assert.ok(pdfText.includes('Nice Classes: 25, 41, 42'));
});

test('ANDIEKOBBIETECH (AKTOps) brand profile includes Trust Blue, Pale Charge, Male & Female collections, and UKIPO defaults', async () => {
  const {
    AKTOPS_EXTRACTED_MERCH_ASSETS,
    AKTOPS_MARINE_BLUE_RAMP,
    AKTOPS_PALE_CHARGE_RAMP,
    AKTOPS_SPACE_BLUE_RAMP,
  } = await import('../data/aktopsBrand');

  const aktops = BRAND_PROFILES.aktops;
  assert.ok(aktops, 'BRAND_PROFILES.aktops must be registered');
  assert.equal(aktops.name, 'ANDIEKOBBIETECH.');
  assert.equal(aktops.editionPresets.length, 9);
  assert.equal(aktops.editionPresets[0].canvasBg, '#080808');
  assert.ok(aktops.exactVectorSvg?.includes('#19E660'));
  assert.ok(aktops.editableTextSvg.includes('Exo 2'));

  assert.equal(AKTOPS_MARINE_BLUE_RAMP.length, 10);
  assert.equal(AKTOPS_SPACE_BLUE_RAMP.length, 10);
  assert.equal(AKTOPS_PALE_CHARGE_RAMP.length, 6);

  const mensAssets = AKTOPS_EXTRACTED_MERCH_ASSETS.filter((a) => a.collection === 'mens');
  const womensAssets = AKTOPS_EXTRACTED_MERCH_ASSETS.filter((a) => a.collection === 'womens');
  assert.ok(mensAssets.length >= 6, 'Expected at least 6 extracted Men’s assets');
  assert.ok(womensAssets.length >= 5, 'Expected at least 5 extracted Women’s assets');

  assert.ok(DEFAULT_TM3_BY_BRAND.aktops);
  assert.deepEqual(DEFAULT_TM3_BY_BRAND.aktops.niceClasses, [9, 18, 25, 35, 42]);
});

test('visualSemanticsEngine classifies neon techwear vs monochrome vs heritage and returns 20 universal HD mockups', async () => {
  const {
    analyzeVisualSemantics,
    getUniversalHdMockupCatalog,
    hexToHsl,
  } = await import('./visualSemanticsEngine');

  const logoGreenHsl = hexToHsl('#19E660');
  assert.ok(logoGreenHsl.h >= 138 && logoGreenHsl.h <= 144, `Expected ~141° hue, got ${logoGreenHsl.h}`);

  const catalog = getUniversalHdMockupCatalog();
  assert.equal(catalog.length, 20);

  const techReport = analyzeVisualSemantics({
    plates: [
      { hex: '#19E660', pixelSharePct: 48 },
      { hex: '#FFFFFF', pixelSharePct: 52 },
    ],
    totalPathCount: 26,
    brandName: 'ANDIEKOBBIETECH.',
  });
  assert.equal(techReport.archetype, 'techwear-neon');
  assert.equal(techReport.polarity, 'dark-ground');
  assert.ok(
    techReport.topMockupMatches[0].scene.isDarkSurface,
    'Neon techwear should recommend a dark obsidian HD mockup first'
  );

  const editorialReport = analyzeVisualSemantics({
    plates: [{ hex: '#0B0B0B', pixelSharePct: 100 }],
    totalPathCount: 18,
    brandName: 'Sharon Kostini',
  });
  assert.equal(editorialReport.archetype, 'editorial-monochrome');
  assert.equal(editorialReport.polarity, 'light-ground');

  const heritageReport = analyzeVisualSemantics({
    plates: [
      { hex: '#1C381D', pixelSharePct: 45 },
      { hex: '#7D1416', pixelSharePct: 35 },
      { hex: '#C7B9A5', pixelSharePct: 20 },
    ],
    totalPathCount: 75,
    brandName: "Nostalgia D'Italia",
  });
  assert.equal(heritageReport.archetype, 'heritage-craft');
});
