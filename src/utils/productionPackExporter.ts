import JSZip from 'jszip';
import { EDITION_PRESETS } from '../data/nostalgiaCrest';
import {
  applyEditionPreset,
  type SvgLayerItem,
  type SvgTextItem,
} from './svgLayerEngine';
import { buildCompiledSvg, compileBlackFilmSvg } from './svgDomBridge';

export interface BrandColorSpec {
  id: string;
  name: string;
  hex: string;
  role: string;
  plateNumber?: number;
}

export interface SeparationFilmDef {
  plate: 'green' | 'burgundy' | 'ink' | 'gold';
  plateNumber: number;
  title: string;
  inkName: string;
  hex: string;
  filename: string;
  description: string;
}

export const BRAND_PALETTE_SPECS: BrandColorSpec[] = [
  {
    id: 'forest-green',
    name: 'Forest Green',
    hex: '#1C381D',
    role: 'Primary brand green · outer frame, Nostalgia wordmark, ribbon & cypresses',
    plateNumber: 1,
  },
  {
    id: 'burgundy-red',
    name: 'Burgundy Red',
    hex: '#7D1416',
    role: "Secondary heritage red · inner trim, D'Italia wordmark, roofs & heart",
    plateNumber: 2,
  },
  {
    id: 'village-ink',
    name: 'Village Ink',
    hex: '#0D1306',
    role: 'Fine engraving dark olive-black · Tuscan village linework & hills',
    plateNumber: 3,
  },
  {
    id: 'gold-accent',
    name: 'Gold Accent',
    hex: '#C7B9A5',
    role: 'Warm stone-gold bevel highlights & fine crest accents',
    plateNumber: 4,
  },
  {
    id: 'drop-shadow',
    name: 'Drop Shadow Cream',
    hex: '#DFD2BF',
    role: 'Lettering drop-shadow slivers (strip for DTF & 1-screen apparel)',
  },
  {
    id: 'warm-cream',
    name: 'Warm Cream Backing',
    hex: '#FAF6EE',
    role: 'Solid crest badge fill for high contrast on dark outdoor signage',
  },
  {
    id: 'natural-ecru',
    name: 'Natural Ecru Cotton',
    hex: '#F5EFE4',
    role: 'Unbleached heritage cotton tee & artisan packaging ground',
  },
  {
    id: 'metallic-gold',
    name: 'Metallic Gold Ink',
    hex: '#D4B475',
    role: 'Luxury 1-screen ochre/gold ink for charcoal apparel merch',
  },
  {
    id: 'charcoal-black',
    name: 'Charcoal Garment',
    hex: '#121212',
    role: 'Deep charcoal cotton apparel base for metallic gold edition',
  },
];

export const SEPARATION_FILM_DEFS: SeparationFilmDef[] = [
  {
    plate: 'green',
    plateNumber: 1,
    title: 'Plate 1 · Forest Green',
    inkName: 'Forest Green',
    hex: '#1C381D',
    filename: 'plate-1-forest-green-1C381D',
    description: 'Outer frame, Nostalgia wordmark, top arc, cypresses, tagline & ribbon',
  },
  {
    plate: 'burgundy',
    plateNumber: 2,
    title: 'Plate 2 · Burgundy Red',
    inkName: 'Burgundy Red',
    hex: '#7D1416',
    filename: 'plate-2-burgundy-red-7D1416',
    description: "Inner trim, D'Italia wordmark, village roofs, heart divider & tricolore red",
  },
  {
    plate: 'ink',
    plateNumber: 3,
    title: 'Plate 3 · Village Ink',
    inkName: 'Village Ink',
    hex: '#0D1306',
    filename: 'plate-3-village-ink-0D1306',
    description: 'Fine architectural engraving strokes across the Tuscan hilltop village',
  },
  {
    plate: 'gold',
    plateNumber: 4,
    title: 'Plate 4 · Gold Accents',
    inkName: 'Gold Accents',
    hex: '#C7B9A5',
    filename: 'plate-4-gold-accents-C7B9A5',
    description: 'Warm stone-gold highlights, bevel accents & village shading',
  },
];

export function hexToRgb(hex: string): { r: number; g: number; b: number; formatted: string } {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return {
    r,
    g,
    b,
    formatted: `rgb(${r}, ${g}, ${b})`,
  };
}

export function hexToCmyk(hex: string): {
  c: number;
  m: number;
  y: number;
  k: number;
  formatted: string;
} {
  const { r, g, b } = hexToRgb(hex);
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k >= 0.9999) {
    return { c: 0, m: 0, y: 0, k: 100, formatted: 'C0 M0 Y0 K100' };
  }
  const c = Math.round(((1 - rn - k) / (1 - k)) * 100);
  const m = Math.round(((1 - gn - k) / (1 - k)) * 100);
  const y = Math.round(((1 - bn - k) / (1 - k)) * 100);
  const kPct = Math.round(k * 100);
  return {
    c,
    m,
    y,
    k: kPct,
    formatted: `C${c} M${m} Y${y} K${kPct}`,
  };
}

