import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  alignLayersByBounds,
  clampLayerTransform,
  computeAlignmentGuides,
  formatSvgTransform,
  resetLayersTransform,
  selectAllVisibleLayers,
  toggleLayerMultiSelect,
  updateLayerTransform,
  type LayerBounds,
  type SvgLayerItem,
} from './svgLayerEngine';
import {
  buildWarpCssTransform,
  clampMockupWarp,
  computeFabricContrastFilter,
  DEFAULT_MOCKUP_WARP,
} from './mockupWarpEngine';
import {
  computeWcagContrast,
  findClosestPantone,
  hexToCmykTuple,
} from './pantoneMatcher';
import {
  buildPrintReadyCmykPdf,
  validatePrintReadyOptions,
} from './printReadyPdf';
import { buildBrandGuidelinesPdf } from './brandGuidelinesPdf';
import {
  buildLookbookPdfBinary,
  validateLookbookSpec,
} from './clientLookbookPdf';
import {
  buildShareReviewUrl,
  decodeReviewToken,
  encodeReviewToken,
  extractReviewTokenFromHash,
  MAX_SHARE_TOKEN_LENGTH,
  type ShareReviewPayload,
} from './shareReviewLink';
import { diffStrataSnapshots } from './strataDiffEngine';

const sampleLayers: SvgLayerItem[] = [
  {
    id: 'layer-a',
    label: 'Shield A',
    visible: true,
    locked: false,
    opacity: 1,
    fillOverride: null,
    strokeOverride: null,
    pathCount: 2,
    textCount: 0,
    plateTag: 'green',
  },
  {
    id: 'layer-b',
    label: 'Wordmark B',
    visible: true,
    locked: true,
    opacity: 1,
    fillOverride: null,
    strokeOverride: null,
    pathCount: 4,
    textCount: 1,
    plateTag: 'ink',
  },
  {
    id: 'layer-c',
    label: 'Hidden Shadow',
    visible: false,
    locked: false,
    opacity: 0.8,
    fillOverride: null,
    strokeOverride: null,
    pathCount: 1,
    textCount: 0,
    plateTag: 'shadow',
  },
];

const sampleVectorPaths = [
  {
    id: 'mark',
    plate: 'ink' as const,
    paths: ['M 100 100 L 300 100 L 300 300 L 100 300 Z'],
    fill: '#19E660',
    stroke: '#091F40',
    strokeWidth: 4,
  },
];

