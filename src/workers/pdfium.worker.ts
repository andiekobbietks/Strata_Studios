import { PdfiumEngineRunner } from '@embedpdf/engines';
import pdfiumWasmUrl from '@embedpdf/pdfium/dist/pdfium.wasm?url';

// Keep the PDFium WebAssembly binary same-origin and versioned by the package lock.
const response = await fetch(pdfiumWasmUrl);
if (!response.ok) {
  throw new Error(`Could not load local PDFium WebAssembly binary: HTTP ${response.status}`);
}
const wasmBinary = await response.arrayBuffer();
const runner = new PdfiumEngineRunner(wasmBinary);
runner.prepare();
