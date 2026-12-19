/**
 * Pure zero-dependency PDF 1.4 Generator for Hand-Drawn Artwork IP Protection:
 *  1. UKIPO Registered Design (DF2A) & Copyright Creation Provenance Audit PDF
 *     (embeds real JPEG proof plates + SHA-256 chain-of-custody + 10-channel Campaign Matrix)
 *  2. Commercial Seamless Wallpaper Repeat Tile Technical Spec Sheet PDF
 *     (repeat math, UK 53cm x 10m roll schedule, Pantone PMS/CMYK swatches, BS EN 15102 compliance)
 *
 * Works cleanly in both Browser and Node.js test environments.
 */

import type { ForensicMetadataReport } from './forensicExifEngine';
import type {
  ArtworkVectorPlate,
  RollCalculationResult,
  WallpaperRepeatMode,
} from './wallpaperInteriorEngine';
import { hexToPdfRgb } from './ukipoPdfBuilder';

const A4_W = 595.28;
const A4_H = 841.89;

export interface EmbeddedJpegImage {
  bytes: Uint8Array;
  width: number;
  height: number;
}

export interface ArtworkIpAuditPdfInput {
  artworkTitle: string;
  creatorName: string;
  forensics: ForensicMetadataReport;
  restoredSha256?: string | null;
  plates: ArtworkVectorPlate[];
  originalJpeg?: EmbeddedJpegImage | null;
  restoredJpeg?: EmbeddedJpegImage | null;
}

export interface WallpaperTechSpecPdfInput {
  artworkTitle: string;
  creatorName: string;
  roomName: string;
  repeatMode: WallpaperRepeatMode;
  patternRepeatCm: number;
  rollWidthCm: number;
  rollLengthM: number;
  wallWidthM: number;
  wallHeightM: number;
  rollCalc: RollCalculationResult;
  plates: ArtworkVectorPlate[];
  forensicsSha256: string;
  tilePreviewJpeg?: EmbeddedJpegImage | null;
}

function fmt(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

function esc(text: string): string {
  const safe = text
    .replace(/[\u2014\u2013]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u00B7/g, '|')
    .replace(/\u00D7/g, 'x')
    .replace(/[^\x20-\x7E]/g, '');
  return safe.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function wrapLines(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (!cur) {
      cur = w;
    } else if (cur.length + 1 + w.length <= maxChars) {
      cur += ` ${w}`;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines.length > 0 ? lines : [''];
}

function encodeAscii(str: string): Uint8Array {
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    out[i] = str.charCodeAt(i) & 0xff;
  }
  return out;
}

function concatBytes(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, c) => sum + c.byteLength, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.byteLength;
  }
  return out;
}

interface PdfPageDef {
  stream: string;
  images?: Array<{ alias: string; jpeg: EmbeddedJpegImage }>;
}

/**
 * Low-level binary PDF 1.4 assembler supporting both Type1 Helvetica vector typography
 * AND raw DCTDecode JPEG XObject images cleanly without external dependencies.
 */
