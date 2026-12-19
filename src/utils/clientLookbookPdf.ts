/**
 * Multi-mockup Client Lookbook PDF 1.4 generator.
 * Composites the active brand's live SVG onto HD studio mockup images as JPEG XObjects
 * inside a landscape A4 PDF deck, with explicit error reporting when scenes are empty or fail to load.
 */

export interface LookbookSlideInput {
  title: string;
  subtitle: string;
  collectionTag?: string;
  jpegBytes: Uint8Array;
  width: number;
  height: number;
}

export interface LookbookPdfSpec {
  brandTitle: string;
  tagline: string;
  author: string;
  primaryHex?: string;
  accentHex?: string;
  slides: LookbookSlideInput[];
  generatedDate?: string;
}

const LANDSCAPE_W = 841.89;
const LANDSCAPE_H = 595.28;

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
    .replace(/\u00B7/g, '|')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function hexRgb(hex = '#11181C'): string {
  const clean = hex.replace('#', '').padEnd(6, '0').slice(0, 6);
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const f = (n: number) => (Number.isFinite(n) ? (Math.round(n * 100) / 100).toString() : '0');
  return `${f(r)} ${f(g)} ${f(b)}`;
}

export function validateLookbookSpec(spec: LookbookPdfSpec): void {
  if (!spec.brandTitle?.trim()) {
    throw new Error('Lookbook PDF requires a brand title.');
  }
  if (!Array.isArray(spec.slides) || spec.slides.length === 0) {
    throw new Error('Cannot export Lookbook PDF: no mockup slides were prepared.');
  }
  for (const slide of spec.slides) {
    if (!slide.jpegBytes || slide.jpegBytes.length === 0) {
      throw new Error(`Slide "${slide.title}" has empty image data.`);
    }
    if (slide.width <= 0 || slide.height <= 0) {
      throw new Error(`Slide "${slide.title}" has invalid dimensions.`);
    }
  }
}

