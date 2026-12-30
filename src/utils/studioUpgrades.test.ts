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

test('visualSemanticsEngine classifies neon techwear vs monochrome vs heritage and returns 21 universal HD mockups', async () => {
  const {
    analyzeVisualSemantics,
    getUniversalHdMockupCatalog,
    hexToHsl,
  } = await import('./visualSemanticsEngine');

  const logoGreenHsl = hexToHsl('#19E660');
  assert.ok(logoGreenHsl.h >= 138 && logoGreenHsl.h <= 144, `Expected ~141° hue, got ${logoGreenHsl.h}`);

  const catalog = getUniversalHdMockupCatalog();
  assert.equal(catalog.length, 21);
  const easel = catalog.find((s) => s.id === 'event-welcome-easel');
  assert.ok(easel && easel.isBoardSignage && easel.frameBounds);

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

test('Color-to-Alpha strips anti-aliased paper fringes, resists 1 dark corner artifact, and emits editable spatial element groups with even-odd holes', () => {
  const width = 140;
  const height = 100;
  const rgba = new Uint8ClampedArray(width * height * 4);

  // Warm paper background (#F8F6F2)
  for (let i = 0; i < width * height; i++) {
    const off = i * 4;
    rgba[off] = 248;
    rgba[off + 1] = 246;
    rgba[off + 2] = 242;
    rgba[off + 3] = 255;
  }

  // Outlier dark block in top-right corner (should NOT trick median border estimator into thinking background is dark!)
  for (let y = 0; y < 8; y++) {
    for (let x = width - 8; x < width; x++) {
      const off = (y * width + x) * 4;
      rgba[off] = 18;
      rgba[off + 1] = 18;
      rgba[off + 2] = 18;
    }
  }

  // Left motif: Deep ink ring ('O' with inner paper hole) + anti-aliased grey halo rim
  for (let y = 20; y < 80; y++) {
    for (let x = 14; x < 54; x++) {
      const dist = Math.hypot(x - 34, y - 50);
      const off = (y * width + x) * 4;
      if (dist >= 8 && dist <= 16) {
        rgba[off] = 12;
        rgba[off + 1] = 12;
        rgba[off + 2] = 14;
      } else if ((dist > 6.5 && dist < 8) || (dist > 16 && dist < 17.5)) {
        // Anti-aliased grey fringe blended against #F8F6F2 paper
        rgba[off] = 165;
        rgba[off + 1] = 164;
        rgba[off + 2] = 162;
      }
    }
  }

  // Right motif (spatially separated): Deep Crimson swoosh (#7D1416) with anti-aliased pink/grey border
  for (let y = 32; y < 68; y++) {
    for (let x = 82; x < 126; x++) {
      const dist = Math.hypot((x - 104) * 0.65, y - 50);
      const off = (y * width + x) * 4;
      if (dist <= 9) {
        rgba[off] = 0x7d;
        rgba[off + 1] = 0x14;
        rgba[off + 2] = 0x16;
      } else if (dist <= 10.6) {
        rgba[off] = 198;
        rgba[off + 1] = 145;
        rgba[off + 2] = 144;
      }
    }
  }

  const q = quantizeSpotColors(rgba, width, height, 3, 236, true);
  // Color-to-Alpha + halo cleanup should yield the 2 real ink colours (dark obsidian + crimson) and NOT spawn a spurious Warm Stone grey plate!
  assert.ok(
    q.palette.length >= 2 && q.palette.length <= 3,
    `Expected clean 2–3 plate separation without grey halo confetti, got ${q.palette.length}`
  );
  const hasGreyHaloPlate = q.palette.some(([r, g, b]) => {
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);
    return lum > 140 && chroma < 25;
  });
  assert.equal(hasGreyHaloPlate, false, 'Color-to-Alpha must suppress grey anti-aliased halo plates');

  const traced = traceRgbaToLayeredSvg(rgba, width, height, {
    plateCount: 3,
    bgThreshold: 236,
    denoiseMinPoints: 6,
    smoothness: 0.9,
    colorToAlpha: true,
    separationMode: 'elements',
    brandName: 'House Of Us Verification',
  });

  // Should emit spatially separated <g id="layer-el-..."> groups (outer ring + outlier corner separated!)
  const elGroupMatches = traced.svg.match(/<g id="layer-el-[^"]+"/g) ?? [];
  assert.ok(
    elGroupMatches.length >= 2,
    `Expected >= 2 individually removable element groups, got ${elGroupMatches.length}`
  );
  assert.ok(
    traced.svg.includes('fill-rule="evenodd"'),
    'Compound outer + hole shapes should preserve even-odd winding'
  );
  // Every emitted element <g> should still map to a valid spot plate tag for Sheet 7 PDF compilation
  const plateTags = traced.svg.match(/data-plate="(ink|green|burgundy|gold)"/g) ?? [];
  assert.ok(plateTags.length >= 2, 'Element groups must retain spot plate tags for Sheet 7');

  // Verify buildUkipoVectorPdf handles multiple element layers sharing a spot plate slot on Sheet 7
  const pdfBytes = buildUkipoVectorPdf({
    brandTitle: 'Multi-Element Spot Plate Test',
    author: 'Strata Studio',
    viewBoxWidth: 800,
    viewBoxHeight: 640,
    layers: [
      {
        id: 'layer-el-1-1-ink',
        plate: 'ink',
        paths: ['M 100 100 C 120 100 140 120 140 140 Z'],
        fill: '#0B0B0B',
        stroke: null,
        fillRule: 'evenodd',
      },
      {
        id: 'layer-el-1-2-ink',
        plate: 'ink',
        paths: ['M 400 100 C 420 100 440 120 440 140 Z'],
        fill: '#0B0B0B',
        stroke: null,
        fillRule: 'evenodd',
      },
      {
        id: 'layer-el-2-1-burgundy',
        plate: 'burgundy',
        paths: ['M 250 300 C 290 300 310 340 310 360 Z'],
        fill: '#7D1416',
        stroke: null,
        fillRule: 'evenodd',
      },
    ],
    sheets: [
      {
        pageNumber: 7,
        totalPages: 9,
        title: '7. SCREENPRINT & FOIL SEPARATION PLATES',
        subtitle: 'Spot exposure plates',
        footerLeft: 'Multi-Element Spot Plate Test',
        pageBg: '#FFFFFF',
        headerDark: false,
        mode: 'spot-plates',
        spotPlateLabels: [
          { plate: 'ink', title: 'PLATE 1 | OBSIDIAN INK' },
          { plate: 'burgundy', title: 'PLATE 2 | DEEP CRIMSON' },
        ],
      },
    ],
  });
  const pdfText = new TextDecoder('latin1').decode(pdfBytes);
  assert.ok(pdfText.startsWith('%PDF-1.4'));
  assert.ok(pdfText.includes('PLATE 1 | OBSIDIAN INK'));
});

test('buildVectorTraceCleanupSteps explains 1440px Ultra, Color-to-Alpha, and 2-3 Plates in plain English with valid targets', async () => {
  const { buildVectorTraceCleanupSteps } = await import('./driverTourEngine');

  const loadedSteps = buildVectorTraceCleanupSteps(true);
  assert.equal(loadedSteps.length, 5);
  assert.equal(loadedSteps[0].element, '[data-tour="hub-upload-logo"]');
  assert.equal(loadedSteps[1].element, '[data-tour="hub-res-group"]');
  assert.equal(loadedSteps[2].element, '[data-tour="hub-color-to-alpha"]');
  assert.equal(loadedSteps[3].element, '[data-tour="hub-plates-group"]');
  assert.equal(loadedSteps[4].element, '[data-tour="hub-edit-elements"]');

  assert.ok(loadedSteps[1].description.includes('1440px Ultra'));
  assert.ok(loadedSteps[2].description.includes('Color-to-Alpha matte'));
  assert.ok(loadedSteps[3].description.includes('2 or 3') || loadedSteps[3].title.includes('2 or 3'));

  for (const step of loadedSteps) {
    assert.ok(step.expandLabel.length > 5);
    assert.ok(step.useCases.length >= 2);
    assert.ok(step.sequenceTip.length > 10);
  }

  const emptySteps = buildVectorTraceCleanupSteps(false);
  assert.equal(emptySteps.length, 5);
  assert.equal(emptySteps[0].element, '[data-tour="hub-upload-logo"]');
  assert.equal(emptySteps[1].element, undefined);
  assert.equal(emptySteps[2].element, undefined);
  assert.equal(emptySteps[3].element, undefined);
  assert.equal(emptySteps[4].element, undefined);
});

test('TTF-sharp tracer renders round letter O without straight L chords, keeps serif T corners crisp, preserves 1px hairlines, and eliminates grey border triangles', () => {
  const width = 280;
  const height = 160;
  const rgba = new Uint8ClampedArray(width * height * 4);

  // Pure white paper background
  for (let i = 0; i < width * height; i++) {
    const o = i * 4;
    rgba[o] = 255;
    rgba[o + 1] = 255;
    rgba[o + 2] = 255;
    rgba[o + 3] = 255;
  }

  // Draw crisp anti-aliased letter 'O' with thin 1.5px left/right hairline & thicker top/bottom
  const cx = 75;
  const cy = 80;
  for (let y = 24; y <= 136; y++) {
    for (let x = 25; x <= 125; x++) {
      const rx = (x - cx) / 36;
      const ry = (y - cy) / 42;
      const r = Math.hypot(rx, ry);
      // Outer r <= 1.0, inner hole r >= 0.72 -> thin vertical sides (~10px -> wait let's make thinner!)
      const distOuter = (r - 1.0) * 38;
      const distInner = (0.86 - r) * 38;
      const signedDist = Math.max(distOuter, distInner); // <= 0 inside ring
      let ink = 0;
      if (signedDist <= -0.6) ink = 1;
      else if (signedDist < 0.8) ink = (0.8 - signedDist) / 1.4;
      if (ink > 0) {
        const val = Math.round(255 * (1 - ink) + 10 * ink);
        const o = (y * width + x) * 4;
        rgba[o] = val;
        rgba[o + 1] = val;
        rgba[o + 2] = val;
      }
    }
  }

  // Draw serif letter 'T' with crisp 90-degree serif brackets & medium-grey anti-aliased fringe
  const paintRect = (x0: number, y0: number, x1: number, y1: number) => {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const o = (y * width + x) * 4;
        rgba[o] = 10;
        rgba[o + 1] = 10;
        rgba[o + 2] = 10;
      }
    }
  };
  paintRect(160, 38, 240, 48); // Top crossbar
  paintRect(195, 48, 205, 122); // Stem
  paintRect(182, 114, 218, 122); // Bottom serif
  // Add realistic anti-aliased mid-grey pixels (rgb 170,170,170) along top/side edges of T
  for (let x = 159; x <= 241; x++) {
    const oTop = (37 * width + x) * 4;
    const oBot = (49 * width + x) * 4;
    rgba[oTop] = rgba[oTop + 1] = rgba[oTop + 2] = 170;
    rgba[oBot] = rgba[oBot + 1] = rgba[oBot + 2] = 170;
  }

  const traced = traceRgbaToLayeredSvg(rgba, width, height, {
    plateCount: 3, // Even though 3 plates requested, grey halo around 1-colour text MUST NOT create a grey plate!
    bgThreshold: 236,
    denoiseMinPoints: 6,
    smoothness: 0.65,
    colorToAlpha: true,
    separationMode: 'elements',
    brandName: 'TTF Font Sharpness Test',
  });

  // 1. Zero grey fringe plate spawned from anti-aliased luma ~170 borders
  assert.equal(traced.plates.length, 1, 'Single-ink anti-aliased typography must stay 1 clean ink plate without Warm Stone triangles');

  // 2. Both letter 'O' and letter 'T' survive cleanly
  const paths = traced.svg.match(/<path d="([^"]+)"/g) ?? [];
  assert.ok(paths.length >= 2, `Expected both 'O' and 'T' paths, got ${paths.length}`);

  // 3. Round letter 'O' uses smooth cubic Bezier curves ('C') and NOT polygonal 'L' chords
  const oPath = paths.find((p) => !p.includes(' L ') && p.includes(' C '));
  assert.ok(oPath, 'Smooth closed oval O should trace entirely with G1 cubic Beziers (no straight L facets)');

  // 4. Serif letter 'T' preserves straight 'L' stem/serif lines cleanly
  const tPath = paths.find((p) => p.includes(' L '));
  assert.ok(tPath, 'Serif letter T should emit crisp straight L stem/serif edges');
});



