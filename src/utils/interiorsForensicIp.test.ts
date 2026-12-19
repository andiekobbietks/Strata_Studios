import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  analyzeFileForensics,
  evaluateCommercialCampaignReadiness,
  formatAspectRatio,
} from './forensicExifEngine';
import {
  applyArtworkPlateVisibility,
  calculateUkWallpaperRolls,
  normalizePaperLightingRgba,
  traceArtworkRgbaToMultiPlateSvg,
} from './wallpaperInteriorEngine';
import {
  buildArtworkIpAuditPdfBytes,
  buildWallpaperTechSpecPdfBytes,
} from './artworkIpPdfBuilder';
import {
  buildInteriorsWizardSteps,
  buildIpProtectionSequenceSteps,
} from './driverTourEngine';
import { INTERIOR_ROOMS, PAINTING_FRAMES, REPEAT_MODES } from '../data/interiorScenes';

test('forensic parser extracts real iPhone Quartz PDFContext & 1290x1822 metadata from attached Photo.pdf', async () => {
  const pdfPath = path.resolve(process.cwd(), 'public/assets/aistudio/Photo_33b45a1d.pdf');
  const bytes = new Uint8Array(fs.readFileSync(pdfPath));
  const report = await analyzeFileForensics({
    bytes,
    fileName: 'Photo.pdf',
    mimeType: 'application/pdf',
    hasVectorMaster: true,
    hasRestoredMaster: true,
  });

  assert.equal(report.sha256.length, 64);
  assert.equal(report.image.widthPx, 1290);
  assert.equal(report.image.heightPx, 1822);
  assert.equal(report.camera.isIphoneOrigin, true);
  assert.ok(report.image.pdfProducer?.includes('Quartz PDFContext'));
  assert.equal(report.gps.hasGps, false);
  assert.equal(report.campaigns.length, 10);

  const vogue = report.campaigns.find((c) => c.id === 'vogue-fashion-editorial');
  const superBowl = report.campaigns.find((c) => c.id === 'super-bowl-broadcast-4k');
  assert.ok(vogue);
  assert.ok(superBowl);
  assert.equal(vogue.rawStatus, 'insufficient');
  assert.equal(vogue.upgradedStatus, 'vector-solved');
  assert.equal(superBowl.upgradedStatus, 'vector-solved');
  assert.ok(report.overallUpgradedScorePct > report.overallRawScorePct);
});

test('commercial campaign matrix evaluates 8K raster as optimal without needing upscale', () => {
  const verdicts = evaluateCommercialCampaignReadiness({
    widthPx: 8000,
    heightPx: 6000,
    colorSpace: 'CMYK',
    hasVectorMaster: true,
    hasRestoredMaster: true,
  });
  assert.equal(verdicts.length, 10);
  assert.ok(verdicts.every((v) => v.rawStatus === 'optimal'));
  assert.equal(formatAspectRatio(1920, 1080), '16:9');
});

test('UK wallpaper roll calculator accounts for wall dimensions and half-drop match wastage', () => {
  const fullDrop = calculateUkWallpaperRolls({
    wallWidthM: 4.4,
    wallHeightM: 2.7,
    rollWidthCm: 53,
    rollLengthM: 10.05,
    patternRepeatCm: 53,
    repeatMode: 'full-drop',
    wastagePct: 10,
  });
  const halfDrop = calculateUkWallpaperRolls({
    wallWidthM: 4.4,
    wallHeightM: 2.7,
    rollWidthCm: 53,
    rollLengthM: 10.05,
    patternRepeatCm: 53,
    repeatMode: 'half-drop',
    wastagePct: 10,
  });

  assert.equal(fullDrop.dropsRequired, 9);
  assert.equal(halfDrop.dropsRequired, 9);
  assert.ok(halfDrop.effectiveDropHeightM >= fullDrop.effectiveDropHeightM);
  assert.ok(halfDrop.rollsRecommended >= 3);
  assert.ok(halfDrop.complianceNote.includes('BS EN 15102'));
});

