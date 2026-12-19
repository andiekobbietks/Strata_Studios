/**
 * Auto-generated multi-page Brand Guidelines PDF Book with Pantone PMS matching,
 * CMYK/RGB/HEX specs, WCAG contrast ratios, clear-space construction rules,
 * typography pairings, and UKIPO filing summary.
 */

import { computeWcagContrast, findClosestPantone } from './pantoneMatcher';
import { hexToPdfRgb, svgPathToPdfOps, type UkipoTm3PdfMeta, type VectorLayerSpec } from './ukipoPdfBuilder';

export interface BrandGuidelinesSpec {
  brandTitle: string;
  tagline: string;
  author: string;
  primaryHex: string;
  accentHex: string;
  palette: Array<{ name: string; hex: string; role: string }>;
  typography: {
    displayFont: string;
    bodyFont: string;
    monoFont?: string;
    notes?: string;
  };
  viewBoxWidth: number;
  viewBoxHeight: number;
  layers: VectorLayerSpec[];
  tm3Meta?: UkipoTm3PdfMeta;
  generatedDate?: string;
}

const A4_W = 595.28;
const A4_H = 841.89;

function encodeLatin1(str: string): Uint8Array {
  const bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    bytes[i] = str.charCodeAt(i) & 0xff;
  }
  return bytes;
}

function fmt(n: number): string {
  const r = Math.round(n * 100) / 100;
  return Object.is(r, -0) ? '0' : String(r);
}

