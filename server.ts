import 'dotenv/config';
import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { convertBuffer as vtracerConvertBuffer, convertPixels as vtracerConvertPixels } from '@visioncortex/vtracer';
import {
  assembleLayeredSvgFromPaths,
  convertPdfBboxToSvg,
  drawOpsToSvgPathData,
  type ExtractedPdfPath,
} from './src/utils/pdfVectorExtractor.ts';
import {
  buildVTracerOptions,
  normalizeVTracerSvgToStrataLayers,
} from './src/utils/vtracerLayerAdapter.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ATTACHED_PDF_FILE = path.resolve(
  __dirname,
  'public/assets/aistudio/Nostalgia_D_Italia_Design_Righs_and_Trademarkings_740bf233.pdf'
);
const NOSTALGIA_CREST_COLORS = new Set([
  '#FAF6EE',
  '#DFD2BF',
  '#C7B9A5',
  '#1C381D',
  '#7D1416',
  '#0D1306',
]);
const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const ALLOWED_ASPECT_RATIOS = new Set([
  '1:1',
  '2:3',
  '3:2',
  '3:4',
  '4:3',
  '4:5',
  '5:4',
  '9:16',
  '16:9',
  '21:9',
]);

interface ExtractedPdfResponse {
  svg: string;
  pathCount: number;
  layerCount: number;
  viewBox: string;
  sourceName: string;
  pageNumber: number;
}

let cachedNostalgiaVectors: ExtractedPdfResponse | null = null;

function toHexByte(v: number): string {
  const scaled = v <= 1 ? Math.round(v * 255) : Math.round(v);
  return Math.max(0, Math.min(255, scaled)).toString(16).padStart(2, '0');
}

function resolveFillColorHex(args: unknown[]): string | null {
  if (!args || args.length === 0) return null;
  if (typeof args[0] === 'string' && args[0].startsWith('#')) {
    return args[0].toUpperCase();
  }
  if (
    typeof args[0] === 'number' &&
    typeof args[1] === 'number' &&
    typeof args[2] === 'number'
  ) {
    return `#${toHexByte(args[0])}${toHexByte(args[1])}${toHexByte(args[2])}`.toUpperCase();
  }
  return null;
}

async function extractVectorsFromPdfBuffer(
  pdfBytes: Uint8Array,
  pageNumber: number,
  options: { useNostalgiaClassifier: boolean; sourceName: string }
): Promise<ExtractedPdfResponse> {
  const loadingTask = pdfjsLib.getDocument({
    data: pdfBytes,
    useSystemFonts: true,
  });
  const pdfDoc = await loadingTask.promise;
  try {
    const safePageNum = Math.max(1, Math.min(pdfDoc.numPages, Math.floor(pageNumber)));
    const page = await pdfDoc.getPage(safePageNum);
    const viewport = page.getViewport({ scale: 1 });
    const pageWidth = viewport.width;
    const pageHeight = viewport.height;

    const opList = await page.getOperatorList();
    const OPS = pdfjsLib.OPS;
    let currentFill = '#000000';
    const extractedPaths: ExtractedPdfPath[] = [];

    for (let i = 0; i < opList.fnArray.length; i++) {
      const fn = opList.fnArray[i];
      const args = opList.argsArray[i];

      if (fn === OPS.setFillRGBColor) {
        const hex = resolveFillColorHex(args);
        if (hex) currentFill = hex;
      } else if (fn === OPS.setFillGray && Array.isArray(args) && typeof args[0] === 'number') {
        const g = toHexByte(args[0]);
        currentFill = `#${g}${g}${g}`.toUpperCase();
      } else if (fn === OPS.constructPath && Array.isArray(args)) {
        const paintOp = args[0];
        if (paintOp !== OPS.eoFill && paintOp !== OPS.fill) {
          continue;
        }
        const drawBufContainer = args[1];
        const drawBuf = Array.isArray(drawBufContainer) ? drawBufContainer[0] : drawBufContainer;
        const pdfBbox = args[2];
        if (!drawBuf || !pdfBbox) continue;

        const bbox = convertPdfBboxToSvg(pdfBbox, pageHeight);
        const pathW = bbox.maxX - bbox.minX;
        const pathH = bbox.maxY - bbox.minY;

        // Skip full-page backdrop rectangles (e.g., Page 2 dark forest sheet background)
        if (pathW > pageWidth * 0.92 && pathH > pageHeight * 0.92) {
          continue;
        }

        if (options.useNostalgiaClassifier) {
          if (!NOSTALGIA_CREST_COLORS.has(currentFill)) continue;
          // Exclude top title header / bottom footer bars outside the crest area
          if (bbox.maxY < pageHeight * 0.14 || bbox.minY > pageHeight * 0.88) continue;
        }

        const d = drawOpsToSvgPathData(drawBuf, pageHeight);
        if (!d) continue;

        extractedPaths.push({
          d,
          fill: currentFill,
          fillRule: paintOp === OPS.eoFill ? 'evenodd' : 'nonzero',
          bbox,
        });
      }
    }

    const assembled = assembleLayeredSvgFromPaths(extractedPaths, {
      ariaLabel: options.sourceName,
      padding: 20,
      useNostalgiaClassifier: options.useNostalgiaClassifier,
    });

    return {
      ...assembled,
      sourceName: options.sourceName,
      pageNumber: safePageNum,
    };
  } finally {
    await pdfDoc.cleanup();
  }
}

function createImageBetaClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      timeout: 300_000,
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

function classifyGeminiError(err: unknown): { status: number; message: string; code: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const upper = raw.toUpperCase();

  if (
    upper.includes('PERMISSION_DENIED') ||
    upper.includes('API_KEY_INVALID') ||
    upper.includes('403') ||
    upper.includes('401')
  ) {
    return {
      status: 403,
      code: 'API_KEY_REQUIRED',
      message:
        'Nano Banana 3 requires a valid, billing-enabled Gemini API key. Check or attach your API key in Settings > Secrets.',
    };
  }

  if (upper.includes('RESOURCE_EXHAUSTED') || upper.includes('429') || upper.includes('QUOTA')) {
    return {
      status: 429,
      code: 'QUOTA_EXHAUSTED',
      message:
        'Nano Banana 3 quota was reached or requires a paid-tier key. Select a billing-enabled API key in Settings > Secrets.',
    };
  }

  if (upper.includes('NOT_FOUND') || upper.includes('404')) {
    return {
      status: 404,
      code: 'MODEL_UNAVAILABLE',
      message:
        'The Nano Banana 3 layered endpoint is unavailable for this API key. Ensure your project has access to gemini-nano-banana-3 on v1beta.',
    };
  }

  return {
    status: 502,
    code: 'UPSTREAM_ERROR',
    message: raw || 'Layer generation request failed on the server.',
  };
}