describe('BDD: Vector Multi-Select, Alignment Guides & Transform Clamping', () => {
  it('Happy Path: Given visible layers, When multi-selecting with Shift and aligning left, Then non-locked layer shifts to selection left edge', () => {
    const sel1 = toggleLayerMultiSelect([], 'layer-a', false);
    const sel2 = toggleLayerMultiSelect(sel1, 'layer-b', true);
    assert.deepEqual(sel2, ['layer-a', 'layer-b']);

    const bounds: Record<string, LayerBounds> = {
      'layer-a': { id: 'layer-a', x: 200, y: 120, width: 100, height: 100 },
      'layer-b': { id: 'layer-b', x: 80, y: 140, width: 200, height: 60 },
    };

    const res = alignLayersByBounds(sampleLayers, sel2, bounds, 'left', {
      width: 800,
      height: 640,
    });
    const layerA = res.layers.find((l) => l.id === 'layer-a')!;
    const layerB = res.layers.find((l) => l.id === 'layer-b')!;

    assert.equal(layerA.transform?.tx, -120);
    // Locked layer B must NOT move
    assert.equal(layerB.transform, undefined);
    assert.deepEqual(res.blockedLockedIds, ['layer-b']);
    assert.equal(res.alignedCount, 1);
  });

  it('Happy Path: Given a layer dragged near artboard center, When computing smart guides, Then X center snap guide is emitted', () => {
    const snap = computeAlignmentGuides(
      { x: 353, y: 200, width: 100, height: 100 },
      [],
      { width: 800, height: 640 },
      8
    );
    assert.equal(snap.guides.length, 1);
    assert.equal(snap.guides[0].axis, 'x');
    assert.equal(snap.guides[0].position, 400);
    assert.equal(snap.snapDx, -3);
  });

  it('Happy Path: Select All Visible skips hidden layers and Reset restores identity transform', () => {
    assert.deepEqual(selectAllVisibleLayers(sampleLayers), ['layer-a', 'layer-b']);
    const moved = updateLayerTransform(sampleLayers, ['layer-a'], () => ({
      tx: 55,
      ty: -30,
      scaleX: 1.4,
      scaleY: 1.4,
    }));
    assert.ok(formatSvgTransform(moved.layers[0].transform, 400, 320)?.includes('translate(55 -30)'));
    const reset = resetLayersTransform(moved.layers, ['layer-a']);
    assert.equal(formatSvgTransform(reset[0].transform, 400, 320), null);
  });

  it('Unhappy Path: Given extreme or NaN transform values, When clamping, Then values stay safely inside bounds', () => {
    const clamped = clampLayerTransform({
      tx: 99999,
      ty: -99999,
      scaleX: 0.01,
      scaleY: Number.NaN,
    });
    assert.deepEqual(clamped, {
      tx: 600,
      ty: -600,
      scaleX: 0.2,
      scaleY: 1,
    });
  });

  it('Unhappy Path: Given a locked layer, When attempting drag transform, Then it stays untouched and reports blockedLockedIds', () => {
    const res = updateLayerTransform(sampleLayers, ['layer-b'], () => ({ tx: 40, scaleX: 2 }));
    assert.equal(res.layers[1].transform, undefined);
    assert.deepEqual(res.blockedLockedIds, ['layer-b']);
  });
});

describe('BDD: Mockup Fabric Lighting Blend & Perspective Surface Warp', () => {
  it('Happy Path: Given valid warp tilts and lighting blend, When building CSS transform and filter, Then valid 3D transform string is returned', () => {
    const transform = buildWarpCssTransform({
      ...DEFAULT_MOCKUP_WARP,
      tiltX: 12,
      tiltY: -8,
      skewX: 4,
    }, 5);
    assert.ok(transform.includes('perspective(900px)'));
    assert.ok(transform.includes('rotateX(12deg)'));
    assert.ok(transform.includes('rotateY(-8deg)'));
    assert.ok(transform.includes('skewX(4deg)'));
    assert.ok(transform.includes('rotate(5deg)'));
    assert.ok(computeFabricContrastFilter(50, true).includes('brightness('));
  });

  it('Unhappy Path: Given out-of-range warp tilt, NaN lighting, and invalid blendMode, When clamping, Then safe bounds and normal fallback apply', () => {
    const clamped = clampMockupWarp({
      tiltX: 99,
      tiltY: -99,
      skewX: 75,
      lightingBlend: Number.NaN,
      perspectivePx: 100,
      blendMode: 'unsupported' as any,
    });
    assert.equal(clamped.tiltX, 28);
    assert.equal(clamped.tiltY, -28);
    assert.equal(clamped.skewX, 20);
    assert.equal(clamped.lightingBlend, DEFAULT_MOCKUP_WARP.lightingBlend);
    assert.equal(clamped.perspectivePx, 400);
    assert.equal(clamped.blendMode, 'normal');
  });
});

describe('BDD: Offline Pantone PMS Matching & WCAG Contrast', () => {
  it('Happy Path: Given AKTOps logo green #19E660, When matching Pantone, Then returns exact PMS 2421 C with ΔE 0', () => {
    const match = findClosestPantone('#19E660');
    assert.equal(match.swatch.code, 'PMS 2421 C');
    assert.equal(match.deltaE, 0);
    assert.equal(match.confidence, 'Exact');
    assert.equal(match.isFallback, false);
    assert.deepEqual(hexToCmykTuple('#000000'), [0, 0, 0, 100]);
    assert.ok(computeWcagContrast('#19E660', '#091F40') >= 7);
  });

  it('Unhappy Path: Given corrupted hex input, When matching Pantone, Then returns safe fallback flagged isFallback=true', () => {
    const match = findClosestPantone('not-a-color');
    assert.equal(match.isFallback, true);
    assert.equal(match.swatch.code, 'PMS Black 6 C');
  });
});

