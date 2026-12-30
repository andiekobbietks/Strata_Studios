import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyWasmUnsharpMask,
  computeHybridPrintDpi,
  denoiseBilateralRgba,
  getWasmSharpenKernel,
  lanczos3,
  upscalePosterHybrid,
} from './hybridPosterUpscaler';

test('lanczos3 kernel peaks at 1, crosses 0 at integers, and vanishes outside [-3, 3]', () => {
  assert.equal(lanczos3(0), 1);
  assert.ok(Math.abs(lanczos3(1)) < 1e-10);
  assert.ok(Math.abs(lanczos3(2)) < 1e-10);
  assert.equal(lanczos3(3), 0);
  assert.equal(lanczos3(-3.5), 0);
});

test('WebAssembly unsharp kernel compiles and clamps/thresholds correctly', () => {
  const { fn, isWasm } = getWasmSharpenKernel();
  assert.equal(isWasm, true, 'Expected real MVP WebAssembly module to instantiate');
  // Small diff within threshold (|120 - 117| = 3 <= 5) -> unchanged
  assert.equal(fn(120, 117, 160, 5), 120);
  // Larger positive edge -> boosted crisply
  assert.ok(fn(150, 120, 160, 5) > 150);
  // Clamping at 0 and 255
  assert.equal(fn(250, 100, 256, 4), 255);
  assert.equal(fn(10, 200, 256, 4), 0);
});

test('upscalePosterHybrid scales 3x cleanly with zero fake grain and computes accurate UK A1/A2/A3 print DPI', () => {
  const srcW = 10;
  const srcH = 12;
  const data = new Uint8ClampedArray(srcW * srcH * 4);
  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < srcW; x++) {
      const i = (y * srcW + x) * 4;
      const edge = x >= 5 ? 220 : 40;
      data[i] = edge;
      data[i + 1] = edge;
      data[i + 2] = edge;
      data[i + 3] = 255;
    }
  }
  const result = upscalePosterHybrid(
    { width: srcW, height: srcH, data },
    { scale: 3, sharpenAmount: 0.6, sharpenThreshold: 4 }
  );
  assert.equal(result.image.width, 30);
  assert.equal(result.image.height, 36);
  assert.equal(result.usedWasm, true);

  // Confirm crisp edge transition stayed sharp without wrapping
  const leftPx = result.image.data[(15 * 30 + 6) * 4];
  const rightPx = result.image.data[(15 * 30 + 23) * 4];
  assert.ok(leftPx <= 50 && rightPx >= 210, `Expected crisp edge, got ${leftPx} vs ${rightPx}`);

  // Confirm zero added synthetic grain on flat regions
  assert.equal(
    result.image.data[(4 * 30 + 2) * 4],
    result.image.data[(8 * 30 + 2) * 4],
    'Flat region should remain completely grain-free'
  );

  // Exact DPI check for 3015x4695 (3x Samuel & Joanita poster)
  const dpi = computeHybridPrintDpi(3015, 4695);
  assert.equal(dpi.megapixels, 14.16);
  assert.ok(dpi.a1Dpi >= 125 && dpi.a1Dpi <= 132, `Expected ~129 A1 DPI, got ${dpi.a1Dpi}`);
  assert.ok(dpi.a2Dpi >= 178 && dpi.a2Dpi <= 185, `Expected ~182 A2 DPI, got ${dpi.a2Dpi}`);

  // Zero sharpen leaves pixel values identical
  const unsharpened = applyWasmUnsharpMask(result.image, 0, 5);
  assert.equal(unsharpened.image.data[0], result.image.data[0]);

  // Multi-scale Gaussian blurRadius=3 sharpens gradual edge transitions via WASM
  const rampW = 15;
  const rampH = 15;
  const rampData = new Uint8ClampedArray(rampW * rampH * 4);
  for (let y = 0; y < rampH; y++) {
    for (let x = 0; x < rampW; x++) {
      const i = (y * rampW + x) * 4;
      const v = x < 6 ? 40 : x === 6 ? 90 : x === 7 ? 170 : 220;
      rampData[i] = v;
      rampData[i + 1] = v;
      rampData[i + 2] = v;
      rampData[i + 3] = 255;
    }
  }
  const wide = applyWasmUnsharpMask({ width: rampW, height: rampH, data: rampData }, 1.0, 2, 3);
  assert.equal(wide.usedWasm, true);
  assert.ok(wide.image.data[(7 * rampW + 6) * 4] < 90, 'Expected dark side of soft edge to deepen');
  assert.ok(wide.image.data[(7 * rampW + 7) * 4] > 170, 'Expected bright side of soft edge to brighten');
});

test('denoiseBilateralRgba smooths low-level JPEG speckle while keeping step edges sharp', () => {
  const w = 12;
  const h = 12;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const base = x < 6 ? 120 : 230;
      const speckle = x < 5 && (x + y) % 2 === 0 ? 6 : x < 5 ? -6 : 0;
      const v = base + speckle;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
  }
  const clean = denoiseBilateralRgba({ width: w, height: h, data }, 2, 1.8, 16);
  const pA = clean.data[(6 * w + 2) * 4];
  const pB = clean.data[(6 * w + 3) * 4];
  assert.ok(Math.abs(pA - pB) <= 4, `Expected flat speckle smoothed (got ${pA} vs ${pB})`);
  assert.ok(clean.data[(6 * w + 7) * 4] >= 224, 'Expected step edge contrast preserved');
});
