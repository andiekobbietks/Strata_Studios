import { DEFAULT_PDFIUM_WASM_URL, PdfiumEngineRunner } from '@embedpdf/engines';

// The package's documented URL resolves to the WASM asset shipped with the pinned
// dependency. Vite bundles it into Strata's own build; no third-party CDN is used.
async function initialisePdfium() {
  const response = await fetch(DEFAULT_PDFIUM_WASM_URL);
  if (!response.ok) {
    throw new Error(`Could not load bundled PDFium WebAssembly binary: HTTP ${response.status}`);
  }
  const wasmBinary = await response.arrayBuffer();
  const runner = new PdfiumEngineRunner(wasmBinary);
  runner.prepare();
}

void initialisePdfium();