test('multi-plate hand-drawing vectorizer separates colorful regions into toggleable SVG plates with Pantone matches', () => {
  const w = 64;
  const h = 64;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      // Warm paper background
      let r = 242;
      let g = 238;
      let b = 228;
      if (x >= 6 && x <= 26 && y >= 6 && y <= 26) {
        // Teal marker figure
        r = 32;
        g = 158;
        b = 152;
      } else if (x >= 36 && x <= 56 && y >= 8 && y <= 28) {
        // Coral red marker figure
        r = 228;
        g = 76;
        b = 64;
      } else if (x >= 16 && x <= 48 && y >= 36 && y <= 56) {
        // Bright yellow marker figure
        r = 244;
        g = 212;
        b = 28;
      }
      rgba[o] = r;
      rgba[o + 1] = g;
      rgba[o + 2] = b;
      rgba[o + 3] = 255;
    }
  }

  const normalized = normalizePaperLightingRgba(rgba, w, h);
  assert.equal(normalized.length, rgba.length);

  const traced = traceArtworkRgbaToMultiPlateSvg(rgba, w, h, {
    plateCount: 5,
    title: 'Synthetic Figurative Drawing',
  });

  assert.ok(traced.plates.length >= 3);
  assert.ok(traced.svg.includes('<svg'));
  assert.ok(traced.plates.every((p) => p.printSpec.pantone.code.startsWith('PMS')));

  const hiddenPlates = traced.plates.map((p, idx) =>
    idx === 0 ? { ...p, visible: false } : p
  );
  const toggledSvg = applyArtworkPlateVisibility(traced.svg, hiddenPlates);
  assert.ok(toggledSvg.includes('display="none"'));
});

test('UKIPO DF2A & Wallpaper BS EN 15102 PDF builders emit valid multi-page PDF 1.4 binaries with embedded JPEG proofs', async () => {
  const origJpgPath = path.resolve(
    process.cwd(),
    'public/assets/interiors/sharon-drawing-original.jpg'
  );
  const jpgBytes = new Uint8Array(fs.readFileSync(origJpgPath));

  const forensics = await analyzeFileForensics({
    bytes: jpgBytes,
    fileName: 'sharon-drawing-original.jpg',
    mimeType: 'image/jpeg',
    hasVectorMaster: true,
    hasRestoredMaster: true,
  });

  const ipPdf = buildArtworkIpAuditPdfBytes({
    artworkTitle: 'Playful Figures Series',
    creatorName: 'Sharonita Kostini',
    forensics,
    restoredSha256: 'a'.repeat(64),
    plates: [],
    originalJpeg: { bytes: jpgBytes, width: 1290, height: 1822 },
    restoredJpeg: { bytes: jpgBytes, width: 1290, height: 1822 },
  });

  const ipText = Buffer.from(ipPdf).toString('latin1');
  assert.ok(ipText.startsWith('%PDF-1.4'));
  assert.ok(ipText.includes('/Count 3'));
  assert.ok(ipText.includes('/Filter /DCTDecode'));
  assert.ok(ipText.includes('Class 05-06'));
  assert.ok(ipText.trimEnd().endsWith('%%EOF'));

  const rollCalc = calculateUkWallpaperRolls({
    wallWidthM: 4.4,
    wallHeightM: 2.7,
    rollWidthCm: 53,
    rollLengthM: 10.05,
    patternRepeatCm: 42,
    repeatMode: 'half-drop',
  });

  const wallPdf = buildWallpaperTechSpecPdfBytes({
    artworkTitle: 'Playful Figures Wallpaper',
    creatorName: 'Sharonita Kostini',
    roomName: 'UK Nursery School Classroom',
    repeatMode: 'half-drop',
    patternRepeatCm: 42,
    rollWidthCm: 53,
    rollLengthM: 10.05,
    wallWidthM: 4.4,
    wallHeightM: 2.7,
    rollCalc,
    plates: [],
    forensicsSha256: forensics.sha256,
    tilePreviewJpeg: { bytes: jpgBytes, width: 1290, height: 1822 },
  });

  const wallText = Buffer.from(wallPdf).toString('latin1');
  assert.ok(wallText.startsWith('%PDF-1.4'));
  assert.ok(wallText.includes('/Count 2'));
  assert.ok(wallText.includes('BS EN 15102'));
  assert.ok(wallText.includes('Euroclass B-s1,d0'));
  assert.ok(wallText.trimEnd().endsWith('%%EOF'));
});

test('Interiors catalog and expandable Driver.js tour steps cover all 5 rooms, 4 frames, 4 repeat modes & Teen/Pro depth', () => {
  assert.equal(INTERIOR_ROOMS.length, 5);
  assert.equal(PAINTING_FRAMES.length, 4);
  assert.equal(REPEAT_MODES.length, 4);

  const wizTeen = buildInteriorsWizardSteps('teen');
  const wizPro = buildInteriorsWizardSteps('pro');
  assert.equal(wizTeen.length, 6);
  assert.equal(wizPro.length, 6);
  assert.notEqual(wizTeen[0].title, wizPro[0].title);
  assert.ok(wizTeen.every((s) => s.expandLabel.length > 5 && s.useCases.length >= 2 && s.sequenceTip.length > 5));

  const ipTeen = buildIpProtectionSequenceSteps('teen');
  const ipPro = buildIpProtectionSequenceSteps('pro');
  assert.equal(ipTeen.length, 6);
  assert.equal(ipPro.length, 6);
  assert.notEqual(ipTeen[0].title, ipPro[0].title);
  assert.ok(ipPro.every((s) => s.expandLabel.length > 5 && s.useCases.length >= 2));
});