function assembleMultiPagePdf(
  title: string,
  author: string,
  pages: PdfPageDef[]
): Uint8Array {
  const objChunks: Uint8Array[] = [];
  const addAsciiObj = (body: string): number => {
    objChunks.push(encodeAscii(body));
    return objChunks.length;
  };
  const addBinaryObj = (header: string, payload: Uint8Array, footer: string): number => {
    objChunks.push(concatBytes([encodeAscii(header), payload, encodeAscii(footer)]));
    return objChunks.length;
  };

  addAsciiObj(''); // 1: Catalog
  addAsciiObj(''); // 2: Pages
  addAsciiObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'); // 3
  addAsciiObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'); // 4
  addAsciiObj('<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>'); // 5
  addAsciiObj(
    `<< /Title (${esc(title)}) /Author (${esc(author)}) /Creator (Strata Studio IP & Wallpaper Audit Engine) >>`
  ); // 6

  const pageIds: number[] = [];

  for (const page of pages) {
    const xObjectEntries: string[] = [];
    for (const img of page.images ?? []) {
      const imgId = addBinaryObj(
        `<< /Type /XObject /Subtype /Image /Width ${Math.max(1, Math.round(img.jpeg.width))} /Height ${Math.max(1, Math.round(img.jpeg.height))} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.jpeg.bytes.byteLength} >>\nstream\n`,
        img.jpeg.bytes,
        `\nendstream`
      );
      xObjectEntries.push(`/${img.alias} ${imgId} 0 R`);
    }

    const streamBytes = encodeAscii(page.stream);
    const contentId = addBinaryObj(
      `<< /Length ${streamBytes.byteLength} >>\nstream\n`,
      streamBytes,
      `\nendstream`
    );

    const xObjDict =
      xObjectEntries.length > 0 ? `/XObject << ${xObjectEntries.join(' ')} >>` : '';

    const pageId = addAsciiObj(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${fmt(A4_W)} ${fmt(A4_H)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> ${xObjDict} >> /Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  }

  objChunks[0] = encodeAscii(`<< /Type /Catalog /Pages 2 0 R >>`);
  objChunks[1] = encodeAscii(
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`
  );

  const outputParts: Uint8Array[] = [encodeAscii('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')];
  const offsets: number[] = [0];
  let byteOffset = outputParts[0].byteLength;

  for (let i = 0; i < objChunks.length; i++) {
    offsets.push(byteOffset);
    const prefix = encodeAscii(`${i + 1} 0 obj\n`);
    const suffix = encodeAscii(`\nendobj\n`);
    outputParts.push(prefix, objChunks[i], suffix);
    byteOffset += prefix.byteLength + objChunks[i].byteLength + suffix.byteLength;
  }

  const xrefOffset = byteOffset;
  let xref = `xref\n0 ${objChunks.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objChunks.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  const trailer = `trailer\n<< /Size ${objChunks.length + 1} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  outputParts.push(encodeAscii(xref + trailer));

  return concatBytes(outputParts);
}

function drawHeaderAndFooter(
  out: string[],
  title: string,
  subtitle: string,
  footerLeft: string,
  pageNum: number,
  totalPages: number
) {
  // White architectural page ground
  out.push('1 1 1 rg');
  out.push(`0 0 ${fmt(A4_W)} ${fmt(A4_H)} re f`);

  // Top charcoal architectural bar (flat, zero gradients)
  out.push('0.09 0.11 0.12 rg');
  out.push(`0 ${fmt(A4_H - 68)} ${fmt(A4_W)} 68 re f`);

  out.push('BT /F2 12 Tf 1 1 1 rg 36 804 Td');
  out.push(`(${esc(title)}) Tj ET`);
  out.push('BT /F1 8.5 Tf 0.78 0.80 0.82 rg 36 788 Td');
  out.push(`(${esc(subtitle)}) Tj ET`);

  // Footer rule & page counter
  out.push('0.84 0.86 0.88 RG 0.6 w 36 44 m 559.28 44 l S');
  out.push('BT /F1 7.5 Tf 0.38 0.42 0.46 rg 36 28 Td');
  out.push(`(${esc(footerLeft)}) Tj ET`);
  out.push('BT /F3 7.5 Tf 0.38 0.42 0.46 rg 468 28 Td');
  out.push(`(${esc(`Sheet ${pageNum} / ${totalPages}`)}) Tj ET`);
}

function drawSectionHeading(out: string[], y: number, label: string): number {
  out.push('0.96 0.96 0.95 rg');
  out.push(`36 ${fmt(y - 4)} 523.28 18 re f`);
  out.push('0.11 0.31 0.85 rg');
  out.push(`36 ${fmt(y - 4)} 3 18 re f`);
  out.push(`BT /F2 9 Tf 0.09 0.11 0.12 rg 46 ${fmt(y + 1)} Td (${esc(label)}) Tj ET`);
  return y - 22;
}

/**
 * Generates a 3-sheet A4 UKIPO Registered Design (DF2A) + Copyright Provenance Audit PDF.
 */
export function buildArtworkIpAuditPdfBytes(input: ArtworkIpAuditPdfInput): Uint8Array {
  const pages: PdfPageDef[] = [];
  const totalPages = 3;

  // ── PAGE 1: Provenance Certificate, Forensic EXIF & UKIPO DF2A Filing Spec ──
  const p1: string[] = [];
  drawHeaderAndFooter(
    p1,
    'UKIPO REGISTERED DESIGN (DF2A) & COPYRIGHT PROVENANCE AUDIT',
    `${input.artworkTitle} | Creator: ${input.creatorName} | Strata Studio Legal & Print Archive`,
    'UK Copyright, Designs and Patents Act 1988 s.4 | UKIPO Form DF2A Design Right Dossier',
    1,
    totalPages
  );

  let y = 748;
  y = drawSectionHeading(p1, y, '1. CRYPTOGRAPHIC PROVENANCE & CHAIN OF CUSTODY');

  const metaRows: Array<[string, string]> = [
    ['Artwork Title', input.artworkTitle],
    ['Author / Rights Holder', input.creatorName],
    ['Audit Timestamp (UTC)', input.forensics.analyzedAtIso],
    ['Original Source File', `${input.forensics.image.fileName} (${Math.round(input.forensics.image.fileSizeBytes / 1024)} KB)`],
    ['Original SHA-256 Digest', input.forensics.sha256],
    ['Restored Master SHA-256', input.restoredSha256 || 'Linked to active restored master in workspace'],
    ['Device / Origin Forensics', input.forensics.camera.originBadge],
    ['Source Capture Geometry', `${input.forensics.image.widthPx} x ${input.forensics.image.heightPx} px (${input.forensics.image.megapixels} MP, ${input.forensics.image.aspectRatioLabel})`],
    ['Color Space & Depth', `${input.forensics.image.colorSpace} | ${input.forensics.image.bitDepth}-bit x ${input.forensics.image.channels} ch`],
    ['GPS Privacy Audit', input.forensics.gps.hasGps ? 'GPS PRESENT - Strip before distribution' : 'Clean - No GPS coordinates embedded'],
  ];

  for (const [k, v] of metaRows) {
    p1.push('0.90 0.91 0.92 RG 0.4 w 36 ' + fmt(y - 5) + ' m 559.28 ' + fmt(y - 5) + ' l S');
    p1.push(`BT /F2 8 Tf 0.25 0.29 0.33 rg 40 ${fmt(y)} Td (${esc(k)}) Tj ET`);
    p1.push(`BT /F3 7.5 Tf 0.09 0.11 0.12 rg 188 ${fmt(y)} Td (${esc(v.slice(0, 74))}) Tj ET`);
    y -= 17;
  }

  y -= 10;
  y = drawSectionHeading(p1, y, '2. UKIPO FORM DF2A REGISTERED DESIGN & COPYRIGHT CHECKLIST');

  const legalBullets = [
    'Copyright Subsistence (UK CDPA 1988, s.1 & s.4): Automatic protection attaches upon fixation of this original hand-drawn artistic work. Retain this SHA-256 audit alongside the unaltered original phone photo.',
    'UKIPO Registered Design (Form DF2A): Protects the visual appearance, surface pattern, colour arrangement, and graphic repeat for up to 25 years (renewed every 5 years). Recommended filing within 12 months of first public disclosure (UK grace period).',
    'Recommended Locarno Classifications: Class 05-06 (Wallpapers & Sheet Material), Class 19-07 / 32-00 (Graphic Symbols, Surface Patterns & Ornamentation), Class 06-13 (Blankets, Curtains & Household Textiles).',
    'Restoration Provenance Statement: Digital cleanup removes camera perspective tilt and playback icon artifacts strictly without altering the authorial composition, figures, or original chromatic intent.',
    'Commercial Licensing Readiness: Separate vector colour plates enable audited royalty tracking across UK nursery wallpapers, kids hospitality contracts, adult framed fine-art editions, and fashion/textile licensing.',
  ];

  for (const item of legalBullets) {
    const lines = wrapLines(item, 94);
    for (let i = 0; i < lines.length; i++) {
      const prefix = i === 0 ? '- ' : '  ';
      p1.push(`BT /F1 8.2 Tf 0.14 0.17 0.20 rg 42 ${fmt(y)} Td (${esc(prefix + lines[i])}) Tj ET`);
      y -= 12.5;
    }
    y -= 4;
  }

  y -= 6;
  y = drawSectionHeading(p1, y, '3. EXTRACTED VECTOR SPOT COLOURWAY SCHEDULE (CMYK & PANTONE PMS COATED)');
  const plateList = input.plates.slice(0, 8);
  plateList.forEach((plate, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const bx = col === 0 ? 36 : 302;
    const by = y - row * 28;
    const [r, g, b] = hexToPdfRgb(plate.hex);
    p1.push(`${fmt(r)} ${fmt(g)} ${fmt(b)} rg ${fmt(bx)} ${fmt(by - 12)} 16 16 re f`);
    p1.push(`0.75 0.77 0.80 RG 0.4 w ${fmt(bx)} ${fmt(by - 12)} 16 16 re S`);
    p1.push(`BT /F2 7.5 Tf 0.09 0.11 0.12 rg ${fmt(bx + 22)} ${fmt(by - 2)} Td (${esc(plate.label.slice(0, 34))}) Tj ET`);
    const specLine = `${plate.hex} | ${plate.printSpec.pantone.code} | ${plate.printSpec.cmyk.formatted}`;
    p1.push(`BT /F3 6.8 Tf 0.36 0.40 0.44 rg ${fmt(bx + 22)} ${fmt(by - 11)} Td (${esc(specLine.slice(0, 44))}) Tj ET`);
  });

  pages.push({ stream: p1.join('\n') });

  // ── PAGE 2: Visual Chain-of-Custody Proof Plates (Before & After) ──
  const p2: string[] = [];
  const p2Images: Array<{ alias: string; jpeg: EmbeddedJpegImage }> = [];
  drawHeaderAndFooter(
    p2,
    'VISUAL CHAIN-OF-CUSTODY PROOF PLATES (BEFORE -> RESTORED MASTER)',
    `${input.artworkTitle} | Side-by-Side Unaltered Raw Capture vs. Archival Restored Representation`,
    'UKIPO DF2A Visual Representation Sheet | Preserves Verifiable Authorship Lineage',
    2,
    totalPages
  );

  let y2 = 744;
  y2 = drawSectionHeading(p2, y2, 'BEFORE vs. AFTER RESTORATION EVIDENCE FOR IP EXAMINERS & LICENSING BUYERS');

  const drawProofBox = (
    alias: string,
    jpeg: EmbeddedJpegImage | null | undefined,
    boxX: number,
    boxY: number,
    boxW: number,
    boxH: number,
    caption: string,
    subcaption: string
  ) => {
    p2.push('0.97 0.97 0.96 rg');
    p2.push(`${fmt(boxX)} ${fmt(boxY)} ${fmt(boxW)} ${fmt(boxH)} re f`);
    p2.push('0.78 0.80 0.82 RG 0.7 w');
    p2.push(`${fmt(boxX)} ${fmt(boxY)} ${fmt(boxW)} ${fmt(boxH)} re S`);

    if (jpeg) {
      p2Images.push({ alias, jpeg });
      const innerW = boxW - 16;
      const innerH = boxH - 16;
      const scale = Math.min(innerW / jpeg.width, innerH / jpeg.height);
      const drawW = jpeg.width * scale;
      const drawH = jpeg.height * scale;
      const dx = boxX + (boxW - drawW) / 2;
      const dy = boxY + (boxH - drawH) / 2;
      p2.push(`q ${fmt(drawW)} 0 0 ${fmt(drawH)} ${fmt(dx)} ${fmt(dy)} cm /${alias} Do Q`);
    } else {
      p2.push(`BT /F1 8.5 Tf 0.45 0.48 0.52 rg ${fmt(boxX + 18)} ${fmt(boxY + boxH / 2)} Td (Preview proof embedded from browser session) Tj ET`);
    }

    p2.push(`BT /F2 8.5 Tf 0.09 0.11 0.12 rg ${fmt(boxX)} ${fmt(boxY - 16)} Td (${esc(caption)}) Tj ET`);
    p2.push(`BT /F1 7.5 Tf 0.38 0.42 0.46 rg ${fmt(boxX)} ${fmt(boxY - 28)} Td (${esc(subcaption)}) Tj ET`);
  };

  drawProofBox(
    'ImOrig',
    input.originalJpeg,
    36,
    290,
    252,
    410,
    'EXHIBIT A: Unaltered Original Phone Capture',
    `Raw ${input.forensics.image.widthPx}x${input.forensics.image.heightPx}px | SHA-256 ${input.forensics.sha256.slice(0, 16)}...`
  );

  drawProofBox(
    'ImRest',
    input.restoredJpeg,
    307,
    290,
    252,
    410,
    'EXHIBIT B: Restored Authentic Master',
    'De-skewed, play-icon removed, true marker pigment fidelity'
  );

  const noteY = 216;
  drawSectionHeading(p2, noteY, 'FORENSIC ORIGIN & ACQUISITION NOTES');
  const noteLines = wrapLines(
    `${input.forensics.camera.originReasoning} ${input.forensics.image.compressionNote}`,
    96
  );
  let ny = noteY - 24;
  for (const line of noteLines) {
    p2.push(`BT /F1 8.2 Tf 0.16 0.19 0.22 rg 40 ${fmt(ny)} Td (${esc(line)}) Tj ET`);
    ny -= 13;
  }

  pages.push({ stream: p2.join('\n'), images: p2Images });

  // ── PAGE 3: Global 10-Channel Commercial Campaign Readiness Audit ──
  const p3: string[] = [];
  drawHeaderAndFooter(
    p3,
    'GLOBAL COMMERCIAL & MARKETING CAMPAIGN READINESS MATRIX',
    `Raw Raster Readiness: ${input.forensics.overallRawScorePct}% -> Upgraded Vector Readiness: ${input.forensics.overallUpgradedScorePct}%`,
    'Fashion Print (Vogue) | Super Bowl 4K/8K | UK OOH | Commercial Wallpaper | Fine-Art Giclee',
    3,
    totalPages
  );

  let y3 = 744;
  y3 = drawSectionHeading(p3, y3, 'PRODUCTION AUDIT ACROSS 10 COMMERCIAL CHANNELS');

  // Table header
  p3.push('0.11 0.13 0.15 rg 36 ' + fmt(y3 - 4) + ' 523.28 16 re f');
  p3.push(`BT /F2 7.5 Tf 1 1 1 rg 42 ${fmt(y3)} Td (CHANNEL) Tj ET`);
  p3.push(`BT /F2 7.5 Tf 1 1 1 rg 218 ${fmt(y3)} Td (TARGET SPEC) Tj ET`);
  p3.push(`BT /F2 7.5 Tf 1 1 1 rg 408 ${fmt(y3)} Td (RAW) Tj ET`);
  p3.push(`BT /F2 7.5 Tf 1 1 1 rg 474 ${fmt(y3)} Td (UPGRADED) Tj ET`);
  y3 -= 22;

  for (const c of input.forensics.campaigns) {
    p3.push('0.88 0.90 0.92 RG 0.4 w 36 ' + fmt(y3 - 18) + ' m 559.28 ' + fmt(y3 - 18) + ' l S');
    p3.push(`BT /F2 7.5 Tf 0.09 0.11 0.12 rg 40 ${fmt(y3)} Td (${esc(c.channel.slice(0, 34))}) Tj ET`);
    p3.push(`BT /F1 6.8 Tf 0.38 0.42 0.46 rg 40 ${fmt(y3 - 10)} Td (${esc(c.industryExample.slice(0, 40))}) Tj ET`);
    p3.push(`BT /F1 6.8 Tf 0.20 0.23 0.26 rg 218 ${fmt(y3)} Td (${esc(c.requiredMinPx.slice(0, 32))}) Tj ET`);
    p3.push(`BT /F1 6.5 Tf 0.40 0.44 0.48 rg 218 ${fmt(y3 - 10)} Td (${esc(c.requiredColorSpace.slice(0, 34))}) Tj ET`);

    const rawColor =
      c.rawStatus === 'optimal'
        ? '0.07 0.45 0.25'
        : c.rawStatus === 'upscale'
          ? '0.68 0.40 0.02'
          : '0.65 0.12 0.14';
    const upgColor =
      c.upgradedStatus === 'optimal' || c.upgradedStatus === 'vector-solved'
        ? '0.07 0.45 0.25'
        : '0.68 0.40 0.02';

    p3.push(`BT /F3 7 Tf ${rawColor} rg 408 ${fmt(y3 - 3)} Td (${esc(c.rawStatus.toUpperCase())}) Tj ET`);
    p3.push(`BT /F3 7 Tf ${upgColor} rg 474 ${fmt(y3 - 3)} Td (${esc(c.upgradedStatus.toUpperCase())}) Tj ET`);
    y3 -= 34;
  }

  pages.push({ stream: p3.join('\n') });

  return assembleMultiPagePdf(
    `${input.artworkTitle} - UKIPO DF2A & Copyright Provenance Audit`,
    input.creatorName,
    pages
  );
}

/**
 * Generates a 2-sheet A4 Commercial Seamless Wallpaper Repeat Tile Technical Spec Sheet PDF.
 */
export function buildWallpaperTechSpecPdfBytes(
  input: WallpaperTechSpecPdfInput
): Uint8Array {
  const pages: PdfPageDef[] = [];
  const totalPages = 2;

  // ── PAGE 1: Repeat Geometry, Roll Calculator & Colorway Swatches ──
  const p1: string[] = [];
  const p1Images: Array<{ alias: string; jpeg: EmbeddedJpegImage }> = [];

  drawHeaderAndFooter(
    p1,
    'SEAMLESS WALLPAPER REPEAT TILE — TECHNICAL SPECIFICATION SHEET',
    `${input.artworkTitle} | Target Space: ${input.roomName} | UK/EU BS EN 15102 Production Spec`,
    `Strata Studio Surface Pattern Spec | Asset SHA-256: ${input.forensicsSha256.slice(0, 20)}...`,
    1,
    totalPages
  );

  let y = 746;
  y = drawSectionHeading(p1, y, '1. PATTERN REPEAT GEOMETRY & UK ROLL CALCULATOR');

  // Left spec table + Right seamless tile preview box
  const leftSpecs: Array<[string, string]> = [
    ['Pattern Title', input.artworkTitle],
    ['Designer / Licensor', input.creatorName],
    ['Staged Environment', input.roomName],
    ['Repeat Match Type', input.repeatMode.toUpperCase()],
    ['Pattern Repeat Height', `${input.patternRepeatCm} cm (${Math.round(input.patternRepeatCm * 10)} mm)`],
    ['Roll Width x Length', `${input.rollWidthCm} cm x ${input.rollLengthM} m`],
    ['Target Wall Size', `${input.wallWidthM} m (W) x ${input.wallHeightM} m (H) = ${input.rollCalc.wallAreaSqM} m2`],
    ['Drops Required', `${input.rollCalc.dropsRequired} drops (${input.rollCalc.dropsPerRoll} drops/roll)`],
    ['Recommended Order', `${input.rollCalc.rollsRecommended} rolls (${input.rollCalc.totalLinearMeters} linear m)`],
    ['Match Trim Allowance', `+${input.rollCalc.matchWasteCmPerDrop} cm/drop + 10% wastage buffer`],
  ];

  let sy = y;
  for (const [k, v] of leftSpecs) {
    p1.push(`BT /F2 7.8 Tf 0.25 0.29 0.33 rg 40 ${fmt(sy)} Td (${esc(k)}) Tj ET`);
    p1.push(`BT /F3 7.5 Tf 0.09 0.11 0.12 rg 158 ${fmt(sy)} Td (${esc(v.slice(0, 34))}) Tj ET`);
    p1.push('0.90 0.91 0.92 RG 0.35 w 36 ' + fmt(sy - 5) + ' m 355 ' + fmt(sy - 5) + ' l S');
    sy -= 18;
  }

  // Right preview card
  const boxX = 372;
  const boxY = y - 178;
  const boxW = 187;
  const boxH = 187;
  p1.push('0.97 0.97 0.96 rg ' + `${boxX} ${boxY} ${boxW} ${boxH} re f`);
  p1.push('0.76 0.78 0.80 RG 0.7 w ' + `${boxX} ${boxY} ${boxW} ${boxH} re S`);
  if (input.tilePreviewJpeg) {
    p1Images.push({ alias: 'ImTile', jpeg: input.tilePreviewJpeg });
    const scale = Math.min((boxW - 12) / input.tilePreviewJpeg.width, (boxH - 12) / input.tilePreviewJpeg.height);
    const dw = input.tilePreviewJpeg.width * scale;
    const dh = input.tilePreviewJpeg.height * scale;
    p1.push(
      `q ${fmt(dw)} 0 0 ${fmt(dh)} ${fmt(boxX + (boxW - dw) / 2)} ${fmt(boxY + (boxH - dh) / 2)} cm /ImTile Do Q`
    );
  }
  p1.push(`BT /F2 7.5 Tf 0.09 0.11 0.12 rg ${boxX} ${boxY - 13} Td (SEAMLESS 2x2 REPEAT TILE PROOF) Tj ET`);

  y = boxY - 38;
  y = drawSectionHeading(p1, y, '2. COLORWAY SEPARATIONS (PANTONE PMS COATED + CMYK)');

  input.plates.slice(0, 8).forEach((plate, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const bx = col === 0 ? 36 : 302;
    const by = y - row * 34;
    const [r, g, b] = hexToPdfRgb(plate.hex);
    p1.push(`${fmt(r)} ${fmt(g)} ${fmt(b)} rg ${fmt(bx)} ${fmt(by - 16)} 20 20 re f`);
    p1.push(`0.75 0.77 0.80 RG 0.4 w ${fmt(bx)} ${fmt(by - 16)} 20 20 re S`);
    p1.push(`BT /F2 8 Tf 0.09 0.11 0.12 rg ${fmt(bx + 26)} ${fmt(by - 3)} Td (${esc(plate.label.slice(0, 32))}) Tj ET`);
    p1.push(
      `BT /F3 7 Tf 0.36 0.40 0.44 rg ${fmt(bx + 26)} ${fmt(by - 14)} Td (${esc(
        `${plate.printSpec.pantone.code} | ${plate.printSpec.cmyk.formatted} | ${plate.hex}`
      )}) Tj ET`
    );
  });

  pages.push({ stream: p1.join('\n'), images: p1Images });

  // ── PAGE 2: UK/EU Commercial Compliance (BS EN 15102) & Installation ──
  const p2: string[] = [];
  drawHeaderAndFooter(
    p2,
    'UK / EU COMMERCIAL COMPLIANCE & INSTALLATION SPEC (BS EN 15102)',
    'Certified Guidance for Nursery Schools, Kids Bedrooms, Playgroups, Family Cafes & Adult Interiors',
    'BS EN 15102 | Euroclass B-s1,d0 | VOC A+ Water-Based Inks | EN 235 Washability',
    2,
    totalPages
  );

  let y2 = 746;
  y2 = drawSectionHeading(p2, y2, '1. MANDATORY UK / EU SAFETY & ENVIRONMENTAL STANDARDS');

  const standards: Array<[string, string]> = [
    ['Product Standard', 'BS EN 15102:2007+A1:2011 (Decorative Wallcoverings — Roll and Panel Form)'],
    ['Fire Classification', 'EN 13501-1 Euroclass B-s1,d0 (Required for UK nurseries, schools, cafes & public corridors)'],
    ['Indoor Air / Child Safety', 'French VOC Class A+ / Greenguard Gold water-based latex inks — zero PVC/phthalates'],
    ['Washability (EN 235)', 'Extra-Washable (Nursery/Bedroom) or Scrubbable Type II Vinyl (Kids Restaurant/Playgroup)'],
    ['Lightfastness (ISO 105)', 'Good to Very Good (>6 on Blue Wool Scale) for sunlit classrooms & skylight studios'],
    ['Substrate Weight', '180 gsm Matte Non-Woven (Residential) / 300 gsm Commercial Fabric-Backed Vinyl (Contract)'],
    ['Hanging Method', 'Paste-the-Wall (Dry Strippable) using solvent-free ready-mixed non-woven adhesive'],
    ['Print Resolution Floor', '150-300 DPI at 1:1 physical roll scale (Zero pixelation via Strata Layered Vector SVG)'],
  ];

  for (const [k, v] of standards) {
    p2.push('0.90 0.91 0.92 RG 0.4 w 36 ' + fmt(y2 - 6) + ' m 559.28 ' + fmt(y2 - 6) + ' l S');
    p2.push(`BT /F2 8 Tf 0.25 0.29 0.33 rg 40 ${fmt(y2)} Td (${esc(k)}) Tj ET`);
    p2.push(`BT /F1 8 Tf 0.09 0.11 0.12 rg 182 ${fmt(y2)} Td (${esc(v.slice(0, 72))}) Tj ET`);
    y2 -= 20;
  }

  y2 -= 12;
  y2 = drawSectionHeading(p2, y2, '2. MILL & PRINTER HANDOFF NOTES');
  const handoff = [
    '1. Always run a 53 cm x 50 cm strike-off colour proof on the exact non-woven or commercial vinyl substrate before bulk roll printing.',
    '2. Verify Pantone PMS Coated delta-E <= 2.5 against the swatch table on Sheet 1 under D50/D65 studio daylight.',
    '3. Keep batch numbers identical per room wall; for Half-Drop or Brick repeats, instruct decorators to alternate strips from two rolls to minimize offcut waste.',
    `4. Active room calculator summary: ${input.rollCalc.complianceNote}`,
  ];
  for (const h of handoff) {
    const lines = wrapLines(h, 94);
    for (const ln of lines) {
      p2.push(`BT /F1 8.2 Tf 0.15 0.18 0.21 rg 40 ${fmt(y2)} Td (${esc(ln)}) Tj ET`);
      y2 -= 13;
    }
    y2 -= 5;
  }

  pages.push({ stream: p2.join('\n') });

  return assembleMultiPagePdf(
    `${input.artworkTitle} - Seamless Wallpaper Technical Spec`,
    input.creatorName,
    pages
  );
}

/**
 * Browser helper: converts any loaded image URL (JPEG/PNG/SVG data URL) into raw JPEG bytes
 * with known pixel dimensions so it can be embedded directly into the audit PDFs.
 */
export async function imageUrlToEmbeddedJpeg(
  imageUrl: string,
  maxEdge = 900
): Promise<EmbeddedJpegImage | null> {
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load failed'));
      el.src = imageUrl;
    });
    const ratio = Math.min(1, maxEdge / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(32, Math.round((img.naturalWidth || 600) * ratio));
    const height = Math.max(32, Math.round((img.naturalHeight || 800) * ratio));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    const base64 = dataUrl.split(',')[1] || '';
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { bytes, width, height };
  } catch {
    return null;
  }
}

export function triggerPdfBytesDownload(bytes: Uint8Array, filename: string): void {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
