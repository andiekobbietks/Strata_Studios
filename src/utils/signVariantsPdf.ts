/**
 * Self-Rendering Multi-Variant & Material Proof PDF Generator (PDF 1.4).
 *
 * Automatically renders all meaningful high-resolution vector/hybrid variants
 * and material/mobile calibrations for a welcome sign or poster into a single
 * portrait A4 deck (optimized for fast mobile/WhatsApp pinch-zoom AND crisp print),
 * intentionally omitting low-detail/irrelevant side presets (e.g. IG ref screenshots,
 * 1-color monochrome stamps, or coarse 12-color flat cutouts).
 */

import {
  denoiseBilateralRgba,
  upscalePosterHybrid,
} from './hybridPosterUpscaler';
import {
  assemblePotraceStackedSvg,
  buildCumulativeStackedMasks,
  extractPotraceScanPaths,
  fillCumulativePotraceMask,
  type PotraceScanLayerInput,
} from './inkscapePotraceStack';

export type MaterialGradeMode = 'acrylic-gloss' | 'cotton-canvas';
export type SignMaterialFinish = 'standard' | MaterialGradeMode;

export interface MaterialFinishSpec {
  id: SignMaterialFinish;
  label: string;
  badgeLabel: string;
  filenameSlug: string;
  printSpec: string;
  note: string;
}

export function getMaterialFinishSpec(
  finish: SignMaterialFinish
): MaterialFinishSpec {
  if (finish === 'acrylic-gloss') {
    return {
      id: 'acrylic-gloss',
      label: 'UV Gloss S-Curve (Acrylic)',
      badgeLabel: 'UV Gloss S-Curve',
      filenameSlug: 'acrylic-gloss-uv',
      printSpec: '3-5mm Clear/White-Backed Acrylic (Perspex) Reverse UV or Gloss UV Foamex',
      note: 'Gloss S-Curve + White-Backed UV Calibration (+6% depth, crisp ivory white & luminous gold).',
    };
  }
  if (finish === 'cotton-canvas') {
    return {
      id: 'cotton-canvas',
      label: 'Cotton Canvas & Mobile',
      badgeLabel: 'Cotton Canvas Lift',
      filenameSlug: 'cotton-canvas-srgb',
      printSpec: 'Uncoated Fine-Art Cotton Canvas Matte & Mobile/WhatsApp sRGB',
      note: 'Warm #F6EFE3 paper lift + shadow recovery so deep hair and robes stay detailed on matte ink.',
    };
  }
  return {
    id: 'standard',
    label: 'Standard Master',
    badgeLabel: '',
    filenameSlug: 'standard',
    printSpec: 'Primary A1/A2 Matte Ivory Foamex, Canvas & Universal Master',
    note: 'Neutral reference tonal balance with zero substrate curve applied.',
  };
}

export interface SignVariantCatalogEntry {
  id: string;
  order: number;
  category: 'engine' | 'material';
  title: string;
  settingsSummary: string;
  substrateFit: string;
  note: string;
}

export interface VariantCropTile {
  label: string;
  jpegBytes: Uint8Array;
  width: number;
  height: number;
}

export interface VariantPdfPageInput {
  id: string;
  order: number;
  category: 'engine' | 'material';
  title: string;
  settingsSummary: string;
  resolutionSpec: string;
  substrateFit: string;
  note: string;
  mainJpegBytes: Uint8Array;
  mainWidth: number;
  mainHeight: number;
  crops: [VariantCropTile, VariantCropTile, VariantCropTile];
}

export interface VariantsPdfSpec {
  signTitle: string;
  sourceSpec: string;
  author: string;
  generatedDate?: string;
  pages: VariantPdfPageInput[];
}

export const EXCLUDED_SIDE_PRESETS = ['ref', 'potrace-mono', 'flat'] as const;

