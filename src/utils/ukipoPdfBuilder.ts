/**
 * Pure zero-dependency PDF 1.4 vector generator for UKIPO-ready multi-sheet brand packs.
 * Converts cubic Bezier SVG path strings (M, L, C, Z) directly into native PDF vector
 * path operators (m, l, c, h, f*, S) — zero embedded rasters, infinite print scale.
 */

export interface VectorLayerSpec {
  id: string;
  plate: 'ink' | 'green' | 'burgundy' | 'gold' | 'backing' | 'shadow';
  /** SVG path `d` strings containing absolute M, L, C, Z commands in source viewBox coords */
  paths: string[];
  fill: string | null;
  stroke: string | null;
  strokeWidth?: number;
  fillRule?: 'evenodd' | 'nonzero';
}

export interface UkipoSheetConfig {
  pageNumber: number;
  totalPages: number;
  title: string;
  subtitle: string;
  footerLeft: string;
  pageBg: string;
  headerDark: boolean;
  mode:
    | 'full-color'
    | 'badge'
    | 'monochrome'
    | 'spot-plates'
    | 'wireframe'
    | 'ukipo-bw';
  monochromeInk?: string;
  showBacking?: boolean;
  backingColor?: string;
  showShadow?: boolean;
  spotPlateLabels?: Array<{
    plate: 'ink' | 'green' | 'burgundy' | 'gold';
    title: string;
  }>;
}

export interface UkipoTm3PdfMeta {
  applicantName?: string;
  markTitle?: string;
  markType?: string;
  niceClasses?: number[];
  goodsSummary?: string;
  filingDate?: string;
}