describe('BDD: Print-Ready DeviceCMYK PDF (Bleed, TrimBox, Crop Marks)', () => {
  it('Happy Path: Given valid vector layers and 3mm bleed, When building CMYK PDF, Then binary contains DeviceCMYK k/K ops, BleedBox, TrimBox, and EOF', () => {
    const bytes = buildPrintReadyCmykPdf({
      brandTitle: 'AKTOps Techwear',
      author: 'Strata Studio',
      viewBoxWidth: 400,
      viewBoxHeight: 400,
      layers: sampleVectorPaths,
      bleedMm: 3,
      includeCropMarks: true,
      includeRegistrationMarks: true,
      includeColorBar: true,
    });
    const text = Buffer.from(bytes).toString('latin1');
    assert.ok(text.startsWith('%PDF-1.4'));
    assert.ok(text.includes('/BleedBox'));
    assert.ok(text.includes('/TrimBox'));
    assert.ok(text.includes('1 1 1 1 K'));
    assert.ok(text.includes('Bleed: 3mm'));
    assert.ok(text.trimEnd().endsWith('%%EOF'));
  });

  it('Unhappy Path: Given bleed > 15mm or empty layers, When validating, Then throws descriptive error', () => {
    assert.throws(
      () =>
        validatePrintReadyOptions({
          brandTitle: 'Test',
          author: 'Test',
          viewBoxWidth: 400,
          viewBoxHeight: 400,
          layers: sampleVectorPaths,
          bleedMm: 30,
        }),
      /Invalid bleed value/i
    );

    assert.throws(
      () =>
        buildPrintReadyCmykPdf({
          brandTitle: 'Test',
          author: 'Test',
          viewBoxWidth: 400,
          viewBoxHeight: 400,
          layers: [],
          bleedMm: 3,
        }),
      /zero vector layers/i
    );
  });
});

describe('BDD: Auto-Generated Brand Guidelines PDF Book with Pantone', () => {
  it('Happy Path: Given a brand spec, When generating Guidelines PDF, Then emits 4-page PDF with Pantone PMS codes and UKIPO summary', () => {
    const bytes = buildBrandGuidelinesPdf({
      brandTitle: 'Sharon Kostini',
      tagline: 'Art Direction & Creative Plug',
      author: 'Sharon Kostini',
      primaryHex: '#11181C',
      accentHex: '#1C381D',
      palette: [
        { name: 'Heritage Forest', hex: '#1C381D', role: 'Primary Accent' },
        { name: 'Warm Cream', hex: '#F4EAD5', role: 'Reversed Apparel' },
      ],
      typography: { displayFont: 'Cormorant Garamond', bodyFont: 'Inter' },
      viewBoxWidth: 400,
      viewBoxHeight: 400,
      layers: sampleVectorPaths,
    });
    const text = Buffer.from(bytes).toString('latin1');
    assert.ok(text.includes('/Count 4'));
    assert.ok(text.includes('PMS 5535 C'));
    assert.ok(text.includes('UKIPO TM3 Pre-Filing Reference'));
    assert.ok(text.trimEnd().endsWith('%%EOF'));
  });

  it('Unhappy Path: Given empty brand title, When generating Guidelines PDF, Then throws clear validation error', () => {
    assert.throws(
      () =>
        buildBrandGuidelinesPdf({
          brandTitle: '   ',
          tagline: 'x',
          author: 'x',
          primaryHex: '#000000',
          accentHex: '#19E660',
          palette: [],
          typography: { displayFont: 'Inter', bodyFont: 'Inter' },
          viewBoxWidth: 400,
          viewBoxHeight: 400,
          layers: sampleVectorPaths,
        }),
      /non-empty brand title/i
    );
  });
});