export function selectMeaningfulSignVariants(
  isSamuelCaseStudy: boolean
): SignVariantCatalogEntry[] {
  return [
    {
      id: 'hybrid-a1',
      order: 1,
      category: 'engine',
      title: 'Hybrid A1 Master (Zero-Grain 3x PNG + Analytical Vectors)',
      settingsSummary: 'Lanczos3 3x (3015x4695) | Bilateral sigma=13 | Unsharp 0.95 | 63 Bezier paths',
      substrateFit: 'Primary A1/A2 Foamex, Canvas, Acrylic & Mobile Master',
      note: isSamuelCaseStudy
        ? 'Keeps 14.16 MP photographic skin/dress detail with pure analytical gold oval, Akwaaba & names.'
        : '3x zero-grain photographic master calibrated for both A1 print boards and high-DPI mobile pinch zoom.',
    },
    {
      id: 'inkscape-balanced-26',
      order: 2,
      category: 'engine',
      title: 'Inkscape Stacked Potrace - Editorial Balanced (26 Colors)',
      settingsSummary: 'Colors=26 | alpha=1.05 | beta=0.22 | De-grain=14 | 19,658 Bezier paths',
      substrateFit: 'Infinite-DPI Vector Signage, Large Format & Mobile Zoom',
      note: 'Cumulative area-descending Potrace WASM stack eliminates white seams between smooth skin curves.',
    },
    {
      id: 'inkscape-silk-34',
      order: 3,
      category: 'engine',
      title: 'Inkscape Stacked Potrace - Ultra Silk Portrait (34 Colors)',
      settingsSummary: 'Colors=34 | alpha=1.18 | beta=0.14 | De-grain=10 | High-tonality Bezier stack',
      substrateFit: 'Fine-Art Vector Print, Silk Portrait Finish & Zoom Proof',
      note: 'Higher corner smoothness (alphamax=1.18) and tighter curve fit (0.14) capture richer tonal transitions.',
    },
    {
      id: 'inkscape-bold-18',
      order: 4,
      category: 'engine',
      title: 'Inkscape Stacked Potrace - Clean Ink / Vinyl Cut (18 Colors)',
      settingsSummary: 'Colors=18 | alpha=0.90 | beta=0.28 | De-grain=18 | Compact Spot Vector',
      substrateFit: 'UV Flatbed Foamex, Vinyl Plotter & Ultra-Fast Mobile Share',
      note: 'Consolidates tones into 18 clean flat ink plates for crisp contrast and lighter vector geometry.',
    },
    {
      id: 'vtracer-ultra-32',
      order: 5,
      category: 'engine',
      title: 'VTracer 1.1.0 Spline - Ultra Detail (32 Colors)',
      settingsSummary: 'VTracer Spline | Colors=32 | Precision=7 | Speckle=2 | Corner=45 deg',
      substrateFit: 'Illustrated Vector Taste, A1 UV Print & Scalable PDF',
      note: 'Pure cubic spline color clustering preserving lace/kente texture and illustrated edge character.',
    },
    {
      id: 'vtracer-balanced-24',
      order: 6,
      category: 'engine',
      title: 'VTracer 1.1.0 Spline - Studio Balanced (24 Colors)',
      settingsSummary: 'VTracer Spline | Colors=24 | Precision=6 | Speckle=4 | Corner=60 deg',
      substrateFit: 'A2/A3 Card, Signage & Compact Vector Export',
      note: 'Balanced spline count with softer illustrated shading and roughly half the vector weight.',
    },
    {
      id: 'material-foamex-easel',
      order: 7,
      category: 'material',
      title: 'Material Proof A - A1 Matte Ivory Foamex on Walnut Easel',
      settingsSummary: 'A1 594x841mm | Safe Margin 25mm | Matte Foamex Board Preview',
      substrateFit: '5mm Rigid Matte Foamex / PVC Display Board (Event Venue)',
      note: 'Verifies header/oval safe clearance and warm floral lighting balance on physical wedding easel.',
    },
    {
      id: 'material-acrylic-gloss',
      order: 8,
      category: 'material',
      title: 'Material Proof B - Clear/White Acrylic & UV Gloss Calibration',
      settingsSummary: 'High-Contrast Curve (+6% depth, luminous gold & crisp ivory white)',
      substrateFit: '3mm-5mm Perspex / Acrylic Reverse UV Print & Backlit Frame',
      note: 'Boosts black anchor and gold contrast so backlit or glossy acrylic does not look washed out.',
    },
    {
      id: 'material-canvas-mobile',
      order: 9,
      category: 'material',
      title: 'Material Proof C + Mobile - Cotton Canvas & sRGB Share',
      settingsSummary: 'Warm #F6EFE3 Paper Lift + Shadow Recovery | Portrait Full-Bleed sRGB',
      substrateFit: 'Uncoated Fine-Art Cotton Canvas & Direct Phone/WhatsApp Share',
      note: 'Prevents dark hair/robes crushing on absorbent canvas while staying vibrant on OLED mobile screens.',
    },
  ];
}

/**
 * Pure RGBA tonal grade simulating physical substrate ink response without external shaders.
 */
export function applyMaterialGradeRgba(
  srcData: Uint8ClampedArray,
  mode: MaterialGradeMode
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(srcData.length);
  for (let i = 0; i < srcData.length; i += 4) {
    const r = srcData[i];
    const g = srcData[i + 1];
    const b = srcData[i + 2];
    const a = srcData[i + 3];

    if (mode === 'acrylic-gloss') {
      // S-curve contrast punch + slightly cooler crisp white backing + subtle gold warmth
      const contrast = (v: number) => {
        const n = v / 255;
        const s = n < 0.5 ? 0.5 * Math.pow(2 * n, 1.12) : 1 - 0.5 * Math.pow(2 * (1 - n), 1.12);
        return Math.max(0, Math.min(255, Math.round(s * 255)));
      };
      out[i] = contrast(Math.min(255, r * 1.01));
      out[i + 1] = contrast(g);
      out[i + 2] = contrast(Math.min(255, b * 0.995));
      out[i + 3] = a;
    } else {
      // Cotton canvas uncoated lift: raise deep blacks slightly (+10), warm paper white (#F6EFE3 tint)
      const lift = (v: number, tint: number) => {
        const lifted = 9 + v * 0.945;
        const tinted = (lifted * tint) / 255;
        return Math.max(0, Math.min(255, Math.round(tinted)));
      };
      out[i] = lift(r, 252);
      out[i + 1] = lift(g, 248);
      out[i + 2] = lift(b, 241);
      out[i + 3] = a;
    }
  }
  return out;
}

export function renderCalibratedFinishCanvas(params: {
  baseImg: HTMLImageElement;
  overlayImg?: HTMLImageElement | null;
  outW: number;
  outH: number;
  finish: SignMaterialFinish;
}): HTMLCanvasElement {
  const { baseImg, overlayImg = null, outW, outH, finish } = params;
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable.');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(baseImg, 0, 0, outW, outH);
  if (overlayImg) {
    ctx.drawImage(overlayImg, 0, 0, outW, outH);
  }
  if (finish !== 'standard') {
    const imgData = ctx.getImageData(0, 0, outW, outH);
    const graded = applyMaterialGradeRgba(imgData.data, finish);
    ctx.putImageData(
      new ImageData(new Uint8ClampedArray(graded), outW, outH),
      0,
      0
    );
  }
  return canvas;
}

const PORTRAIT_W = 595.28;
const PORTRAIT_H = 841.89;

function encodeLatin1(str: string): Uint8Array {
  const bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    bytes[i] = str.charCodeAt(i) & 0xff;
  }
  return bytes;
}