export function buildLookbookPdfBinary(spec: LookbookPdfSpec): Uint8Array {
  validateLookbookSpec(spec);

  const dateLabel = spec.generatedDate ?? new Date().toISOString().slice(0, 10);
  const totalPages = spec.slides.length + 1;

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
  addTextObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'); // 3
  addTextObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'); // 4
  addTextObj(
    `<< /Title (${esc(`${spec.brandTitle} - Client Lookbook`)}) /Author (${esc(spec.author)}) /Creator (Strata Studio Lookbook Engine) >>`
  ); // 5

  const pageIds: number[] = [];

  // Cover Page
  const coverStream = [
    `${hexRgb(spec.primaryHex || '#11181C')} rg 0 0 841.89 595.28 re f`,
    `${hexRgb(spec.accentHex || '#19E660')} rg 0 585 841.89 10.28 re f`,
    'BT /F2 10 Tf 0.80 0.83 0.87 rg 56 490 Td (CLIENT PRESENTATION LOOKBOOK) Tj ET',
    `BT /F2 38 Tf 1 1 1 rg 56 436 Td (${esc(spec.brandTitle.slice(0, 28))}) Tj ET`,
    `BT /F1 14 Tf 0.80 0.83 0.87 rg 56 404 Td (${esc(spec.tagline.slice(0, 76))}) Tj ET`,
    '0.30 0.34 0.38 RG 0.6 w 56 160 m 786 160 l S',
    `BT /F1 10 Tf 0.78 0.81 0.85 rg 56 132 Td (${esc(`${spec.slides.length} High-Definition Mockup Plates  |  Prepared by ${spec.author}  |  ${dateLabel}`)}) Tj ET`,
    `BT /F1 9 Tf 0.65 0.68 0.72 rg 720 132 Td (Page 1 of ${totalPages}) Tj ET`,
  ].join('\n');

  const coverContentId = addTextObj(
    `<< /Length ${coverStream.length} >>\nstream\n${coverStream}\nendstream`
  );
  const coverPageId = addTextObj(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${LANDSCAPE_W} ${LANDSCAPE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${coverContentId} 0 R >>`
  );
  pageIds.push(coverPageId);

  // Mockup Feature Pages
  spec.slides.forEach((slide, idx) => {
    const imgObjId = addBinaryObj(
      `<< /Type /XObject /Subtype /Image /Width ${Math.round(slide.width)} /Height ${Math.round(slide.height)} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${slide.jpegBytes.length} >>\nstream\n`,
      slide.jpegBytes,
      '\nendstream'
    );

    const frameX = 48;
    const frameY = 64;
    const frameW = 746;
    const frameH = 446;
    const scale = Math.min(frameW / slide.width, frameH / slide.height);
    const drawW = slide.width * scale;
    const drawH = slide.height * scale;
    const ox = frameX + (frameW - drawW) / 2;
    const oy = frameY + (frameH - drawH) / 2;

    const stream = [
      '0.98 0.98 0.98 rg 0 0 841.89 595.28 re f',
      `BT /F2 16 Tf 0.07 0.09 0.11 rg 48 548 Td (${esc(slide.title)}) Tj ET`,
      `BT /F1 9.5 Tf 0.36 0.40 0.44 rg 48 529 Td (${esc(slide.subtitle)}) Tj ET`,
      slide.collectionTag
        ? `BT /F2 8.5 Tf 0.18 0.44 0.72 rg 670 548 Td (${esc(slide.collectionTag.toUpperCase())}) Tj ET`
        : '',
      '0.86 0.88 0.90 RG 0.5 w 48 518 m 794 518 l S',
      `q ${drawW.toFixed(2)} 0 0 ${drawH.toFixed(2)} ${ox.toFixed(2)} ${oy.toFixed(2)} cm /Im0 Do Q`,
      '0.86 0.88 0.90 RG 0.5 w 48 44 m 794 44 l S',
      `BT /F1 8 Tf 0.42 0.45 0.49 rg 48 26 Td (${esc(`${spec.brandTitle} - Lookbook Plate ${idx + 1} of ${spec.slides.length}`)}) Tj ET`,
      `BT /F1 8 Tf 0.42 0.45 0.49 rg 736 26 Td (Page ${idx + 2} of ${totalPages}) Tj ET`,
    ]
      .filter(Boolean)
      .join('\n');

    const contentId = addTextObj(
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`
    );
    const pageId = addTextObj(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${LANDSCAPE_W} ${LANDSCAPE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << /Im0 ${imgObjId} 0 R >> >> /Contents ${contentId} 0 R >>`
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
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  chunks.push(encodeLatin1(xref + trailer));
  return concatBytes(chunks);
}

function dataUrlToUint8(dataUrl: string): Uint8Array {
  const b64 = dataUrl.split(',')[1] || '';
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

/**
 * Browser helper that composites the live SVG onto each mockup image using Canvas 2D
 * and produces a downloadable multi-page client Lookbook PDF.
 */
export async function generateLiveLookbookPdf(params: {
  brandTitle: string;
  tagline: string;
  author: string;
  primaryHex: string;
  accentHex: string;
  compiledSvg: string;
  scenes: Array<{
    label: string;
    shortLabel?: string;
    subtitle: string;
    collectionTag?: string;
    imageSrc: string;
    placement: { centerX: number; centerY: number; widthPct: number; rotateDeg?: number; opacity?: number };
    blendMode: 'normal' | 'multiply';
    crestOpacity: number;
  }>;
  onProgress?: (current: number, total: number, label: string) => void;
}): Promise<{ pdfBytes: Uint8Array; failedScenes: string[] }> {
  if (!params.scenes || params.scenes.length === 0) {
    throw new Error('No mockup scenes selected for Lookbook export.');
  }

  const svgBlob = new Blob([params.compiledSvg], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);
  const slides: LookbookSlideInput[] = [];
  const failedScenes: string[] = [];

  try {
    const svgImg = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Could not rasterize the active brand SVG.'));
      img.src = svgUrl;
    });

    const aspect =
      svgImg.naturalWidth > 0 && svgImg.naturalHeight > 0
        ? svgImg.naturalHeight / svgImg.naturalWidth
        : 0.8;

    const canvasW = 1280;
    const canvasH = 960;

    for (let i = 0; i < params.scenes.length; i++) {
      const scene = params.scenes[i];
      params.onProgress?.(i + 1, params.scenes.length, scene.shortLabel ?? scene.label);
      try {
        const bgImg = await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error(`Failed to load image for ${scene.label}`));
          img.src = scene.imageSrc;
        });

        const canvas = document.createElement('canvas');
        canvas.width = canvasW;
        canvas.height = canvasH;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D context unavailable.');

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvasW, canvasH);
        // Cover fit inside 4:3 frame
        const scale = Math.max(canvasW / bgImg.naturalWidth, canvasH / bgImg.naturalHeight);
        const dw = bgImg.naturalWidth * scale;
        const dh = bgImg.naturalHeight * scale;
        ctx.drawImage(bgImg, (canvasW - dw) / 2, (canvasH - dh) / 2, dw, dh);

        // Composite live SVG crest
        const logoW = (scene.placement.widthPct / 100) * canvasW;
        const logoH = logoW * aspect;
        const cx = (scene.placement.centerX / 100) * canvasW;
        const cy = (scene.placement.centerY / 100) * canvasH;

        ctx.save();
        ctx.globalCompositeOperation = scene.blendMode === 'multiply' ? 'multiply' : 'source-over';
        ctx.globalAlpha = scene.placement.opacity ?? scene.crestOpacity;
        ctx.translate(cx, cy);
        if (scene.placement.rotateDeg) {
          ctx.rotate((scene.placement.rotateDeg * Math.PI) / 180);
        }
        ctx.drawImage(svgImg, -logoW / 2, -logoH / 2, logoW, logoH);
        ctx.restore();

        const jpegUrl = canvas.toDataURL('image/jpeg', 0.88);
        slides.push({
          title: scene.label,
          subtitle: scene.subtitle,
          collectionTag: scene.collectionTag,
          jpegBytes: dataUrlToUint8(jpegUrl),
          width: canvasW,
          height: canvasH,
        });
      } catch {
        failedScenes.push(scene.label);
      }
    }
  } finally {
    URL.revokeObjectURL(svgUrl);
  }

  if (slides.length === 0) {
    throw new Error('All mockup images failed to render into the Lookbook PDF.');
  }

  const pdfBytes = buildLookbookPdfBinary({
    brandTitle: params.brandTitle,
    tagline: params.tagline,
    author: params.author,
    primaryHex: params.primaryHex,
    accentHex: params.accentHex,
    slides,
  });

  return { pdfBytes, failedScenes };
}