describe('BDD: Multi-Mockup Client Lookbook PDF', () => {
  it('Happy Path: Given valid JPEG slide bytes, When building lookbook PDF, Then embeds XObject DCTDecode image and returns valid PDF 1.4', () => {
    const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);
    const pdf = buildLookbookPdfBinary({
      brandTitle: 'AKTOps',
      tagline: 'Men & Women Techwear',
      author: 'Strata Studio',
      slides: [
        {
          title: "Men's Heavyweight Tech Hoodie",
          subtitle: 'Matte obsidian fleece',
          collectionTag: "Men's Collection",
          jpegBytes: fakeJpeg,
          width: 1280,
          height: 960,
        },
      ],
    });
    const text = Buffer.from(pdf).toString('latin1');
    assert.ok(text.includes('/Count 2'));
    assert.ok(text.includes('/Filter /DCTDecode'));
    assert.ok(text.trimEnd().endsWith('%%EOF'));
  });

  it('Unhappy Path: Given zero slides or empty JPEG bytes, When validating, Then throws clear error', () => {
    assert.throws(
      () =>
        validateLookbookSpec({
          brandTitle: 'AKTOps',
          tagline: 'x',
          author: 'x',
          slides: [],
        }),
      /no mockup slides/i
    );
    assert.throws(
      () =>
        validateLookbookSpec({
          brandTitle: 'AKTOps',
          tagline: 'x',
          author: 'x',
          slides: [
            { title: 'Broken', subtitle: '', jpegBytes: new Uint8Array(0), width: 100, height: 100 },
          ],
        }),
      /empty image data/i
    );
  });
});

describe('BDD: Read-Only Client Review Share Link (#review=)', () => {
  const payload: ShareReviewPayload = {
    v: 1,
    brandId: 'aktops',
    brandName: 'ANDIEKOBBIETECH.',
    subtitle: 'Trust Blue & Pale Charge',
    approvalStatus: 'approved',
    tm3Applicant: 'Andrea Kwabena Technologies',
    tm3MarkTitle: 'AK Mark',
    niceClasses: [9, 25, 42],
    preflightPass: 6,
    preflightTotal: 6,
    primaryHex: '#091F40',
    accentHex: '#19E660',
    sharedAt: '2026-12-18T12:00:00.000Z',
    note: 'Approved for hoodie screenprint run.',
  };

  it('Happy Path: Given a brand review payload, When encoding into URL hash and decoding, Then round-trips cleanly', () => {
    const url = buildShareReviewUrl('https://strata.studio/app', payload);
    const hash = url.slice(url.indexOf('#'));
    const extracted = extractReviewTokenFromHash(hash);
    assert.ok(extracted);
    const decoded = decodeReviewToken(extracted!);
    assert.equal(decoded.ok, true);
    if (decoded.ok) {
      assert.equal(decoded.payload.brandId, 'aktops');
      assert.equal(decoded.payload.approvalStatus, 'approved');
      assert.deepEqual(decoded.payload.niceClasses, [9, 25, 42]);
    }
  });

  it('Unhappy Path: Given corrupted, empty, or oversized tokens, When decoding, Then returns ok=false with readable error without throwing', () => {
    assert.equal(decodeReviewToken('').ok, false);
    assert.equal(decodeReviewToken('bad_corrupt!!!').ok, false);
    assert.equal(decodeReviewToken('A'.repeat(MAX_SHARE_TOKEN_LENGTH + 10)).ok, false);
    assert.throws(() => encodeReviewToken({ ...payload, brandName: '' }), /brandName/i);
  });
});