function esc(text: string): string {
  return text
    .replace(/[\u2014\u2013]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u00B7/g, '|')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function drawVectorMark(
  layers: VectorLayerSpec[],
  vbW: number,
  vbH: number,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  monoInk?: string
): string {
  const scale = Math.min(boxW / vbW, boxH / vbH);
  const drawW = vbW * scale;
  const drawH = vbH * scale;
  const ox = boxX + (boxW - drawW) / 2;
  const oy = boxY + (boxH - drawH) / 2;
  const tx = (x: number) => ox + x * scale;
  const ty = (y: number) => oy + drawH - y * scale;
  const out: string[] = [];

  for (const layer of layers) {
    if (layer.plate === 'shadow' || layer.plate === 'backing') continue;
    for (const d of layer.paths) {
      const ops = svgPathToPdfOps(d, tx, ty);
      if (!ops) continue;
      if (layer.fill) {
        const [r, g, b] = hexToPdfRgb(monoInk ?? layer.fill);
        out.push(`${fmt(r)} ${fmt(g)} ${fmt(b)} rg`, ops, layer.fillRule === 'evenodd' ? 'f*' : 'f');
      }
      if (layer.stroke) {
        const [r, g, b] = hexToPdfRgb(monoInk ?? layer.stroke);
        out.push(`${fmt(r)} ${fmt(g)} ${fmt(b)} RG`, `${fmt((layer.strokeWidth ?? 2) * scale)} w 1 J 1 j`, ops, 'S');
      }
    }
  }
  return out.join('\n');
}

function addFooter(out: string[], left: string, pageNum: number, total: number, dark = false) {
  const rule = dark ? '0.28 0.30 0.33' : '0.84 0.86 0.88';
  const text = dark ? '0.72 0.75 0.79' : '0.42 0.45 0.49';
  out.push(`${rule} RG 0.5 w 40 44 m ${fmt(A4_W - 40)} 44 l S`);
  out.push(`BT /F1 7.5 Tf ${text} rg 40 28 Td (${esc(left)}) Tj ET`);
  out.push(`BT /F1 7.5 Tf ${text} rg ${fmt(A4_W - 102)} 28 Td (Page ${pageNum} of ${total}) Tj ET`);
}

export function buildBrandGuidelinesPdf(spec: BrandGuidelinesSpec): Uint8Array {
  if (!spec.brandTitle?.trim()) {
    throw new Error('Brand Guidelines PDF requires a non-empty brand title.');
  }
  const palette = spec.palette.length > 0 ? spec.palette : [{ name: 'Primary', hex: spec.primaryHex || '#11181C', role: 'Primary Ink' }];
  const dateLabel = spec.generatedDate ?? new Date().toISOString().slice(0, 10);
  const totalPages = 4;
  const pageStreams: string[] = [];

  // PAGE 1: Cover
  {
    const out: string[] = [];
    const [pr, pg, pb] = hexToPdfRgb(spec.primaryHex || '#11181C');
    const [ar, ag, ab] = hexToPdfRgb(spec.accentHex || '#19E660');
    out.push(`${fmt(pr)} ${fmt(pg)} ${fmt(pb)} rg 0 0 ${fmt(A4_W)} ${fmt(A4_H)} re f`);
    out.push(`${fmt(ar)} ${fmt(ag)} ${fmt(ab)} rg 0 ${fmt(A4_H - 12)} ${fmt(A4_W)} 12 re f`);
    out.push('BT /F2 9 Tf 0.82 0.85 0.88 rg 46 772 Td (BRAND IDENTITY & PRODUCTION GUIDELINES) Tj ET');
    out.push(`BT /F2 30 Tf 1 1 1 rg 46 728 Td (${esc(spec.brandTitle.slice(0, 32))}) Tj ET`);
    out.push(`BT /F1 12 Tf 0.82 0.85 0.88 rg 46 702 Td (${esc(spec.tagline.slice(0, 72))}) Tj ET`);

    // Centered logo panel
    out.push('0.98 0.98 0.99 rg 46 310 503 330 re f');
    out.push(drawVectorMark(spec.layers, spec.viewBoxWidth, spec.viewBoxHeight, 106, 355, 383, 240));

    out.push(`BT /F1 9 Tf 0.78 0.82 0.86 rg 46 130 Td (${esc(`Prepared by ${spec.author} | Edition Date: ${dateLabel}`)}) Tj ET`);
    out.push('BT /F1 9 Tf 0.78 0.82 0.86 rg 46 112 Td (Includes: Clear-Space, Pantone PMS Coated Matches, CMYK, Typography & UKIPO Summary) Tj ET');
    addFooter(out, `${spec.brandTitle} - Brand Book`, 1, totalPages, true);
    pageStreams.push(out.join('\n'));
  }

  // PAGE 2: Logo Clear-Space & Minimum Scale
  {
    const out: string[] = [];
    out.push('1 1 1 rg 0 0 595.28 841.89 re f');
    out.push('BT /F2 18 Tf 0.07 0.09 0.11 rg 40 784 Td (01 / Logo Clear-Space & Scale) Tj ET');
    out.push('BT /F1 9.5 Tf 0.35 0.39 0.43 rg 40 764 Td (Maintain an unobstructed exclusion zone equal to 1x mark cap-height around all four sides.) Tj ET');
    out.push('0.84 0.86 0.88 RG 0.6 w 40 748 m 555 748 l S');

    // Clear-space box diagram
    out.push('0.96 0.97 0.98 rg 60 410 475 290 re f');
    out.push('0.18 0.50 0.90 RG [4 3] 0 d 0.8 w 110 450 375 210 re S [] 0 d');
    out.push('0.70 0.74 0.78 RG 0.5 w 160 490 275 130 re S');
    out.push(drawVectorMark(spec.layers, spec.viewBoxWidth, spec.viewBoxHeight, 180, 502, 235, 106));
    out.push('BT /F2 8 Tf 0.18 0.50 0.90 rg 270 668 Td (CLEAR SPACE: 1X) Tj ET');

    // Monochrome lockups side by side
    out.push('BT /F2 12 Tf 0.07 0.09 0.11 rg 40 366 Td (Monochrome Reproduction Standards) Tj ET');
    out.push('0.97 0.97 0.98 rg 40 165 246 180 re f');
    out.push(drawVectorMark(spec.layers, spec.viewBoxWidth, spec.viewBoxHeight, 76, 198, 174, 114, '#0B0B0B'));
    out.push('BT /F1 8 Tf 0.30 0.34 0.38 rg 52 178 Td (1-Color Solid Black (#0B0B0B) - Print / Legal) Tj ET');

    out.push('0.07 0.09 0.11 rg 309 165 246 180 re f');
    out.push(drawVectorMark(spec.layers, spec.viewBoxWidth, spec.viewBoxHeight, 345, 198, 174, 114, '#FFFFFF'));
    out.push('BT /F1 8 Tf 0.88 0.90 0.92 rg 321 178 Td (Reversed Knockout White - Dark Surfaces) Tj ET');

    out.push('BT /F1 9 Tf 0.25 0.28 0.31 rg 40 124 Td (Minimum Print Width: 24mm (0.94 in) | Minimum Digital Width: 72px @ 1x) Tj ET');
    out.push('BT /F1 9 Tf 0.25 0.28 0.31 rg 40 106 Td (Do not skew, stretch, apply unapproved drop-shadows, or recolor outside approved PMS tokens.) Tj ET');
    addFooter(out, `${spec.brandTitle} - Clear-Space`, 2, totalPages);
    pageStreams.push(out.join('\n'));
  }

  // PAGE 3: Colour System + Pantone PMS Matching
  {
    const out: string[] = [];
    out.push('1 1 1 rg 0 0 595.28 841.89 re f');
    out.push('BT /F2 18 Tf 0.07 0.09 0.11 rg 40 784 Td (02 / Colour System & Pantone PMS) Tj ET');
    out.push('BT /F1 9.5 Tf 0.35 0.39 0.43 rg 40 764 Td (Nearest Pantone Coated matches calculated offline via CIE Lab Delta-E (CIE76) colour distance.) Tj ET');
    out.push('0.84 0.86 0.88 RG 0.6 w 40 748 m 555 748 l S');

    const visiblePalette = palette.slice(0, 8);
    let y = 690;
    visiblePalette.forEach((swatch) => {
      const match = findClosestPantone(swatch.hex);
      const [r, g, b] = hexToPdfRgb(swatch.hex);
      const wcagWhite = computeWcagContrast(swatch.hex, '#FFFFFF');
      const wcagDark = computeWcagContrast(swatch.hex, '#0B0B0B');
      const bestAa = Math.max(wcagWhite, wcagDark);
      const onLabel = wcagWhite >= wcagDark ? 'vs White' : 'vs Ink';

      out.push(`${fmt(r)} ${fmt(g)} ${fmt(b)} rg 40 ${fmt(y - 26)} 72 52 re f`);
      out.push('0.82 0.84 0.86 RG 0.5 w 40 ' + fmt(y - 26) + ' 72 52 re S');

      out.push(`BT /F2 10.5 Tf 0.07 0.09 0.11 rg 126 ${fmt(y + 12)} Td (${esc(swatch.name)}) Tj ET`);
      out.push(`BT /F1 8 Tf 0.38 0.42 0.46 rg 126 ${fmt(y - 2)} Td (${esc(swatch.role)}) Tj ET`);
      out.push(`BT /F1 8.5 Tf 0.16 0.19 0.22 rg 126 ${fmt(y - 16)} Td (${esc(`HEX ${swatch.hex.toUpperCase()}  |  RGB ${match.rgb.join(', ')}  |  CMYK ${match.cmyk.join('/')}`)}) Tj ET`);

      out.push(`BT /F2 9 Tf 0.07 0.09 0.11 rg 388 ${fmt(y + 10)} Td (${esc(match.swatch.code)}) Tj ET`);
      out.push(`BT /F1 8 Tf 0.35 0.39 0.43 rg 388 ${fmt(y - 4)} Td (${esc(`dE ${match.deltaE} (${match.confidence})`)}) Tj ET`);
      out.push(`BT /F1 8 Tf 0.15 0.48 0.24 rg 388 ${fmt(y - 18)} Td (${esc(`WCAG ${bestAa}:1 ${onLabel}`)}) Tj ET`);

      out.push(`0.90 0.92 0.94 RG 0.4 w 40 ${fmt(y - 36)} m 555 ${fmt(y - 36)} l S`);
      y -= 74;
    });

    addFooter(out, `${spec.brandTitle} - Pantone & CMYK`, 3, totalPages);
    pageStreams.push(out.join('\n'));
  }

  // PAGE 4: Typography & UKIPO Filing Summary
  {
    const out: string[] = [];
    out.push('1 1 1 rg 0 0 595.28 841.89 re f');
    out.push('BT /F2 18 Tf 0.07 0.09 0.11 rg 40 784 Td (03 / Typography & IP Summary) Tj ET');
    out.push('BT /F1 9.5 Tf 0.35 0.39 0.43 rg 40 764 Td (Core type hierarchy and UK Intellectual Property Office (UKIPO TM3) preparation notes.) Tj ET');
    out.push('0.84 0.86 0.88 RG 0.6 w 40 748 m 555 748 l S');

    // Display font card
    out.push('0.97 0.97 0.98 rg 40 590 515 128 re f');
    out.push(`BT /F2 8 Tf 0.38 0.42 0.46 rg 58 696 Td (DISPLAY / HEADLINES) Tj ET`);
    out.push(`BT /F2 26 Tf 0.07 0.09 0.11 rg 58 658 Td (${esc(spec.typography.displayFont)}) Tj ET`);
    out.push('BT /F1 10 Tf 0.30 0.34 0.38 rg 58 628 Td (ABCDEFGHIJKLMNOPQRSTUVWXYZ  abcdefghijklmnopqrstuvwxyz  0123456789) Tj ET');
    out.push('BT /F1 8.5 Tf 0.42 0.46 0.50 rg 58 608 Td (Use for campaign headlines, storefront fascia, and hero wordmarks.) Tj ET');

    // Body font card
    out.push('0.97 0.97 0.98 rg 40 442 515 128 re f');
    out.push(`BT /F2 8 Tf 0.38 0.42 0.46 rg 58 548 Td (BODY & INTERFACE COPY) Tj ET`);
    out.push(`BT /F1 22 Tf 0.07 0.09 0.11 rg 58 512 Td (${esc(spec.typography.bodyFont)}) Tj ET`);
    out.push('BT /F1 9.5 Tf 0.30 0.34 0.38 rg 58 482 Td (Clean, legible body text calibrated for print packaging, web replicas, and technical decks.) Tj ET');
    out.push(`BT /F1 8.5 Tf 0.42 0.46 0.50 rg 58 462 Td (${esc(spec.typography.notes || `Monospace companion: ${spec.typography.monoFont || 'JetBrains Mono'}`)}) Tj ET`);

    // UKIPO TM3 summary card
    const tm3 = spec.tm3Meta;
    out.push('0.95 0.97 0.99 rg 40 175 515 224 re f');
    out.push('0.18 0.50 0.90 RG 0.8 w 40 175 515 224 re S');
    out.push('BT /F2 12 Tf 0.07 0.09 0.11 rg 58 370 Td (UKIPO TM3 Pre-Filing Reference) Tj ET');
    out.push(`BT /F1 9.5 Tf 0.22 0.26 0.30 rg 58 340 Td (${esc(`Applicant: ${tm3?.applicantName || spec.author}`)}) Tj ET`);
    out.push(`BT /F1 9.5 Tf 0.22 0.26 0.30 rg 58 318 Td (${esc(`Mark Title: ${tm3?.markTitle || spec.brandTitle} (${tm3?.markType || 'Figurative Mark'})`)}) Tj ET`);
    out.push(`BT /F1 9.5 Tf 0.22 0.26 0.30 rg 58 296 Td (${esc(`Nice Classes: ${(tm3?.niceClasses && tm3.niceClasses.length > 0 ? tm3.niceClasses : [25, 35, 42]).join(', ')}`)}) Tj ET`);
    out.push(`BT /F1 9.5 Tf 0.22 0.26 0.30 rg 58 274 Td (${esc(`Filing Prep Date: ${tm3?.filingDate || dateLabel}`)}) Tj ET`);
    out.push(`BT /F1 8.5 Tf 0.32 0.36 0.40 rg 58 242 Td (${esc(`Goods & Services: ${(tm3?.goodsSummary || 'Apparel, headwear, digital platforms, creative direction and branding services.').slice(0, 88)}`)}) Tj ET`);
    out.push('BT /F1 8 Tf 0.40 0.44 0.48 rg 58 202 Td (Notice: Pure vector paths exported separately in 100% solid black (#0B0B0B) for trademark submission.) Tj ET');

    addFooter(out, `${spec.brandTitle} - Typography & IP`, 4, totalPages);
    pageStreams.push(out.join('\n'));
  }

  const objects: string[] = [];
  const addObj = (body: string) => {
    objects.push(body);
    return objects.length;
  };
  addObj(''); // 1 Catalog
  addObj(''); // 2 Pages
  addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'); // 3
  addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'); // 4
  addObj(`<< /Title (${esc(`${spec.brandTitle} Brand Guidelines`)}) /Author (${esc(spec.author)}) /Creator (Strata Studio Guidelines Engine) >>`); // 5

  const pageIds: number[] = [];
  for (const s of pageStreams) {
    const cId = addObj(`<< /Length ${s.length} >>\nstream\n${s}\nendstream`);
    const pId = addObj(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${fmt(A4_W)} ${fmt(A4_H)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${cId} 0 R >>`);
    pageIds.push(pId);
  }
  objects[0] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

  const parts: string[] = ['%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'];
  const offsets: number[] = [0];
  let byteOffset = parts[0].length;
  for (let i = 0; i < objects.length; i++) {
    offsets.push(byteOffset);
    const block = `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
    parts.push(block);
    byteOffset += block.length;
  }
  const xrefOffset = byteOffset;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  parts.push(xref, trailer);
  return encodeLatin1(parts.join(''));
}