function stripDataUrlPrefix(input: string): string {
  const idx = input.indexOf(',');
  return idx >= 0 && input.slice(0, idx).includes(';base64') ? input.slice(idx + 1) : input;
}

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    const hasKey = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    );
    res.json({ ok: true, apiKeyConfigured: hasKey });
  });

  // 0a. Exact PDF Cubic Bezier Vector Extraction for the attached Nostalgia D'Italia PDF (Page 2)
  app.get('/api/pdf/extract-vectors', async (_req, res) => {
    try {
      if (!cachedNostalgiaVectors) {
        const buffer = await fs.readFile(ATTACHED_PDF_FILE);
        cachedNostalgiaVectors = await extractVectorsFromPdfBuffer(
          new Uint8Array(buffer),
          2,
          {
            useNostalgiaClassifier: true,
            sourceName: "Nostalgia D'Italia PDF (Exact Bezier Vectors)",
          }
        );
      }
      res.json(cachedNostalgiaVectors);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to extract vector paths from PDF.';
      res.status(500).json({ code: 'PDF_EXTRACT_ERROR', error: msg });
    }
  });

  // 0b. Exact PDF Vector Extraction for any uploaded vector PDF
  app.post('/api/pdf/extract-vectors', async (req, res) => {
    try {
      const { pdfBase64, pageNumber, fileName } = req.body ?? {};
      if (typeof pdfBase64 !== 'string' || !pdfBase64.trim()) {
        res.status(400).json({
          code: 'INVALID_INPUT',
          error: 'A base64-encoded PDF payload is required.',
        });
        return;
      }

      const rawBase64 = stripDataUrlPrefix(pdfBase64.trim());
      const buffer = Buffer.from(rawBase64, 'base64');
      const requestedPage = typeof pageNumber === 'number' && Number.isFinite(pageNumber) ? pageNumber : 1;
      const safeName =
        typeof fileName === 'string' && fileName.trim()
          ? fileName.trim().slice(0, 120)
          : 'Uploaded Vector PDF';

      const result = await extractVectorsFromPdfBuffer(new Uint8Array(buffer), requestedPage, {
        useNostalgiaClassifier: false,
        sourceName: safeName,
      });
      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to extract vectors from uploaded PDF.';
      const status = msg.includes('No vector paths') ? 422 : 500;
      res.status(status).json({ code: 'PDF_EXTRACT_ERROR', error: msg });
    }
  });

  // 0c. Real VisionCortex VTracer 1.1.0 WASM Raster-to-Vector Conversion
  app.post('/api/trace/vtracer', async (req, res) => {
    try {
      const started = Date.now();
      const {
        imageBase64,
        rgbaBase64,
        width,
        height,
        options,
        brandName,
        stripBackground,
        includeRawSvg,
      } = req.body ?? {};
      const vtOpts = buildVTracerOptions(options && typeof options === 'object' ? options : {});
      const safeName =
        typeof brandName === 'string' && brandName.trim()
          ? brandName.trim().slice(0, 120)
          : 'Client Brand';

      let rawSvg: string;
      let srcW: number | undefined;
      let srcH: number | undefined;

      if (
        typeof rgbaBase64 === 'string' &&
        rgbaBase64.trim() &&
        typeof width === 'number' &&
        typeof height === 'number'
      ) {
        const w = Math.floor(width);
        const h = Math.floor(height);
        if (w < 8 || h < 8 || w > 2400 || h > 2400) {
          res.status(400).json({
            code: 'INVALID_DIMENSIONS',
            error: 'Image dimensions must be between 8 and 2400 pixels.',
          });
          return;
        }
        const rgbaBuf = Buffer.from(rgbaBase64.trim(), 'base64');
        if (rgbaBuf.length !== w * h * 4) {
          res.status(400).json({
            code: 'INVALID_BUFFER',
            error: 'Raw RGBA buffer length does not match width * height * 4.',
          });
          return;
        }
        rawSvg = vtracerConvertPixels(new Uint8Array(rgbaBuf), w, h, vtOpts);
        srcW = w;
        srcH = h;
      } else if (typeof imageBase64 === 'string' && imageBase64.trim()) {
        const rawBase64 = stripDataUrlPrefix(imageBase64.trim());
        const imgBytes = Buffer.from(rawBase64, 'base64');
        if (imgBytes.length < 32 || imgBytes.length > 16 * 1024 * 1024) {
          res.status(400).json({
            code: 'INVALID_IMAGE',
            error: 'Image payload must be between 32 bytes and 16 MB.',
          });
          return;
        }
        rawSvg = vtracerConvertBuffer(new Uint8Array(imgBytes), vtOpts);
      } else {
        res.status(400).json({
          code: 'INVALID_INPUT',
          error: 'Either imageBase64 or rgbaBase64 with width/height is required.',
        });
        return;
      }

      // Ensure raw VTracer SVG includes a viewBox so it scales cleanly in <img>, canvas & print tools
      let rawSvgWithViewBox = rawSvg;
      const openTagMatch = rawSvg.match(/<svg\b[^>]*>/i);
      if (openTagMatch && !/\bviewBox=/i.test(openTagMatch[0])) {
        const wm = openTagMatch[0].match(/\bwidth=["']([\d.]+)/i);
        const hm = openTagMatch[0].match(/\bheight=["']([\d.]+)/i);
        const vbW = wm ? Number(wm[1]) : srcW;
        const vbH = hm ? Number(hm[1]) : srcH;
        if (vbW && vbH && vbW > 0 && vbH > 0) {
          rawSvgWithViewBox = rawSvg.replace(
            openTagMatch[0],
            openTagMatch[0].replace(/>$/, ` viewBox="0 0 ${vbW} ${vbH}">`)
          );
        }
      }

      if (includeRawSvg === true) {
        const rawPathCount = (rawSvgWithViewBox.match(/<path\b/gi) || []).length;
        res.json({
          rawSvg: rawSvgWithViewBox,
          rawPathCount,
          bytes: rawSvgWithViewBox.length,
          engine: 'vtracer-wasm',
          engineLabel: 'VTracer 1.1.0 WASM',
          elapsedMs: Date.now() - started,
        });
        return;
      }

      const normalized = normalizeVTracerSvgToStrataLayers(rawSvgWithViewBox, {
        brandName: safeName,
        stripBackground: stripBackground !== false,
        sourceWidth: srcW,
        sourceHeight: srcH,
      });

      res.json({
        ...normalized,
        engine: 'vtracer-wasm',
        engineLabel: 'VTracer 1.1.0 WASM',
        elapsedMs: Date.now() - started,
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'VTracer WASM failed to vectorize this image.';
      res.status(500).json({ code: 'VTRACER_ERROR', error: msg });
    }
  });

  // 1. Nano Banana 3 Layered SVG Generation (v1beta task: "svg_layering")
  app.post('/api/layers/svg', async (req, res) => {
    const client = createImageBetaClient();
    if (!client) {
      res.status(503).json({
        code: 'API_KEY_MISSING',
        error:
          'No Gemini API key is configured on the server. Add a billing-enabled API key in Settings > Secrets to run Nano Banana 3 SVG layering.',
      });
      return;
    }

    const { imageBase64, mimeType, prompt, aspectRatio } = req.body ?? {};
    const cleanPrompt = typeof prompt === 'string' ? prompt.trim() : '';
    const hasImage = typeof imageBase64 === 'string' && imageBase64.trim().length > 0;

    if (!cleanPrompt && !hasImage) {
      res.status(400).json({
        code: 'INVALID_INPUT',
        error: 'Provide a source artwork image or a descriptive prompt to generate editable SVG layers.',
      });
      return;
    }

    const safeMime =
      typeof mimeType === 'string' && ALLOWED_IMAGE_MIMES.has(mimeType) ? mimeType : 'image/png';
    const safeRatio =
      typeof aspectRatio === 'string' && ALLOWED_ASPECT_RATIOS.has(aspectRatio)
        ? aspectRatio
        : '1:1';

    const defaultInstruction =
      'Convert this brand emblem and production artwork into a clean, editable layered SVG with logically grouped <g> layers (outer border frame, inner trim, central illustration, editable <text> headings, ribbon banner, and decorative accents) preserving crisp typography and spot colours.';

    const inputBlocks: Array<
      | { type: 'image'; data: string; mime_type: string }
      | { type: 'text'; text: string }
    > = [];

    if (hasImage) {
      inputBlocks.push({
        type: 'image',
        data: stripDataUrlPrefix(imageBase64),
        mime_type: safeMime,
      });
    }
    inputBlocks.push({
      type: 'text',
      text: cleanPrompt || defaultInstruction,
    });

    try {
      const interaction = await client.interactions.create({
        model: 'gemini-nano-banana-3',
        input: inputBlocks,
        generation_config: {
          image_config: {
            task: 'svg_layering',
          },
          thinking_level: 'medium',
        } as Record<string, unknown>,
        response_format: {
          type: 'image',
          aspect_ratio: safeRatio,
        } as Record<string, unknown>,
        store: false,
      });

      let svgMarkup = '';
      let previewDataUrl = '';

      for (const step of interaction.steps ?? []) {
        if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'image' && block.data) {
              const blockMime = block.mime_type || 'image/png';
              if (blockMime === 'image/svg+xml') {
                svgMarkup = Buffer.from(block.data, 'base64').toString('utf-8');
              } else if (!previewDataUrl) {
                previewDataUrl = `data:${blockMime};base64,${block.data}`;
              }
            }
          }
        }
      }

      if (!svgMarkup && interaction.output_image?.data) {
        const outMime = interaction.output_image.mime_type || '';
        if (outMime === 'image/svg+xml') {
          svgMarkup = Buffer.from(interaction.output_image.data, 'base64').toString('utf-8');
        }
      }

      if (!svgMarkup) {
        res.status(502).json({
          code: 'EMPTY_SVG_OUTPUT',
          error:
            'Nano Banana 3 did not return an image/svg+xml layer block for this request. Try refining the prompt or selecting a clearer artwork sheet.',
        });
        return;
      }

      res.json({
        svg: svgMarkup,
        previewDataUrl: previewDataUrl || null,
        model: 'gemini-nano-banana-3',
      });
    } catch (err) {
      const mapped = classifyGeminiError(err);
      res.status(mapped.status).json({ code: mapped.code, error: mapped.message });
    }
  });

  // 2. Nano Banana 3 Raster Layer Decomposition (v1beta, 3-6 full-canvas RGBA layers)
  app.post('/api/layers/raster', async (req, res) => {
    const client = createImageBetaClient();
    if (!client) {
      res.status(503).json({
        code: 'API_KEY_MISSING',
        error:
          'No Gemini API key is configured on the server. Add a billing-enabled API key in Settings > Secrets to run raster layer decomposition.',
      });
      return;
    }

    const { imageBase64, mimeType, layerNames, aspectRatio } = req.body ?? {};
    if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
      res.status(400).json({
        code: 'INVALID_INPUT',
        error: 'A source image is required for raster layer decomposition.',
      });
      return;
    }

    const safeMime =
      typeof mimeType === 'string' && ALLOWED_IMAGE_MIMES.has(mimeType) ? mimeType : 'image/png';
    const safeRatio =
      typeof aspectRatio === 'string' && ALLOWED_ASPECT_RATIOS.has(aspectRatio)
        ? aspectRatio
        : '3:4';

    const requestedLayers =
      Array.isArray(layerNames) && layerNames.length >= 3 && layerNames.length <= 6
        ? layerNames.map((n) => String(n).trim()).filter(Boolean)
        : [
            'Background Canvas & Crest Fill',
            'Outer & Inner Ornamental Crest Border',
            'Tuscan Hilltop Village Illustration',
            'Primary Brand Typography (Nostalgia D\'Italia)',
            'Tagline, Ribbon Banner & Tricolore Accent',
          ];

    const layerPrompt = [
      `Decompose this artwork into ${requestedLayers.length} separate full-canvas layers kept at exact original coordinates and scale:`,
      ...requestedLayers.map((label, idx) => `Layer ${idx}: ${label}`),
      'Layer 0 must be the clean inpainted background; Layers 1 onward must have transparent backgrounds.',
    ].join('\n');

    try {
      const interaction = await client.interactions.create({
        model: 'gemini-nano-banana-3',
        input: [
          {
            type: 'image',
            data: stripDataUrlPrefix(imageBase64),
            mime_type: safeMime,
          },
          {
            type: 'text',
            text: layerPrompt,
          },
        ],
        generation_config: {
          thinking_level: 'high',
        } as Record<string, unknown>,
        response_format: {
          type: 'image',
          mime_type: 'image/png',
          aspect_ratio: safeRatio,
        } as Record<string, unknown>,
        store: false,
      });

      const layers: Array<{ index: number; name: string; dataUrl: string; mimeType: string }> = [];
      for (const step of interaction.steps ?? []) {
        if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'image' && block.data) {
              const outMime = block.mime_type || 'image/png';
              const idx = layers.length;
              layers.push({
                index: idx,
                name: requestedLayers[idx] || `Layer ${idx}`,
                dataUrl: `data:${outMime};base64,${block.data}`,
                mimeType: outMime,
              });
            }
          }
        }
      }

      if (layers.length === 0) {
        res.status(502).json({
          code: 'EMPTY_RASTER_OUTPUT',
          error: 'No raster layer images were returned by Nano Banana 3.',
        });
        return;
      }

      res.json({ layers, model: 'gemini-nano-banana-3' });
    } catch (err) {
      const mapped = classifyGeminiError(err);
      res.status(mapped.status).json({ code: mapped.code, error: mapped.message });
    }
  });

  // 3. Nano Banana 3 Transparent Cutout (v1beta background: "transparent")
  app.post('/api/layers/cutout', async (req, res) => {
    const client = createImageBetaClient();
    if (!client) {
      res.status(503).json({
        code: 'API_KEY_MISSING',
        error:
          'No Gemini API key is configured on the server. Add a billing-enabled API key in Settings > Secrets to generate transparent cutouts.',
      });
      return;
    }

    const { imageBase64, mimeType, prompt, aspectRatio } = req.body ?? {};
    if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
      res.status(400).json({
        code: 'INVALID_INPUT',
        error: 'A source image is required to extract a transparent cutout.',
      });
      return;
    }

    const safeMime =
      typeof mimeType === 'string' && ALLOWED_IMAGE_MIMES.has(mimeType) ? mimeType : 'image/png';
    const safeRatio =
      typeof aspectRatio === 'string' && ALLOWED_ASPECT_RATIOS.has(aspectRatio)
        ? aspectRatio
        : '1:1';

    try {
      const interaction = await client.interactions.create({
        model: 'gemini-nano-banana-3',
        input: [
          {
            type: 'image',
            data: stripDataUrlPrefix(imageBase64),
            mime_type: safeMime,
          },
          {
            type: 'text',
            text:
              typeof prompt === 'string' && prompt.trim()
                ? prompt.trim()
                : 'Isolate the complete Nostalgia D\'Italia emblem with crisp anti-aliased edges on a fully transparent alpha background, removing all surrounding sheet margins and headers.',
          },
        ],
        response_format: {
          type: 'image',
          background: 'transparent',
          mime_type: 'image/png',
          aspect_ratio: safeRatio,
        } as Record<string, unknown>,
        store: false,
      });

      const out = interaction.output_image;
      if (!out?.data) {
        res.status(502).json({
          code: 'EMPTY_CUTOUT_OUTPUT',
          error: 'No transparent cutout image was returned by Nano Banana 3.',
        });
        return;
      }

      const outMime = out.mime_type || 'image/png';
      res.json({
        dataUrl: `data:${outMime};base64,${out.data}`,
        mimeType: outMime,
        model: 'gemini-nano-banana-3',
      });
    } catch (err) {
      const mapped = classifyGeminiError(err);
      res.status(mapped.status).json({ code: mapped.code, error: mapped.message });
    }
  });

  // 4. Optional Nano Banana 3 Archival Hand-Drawing Restoration (de-skew, shadow/icon removal)
  app.post('/api/artwork/restore', async (req, res) => {
    const client = createImageBetaClient();
    if (!client) {
      res.status(503).json({
        code: 'API_KEY_MISSING',
        error:
          'No Gemini API key is configured on the server. Local offline paper cleanup & layered vectorization remains fully active; add a billing-enabled Gemini API key in Settings > Secrets to enable Studio AI Cleanup.',
      });
      return;
    }

    const { imageBase64, mimeType, aspectRatio, customNotes } = req.body ?? {};
    if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
      res.status(400).json({
        code: 'INVALID_INPUT',
        error: 'A source hand-drawing photo is required for AI restoration.',
      });
      return;
    }

    const cleanBase64 = stripDataUrlPrefix(imageBase64.trim());
    // Cap decoded payload to ~14 MB (base64 length <= 19M chars)
    if (cleanBase64.length > 19_000_000) {
      res.status(413).json({
        code: 'PAYLOAD_TOO_LARGE',
        error: 'Uploaded artwork exceeds the 14 MB restoration limit. Resize or compress before uploading.',
      });
      return;
    }

    if (typeof mimeType === 'string' && !ALLOWED_IMAGE_MIMES.has(mimeType)) {
      res.status(400).json({
        code: 'UNSUPPORTED_MIME',
        error: 'Only PNG, JPEG, or WebP artwork images are supported by Studio AI Cleanup.',
      });
      return;
    }

    const safeMime =
      typeof mimeType === 'string' && ALLOWED_IMAGE_MIMES.has(mimeType) ? mimeType : 'image/jpeg';
    const safeRatio =
      typeof aspectRatio === 'string' && ALLOWED_ASPECT_RATIOS.has(aspectRatio)
        ? aspectRatio
        : '3:4';
    const extraNote =
      typeof customNotes === 'string' && customNotes.trim()
        ? ` Additional artist instruction: ${customNotes.trim().slice(0, 240)}`
        : '';

    const restorePrompt =
      'Perform archival museum copy-stand restoration on this hand-drawn artwork photo. Flatten and de-skew the paper completely straight-on from edge to edge, remove any camera shadows, uneven lighting, cropped fingers, dark borders, or UI playback icons while reconstructing the obscured strokes faithfully. Preserve 100% of the artist’s original hand-drawn composition, figures, line weight, and true-to-life marker/ink pigments on clean archival paper.' +
      extraNote;

    try {
      const interaction = await client.interactions.create({
        model: 'gemini-nano-banana-3',
        input: [
          {
            type: 'image',
            data: cleanBase64,
            mime_type: safeMime,
          },
          {
            type: 'text',
            text: restorePrompt,
          },
        ],
        response_format: {
          type: 'image',
          mime_type: 'image/jpeg',
          aspect_ratio: safeRatio,
        } as Record<string, unknown>,
        store: false,
      });

      const out = interaction.output_image;
      if (!out?.data) {
        res.status(502).json({
          code: 'EMPTY_RESTORE_OUTPUT',
          error: 'Studio AI Cleanup did not return a restored image. Your local cleaned & layered vector edition remains ready.',
        });
        return;
      }

      const outMime = out.mime_type || 'image/jpeg';
      res.json({
        dataUrl: `data:${outMime};base64,${out.data}`,
        mimeType: outMime,
        model: 'gemini-nano-banana-3',
      });
    } catch (err) {
      const mapped = classifyGeminiError(err);
      res.status(mapped.status).json({ code: mapped.code, error: mapped.message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // Vite 8 still emits WebSocket connection attempts from /@vite/client even when
    // hmr: false and ws: false are set in middlewareMode. Serve a minimal no-op HMR
    // client with full style-injection exports so CSS/TSX run without WS errors.
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
const BaseElement = typeof HTMLElement !== 'undefined' ? HTMLElement : (typeof globalThis !== 'undefined' && globalThis.HTMLElement) ? globalThis.HTMLElement : class {};

export function updateStyle(id, content) {
  if (typeof document === 'undefined') return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  if (typeof document === 'undefined') return;
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function injectQuery(url, queryToInject) {
  if (!url || (url[0] !== '.' && url[0] !== '/')) return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export class ErrorOverlay extends BaseElement {}
`);
    });

    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Strata Studio listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