describe('BDD: Side-by-Side .strata Version Diff Engine', () => {
  it('Happy Path: Given two identical snapshots, When diffing, Then reports isIdentical=true and 0 changes', () => {
    const snap = {
      brands: {
        aktops: { layers: [{ id: 'l1', label: 'A', visible: true, opacity: 1 }], tm3: { niceClasses: [9, 25] } },
      },
      approvals: { aktops: { status: 'approved' } },
      citationNotes: [{ id: '1' }],
    };
    const res = diffStrataSnapshots(snap, snap);
    assert.equal(res.isIdentical, true);
    assert.equal(res.totalChanges, 0);
  });

  it('Happy Path: Given modified visibility, fill, transform, Nice classes, approvals, and added/removed brands, When diffing, Then summarizes all differences', () => {
    const before = {
      brands: {
        aktops: {
          layers: [{ id: 'l1', label: 'K Charge', visible: true, opacity: 1, fillOverride: '#19E660', transform: { tx: 0, ty: 0, scaleX: 1, scaleY: 1 } }],
          tm3: { niceClasses: [9, 25] },
        },
        nostalgia: { layers: [] },
      },
      approvals: { aktops: { status: 'pending' } },
      citationNotes: [],
    };
    const after = {
      brands: {
        aktops: {
          layers: [{ id: 'l1', label: 'K Charge', visible: false, opacity: 0.7, fillOverride: '#39FF14', transform: { tx: 18, ty: 0, scaleX: 1.2, scaleY: 1.2 } }],
          tm3: { niceClasses: [9, 25, 42] },
        },
        sharon: { layers: [] },
      },
      approvals: { aktops: { status: 'approved' } },
      citationNotes: [{ id: 'c1' }],
    };
    const res = diffStrataSnapshots(before, after);
    assert.equal(res.isIdentical, false);
    assert.deepEqual(res.addedBrands, ['sharon']);
    assert.deepEqual(res.removedBrands, ['nostalgia']);
    assert.ok(res.modifiedBrands.includes('aktops'));
    assert.ok(res.totalChanges >= 8);
  });

  it('Happy Path: Given real StrataWorkspaceSnapshot bundles/tm3ByBrand/approvalsByBrand/citations, When diffing, Then detects live edits accurately', () => {
    const live = {
      bundles: {
        nostalgia: {
          artworkMode: 'exact-pdf',
          exactDoc: { layers: [{ id: 'l-heart', label: 'Heart', visible: false, opacity: 1 }] },
          editableDoc: { layers: [] },
        },
      },
      tm3ByBrand: { nostalgia: { niceClasses: [29, 30, 35, 43] } },
      approvalsByBrand: { nostalgia: { status: 'approved' } },
      citations: [{ id: 'c1' }, { id: 'c2' }],
    };
    const saved = {
      bundles: {
        nostalgia: {
          artworkMode: 'exact-pdf',
          exactDoc: { layers: [{ id: 'l-heart', label: 'Heart', visible: true, opacity: 1 }] },
          editableDoc: { layers: [] },
        },
      },
      tm3ByBrand: { nostalgia: { niceClasses: [29, 30, 35] } },
      approvalsByBrand: { nostalgia: { status: 'pending' } },
      citations: [{ id: 'c1' }],
    };
    const res = diffStrataSnapshots(live, saved);
    assert.equal(res.isIdentical, false);
    assert.equal(res.totalChanges, 4);
    assert.ok(res.modifiedBrands.includes('nostalgia'));
    assert.ok(res.changes.some((c) => c.label.includes('Heart (Visibility)')));
    assert.ok(res.changes.some((c) => c.category === 'tm3'));
    assert.ok(res.changes.some((c) => c.category === 'approval'));
    assert.ok(res.changes.some((c) => c.category === 'citations'));
  });

  it('Unhappy Path: Given malformed non-object snapshot, When diffing, Then returns graceful error message', () => {
    const res = diffStrataSnapshots(null, 'broken');
    assert.equal(res.isIdentical, false);
    assert.ok(res.error?.includes('malformed'));
  });
});