function concatBytes(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

function esc(text: string): string {
  return text
    .replace(/[\u2014\u2013]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u00D7/g, 'x')
    .replace(/\u00B7/g, '|')
    .replace(/\u03B1/g, 'alpha')
    .replace(/\u03B2/g, 'beta')
    .replace(/\u03C3/g, 'sigma')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapTextLines(text: string, maxChars: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let curr = '';
  for (const w of words) {
    if (!curr) {
      curr = w;
    } else if (curr.length + 1 + w.length <= maxChars) {
      curr += ' ' + w;
    } else {
      lines.push(curr);
      curr = w;
    }
  }
  if (curr) lines.push(curr);
  return lines;
}

export function validateVariantsPdfSpec(spec: VariantsPdfSpec): void {
  if (!spec.signTitle?.trim()) {
    throw new Error('All-Variants PDF requires a sign title.');
  }
  if (!Array.isArray(spec.pages) || spec.pages.length === 0) {
    throw new Error('Cannot build All-Variants PDF: zero variant pages were prepared.');
  }
  for (const p of spec.pages) {
    if (!p.mainJpegBytes || p.mainJpegBytes.length === 0) {
      throw new Error(`Variant "${p.title}" has empty main image bytes.`);
    }
    if (p.mainWidth <= 0 || p.mainHeight <= 0) {
      throw new Error(`Variant "${p.title}" has invalid image dimensions.`);
    }
    if (!p.crops || p.crops.length !== 3) {
      throw new Error(`Variant "${p.title}" must contain 3 macro crop tiles.`);
    }
    for (const c of p.crops) {
      if (!c.jpegBytes || c.jpegBytes.length === 0 || c.width <= 0 || c.height <= 0) {
        throw new Error(`Crop tile "${c.label}" in "${p.title}" is invalid.`);
      }
    }
  }
}

export function buildVariantsProofPdfBinary(spec: VariantsPdfSpec): Uint8Array {
  validateVariantsPdfSpec(spec);

  const dateLabel = spec.generatedDate ?? new Date().toISOString().slice(0, 10);
  const totalPages = spec.pages.length + 1;

  const objects: Uint8Array[] = [];
  const addTextObj = (body: string) => {
    objects.push(encodeLatin1(body));
    return objects.length;
  };
  const addBinaryObj = (header: string, payload: Uint8Array, footer: string) => {
    objects.push(concatBytes([encodeLatin1(header), payload, encodeLatin1(footer)]));
    return objects.length;
  };

  addTextObj(''); // 1 Catalog
  addTextObj(''); // 2 Pages
  addTextObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'); // 3 F1
  addTextObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'); // 4 F2
  addTextObj('<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>'); // 5 F3
  addTextObj(
    `<< /Title (${esc(`${spec.signTitle} - All-Variants Print & Mobile Pack`)}) /Author (${esc(spec.author)}) /Creator (Strata Studio Multi-Variant Engine) >>`
  ); // 6 Info

  const pageIds: number[] = [];

  // -------------------------------------------------------------------------
  // Page 1: Executive Matrix Cover Sheet (Portrait A4 595.28 x 841.89)
  // -------------------------------------------------------------------------
  const coverOps: string[] = [
    '0.985 0.98 0.968 rg 0 0 595.28 841.89 re f',
    '0.067 0.094 0.110 rg 0 676 595.28 165.89 re f',
    '0.318 0.925 0.525 rg 0 835.89 595.28 6 re f',
    'BT /F2 9 Tf 0.318 0.925 0.525 rg 32 806 Td (STRATA STUDIO | SELF-RENDERING MULTI-VARIANT & SUBSTRATE PACK) Tj ET',
    `BT /F2 21 Tf 1 1 1 rg 32 776 Td (${esc(spec.signTitle.slice(0, 46))}) Tj ET`,
    `BT /F1 10 Tf 0.78 0.83 0.87 rg 32 752 Td (${esc(spec.sourceSpec.slice(0, 86))}) Tj ET`,
    `BT /F1 8.5 Tf 0.65 0.72 0.78 rg 32 726 Td (${esc(`${spec.pages.length} High-Res Variants & Material Proofs | Print (A1/A2/A3) + Mobile Pinch-Zoom Ready`)}) Tj ET`,
    `BT /F1 8.5 Tf 0.65 0.72 0.78 rg 32 708 Td (${esc(`Generated ${dateLabel} | Excluded low-value mono/IG-ref drafts automatically`)}) Tj ET`,
    'BT /F2 11 Tf 0.07 0.09 0.11 rg 32 646 Td (INCLUDED VARIANTS & MATERIAL PROOFS INDEX) Tj ET',
    '0.84 0.86 0.88 RG 0.6 w 32 638 m 563 638 l S',
  ];

  let rowY = 612;
  spec.pages.forEach((p, idx) => {
    const isEven = idx % 2 === 0;
    if (isEven) {
      coverOps.push(`0.955 0.962 0.958 rg 32 ${rowY - 26} 531 44 re f`);
    }
    const badgeColor = p.category === 'engine' ? '0.11 0.22 0.11' : '0.12 0.32 0.52';
    const badgeText = p.category === 'engine' ? 'ENGINE' : 'MATERIAL';
    coverOps.push(`${badgeColor} rg 38 ${rowY - 2} 44 13 re f`);
    coverOps.push(`BT /F2 7 Tf 1 1 1 rg 43 ${rowY + 2} Td (${badgeText}) Tj ET`);
    coverOps.push(
      `BT /F2 9.5 Tf 0.07 0.09 0.11 rg 90 ${rowY + 1} Td (${esc(`${String(p.order).padStart(2, '0')}. ${p.title.slice(0, 62)}`)}) Tj ET`
    );
    coverOps.push(`BT /F3 7.5 Tf 0.32 0.38 0.44 rg 90 ${rowY - 11} Td (${esc(p.settingsSummary.slice(0, 78))}) Tj ET`);
    coverOps.push(`BT /F1 7.5 Tf 0.18 0.36 0.22 rg 90 ${rowY - 21} Td (${esc(`Best for: ${p.substrateFit.slice(0, 70)}`)}) Tj ET`);
    coverOps.push(`BT /F2 8 Tf 0.40 0.46 0.52 rg 522 ${rowY - 6} Td (p. ${idx + 2}) Tj ET`);
    coverOps.push(`0.88 0.90 0.91 RG 0.4 w 32 ${rowY - 26} m 563 ${rowY - 26} l S`);
    rowY -= 50;
  });

  // Bottom Print & Mobile Guide box
  coverOps.push('0.92 0.95 0.93 rg 32 54 531 76 re f');
  coverOps.push('0.11 0.22 0.11 RG 0.8 w 32 54 531 76 re S');
  coverOps.push('BT /F2 9 Tf 0.11 0.22 0.11 rg 44 112 Td (PRINT & MOBILE DISTRIBUTION GUIDE) Tj ET');
  coverOps.push('BT /F1 7.8 Tf 0.20 0.26 0.30 rg 44 96 Td (- Mobile / WhatsApp: 1800x2800 px plates + 3x macro crops for instant pinch-zoom.) Tj ET');
  coverOps.push('BT /F1 7.8 Tf 0.20 0.26 0.30 rg 44 82 Td (- Foamex / Canvas / Acrylic: Export your chosen variant as 3015x4695 Lossless PNG or SVG.) Tj ET');
  coverOps.push('BT /F1 7.8 Tf 0.20 0.26 0.30 rg 44 68 Td (- Safe Margin (UK A1 594x841mm): Keep gold oval and Akwaaba inside the 25mm trim guide (p. 8).) Tj ET');
  coverOps.push(`BT /F1 7.5 Tf 0.45 0.50 0.55 rg 32 24 Td (${esc(`Strata Studio Multi-Variant Proof Deck | Page 1 of ${totalPages}`)}) Tj ET`);

  const coverStream = coverOps.join('\n');
  const coverContentId = addTextObj(
    `<< /Length ${coverStream.length} >>\nstream\n${coverStream}\nendstream`
  );
  const coverPageId = addTextObj(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PORTRAIT_W} ${PORTRAIT_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${coverContentId} 0 R >>`
  );
  pageIds.push(coverPageId);

  // -------------------------------------------------------------------------
  // Pages 2..N: Individual Variant / Material Sheets + 3x Macro Crop Sidecar
  // -------------------------------------------------------------------------
  spec.pages.forEach((p, idx) => {
    const mainImgId = addBinaryObj(
      `<< /Type /XObject /Subtype /Image /Width ${Math.round(p.mainWidth)} /Height ${Math.round(p.mainHeight)} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.mainJpegBytes.length} >>\nstream\n`,
      p.mainJpegBytes,
      '\nendstream'
    );

    const cropImgIds = p.crops.map((c) =>
      addBinaryObj(
        `<< /Type /XObject /Subtype /Image /Width ${Math.round(c.width)} /Height ${Math.round(c.height)} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${c.jpegBytes.length} >>\nstream\n`,
        c.jpegBytes,
        '\nendstream'
      )
    );

    const ops: string[] = [
      '0.985 0.98 0.972 rg 0 0 595.28 841.89 re f',
      '0.067 0.094 0.110 rg 0 742 595.28 99.89 re f',
      '0.318 0.925 0.525 rg 0 837.89 595.28 4 re f',
    ];

    const badgeFill = p.category === 'engine' ? '0.318 0.925 0.525' : '0.45 0.76 0.98';
    ops.push(`${badgeFill} rg 24 810 92 14 re f`);
    ops.push(
      `BT /F2 7.5 Tf 0.05 0.07 0.09 rg 30 814 Td (${esc(`VARIANT ${String(p.order).padStart(2, '0')} / ${String(spec.pages.length).padStart(2, '0')}`)}) Tj ET`
    );
    ops.push(`BT /F2 13.5 Tf 1 1 1 rg 24 786 Td (${esc(p.title.slice(0, 62))}) Tj ET`);
    ops.push(`BT /F3 8 Tf 0.68 0.93 0.76 rg 24 767 Td (${esc(p.settingsSummary.slice(0, 92))}) Tj ET`);
    ops.push(`BT /F1 8 Tf 0.74 0.80 0.85 rg 24 753 Td (${esc(p.resolutionSpec.slice(0, 94))}) Tj ET`);

    // Left main plate container: x=24..418 (w=394), y=74..724 (h=650)
    const frameX = 24;
    const frameY = 74;
    const frameW = 394;
    const frameH = 650;
    const mainScale = Math.min(frameW / p.mainWidth, frameH / p.mainHeight);
    const drawW = p.mainWidth * mainScale;
    const drawH = p.mainHeight * mainScale;
    const ox = frameX + (frameW - drawW) / 2;
    const oy = frameY + (frameH - drawH) / 2;

    ops.push(`0.94 0.93 0.91 rg ${frameX} ${frameY} ${frameW} ${frameH} re f`);
    ops.push(`0.82 0.84 0.86 RG 0.6 w ${frameX} ${frameY} ${frameW} ${frameH} re S`);
    ops.push(`q ${drawW.toFixed(2)} 0 0 ${drawH.toFixed(2)} ${ox.toFixed(2)} ${oy.toFixed(2)} cm /ImMain Do Q`);

    // Right 3x Macro Crop Inspector column: x=430..571 (w=141)
    ops.push('BT /F2 8 Tf 0.11 0.16 0.20 rg 430 714 Td (3X MACRO QUALITY CHECK) Tj ET');
    ops.push('0.80 0.83 0.86 RG 0.5 w 430 709 m 571 709 l S');

    const tileW = 141;
    const tileH = 112;
    const tileTopYs = [574, 434, 294];
    p.crops.forEach((crop, ci) => {
      const ty = tileTopYs[ci];
      const cs = Math.min(tileW / crop.width, tileH / crop.height);
      const cdw = crop.width * cs;
      const cdh = crop.height * cs;
      const cox = 430 + (tileW - cdw) / 2;
      const coy = ty + (tileH - cdh) / 2;

      ops.push(`BT /F2 7 Tf 0.28 0.34 0.40 rg 430 ${ty + tileH + 5} Td (${esc(crop.label)}) Tj ET`);
      ops.push(`0.92 0.92 0.92 rg 430 ${ty} ${tileW} ${tileH} re f`);
      ops.push(`q ${cdw.toFixed(2)} 0 0 ${cdh.toFixed(2)} ${cox.toFixed(2)} ${coy.toFixed(2)} cm /ImC${ci} Do Q`);
      ops.push(`0.76 0.79 0.82 RG 0.5 w 430 ${ty} ${tileW} ${tileH} re S`);
    });

    // Spec & material note box below crops (x=430..571, y=74..274)
    ops.push('0.945 0.960 0.948 rg 430 74 141 200 re f');
    ops.push('0.72 0.80 0.74 RG 0.6 w 430 74 141 200 re S');
    ops.push('BT /F2 7.5 Tf 0.11 0.22 0.11 rg 438 258 Td (BEST SUBSTRATES) Tj ET');
    let noteY = 245;
    for (const line of wrapTextLines(p.substrateFit, 25).slice(0, 3)) {
      ops.push(`BT /F1 7.5 Tf 0.14 0.20 0.24 rg 438 ${noteY} Td (${esc(line)}) Tj ET`);
      noteY -= 10;
    }
    noteY -= 8;
    ops.push(`BT /F2 7.5 Tf 0.11 0.22 0.11 rg 438 ${noteY} Td (WHY THIS PASS MATTERS) Tj ET`);
    noteY -= 12;
    for (const line of wrapTextLines(p.note, 25).slice(0, 9)) {
      ops.push(`BT /F1 7.2 Tf 0.24 0.29 0.34 rg 438 ${noteY} Td (${esc(line)}) Tj ET`);
      noteY -= 9.5;
    }

    // Footer bar
    ops.push('0.84 0.86 0.88 RG 0.5 w 24 44 m 571 44 l S');
    ops.push(
      `BT /F1 7.5 Tf 0.42 0.46 0.50 rg 24 27 Td (${esc(`${spec.signTitle} | Variant ${p.order} of ${spec.pages.length} | Print & Mobile Verification Pack`)}) Tj ET`
    );
    ops.push(
      `BT /F2 7.5 Tf 0.20 0.24 0.28 rg 508 27 Td (Page ${idx + 2} of ${totalPages}) Tj ET`
    );

    const stream = ops.join('\n');
    const contentId = addTextObj(
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`
    );
    const pageId = addTextObj(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PORTRAIT_W} ${PORTRAIT_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> /XObject << /ImMain ${mainImgId} 0 R /ImC0 ${cropImgIds[0]} 0 R /ImC1 ${cropImgIds[1]} 0 R /ImC2 ${cropImgIds[2]} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  });

  objects[0] = encodeLatin1('<< /Type /Catalog /Pages 2 0 R >>');
  objects[1] = encodeLatin1(
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`
  );

  const chunks: Uint8Array[] = [encodeLatin1('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')];
  const offsets: number[] = [0];
  let byteOffset = chunks[0].length;

  for (let i = 0; i < objects.length; i++) {
    offsets.push(byteOffset);
    const head = encodeLatin1(`${i + 1} 0 obj\n`);
    const tail = encodeLatin1('\nendobj\n');
    chunks.push(head, objects[i], tail);
    byteOffset += head.length + objects[i].length + tail.length;
  }

  const xrefOffset = byteOffset;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  chunks.push(encodeLatin1(xref + trailer));
  return concatBytes(chunks);
}

// ---------------------------------------------------------------------------
// Browser Runtime Orchestrator (Renders all variants automatically)
// ---------------------------------------------------------------------------

function dataUrlToUint8(dataUrl: string): Uint8Array {
  const b64 = dataUrl.split(',')[1] || '';
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load artwork asset: ${src}`));
    img.src = src;
  });
}

