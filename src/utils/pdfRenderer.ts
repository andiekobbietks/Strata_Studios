import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface RenderedPdfPage {
  pageNumber: number;
  width: number;
  height: number;
  thumbnailUrl: string;
}

const docCache = new Map<string, Promise<pdfjsLib.PDFDocumentProxy>>();

export function loadPdfDocument(source: string | Uint8Array): Promise<pdfjsLib.PDFDocumentProxy> {
  if (typeof source === 'string') {
    const cached = docCache.get(source);
    if (cached) return cached;
    const task = pdfjsLib.getDocument({ url: source }).promise;
    docCache.set(source, task);
    return task;
  }
  return pdfjsLib.getDocument({ data: source }).promise;
}

export async function renderPdfPageToDataUrl(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  scale = 1.25
): Promise<{ dataUrl: string; width: number; height: number }> {
  const page = await pdfDoc.getPage(pageNumber);
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context for PDF rendering.');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({
    canvasContext: ctx,
    viewport,
    canvas,
  }).promise;

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: canvas.width,
    height: canvas.height,
  };
}

export async function renderAllPdfThumbnails(
  source: string | Uint8Array,
  scale = 0.42
): Promise<{ pdfDoc: pdfjsLib.PDFDocumentProxy; pages: RenderedPdfPage[] }> {
  const pdfDoc = await loadPdfDocument(source);
  const pages: RenderedPdfPage[] = [];

  for (let i = 1; i <= pdfDoc.numPages; i += 1) {
    const rendered = await renderPdfPageToDataUrl(pdfDoc, i, scale);
    pages.push({
      pageNumber: i,
      width: rendered.width,
      height: rendered.height,
      thumbnailUrl: rendered.dataUrl,
    });
  }

  return { pdfDoc, pages };
}