export interface BrandPackMeta {
  brandName: string;
  slug: string;
  paletteSpecs: BrandColorSpec[];
  editionPresets: typeof EDITION_PRESETS;
  separationFilms: SeparationFilmDef[];
  ipoPdfUrl?: string;
  ipoPdfFilename?: string;
  ipoClassesSummary?: string;
  defaultSpotPlate?: 'green' | 'ink';
}

export function buildBrandSpecsText(
  modeLabel: string,
  layerCount: number,
  meta?: BrandPackMeta
): string {
  const brandName = (meta?.brandName || "Nostalgia D'Italia").toUpperCase();
  const paletteSpecs = meta?.paletteSpecs ?? BRAND_PALETTE_SPECS;
  const presets = meta?.editionPresets ?? EDITION_PRESETS;
  const films = meta?.separationFilms ?? SEPARATION_FILM_DEFS;

  const colorLines = paletteSpecs
    .map((swatch) => {
      const rgb = hexToRgb(swatch.hex).formatted;
      const cmyk = hexToCmyk(swatch.hex).formatted;
      const plateTag = swatch.plateNumber ? ` [Screenprint Plate ${swatch.plateNumber}]` : '';
      return `- ${swatch.name}${plateTag}: ${swatch.hex} | ${rgb} | ${cmyk}\n  Usage: ${swatch.role}`;
    })
    .join('\n');

  const editionLines = presets
    .map((p) => `  0${p.sheetNumber}-${p.id}.svg — ${p.label} (${p.subtitle})`)
    .join('\n');

  const plateLines = films
    .map(
      (f) =>
        `  plates/${f.filename}.svg — 100% Solid Black Exposure Film for ${f.inkName} (${f.hex})`
    )
    .join('\n');

  return [
    `${brandName} — VECTOR BRAND PRODUCTION PACK`,
    '=================================================',
    `Source Mode: ${modeLabel}`,
    `Active Layer Groups: ${layerCount}`,
    ...(meta?.ipoClassesSummary ? [`UKIPO Filing Spec: ${meta.ipoClassesSummary}`] : []),
    '',
    'OFFICIAL COLOUR PALETTE (HEX / RGB / CMYK)',
    '------------------------------------------',
    colorLines,
    '',
    `INCLUDED EDITION SVGs (${presets.length} SHEETS)`,
    '--------------------------------',
    editionLines,
    '',
    'SCREENPRINT EXPOSURE FILMS (100% BLACK / #000000)',
    '-------------------------------------------------',
    plateLines,
    '',
    'PRINT PRODUCTION NOTES',
    '----------------------',
    '- All SVG files use infinite-scale cubic Bezier paths with even-odd compound holes.',
    '- Apparel Editions A–D & Wireframe strip drop-shadow slivers for crisp fabric ink.',
    '- UKIPO Monochrome file is 100% solid black (#0B0B0B) with transparent exterior.',
    ...(meta?.ipoPdfFilename
      ? [`- Included 9-sheet UKIPO vector PDF: ${meta.ipoPdfFilename}`]
      : []),
  ].join('\n');
}

export async function exportBulkProductionZip(params: {
  baseSvg: string;
  layers: SvgLayerItem[];
  textItems: SvgTextItem[];
  modeLabel: string;
  meta?: BrandPackMeta;
  livePdfBytes?: Uint8Array;
}): Promise<void> {
  const { baseSvg, layers, textItems, modeLabel, meta, livePdfBytes } = params;
  const presets = meta?.editionPresets ?? EDITION_PRESETS;
  const films = meta?.separationFilms ?? SEPARATION_FILM_DEFS;
  const slug = meta?.slug ?? 'nostalgia-d-italia';
  const defaultPlate = meta?.defaultSpotPlate ?? 'green';
  const zip = new JSZip();

  // 1. Add all 9 edition SVGs
  const editionsFolder = zip.folder('editions');
  for (const preset of presets) {
    const applied = applyEditionPreset(layers, preset.id, presets, defaultPlate);
    const compiled = buildCompiledSvg(
      baseSvg,
      applied.layers,
      textItems,
      applied.settings,
      null,
      true
    );
    const fileName = `0${preset.sheetNumber}-${preset.id}.svg`;
    editionsFolder?.file(fileName, compiled);
  }

  // 2. Add all 4 individual 100% black screenprint separation films
  const platesFolder = zip.folder('plates');
  for (const film of films) {
    const filmSvg = compileBlackFilmSvg(baseSvg, layers, textItems, film.plate);
    platesFolder?.file(`${film.filename}.svg`, filmSvg);
  }

  // 3. Bundle live-generated or static 9-page UKIPO-ready vector PDF
  if (livePdfBytes && livePdfBytes.length > 0) {
    zip.file(meta?.ipoPdfFilename || `${slug}-live-ukipo-9-sheet.pdf`, livePdfBytes);
  } else if (meta?.ipoPdfUrl && meta?.ipoPdfFilename) {
    try {
      const res = await fetch(meta.ipoPdfUrl);
      if (res.ok) {
        const pdfBytes = await res.arrayBuffer();
        zip.file(meta.ipoPdfFilename, pdfBytes);
      }
    } catch {
      // Non-fatal: still export the SVG + film archive cleanly
    }
  }

  // 4. Add brand specification sheet
  zip.file('brand-specs.txt', buildBrandSpecsText(modeLabel, layers.length, meta));

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${slug}-production-pack.zip`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
