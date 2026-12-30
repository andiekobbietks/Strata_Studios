import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  LARGE_EXPORT_WARNING_BYTES,
  MAX_CANVAS_EDGE_PX,
  QUALITY_PRESETS,
  SOCIAL_DIMENSION_PRESETS,
  buildExportFilename,
  buildLayerSvgClipboardSummary,
  computeContainRect,
  computeCoverCropRect,
  computeOutputDimensions,
  copyTextToClipboard,
  describeQualityLevel,
  estimateExportFileSize,
  estimateQualitySizeFactor,
  formatByteSize,
  mapQualityToPngLevels,
  parseSvgDimensions,
  quantizeRgbaPixelsInPlace,
  stripMediaExtension,
} from './exportPreviewEngine';

describe('exportPreviewEngine', () => {
  it('parses dimensions from SVG viewBox first, then width/height, then defaults', () => {
    assert.deepEqual(
      parseSvgDimensions('<svg viewBox="0 0 1200 900"></svg>'),
      { width: 1200, height: 900 }
    );
    assert.deepEqual(
      parseSvgDimensions('<svg viewBox="0, 0, 512.4, 256.8"></svg>'),
      { width: 512, height: 257 }
    );
    assert.deepEqual(
      parseSvgDimensions('<svg width="640px" height="480"></svg>'),
      { width: 640, height: 480 }
    );
    assert.deepEqual(parseSvgDimensions('<svg></svg>'), {
      width: 800,
      height: 640,
    });
  });

  it('computes scaled pixel dimensions and clamps safely to MAX_CANVAS_EDGE_PX', () => {
    const normal = computeOutputDimensions(800, 640, 2);
    assert.equal(normal.width, 1600);
    assert.equal(normal.height, 1280);
    assert.equal(normal.megapixels, '2.0');
    assert.equal(normal.clamped, false);

    const half = computeOutputDimensions(1600, 1200, 0.5);
    assert.equal(half.width, 800);
    assert.equal(half.height, 600);
    assert.equal(half.megapixels, '0.5');
    assert.equal(half.clamped, false);

    const huge = computeOutputDimensions(4000, 2000, 4);
    assert.equal(huge.clamped, true);
    assert.equal(huge.width, MAX_CANVAS_EDGE_PX);
    assert.equal(huge.height, Math.round(MAX_CANVAS_EDGE_PX / 2));
  });

  it('defines exact Instagram Square, Story, and YouTube Thumbnail dimension presets', () => {
    const byId = Object.fromEntries(SOCIAL_DIMENSION_PRESETS.map((p) => [p.id, p]));
    assert.equal(byId['instagram-square'].width, 1080);
    assert.equal(byId['instagram-square'].height, 1080);
    assert.equal(byId['instagram-story'].width, 1080);
    assert.equal(byId['instagram-story'].height, 1920);
    assert.equal(byId['youtube-thumbnail'].width, 1280);
    assert.equal(byId['youtube-thumbnail'].height, 720);
  });

  it('computes centered contain and cover rectangles without distortion', () => {
    const contain = computeContainRect(800, 400, 1080, 1080, 0.1);
    assert.ok(contain.dw > 0 && contain.dh > 0);
    assert.ok(Math.abs(contain.dw / contain.dh - 2) < 0.001);
    assert.ok(Math.abs(contain.dx * 2 + contain.dw - 1080) < 0.001);
    assert.ok(Math.abs(contain.dy * 2 + contain.dh - 1080) < 0.001);

    const coverWide = computeCoverCropRect(1600, 1200, 1080, 1920);
    assert.equal(coverWide.sh, 1200);
    assert.ok(Math.abs(coverWide.sw / coverWide.sh - 1080 / 1920) < 0.001);
    assert.ok(Math.abs(coverWide.sx * 2 + coverWide.sw - 1600) < 0.001);

    const coverLandscape = computeCoverCropRect(1600, 1200, 1280, 720);
    assert.equal(coverLandscape.sw, 1600);
    assert.ok(Math.abs(coverLandscape.sw / coverLandscape.sh - 1280 / 720) < 0.001);
    assert.ok(Math.abs(coverLandscape.sy * 2 + coverLandscape.sh - 1200) < 0.001);
  });

  it('maps PNG quality percentages monotonically and preserves lossless 100% pixels', () => {
    assert.deepEqual([...QUALITY_PRESETS], [25, 50, 75, 90, 100]);
    assert.equal(mapQualityToPngLevels(100), 256);
    assert.equal(mapQualityToPngLevels(1), 2);
    assert.ok(mapQualityToPngLevels(25) < mapQualityToPngLevels(50));
    assert.ok(mapQualityToPngLevels(50) < mapQualityToPngLevels(75));
    assert.ok(mapQualityToPngLevels(75) < mapQualityToPngLevels(99));

    const lossless = new Uint8ClampedArray([123, 45, 200, 255, 10, 20, 30, 0]);
    quantizeRgbaPixelsInPlace(lossless, 256);
    assert.deepEqual(Array.from(lossless), [123, 45, 200, 255, 10, 20, 30, 0]);

    const quantized = new Uint8ClampedArray([123, 45, 200, 255, 10, 20, 30, 0]);
    quantizeRgbaPixelsInPlace(quantized, 4);
    assert.equal(quantized[3], 255);
    assert.equal(quantized[7], 0);
    // Fully transparent pixel left untouched
    assert.equal(quantized[4], 10);
    // Opaque pixel snapped cleanly to 4-level grid (0, 85, 170, 255)
    assert.deepEqual([quantized[0], quantized[1], quantized[2]], [85, 85, 170]);
  });

  it('estimates output file sizes dynamically with quality, resolution, and baseline savings', () => {
    assert.ok(
      estimateQualitySizeFactor('jpeg', 40) < estimateQualitySizeFactor('jpeg', 90)
    );
    assert.ok(
      estimateQualitySizeFactor('png', 50) < estimateQualitySizeFactor('png', 100)
    );

    const anchor = {
      format: 'jpeg' as const,
      width: 1080,
      height: 1080,
      qualityPercent: 100,
      bytes: 400_000,
    };

    const exact = estimateExportFileSize({
      format: 'jpeg',
      width: 1080,
      height: 1080,
      qualityPercent: 100,
      svgBytes: 12_000,
      isRendering: false,
      anchor,
      baselineBytes: 400_000,
    });
    assert.equal(exact.isExact, true);
    assert.equal(exact.bytes, 400_000);
    assert.equal(exact.deltaPercent, 0);
    assert.equal(exact.exceedsWarningLimit, false);

    const compressed = estimateExportFileSize({
      format: 'jpeg',
      width: 1080,
      height: 1080,
      qualityPercent: 50,
      svgBytes: 12_000,
      isRendering: true,
      anchor,
      baselineBytes: 400_000,
    });
    assert.equal(compressed.isExact, false);
    assert.ok(compressed.bytes < 400_000);
    assert.ok(compressed.deltaPercent !== null && compressed.deltaPercent < 0);

    const largerPreset = estimateExportFileSize({
      format: 'jpeg',
      width: 1080,
      height: 1920,
      qualityPercent: 100,
      svgBytes: 12_000,
      isRendering: true,
      anchor,
      baselineBytes: null,
    });
    assert.ok(largerPreset.bytes > 400_000);

    const atLimit = estimateExportFileSize({
      format: 'png',
      width: 4000,
      height: 3200,
      qualityPercent: 100,
      svgBytes: 12_000,
      isRendering: false,
      anchor: {
        format: 'png',
        width: 4000,
        height: 3200,
        qualityPercent: 100,
        bytes: LARGE_EXPORT_WARNING_BYTES,
      },
      baselineBytes: null,
    });
    assert.equal(atLimit.exceedsWarningLimit, false);

    const overLimit = estimateExportFileSize({
      format: 'png',
      width: 4000,
      height: 3200,
      qualityPercent: 100,
      svgBytes: 12_000,
      isRendering: false,
      anchor: {
        format: 'png',
        width: 4000,
        height: 3200,
        qualityPercent: 100,
        bytes: LARGE_EXPORT_WARNING_BYTES + 1,
      },
      baselineBytes: null,
    });
    assert.equal(overLimit.exceedsWarningLimit, true);
  });

  it('formats byte sizes across B, KB, and MB cleanly', () => {
    assert.equal(formatByteSize(0), '0 B');
    assert.equal(formatByteSize(512), '512 B');
    assert.equal(formatByteSize(2048), '2.0 KB');
    assert.equal(formatByteSize(145 * 1024), '145 KB');
    assert.equal(formatByteSize(2.5 * 1024 * 1024), '2.50 MB');
  });

  it('describes compression quality tiers in plain language', () => {
    assert.equal(describeQualityLevel(95), 'Maximum');
    assert.equal(describeQualityLevel(82), 'High');
    assert.equal(describeQualityLevel(65), 'Balanced');
    assert.equal(describeQualityLevel(42), 'Compact');
    assert.equal(describeQualityLevel(20), 'Draft / Small');
  });

  it('normalizes filenames and swaps extensions for each format', () => {
    assert.equal(buildExportFilename('my-brand-logo.png', 'webp'), 'my-brand-logo.webp');
    assert.equal(buildExportFilename('  crest:final/v2  ', 'jpeg'), 'crest-final-v2.jpg');
    assert.equal(buildExportFilename('', 'svg'), 'strata-export.svg');
    assert.equal(stripMediaExtension('demo-proof.webp'), 'demo-proof');
  });

  it('formats selected-layer SVG clipboard summaries and copies via Clipboard API', async () => {
    const snippet = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 640"><g id="layer-crest"/></svg>';
    const summary = buildLayerSvgClipboardSummary('  Crest Emblem  ', snippet);
    assert.equal(summary.label, 'Crest Emblem');
    assert.equal(summary.bytes, Buffer.byteLength(snippet, 'utf8'));
    assert.equal(summary.toastMessage, `Copied "Crest Emblem" layer SVG (${summary.byteLabel})`);

    const fallback = buildLayerSvgClipboardSummary('   ', '<svg/>');
    assert.equal(fallback.label, 'Selected layer');

    await assert.rejects(() => copyTextToClipboard(''), /Nothing to copy/);

    const originalNavigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    let written = '';
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: {
        clipboard: {
          writeText: async (value: string) => {
            written = value;
          },
        },
      },
    });
    try {
      await copyTextToClipboard(snippet);
      assert.equal(written, snippet);
    } finally {
      if (originalNavigatorDescriptor) {
        Object.defineProperty(globalThis, 'navigator', originalNavigatorDescriptor);
      } else {
        delete (globalThis as Record<string, unknown>).navigator;
      }
    }
  });
});