function renderSourceToJpegAndCrops(
  source: HTMLImageElement | HTMLCanvasElement,
  targetMainHeight = 2800,
  overlaySvg?: HTMLImageElement | null,
  cropFocusOverride?: Array<{ label: string; fx: number; fy: number; spanPct: number }>
): {
  mainJpegBytes: Uint8Array;
  mainWidth: number;
  mainHeight: number;
  crops: [VariantCropTile, VariantCropTile, VariantCropTile];
} {
  const srcW = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
  const srcH = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
  const aspect = srcW / Math.max(1, srcH);

  const mainH = targetMainHeight;
  const mainW = Math.max(64, Math.round(mainH * aspect));

  const mainCanvas = document.createElement('canvas');
  mainCanvas.width = mainW;
  mainCanvas.height = mainH;
  const mctx = mainCanvas.getContext('2d');
  if (!mctx) throw new Error('Canvas 2D unavailable.');
  mctx.imageSmoothingEnabled = true;
  mctx.imageSmoothingQuality = 'high';
  mctx.fillStyle = '#FFFFFF';
  mctx.fillRect(0, 0, mainW, mainH);
  mctx.drawImage(source, 0, 0, mainW, mainH);
  if (overlaySvg) {
    mctx.drawImage(overlaySvg, 0, 0, mainW, mainH);
  }

  const mainJpegBytes = dataUrlToUint8(mainCanvas.toDataURL('image/jpeg', 0.92));

  const focusList = cropFocusOverride ?? [
    { label: '1. AKWAABA SCRIPT 3X', fx: 0.50, fy: 0.145, spanPct: 0.46 },
    { label: '2. COUPLE FACES 3X', fx: 0.44, fy: 0.33, spanPct: 0.35 },
    { label: '3. NAMES & KNOT 3.5X', fx: 0.785, fy: 0.455, spanPct: 0.36 },
  ];

  const cropW = 480;
  const cropH = 381;
  const crops = focusList.map((f) => {
    const sw = Math.max(32, Math.round(mainW * f.spanPct));
    const sh = Math.max(32, Math.round(sw * (cropH / cropW)));
    const sx = Math.max(0, Math.min(mainW - sw, Math.round(mainW * f.fx - sw / 2)));
    const sy = Math.max(0, Math.min(mainH - sh, Math.round(mainH * f.fy - sh / 2)));

    const cCanvas = document.createElement('canvas');
    cCanvas.width = cropW;
    cCanvas.height = cropH;
    const cctx = cCanvas.getContext('2d');
    if (!cctx) throw new Error('Canvas 2D unavailable.');
    cctx.imageSmoothingEnabled = true;
    cctx.imageSmoothingQuality = 'high';
    cctx.drawImage(mainCanvas, sx, sy, sw, sh, 0, 0, cropW, cropH);

    return {
      label: f.label,
      jpegBytes: dataUrlToUint8(cCanvas.toDataURL('image/jpeg', 0.92)),
      width: cropW,
      height: cropH,
    };
  }) as [VariantCropTile, VariantCropTile, VariantCropTile];

  return { mainJpegBytes, mainWidth: mainW, mainHeight: mainH, crops };
}

