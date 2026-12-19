import { PdfiumEngineRunner } from '@embedpdf/engines';

// Read the build-generated pointer and load the exact pinned WASM binary from
// Strata's own origin. Do not use the library's CDN default URL.
async function initialisePdfium() {
  const manifestResponse = await fetch('/vendor/pdfium/current.json');
  if (!manifestResponse.ok) {
    throw new Error('The self-hosted PDFium WASM asset is missing. Run the predev or prebuild script.');
  }
  const manifest = await manifestResponse.json() as { version: string; url: string };
  const response = await fetch(manifest.url);
  if (!response.ok) {
    throw new Error(`Could not load self-hosted PDFium ${manifest.version}: HTTP ${response.status}`);
  }
  const wasmBinary = await response.arrayBuffer();
  const runner = new PdfiumEngineRunner(wasmBinary);
  runner.prepare();
}

void initialisePdfium();
