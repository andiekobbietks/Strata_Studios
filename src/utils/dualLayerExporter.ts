import JSZip from 'jszip';
import {
  buildStandaloneLayerFilename,
  type CanvasRenderSettings,
  type SvgLayerItem,
  type SvgTextItem,
} from './svgLayerEngine';
import { buildStandaloneLayerSvgBatch } from './svgDomBridge';

export interface DualLayerPackEntry {
  index: number;
  layerId: string;
  label: string;
  svgPath: string;
  pngPath: string;
  svgMarkup: string;
  pngBytes?: Uint8Array;
}

export interface DualLayerPackManifest {
  brandName: string;
  brandSlug: string;
  exportedAt: string;
  pngScale: number;
  layerCount: number;
  masterSvgPath: string;
  layers: Array<{
    index: number;
    layerId: string;
    label: string;
    svgPath: string;
    pngPath: string;
    hasPng: boolean;
  }>;
}

export interface BuiltDualLayerZipResult {
  bytes: Uint8Array;
  filename: string;
  layerCount: number;
  pngCount: number;
  manifest: DualLayerPackManifest;
}

export function buildDualLayerPackReadme(manifest: DualLayerPackManifest): string {
  const rows = manifest.layers.map(
    (entry) =>
      `  ${String(entry.index).padStart(2, '0')}. ${entry.label} (#${entry.layerId})\n      SVG: ${entry.svgPath}\n      PNG: ${entry.hasPng ? `${entry.pngPath} (${manifest.pngScale}x transparent RGBA)` : '(skipped)'}`
  );
  return [
    `STRATA STUDIO — DUAL-FORMAT LAYER EXPORT PACK (SVG + PNG)`,
    `==========================================================`,
    `Brand:       ${manifest.brandName}`,
    `Exported:    ${manifest.exportedAt}`,
    `Layers:      ${manifest.layerCount}`,
    `PNG Scale:   ${manifest.pngScale}x transparent RGBA`,
    ``,
    `Archive Structure:`,
    `  ${manifest.masterSvgPath}   Complete layered vector master`,
    `  svg/                        Individual standalone .svg files`,
    `  png/                        Matching transparent .png renders`,
    ``,
    `Included Layers:`,
    ...rows,
    ``,
  ].join('\n');
}

export function buildDualLayerEntriesMetadata(
  svgItems: Array<{ layerId: string; label: string; filename: string; svg: string }>,
  pngScale = 2
): DualLayerPackEntry[] {
  return svgItems.map((item, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    const baseName = item.filename.replace(/\.svg$/i, '');
    return {
      index: idx + 1,
      layerId: item.layerId,
      label: item.label,
      svgPath: `svg/${num}-${baseName}.svg`,
      pngPath: `png/${num}-${baseName}@${pngScale}x.png`,
      svgMarkup: item.svg,
    };
  });
}

export async function packageDualLayerZip(
  brandName: string,
  brandSlug: string,
  masterSvg: string,
  entries: DualLayerPackEntry[],
  pngScale = 2
): Promise<BuiltDualLayerZipResult> {
  const zip = new JSZip();
  const safeSlug =
    brandSlug
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'strata-brand';
  const masterSvgPath = `master/${safeSlug}-layered-master.svg`;

  zip.file(masterSvgPath, masterSvg);

  let pngCount = 0;
  for (const entry of entries) {
    zip.file(entry.svgPath, entry.svgMarkup);
    if (entry.pngBytes && entry.pngBytes.length > 0) {
      zip.file(entry.pngPath, entry.pngBytes);
      pngCount += 1;
    }
  }

  const manifest: DualLayerPackManifest = {
    brandName,
    brandSlug: safeSlug,
    exportedAt: new Date().toISOString(),
    pngScale,
    layerCount: entries.length,
    masterSvgPath,
    layers: entries.map((e) => ({
      index: e.index,
      layerId: e.layerId,
      label: e.label,
      svgPath: e.svgPath,
      pngPath: e.pngPath,
      hasPng: Boolean(e.pngBytes && e.pngBytes.length > 0),
    })),
  };

  zip.file('manifest.json', JSON.stringify(manifest, null, 2));
  zip.file('README.txt', buildDualLayerPackReadme(manifest));

  const bytes = await zip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  return {
    bytes,
    filename: `${safeSlug}-layers-svg-png-pack.zip`,
    layerCount: entries.length,
    pngCount,
    manifest,
  };
}

async function rasterizeSvgToPngBytes(svgMarkup: string, scale: number): Promise<Uint8Array | undefined> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return undefined;
  }
  const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not rasterize layer SVG to PNG.'));
      el.src = url;
    });

    const w = Math.max(64, Math.min(4096, Math.round((img.naturalWidth || 800) * scale)));
    const h = Math.max(64, Math.min(4096, Math.round((img.naturalHeight || 640) * scale)));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    ctx.drawImage(img, 0, 0, w, h);

    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png')
    );
    if (!pngBlob) return undefined;
    const buf = await pngBlob.arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    return undefined;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function exportDualFormatLayerPackZip(options: {
  brandName: string;
  brandSlug: string;
  baseSanitizedSvg: string;
  masterCompiledSvg: string;
  targetLayers: SvgLayerItem[];
  textItems: SvgTextItem[];
  settings: CanvasRenderSettings;
  pngScale?: number;
}): Promise<BuiltDualLayerZipResult> {
  const pngScale = options.pngScale ?? 2;
  const svgItems = buildStandaloneLayerSvgBatch(
    options.baseSanitizedSvg,
    options.targetLayers,
    options.textItems,
    options.settings,
    options.brandSlug,
    buildStandaloneLayerFilename
  );

  const entries = buildDualLayerEntriesMetadata(svgItems, pngScale);
  for (const entry of entries) {
    entry.pngBytes = await rasterizeSvgToPngBytes(entry.svgMarkup, pngScale);
  }

  const result = await packageDualLayerZip(
    options.brandName,
    options.brandSlug,
    options.masterCompiledSvg,
    entries,
    pngScale
  );

  if (typeof document !== 'undefined') {
    const blob = new Blob([result.bytes.buffer as ArrayBuffer], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = result.filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  return result;
}

export function countSvgPathPrimitives(svgMarkup: string): number {
  if (!svgMarkup) return 0;
  const matches = svgMarkup.match(/<(path|circle|ellipse|rect|polygon|polyline|line)\b/gi);
  return matches ? matches.length : 0;
}