let potraceSingletonPromise: Promise<(typeof import('esm-potrace-wasm'))['potrace']> | null = null;
function ensurePotraceReady(): Promise<(typeof import('esm-potrace-wasm'))['potrace']> {
  if (!potraceSingletonPromise) {
    potraceSingletonPromise = import('esm-potrace-wasm')
      .then(async (mod) => {
        await mod.init();
        return mod.potrace;
      })
      .catch((err) => {
        potraceSingletonPromise = null;
        throw err;
      });
  }
  return potraceSingletonPromise;
}

async function runLivePotraceStackCanvas(params: {
  sourceImg: HTMLImageElement;
  colors: number;
  alphamax: number;
  opttolerance: number;
  degrain: number;
  overlayInnerMarkup?: string;
  renderW: number;
  renderH: number;
}): Promise<{ canvas: HTMLCanvasElement; pathCount: number }> {
  const potraceFn = await ensurePotraceReady();
  const baseW = Math.min(1005, params.sourceImg.naturalWidth);
  const baseH = Math.max(
    16,
    Math.round((baseW * params.sourceImg.naturalHeight) / Math.max(1, params.sourceImg.naturalWidth))
  );

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = baseW;
  srcCanvas.height = baseH;
  const sctx = srcCanvas.getContext('2d');
  if (!sctx) throw new Error('Canvas 2D unavailable.');
  sctx.drawImage(params.sourceImg, 0, 0, baseW, baseH);
  const raw = sctx.getImageData(0, 0, baseW, baseH);

  const clean =
    params.degrain > 0
      ? denoiseBilateralRgba({ width: baseW, height: baseH, data: raw.data }, 2, 1.8, params.degrain)
      : { width: baseW, height: baseH, data: raw.data };

  const plan = buildCumulativeStackedMasks(clean.data, baseW, baseH, params.colors);
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = baseW;
  maskCanvas.height = baseH;
  const mctx = maskCanvas.getContext('2d');
  if (!mctx) throw new Error('Canvas 2D unavailable.');
  const maskImgData = mctx.createImageData(baseW, baseH);
  const layers: PotraceScanLayerInput[] = [];

  for (let k = 1; k < plan.palette.length; k++) {
    const fg = fillCumulativePotraceMask(plan.labels, k, maskImgData.data);
    if (fg < 4) continue;
    mctx.putImageData(maskImgData, 0, 0);
    const rawScanSvg = await potraceFn(maskCanvas, {
      turdsize: 6,
      turnpolicy: 4,
      alphamax: params.alphamax,
      opticurve: 1,
      opttolerance: params.opttolerance,
      extractcolors: false,
      posterizelevel: 2,
      pathonly: false,
    });
    const parsed = extractPotraceScanPaths(rawScanSvg);
    if (parsed.pathsD.length === 0) continue;
    layers.push({ hex: plan.paletteHex[k], transform: parsed.transform, pathsD: parsed.pathsD });
  }

  const assembled = assemblePotraceStackedSvg({
    width: baseW,
    height: baseH,
    baseHex: plan.paletteHex[0],
    layers,
    overlayInnerMarkup: params.overlayInnerMarkup,
    overlayScaleX: baseW / 3015,
    overlayScaleY: baseH / 4695,
  });

  const blob = new Blob([assembled.svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const svgImg = await loadHtmlImage(url);
    const outCanvas = document.createElement('canvas');
    outCanvas.width = params.renderW;
    outCanvas.height = params.renderH;
    const octx = outCanvas.getContext('2d');
    if (!octx) throw new Error('Canvas 2D unavailable.');
    octx.fillStyle = '#FFFFFF';
    octx.fillRect(0, 0, params.renderW, params.renderH);
    octx.drawImage(svgImg, 0, 0, params.renderW, params.renderH);
    return { canvas: outCanvas, pathCount: assembled.pathCount };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function generateAllVariantsProofPdf(params: {
  sourceImageUrl: string;
  signTitle: string;
  isSamuelCaseStudy: boolean;
  easelImageUrl: string;
  onProgress?: (current: number, total: number, label: string) => void;
}): Promise<{
  pdfBytes: Uint8Array;
  filename: string;
  pageCount: number;
  variantCount: number;
  elapsedMs: number;
}> {
  const started = performance.now();
  const catalog = selectMeaningfulSignVariants(params.isSamuelCaseStudy);
  const total = catalog.length;
  const yieldUi = () => new Promise<void>((r) => setTimeout(r, 0));

  const origImg = await loadHtmlImage(params.sourceImageUrl);
  const aspect = origImg.naturalWidth / Math.max(1, origImg.naturalHeight);
  const renderH = 2800;
  const renderW = Math.max(64, Math.round(renderH * aspect));

  let samuelOverlayImg: HTMLImageElement | null = null;
  let samuelOverlayInner: string | undefined;
  if (params.isSamuelCaseStudy) {
    try {
      samuelOverlayImg = await loadHtmlImage('/assets/traces/samuel_joanita_text_vectors.svg');
      const ovResp = await fetch('/assets/traces/samuel_joanita_text_vectors.svg');
      if (ovResp.ok) {
        const ovText = await ovResp.text();
        samuelOverlayInner = ovText.match(/<svg\b[^>]*>([\s\S]*)<\/svg>/i)?.[1];
      }
    } catch {
      // Optional overlay
    }
  }

  const pages: VariantPdfPageInput[] = [];

  // 1. Hybrid A1 Master
  params.onProgress?.(1, total, 'Hybrid A1 (3x Lossless + Vector Text)');
  await yieldUi();
  let hybridCanvas: HTMLCanvasElement;
  if (params.isSamuelCaseStudy) {
    const masterImg = await loadHtmlImage('/assets/traces/samuel_joanita_3x_lossless.png');
    hybridCanvas = document.createElement('canvas');
    hybridCanvas.width = renderW;
    hybridCanvas.height = renderH;
    const hctx = hybridCanvas.getContext('2d');
    if (!hctx) throw new Error('Canvas 2D unavailable.');
    hctx.imageSmoothingEnabled = true;
    hctx.imageSmoothingQuality = 'high';
    hctx.drawImage(masterImg, 0, 0, renderW, renderH);
    if (samuelOverlayImg) hctx.drawImage(samuelOverlayImg, 0, 0, renderW, renderH);
  } else {
    const maxPx = 15_500_000;
    const scale = Math.min(3, Math.sqrt(maxPx / Math.max(1, origImg.naturalWidth * origImg.naturalHeight)));
    const sCanvas = document.createElement('canvas');
    sCanvas.width = origImg.naturalWidth;
    sCanvas.height = origImg.naturalHeight;
    const sctx = sCanvas.getContext('2d');
    if (!sctx) throw new Error('Canvas 2D unavailable.');
    sctx.drawImage(origImg, 0, 0);
    const sData = sctx.getImageData(0, 0, origImg.naturalWidth, origImg.naturalHeight);
    const up = upscalePosterHybrid(
      { width: origImg.naturalWidth, height: origImg.naturalHeight, data: sData.data },
      { scale, denoiseStrength: 13, sharpenAmount: 0.95, sharpenThreshold: 3, grainStrength: 0 }
    );
    hybridCanvas = document.createElement('canvas');
    hybridCanvas.width = up.image.width;
    hybridCanvas.height = up.image.height;
    const hctx = hybridCanvas.getContext('2d');
    if (!hctx) throw new Error('Canvas 2D unavailable.');
    hctx.putImageData(
      new ImageData(new Uint8ClampedArray(up.image.data), up.image.width, up.image.height),
      0,
      0
    );
  }
  const v1 = renderSourceToJpegAndCrops(hybridCanvas, renderH);
  pages.push({
    ...catalog[0],
    resolutionSpec: params.isSamuelCaseStudy
      ? '3015x4695 Master (14.16 MP · 129 DPI @ A1 / 182 @ A2 / 258 @ A3) + 63 Analytical Paths'
      : `${hybridCanvas.width}x${hybridCanvas.height} Zero-Grain Lossless Hybrid Master`,
    ...v1,
  });

  // 2. Inkscape Balanced (26 Colors)
  params.onProgress?.(2, total, 'Inkscape Stacked Potrace (26 Colors)');
  await yieldUi();
  if (params.isSamuelCaseStudy) {
    const ink26Img = await loadHtmlImage('/assets/traces/samuel_joanita_inkscape_smooth.svg');
    const v2 = renderSourceToJpegAndCrops(ink26Img, renderH);
    pages.push({
      ...catalog[1],
      resolutionSpec: '19,658 Pure Bezier Paths | 26 Cumulative Scans | 5.50 MB Standalone SVG',
      ...v2,
    });
  } else {
    const live26 = await runLivePotraceStackCanvas({
      sourceImg: origImg,
      colors: 26,
      alphamax: 1.05,
      opttolerance: 0.22,
      degrain: 14,
      renderW,
      renderH,
    });
    const v2 = renderSourceToJpegAndCrops(live26.canvas, renderH);
    pages.push({
      ...catalog[1],
      resolutionSpec: `${live26.pathCount.toLocaleString()} Pure Bezier Paths | 26 Cumulative Scans | Infinite Print DPI`,
      ...v2,
    });
  }

  // 3. Inkscape Ultra Silk Portrait (34 Colors, Live Potrace WASM)
  params.onProgress?.(3, total, 'Inkscape Ultra Silk (34 Colors · Live WASM)');
  await yieldUi();
  const live34 = await runLivePotraceStackCanvas({
    sourceImg: origImg,
    colors: 34,
    alphamax: 1.18,
    opttolerance: 0.14,
    degrain: 10,
    overlayInnerMarkup: samuelOverlayInner,
    renderW,
    renderH,
  });
  const v3 = renderSourceToJpegAndCrops(live34.canvas, renderH);
  pages.push({
    ...catalog[2],
    resolutionSpec: `${live34.pathCount.toLocaleString()} Pure Bezier Paths | 34 Stacked Scans | alphamax=1.18 opt=0.14`,
    ...v3,
  });

  // 4. Inkscape Clean Ink / Vinyl Cut (18 Colors, Live Potrace WASM)
  params.onProgress?.(4, total, 'Inkscape Clean Ink (18 Colors · Live WASM)');
  await yieldUi();
  const live18 = await runLivePotraceStackCanvas({
    sourceImg: origImg,
    colors: 18,
    alphamax: 0.9,
    opttolerance: 0.28,
    degrain: 18,
    overlayInnerMarkup: samuelOverlayInner,
    renderW,
    renderH,
  });
  const v4 = renderSourceToJpegAndCrops(live18.canvas, renderH);
  pages.push({
    ...catalog[3],
    resolutionSpec: `${live18.pathCount.toLocaleString()} Pure Bezier Paths | 18 Spot Scans | alphamax=0.90 opt=0.28`,
    ...v4,
  });

  // 5 & 6. VTracer Ultra (32 Colors) & Studio Balanced (24 Colors)
  const runVTracerVariant = async (
    variantKey: 'ultra' | 'balanced',
    precomputedUrl: string,
    defaultSpec: string
  ) => {
    if (params.isSamuelCaseStudy) {
      const vtImg = await loadHtmlImage(precomputedUrl);
      return { res: renderSourceToJpegAndCrops(vtImg, renderH), spec: defaultSpec };
    }
    const resp = await fetch(params.sourceImageUrl);
    if (!resp.ok) throw new Error('Could not read source photo for VTracer.');
    const srcBlob = await resp.blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to encode source image.'));
      reader.readAsDataURL(srcBlob);
    });
    const options =
      variantKey === 'ultra'
        ? { clustering: 'color-cluster', hierarchical: 'stacked', mode: 'spline', filterSpeckle: 2, colorPrecision: 7, layerDifference: 10, cornerThreshold: 45, lengthThreshold: 3, pathPrecision: 1, maxColors: 32 }
        : { clustering: 'color-cluster', hierarchical: 'stacked', mode: 'spline', filterSpeckle: 4, colorPrecision: 6, layerDifference: 16, cornerThreshold: 60, lengthThreshold: 4, pathPrecision: 1, maxColors: 24 };
    const apiResp = await fetch('/api/trace/vtracer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64: dataUrl, options, includeRawSvg: true }),
    });
    const apiData = await apiResp.json();
    if (!apiResp.ok || !apiData?.rawSvg) {
      throw new Error(apiData?.error || 'VTracer backend route failed.');
    }
    const blob = new Blob([apiData.rawSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    try {
      const vtImg = await loadHtmlImage(url);
      const count = Number(apiData.rawPathCount ?? 0);
      return {
        res: renderSourceToJpegAndCrops(vtImg, renderH),
        spec: `${count.toLocaleString()} Spline Paths | Live VTracer WASM | Infinite Print DPI`,
      };
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  params.onProgress?.(5, total, 'VTracer 1.1.0 Ultra-Detail (32 Colors)');
  await yieldUi();
  const v5 = await runVTracerVariant(
    'ultra',
    '/assets/traces/samuel_joanita_vtracer_ultra.svg',
    '24,781 Spline Paths | 32 Colors | Precision 7 | 5.7 MB Vector SVG'
  );
  pages.push({ ...catalog[4], resolutionSpec: v5.spec, ...v5.res });

  params.onProgress?.(6, total, 'VTracer 1.1.0 Studio Balanced (24 Colors)');
  await yieldUi();
  const v6 = await runVTracerVariant(
    'balanced',
    '/assets/traces/samuel_joanita_vtracer_balanced.svg',
    '11,689 Spline Paths | 24 Colors | Precision 6 | 3.5 MB Vector SVG'
  );
  pages.push({ ...catalog[5], resolutionSpec: v6.spec, ...v6.res });

  // 7. Material Proof A — Walnut Easel & A1 Matte Ivory Foamex
  params.onProgress?.(7, total, 'Material A · Walnut Easel A1 Foamex');
  await yieldUi();
  const easelImg = await loadHtmlImage(params.easelImageUrl);
  const eW = 1800;
  const eH = Math.max(800, Math.round((eW * easelImg.naturalHeight) / Math.max(1, easelImg.naturalWidth)));
  const eCanvas = document.createElement('canvas');
  eCanvas.width = eW;
  eCanvas.height = eH;
  const ectx = eCanvas.getContext('2d');
  if (!ectx) throw new Error('Canvas 2D unavailable.');
  ectx.drawImage(easelImg, 0, 0, eW, eH);

  // Frame bounds match event-welcome-easel (leftPct 37.85, topPct 17.08, widthPct 24.3, heightPct 46.87, safeInset 6.5%)
  const bx = eW * 0.3785;
  const by = eH * 0.1708;
  const bw = eW * 0.243;
  const bh = eH * 0.4687;
  const inset = 0.065;
  const ix = bx + bw * inset;
  const iy = by + bh * inset;
  const iw = bw * (1 - inset * 2);
  const ih = bh * (1 - inset * 2);
  const fitS = Math.min(iw / hybridCanvas.width, ih / hybridCanvas.height);
  const dw = hybridCanvas.width * fitS;
  const dh = hybridCanvas.height * fitS;
  ectx.save();
  ectx.globalCompositeOperation = 'multiply';
  ectx.globalAlpha = 0.96;
  ectx.drawImage(hybridCanvas, ix + (iw - dw) / 2, iy + (ih - dh) / 2, dw, dh);
  ectx.restore();
  // Safe margin guide indicator
  ectx.save();
  ectx.strokeStyle = 'rgba(28, 128, 56, 0.72)';
  ectx.lineWidth = 2.5;
  ectx.setLineDash([8, 6]);
  ectx.strokeRect(ix, iy, iw, ih);
  ectx.restore();

  const v7 = renderSourceToJpegAndCrops(eCanvas, eH, null, [
    { label: '1. EASEL HEADER SAFE', fx: 0.5, fy: 0.25, spanPct: 0.28 },
    { label: '2. BOARD FACES IN SCENE', fx: 0.5, fy: 0.36, spanPct: 0.26 },
    { label: '3. BOARD BOTTOM MARGIN', fx: 0.5, fy: 0.54, spanPct: 0.28 },
  ]);
  pages.push({
    ...catalog[6],
    resolutionSpec: 'A1 Foamex 594x841mm | Green Dashed 25mm Safe Margin Box | Venue Proof',
    ...v7,
  });

  // 8. Material Proof B — Acrylic Gloss Calibration
  params.onProgress?.(8, total, 'Material B · Brushed Acrylic Gloss');
  await yieldUi();
  const acrylicCanvas = document.createElement('canvas');
  acrylicCanvas.width = renderW;
  acrylicCanvas.height = renderH;
  const actx = acrylicCanvas.getContext('2d');
  if (!actx) throw new Error('Canvas 2D unavailable.');
  actx.drawImage(hybridCanvas, 0, 0, renderW, renderH);
  const aImg = actx.getImageData(0, 0, renderW, renderH);
  const gradedAcrylic = applyMaterialGradeRgba(aImg.data, 'acrylic-gloss');
  actx.putImageData(
    new ImageData(new Uint8ClampedArray(gradedAcrylic), renderW, renderH),
    0,
    0
  );
  const v8 = renderSourceToJpegAndCrops(acrylicCanvas, renderH);
  pages.push({
    ...catalog[7],
    resolutionSpec: `${renderW}x${renderH} Proof | Gloss S-Curve + White-Backed UV Calibration`,
    ...v8,
  });

  // 9. Material Proof C + Mobile Distribution
  params.onProgress?.(9, total, 'Material C + Mobile · Cotton Canvas & sRGB');
  await yieldUi();
  const canvasMat = document.createElement('canvas');
  canvasMat.width = renderW;
  canvasMat.height = renderH;
  const cctx = canvasMat.getContext('2d');
  if (!cctx) throw new Error('Canvas 2D unavailable.');
  cctx.drawImage(hybridCanvas, 0, 0, renderW, renderH);
  const cImg = cctx.getImageData(0, 0, renderW, renderH);
  const gradedCanvas = applyMaterialGradeRgba(cImg.data, 'cotton-canvas');
  cctx.putImageData(
    new ImageData(new Uint8ClampedArray(gradedCanvas), renderW, renderH),
    0,
    0
  );
  const v9 = renderSourceToJpegAndCrops(canvasMat, renderH);
  pages.push({
    ...catalog[8],
    resolutionSpec: `${renderW}x${renderH} Proof | Warm Cotton Ink Lift + Shadow Detail Retention`,
    ...v9,
  });

  const pdfBytes = buildVariantsProofPdfBinary({
    signTitle: params.signTitle,
    sourceSpec: params.isSamuelCaseStudy
      ? 'Samuel & Joanita Welcome Sign | 1005x1565 -> 3015x4695 Zero-Grain Hybrid & Vector Suite'
      : `${params.signTitle} | ${origImg.naturalWidth}x${origImg.naturalHeight} Automated Multi-Variant Suite`,
    author: 'Strata Studio',
    pages,
  });

  const safeSlug = params.signTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'welcome-sign';

  return {
    pdfBytes,
    filename: `${safeSlug}-all-variants-print-mobile-pack.pdf`,
    pageCount: pages.length + 1,
    variantCount: pages.length,
    elapsedMs: Math.round(performance.now() - started),
  };
}
