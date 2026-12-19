/**
 * Print-ready PDF 1.4 generator with genuine DeviceCMYK colour operators (k / K),
 * configurable bleed box (MediaBox / BleedBox / TrimBox), corner crop marks,
 * registration targets, and CMYK calibration colour bar.
 */

import { hexToCmykTuple } from './pantoneMatcher';
import { svgPathToPdfOps, type VectorLayerSpec } from './ukipoPdfBuilder';

export interface PrintReadyPdfOptions {
  brandTitle: string;
  author: string;
  viewBoxWidth: number;
  viewBoxHeight: number;
  layers: VectorLayerSpec[];
  bleedMm?: number; // default 3mm (valid range 0..15)
  includeCropMarks?: boolean;
  includeRegistrationMarks?: boolean;
  includeColorBar?: boolean;
  paperWidthMm?: number; // default A4 210mm
  paperHeightMm?: number; // default A4 297mm
  pageBg?: string;
}

const MM_TO_PT = 72 / 25.4;

function encodeLatin1(str: string): Uint8Array {
  const bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    bytes[i] = str.charCodeAt(i) & 0xff;
  }
  return bytes;
}

function fmt(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

function escapePdfText(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function cmykOps(hex: string): [string, string, string, string] {
  const [c, m, y, k] = hexToCmykTuple(hex);
  return [fmt(c / 100), fmt(m / 100), fmt(y / 100), fmt(k / 100)];
}

export function validatePrintReadyOptions(opts: PrintReadyPdfOptions): void {
  const bleedMm = opts.bleedMm ?? 3;
  if (!Number.isFinite(bleedMm) || bleedMm < 0 || bleedMm > 15) {
    throw new Error(`Invalid bleed value (${bleedMm}mm). Must be between 0mm and 15mm.`);
  }
  if (!opts.layers || opts.layers.length === 0) {
    throw new Error('Cannot generate print-ready PDF with zero vector layers.');
  }
  const hasAnyPath = opts.layers.some((l) => l.paths && l.paths.length > 0);
  if (!hasAnyPath) {
    throw new Error('Cannot generate print-ready PDF: layers contain no drawable paths.');
  }
}

export function buildPrintReadyCmykPdf(opts: PrintReadyPdfOptions): Uint8Array {
  validatePrintReadyOptions(opts);

  const bleedMm = opts.bleedMm ?? 3;
  const trimW = (opts.paperWidthMm ?? 210) * MM_TO_PT;
  const trimH = (opts.paperHeightMm ?? 297) * MM_TO_PT;
  const bleedPt = bleedMm * MM_TO_PT;
  const slugPt = 10 * MM_TO_PT; // room for crop marks, reg targets, and CMYK strip

  const mediaW = trimW + (bleedPt + slugPt) * 2;
  const mediaH = trimH + (bleedPt + slugPt) * 2;
  const trimX = bleedPt + slugPt;
  const trimY = bleedPt + slugPt;
  const bleedX = slugPt;
  const bleedY = slugPt;
  const bleedW = trimW + bleedPt * 2;
  const bleedH = trimH + bleedPt * 2;

  const includeCrops = opts.includeCropMarks !== false;
  const includeReg = opts.includeRegistrationMarks !== false;
  const includeBar = opts.includeColorBar !== false;

  const out: string[] = [];

  // 1. Background fill extending all the way into BleedBox (DeviceCMYK)
  const [bgC, bgM, bgY, bgK] = cmykOps(opts.pageBg ?? '#FFFFFF');
  out.push(`${bgC} ${bgM} ${bgY} ${bgK} k`);
  out.push(`${fmt(bleedX)} ${fmt(bleedY)} ${fmt(bleedW)} ${fmt(bleedH)} re f`);

  // 2. Render vector artwork in pure DeviceCMYK centered inside TrimBox
  const artMargin = 48;
  const boxX = trimX + artMargin;
  const boxY = trimY + artMargin + 20;
  const boxW = trimW - artMargin * 2;
  const boxH = trimH - artMargin * 2 - 60;
  const scale = Math.min(boxW / opts.viewBoxWidth, boxH / opts.viewBoxHeight);
  const drawW = opts.viewBoxWidth * scale;
  const drawH = opts.viewBoxHeight * scale;
  const offsetX = boxX + (boxW - drawW) / 2;
  const offsetY = boxY + (boxH - drawH) / 2;

  const tx = (x: number) => offsetX + x * scale;
  const ty = (y: number) => offsetY + drawH - y * scale;

  for (const layer of opts.layers) {
    if (layer.plate === 'shadow') continue;
    for (const d of layer.paths) {
      const ops = svgPathToPdfOps(d, tx, ty);
      if (!ops) continue;
      if (layer.fill) {
        const [c, m, y, k] = cmykOps(layer.fill);
        out.push(`${c} ${m} ${y} ${k} k`);
        out.push(ops);
        out.push(layer.fillRule === 'evenodd' ? 'f*' : 'f');
      }
      if (layer.stroke) {
        const [c, m, y, k] = cmykOps(layer.stroke);
        out.push(`${c} ${m} ${y} ${k} K`);
        out.push(`${fmt((layer.strokeWidth ?? 2) * scale)} w 1 J 1 j`);
        out.push(ops);
        out.push('S');
      }
    }
  }

  // 3. Corner hairline crop marks (Registration ink 100/100/100/100)
  if (includeCrops) {
    const markLen = 14;
    const markGap = Math.max(4, bleedPt * 0.55);
    out.push('1 1 1 1 K 0.35 w');
    // Bottom-left
    out.push(`${fmt(trimX - markGap - markLen)} ${fmt(trimY)} m ${fmt(trimX - markGap)} ${fmt(trimY)} l S`);
    out.push(`${fmt(trimX)} ${fmt(trimY - markGap - markLen)} m ${fmt(trimX)} ${fmt(trimY - markGap)} l S`);
    // Bottom-right
    out.push(`${fmt(trimX + trimW + markGap)} ${fmt(trimY)} m ${fmt(trimX + trimW + markGap + markLen)} ${fmt(trimY)} l S`);
    out.push(`${fmt(trimX + trimW)} ${fmt(trimY - markGap - markLen)} m ${fmt(trimX + trimW)} ${fmt(trimY - markGap)} l S`);
    // Top-left
    out.push(`${fmt(trimX - markGap - markLen)} ${fmt(trimY + trimH)} m ${fmt(trimX - markGap)} ${fmt(trimY + trimH)} l S`);
    out.push(`${fmt(trimX)} ${fmt(trimY + trimH + markGap)} m ${fmt(trimX)} ${fmt(trimY + trimH + markGap + markLen)} l S`);
    // Top-right
    out.push(`${fmt(trimX + trimW + markGap)} ${fmt(trimY + trimH)} m ${fmt(trimX + trimW + markGap + markLen)} ${fmt(trimY + trimH)} l S`);
    out.push(`${fmt(trimX + trimW)} ${fmt(trimY + trimH + markGap)} m ${fmt(trimX + trimW)} ${fmt(trimY + trimH + markGap + markLen)} l S`);
  }

  // 4. Registration targets (4-edge crosshairs)
  if (includeReg) {
    const targets: Array<[number, number]> = [
      [trimX + trimW / 2, bleedY - 12],
      [trimX + trimW / 2, bleedY + bleedH + 12],
      [bleedX - 12, trimY + trimH / 2],
      [bleedX + bleedW + 12, trimY + trimH / 2],
    ];
    out.push('1 1 1 1 K 0.35 w');
    for (const [cx, cy] of targets) {
      const r = 4.5;
      out.push(`${fmt(cx - r * 1.6)} ${fmt(cy)} m ${fmt(cx + r * 1.6)} ${fmt(cy)} l S`);
      out.push(`${fmt(cx)} ${fmt(cy - r * 1.6)} m ${fmt(cx)} ${fmt(cy + r * 1.6)} l S`);
      out.push(`${fmt(cx - r)} ${fmt(cy - r)} ${fmt(r * 2)} ${fmt(r * 2)} re S`);
    }
  }

  // 5. CMYK calibration colour bar inside top slug
  if (includeBar) {
    const swatches: Array<[number, number, number, number]> = [
      [1, 0, 0, 0], // C
      [0, 1, 0, 0], // M
      [0, 0, 1, 0], // Y
      [0, 0, 0, 1], // K
      [0.5, 0, 0, 0],
      [0, 0.5, 0, 0],
      [0, 0, 0.5, 0],
      [0, 0, 0, 0.5],
      [1, 1, 0, 0],
      [1, 0, 1, 0],
      [0, 1, 1, 0],
    ];
    const sw = 12;
    const sh = 9;
    const startX = trimX + 10;
    const barY = bleedY + bleedH + 6;
    swatches.forEach(([c, m, y, k], idx) => {
      out.push(`${fmt(c)} ${fmt(m)} ${fmt(y)} ${fmt(k)} k`);
      out.push(`${fmt(startX + idx * (sw + 2))} ${fmt(barY)} ${fmt(sw)} ${fmt(sh)} re f`);
    });
  }

  // 6. Slug metadata line at bottom
  out.push('0 0 0 0.85 k');
  out.push('BT');
  out.push('/F1 6.5 Tf');
  out.push(`${fmt(trimX)} ${fmt(bleedY - 13)} Td`);
  out.push(
    `(${escapePdfText(`${opts.brandTitle} | PRINT-READY CMYK | Bleed: ${bleedMm}mm | TrimBox: ${opts.paperWidthMm ?? 210}x${opts.paperHeightMm ?? 297}mm | DeviceCMYK`)}) Tj`
  );
  out.push('ET');

  const stream = out.join('\n');
  const objects: string[] = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [5 0 R] /Count 1 >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${fmt(mediaW)} ${fmt(mediaH)}] /BleedBox [${fmt(bleedX)} ${fmt(bleedY)} ${fmt(bleedX + bleedW)} ${fmt(bleedY + bleedH)}] /TrimBox [${fmt(trimX)} ${fmt(trimY)} ${fmt(trimX + trimW)} ${fmt(trimY + trimH)}] /Resources << /Font << /F1 3 0 R >> >> /Contents 4 0 R >>`,
    `<< /Title (${escapePdfText(`${opts.brandTitle} - Print Ready CMYK`)}) /Author (${escapePdfText(opts.author)}) /Creator (Strata Studio Prepress Engine) >>`,
  ];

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
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  parts.push(xref, trailer);
  return encodeLatin1(parts.join(''));
}