export interface UkipoPackSpec {
  brandTitle: string;
  author: string;
  viewBoxWidth: number;
  viewBoxHeight: number;
  layers: VectorLayerSpec[];
  sheets: UkipoSheetConfig[];
  tm3Meta?: UkipoTm3PdfMeta;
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

export function hexToPdfRgb(hex: string): [number, number, number] {
  const cleaned = hex.replace('#', '').trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  return [
    Number.isFinite(r) ? r : 0,
    Number.isFinite(g) ? g : 0,
    Number.isFinite(b) ? b : 0,
  ];
}

function fmt(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

function escapePdfText(text: string): string {
  const safe = text
    .replace(/[\u2014\u2013]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u00B7/g, '|')
    .replace(/[^\x20-\x7E]/g, '');
  return safe.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

/**
 * Transforms an SVG path `d` (absolute M, L, H, V, C, Q, Z) into PDF path operators
 * mapped into the target box (origin bottom-left in PDF points).
 */
export function svgPathToPdfOps(
  d: string,
  tx: (x: number) => number,
  ty: (y: number) => number
): string {
  const tokens = d.match(/[MLHVCQZmlhvcqz]|-?\d*\.?\d+(?:e[-+]?\d+)?/g);
  if (!tokens || tokens.length === 0) return '';

  const ops: string[] = [];
  let i = 0;
  let cmd = '';
  let curX = 0;
  let curY = 0;
  let startX = 0;
  let startY = 0;

  while (i < tokens.length) {
    const t = tokens[i];
    if (/^[MLHVCQZmlhvcqz]$/.test(t)) {
      cmd = t;
      i++;
      if (cmd === 'Z' || cmd === 'z') {
        ops.push('h');
        curX = startX;
        curY = startY;
        continue;
      }
    }

    if (cmd === 'M' || cmd === 'L' || cmd === 'm' || cmd === 'l') {
      const rx = parseFloat(tokens[i++]);
      const ry = parseFloat(tokens[i++]);
      if (Number.isFinite(rx) && Number.isFinite(ry)) {
        const isRel = cmd === 'm' || cmd === 'l';
        const x = isRel ? curX + rx : rx;
        const y = isRel ? curY + ry : ry;
        const isMove = cmd === 'M' || cmd === 'm';
        ops.push(`${fmt(tx(x))} ${fmt(ty(y))} ${isMove ? 'm' : 'l'}`);
        curX = x;
        curY = y;
        if (isMove) {
          startX = x;
          startY = y;
          cmd = cmd === 'M' ? 'L' : 'l';
        }
      }
    } else if (cmd === 'H' || cmd === 'h') {
      const rx = parseFloat(tokens[i++]);
      if (Number.isFinite(rx)) {
        curX = cmd === 'h' ? curX + rx : rx;
        ops.push(`${fmt(tx(curX))} ${fmt(ty(curY))} l`);
      }
    } else if (cmd === 'V' || cmd === 'v') {
      const ry = parseFloat(tokens[i++]);
      if (Number.isFinite(ry)) {
        curY = cmd === 'v' ? curY + ry : ry;
        ops.push(`${fmt(tx(curX))} ${fmt(ty(curY))} l`);
      }
    } else if (cmd === 'C' || cmd === 'c') {
      const isRel = cmd === 'c';
      const x1 = parseFloat(tokens[i++]) + (isRel ? curX : 0);
      const y1 = parseFloat(tokens[i++]) + (isRel ? curY : 0);
      const x2 = parseFloat(tokens[i++]) + (isRel ? curX : 0);
      const y2 = parseFloat(tokens[i++]) + (isRel ? curY : 0);
      const x3 = parseFloat(tokens[i++]) + (isRel ? curX : 0);
      const y3 = parseFloat(tokens[i++]) + (isRel ? curY : 0);
      if ([x1, y1, x2, y2, x3, y3].every(Number.isFinite)) {
        ops.push(
          `${fmt(tx(x1))} ${fmt(ty(y1))} ${fmt(tx(x2))} ${fmt(ty(y2))} ${fmt(tx(x3))} ${fmt(ty(y3))} c`
        );
        curX = x3;
        curY = y3;
      }
    } else if (cmd === 'Q' || cmd === 'q') {
      // Elevate quadratic Bezier to exact cubic Bezier for PDF `c` operator
      const isRel = cmd === 'q';
      const qx = parseFloat(tokens[i++]) + (isRel ? curX : 0);
      const qy = parseFloat(tokens[i++]) + (isRel ? curY : 0);
      const x3 = parseFloat(tokens[i++]) + (isRel ? curX : 0);
      const y3 = parseFloat(tokens[i++]) + (isRel ? curY : 0);
      if ([qx, qy, x3, y3].every(Number.isFinite)) {
        const c1x = curX + (2 / 3) * (qx - curX);
        const c1y = curY + (2 / 3) * (qy - curY);
        const c2x = x3 + (2 / 3) * (qx - x3);
        const c2y = y3 + (2 / 3) * (qy - y3);
        ops.push(
          `${fmt(tx(c1x))} ${fmt(ty(c1y))} ${fmt(tx(c2x))} ${fmt(ty(c2y))} ${fmt(tx(x3))} ${fmt(ty(y3))} c`
        );
        curX = x3;
        curY = y3;
      }
    } else {
      i++;
    }
  }

  return ops.join('\n');
}

function renderLayersIntoBox(
  layers: VectorLayerSpec[],
  viewBoxW: number,
  viewBoxH: number,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  options: {
    wireframe?: boolean;
    monochromeInk?: string | null;
    plateFilter?: 'ink' | 'green' | 'burgundy' | 'gold' | null;
    showBacking?: boolean;
    backingColor?: string;
    showShadow?: boolean;
  }
): string {
  const scale = Math.min(boxW / viewBoxW, boxH / viewBoxH);
  const drawW = viewBoxW * scale;
  const drawH = viewBoxH * scale;
  const offsetX = boxX + (boxW - drawW) / 2;
  const offsetY = boxY + (boxH - drawH) / 2;

  const tx = (x: number) => offsetX + x * scale;
  const ty = (y: number) => offsetY + drawH - y * scale;

  const chunks: string[] = [];

  for (const layer of layers) {
    if (layer.plate === 'backing' && !options.showBacking) continue;
    if (layer.plate === 'shadow' && !options.showShadow) continue;
    if (options.plateFilter && layer.plate !== options.plateFilter) continue;

    for (const d of layer.paths) {
      const pathOps = svgPathToPdfOps(d, tx, ty);
      if (!pathOps) continue;

      if (options.wireframe) {
        chunks.push('0.07 0.09 0.11 RG');
        chunks.push('0.45 w');
        chunks.push('1 J 1 j');
        chunks.push(pathOps);
        chunks.push('S');
        continue;
      }

      if (options.monochromeInk) {
        const [r, g, b] = hexToPdfRgb(options.monochromeInk);
        if (layer.fill) {
          chunks.push(`${fmt(r)} ${fmt(g)} ${fmt(b)} rg`);
          chunks.push(pathOps);
          chunks.push(layer.fillRule === 'evenodd' ? 'f*' : 'f');
        }
        if (layer.stroke) {
          chunks.push(`${fmt(r)} ${fmt(g)} ${fmt(b)} RG`);
          chunks.push(`${fmt((layer.strokeWidth ?? 2) * scale)} w`);
          chunks.push('1 J 1 j');
          chunks.push(pathOps);
          chunks.push('S');
        }
        continue;
      }

      const resolvedFill =
        layer.plate === 'backing' && options.backingColor
          ? options.backingColor
          : layer.fill;

      if (resolvedFill) {
        const [r, g, b] = hexToPdfRgb(resolvedFill);
        chunks.push(`${fmt(r)} ${fmt(g)} ${fmt(b)} rg`);
        chunks.push(pathOps);
        chunks.push(layer.fillRule === 'evenodd' ? 'f*' : 'f');
      }

      if (layer.stroke) {
        const [r, g, b] = hexToPdfRgb(layer.stroke);
        chunks.push(`${fmt(r)} ${fmt(g)} ${fmt(b)} RG`);
        chunks.push(`${fmt((layer.strokeWidth ?? 2) * scale)} w`);
        chunks.push('1 J 1 j');
        chunks.push(pathOps);
        chunks.push('S');
      }
    }
  }

  return chunks.join('\n');
}

function buildPageStream(spec: UkipoPackSpec, sheet: UkipoSheetConfig): string {
  const out: string[] = [];

  // 1. Page background fill
  const [bgR, bgG, bgB] = hexToPdfRgb(sheet.pageBg);
  out.push(`${fmt(bgR)} ${fmt(bgG)} ${fmt(bgB)} rg`);
  out.push(`0 0 ${fmt(A4_W)} ${fmt(A4_H)} re f`);

  // 2. Header typography + hairline rule
  const titleColor = sheet.headerDark ? '0.98 0.97 0.95' : '0.07 0.09 0.11';
  const subColor = sheet.headerDark ? '0.78 0.76 0.73' : '0.38 0.42 0.46';
  const ruleColor = sheet.headerDark ? '0.32 0.30 0.28' : '0.84 0.86 0.88';

  out.push('BT');
  out.push(`/F2 11 Tf`);
  out.push(`${titleColor} rg`);
  out.push(`36 802 Td`);
  out.push(`(${escapePdfText(sheet.title)}) Tj`);
  out.push('ET');

  out.push('BT');
  out.push(`/F1 8.5 Tf`);
  out.push(`${subColor} rg`);
  out.push(`36 787 Td`);
  out.push(`(${escapePdfText(sheet.subtitle)}) Tj`);
  out.push('ET');

  out.push(`${ruleColor} RG 0.6 w 36 776 m ${fmt(A4_W - 36)} 776 l S`);

  // 3. Sheet body artwork
  if (sheet.mode === 'spot-plates' && sheet.spotPlateLabels) {
    const cards = [
      { x: 36, y: 422, w: 254, h: 318 },
      { x: 305, y: 422, w: 254, h: 318 },
      { x: 36, y: 74, w: 254, h: 318 },
      { x: 305, y: 74, w: 254, h: 318 },
    ];

    sheet.spotPlateLabels.slice(0, 4).forEach((plateItem, idx) => {
      const box = cards[idx];
      out.push('BT');
      out.push(`/F2 8 Tf`);
      out.push(`0.10 0.12 0.14 rg`);
      out.push(`${fmt(box.x)} ${fmt(box.y + box.h + 7)} Td`);
      out.push(`(${escapePdfText(plateItem.title)}) Tj`);
      out.push('ET');

      out.push('0.82 0.84 0.86 RG 0.6 w');
      out.push(`${fmt(box.x)} ${fmt(box.y)} ${fmt(box.w)} ${fmt(box.h)} re S`);

      out.push(
        renderLayersIntoBox(
          spec.layers,
          spec.viewBoxWidth,
          spec.viewBoxHeight,
          box.x + 14,
          box.y + 18,
          box.w - 28,
          box.h - 36,
          {
            monochromeInk: '#000000',
            plateFilter: plateItem.plate,
            showBacking: false,
            showShadow: false,
          }
        )
      );
    });
  } else {
    const artworkBox = { x: 46, y: 120, w: A4_W - 92, h: 610 };
    out.push(
      renderLayersIntoBox(
        spec.layers,
        spec.viewBoxWidth,
        spec.viewBoxHeight,
        artworkBox.x,
        artworkBox.y,
        artworkBox.w,
        artworkBox.h,
        {
          wireframe: sheet.mode === 'wireframe',
          monochromeInk:
            sheet.mode === 'ukipo-bw'
              ? '#0B0B0B'
              : sheet.mode === 'monochrome'
                ? sheet.monochromeInk ?? '#0B0B0B'
                : null,
          showBacking: sheet.showBacking ?? false,
          backingColor: sheet.backingColor,
          showShadow: sheet.showShadow ?? false,
        }
      )
    );

    if (sheet.mode === 'ukipo-bw') {
      const tm3 = spec.tm3Meta;
      const line1 = tm3?.applicantName
        ? `UKIPO TM3 Applicant: ${tm3.applicantName} | Mark: ${tm3.markTitle || spec.brandTitle} (${tm3.markType || 'Figurative'})`
        : 'UKIPO TM3 Filing Spec: Solid 100% Black (#0B0B0B) Even-Odd Vector Paths (Zero Embedded Rasters)';
      const classesText =
        tm3?.niceClasses && tm3.niceClasses.length > 0
          ? `Nice Classes: ${tm3.niceClasses.join(', ')}${tm3.filingDate ? ` | Prepared: ${tm3.filingDate}` : ''}${tm3.goodsSummary ? ` | ${tm3.goodsSummary.slice(0, 68)}` : ''}`
          : 'Suggested Nice Classes: 25 (Apparel), 35 (Creative Direction & Retail), 41 (Exhibitions & Workshops), 42 (Design)';

      out.push('BT');
      out.push(`/F1 7.5 Tf`);
      out.push(`0.38 0.42 0.46 rg`);
      out.push(`36 72 Td`);
      out.push(`(${escapePdfText(line1.slice(0, 118))}) Tj`);
      out.push(`0 -11 Td`);
      out.push(`(${escapePdfText(classesText.slice(0, 122))}) Tj`);
      out.push('ET');
    }
  }

  // 4. Footer hairline + sheet counter
  out.push(`${ruleColor} RG 0.6 w 36 44 m ${fmt(A4_W - 36)} 44 l S`);

  out.push('BT');
  out.push(`/F1 7.5 Tf`);
  out.push(`${subColor} rg`);
  out.push(`36 28 Td`);
  out.push(`(${escapePdfText(sheet.footerLeft)}) Tj`);
  out.push('ET');

  out.push('BT');
  out.push(`/F1 7.5 Tf`);
  out.push(`${subColor} rg`);
  out.push(`${fmt(A4_W - 118)} 28 Td`);
  out.push(
    `(${escapePdfText(`Production Sheet ${sheet.pageNumber} / ${sheet.totalPages}`)}) Tj`
  );
  out.push('ET');

  return out.join('\n');
}

/**
 * Generates a valid, standards-compliant PDF 1.4 binary Uint8Array with
 * pure vector cubic Bezier geometry and built-in Helvetica Type1 fonts.
 * Works natively in both browser and Node.js runtimes.
 */
export function buildUkipoVectorPdf(spec: UkipoPackSpec): Uint8Array {
  const objects: string[] = [];
  const addObj = (body: string): number => {
    objects.push(body);
    return objects.length;
  };

  addObj(''); // 1: Catalog
  addObj(''); // 2: Pages
  addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'); // 3
  addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'); // 4
  addObj(
    `<< /Title (${escapePdfText(spec.brandTitle)}) /Author (${escapePdfText(spec.author)}) /Creator (Strata Studio Vector Pack Builder) >>`
  ); // 5

  const pageIds: number[] = [];

  for (const sheet of spec.sheets) {
    const stream = buildPageStream(spec, sheet);
    const streamLen = stream.length;
    const contentId = addObj(
      `<< /Length ${streamLen} >>\nstream\n${stream}\nendstream`
    );
    const pageId = addObj(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${fmt(A4_W)} ${fmt(A4_H)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  }

  objects[0] = `<< /Type /Catalog /Pages 2 0 R >>`;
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
