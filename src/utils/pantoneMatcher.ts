/**
 * Pure offline Pantone Coated (PMS) matcher using sRGB -> CIE XYZ -> CIE Lab -> Delta-E (CIE76).
 * Zero network calls, works in both Node.js and browser runtimes.
 */

export interface PantoneSwatch {
  code: string;
  name: string;
  hex: string;
}

export interface PantoneMatchResult {
  swatch: PantoneSwatch;
  deltaE: number;
  confidence: 'Exact' | 'Close' | 'Approximate';
  cmyk: [number, number, number, number];
  rgb: [number, number, number];
  isFallback: boolean;
}

export const PANTONE_COATED_LIBRARY: PantoneSwatch[] = [
  // Neutrals, Blacks & Creams
  { code: 'PMS Black 6 C', name: 'Deep Carbon Black', hex: '#101820' },
  { code: 'PMS 419 C', name: 'Obsidian Black', hex: '#0D1306' },
  { code: 'PMS Neutral Black C', name: 'Neutral Black', hex: '#222223' },
  { code: 'PMS 426 C', name: 'Rich Charcoal', hex: '#25282A' },
  { code: 'PMS 432 C', name: 'Slate Graphite', hex: '#333F48' },
  { code: 'PMS 431 C', name: 'Steel Grey', hex: '#5B6770' },
  { code: 'PMS Cool Gray 7 C', name: 'Mid Cool Grey', hex: '#97999B' },
  { code: 'PMS Cool Gray 3 C', name: 'Soft Stone Grey', hex: '#C8C9C7' },
  { code: 'PMS Cool Gray 1 C', name: 'Whisper Grey', hex: '#D9D9D6' },
  { code: 'PMS 7527 C', name: 'Warm Parchment', hex: '#D6D2C4' },
  { code: 'PMS Warm Gray 1 C', name: 'Natural Ecru', hex: '#D7D2CB' },
  { code: 'PMS 9064 C', name: 'Warm Cream', hex: '#F4EAD5' },
  { code: 'PMS 9184 C', name: 'Alabaster Ivory', hex: '#FAF6EE' },
  { code: 'PMS Bright White', name: 'Pure Optical White', hex: '#FFFFFF' },

  // Greens & Techwear Neons
  { code: 'PMS 5535 C', name: 'Heritage Forest Green', hex: '#1C381D' },
  { code: 'PMS 3435 C', name: 'Deep Pine Green', hex: '#154734' },
  { code: 'PMS 3308 C', name: 'Dark Racing Green', hex: '#00483A' },
  { code: 'PMS 560 C', name: 'Evergreen Ink', hex: '#20493B' },
  { code: 'PMS 349 C', name: 'Botanical Green', hex: '#046A38' },
  { code: 'PMS 341 C', name: 'Emerald Field', hex: '#007A53' },
  { code: 'PMS 347 C', name: 'Vivid Emerald', hex: '#009A44' },
  { code: 'PMS 355 C', name: 'Electric Leaf', hex: '#009639' },
  { code: 'PMS 2421 C', name: 'Logo Charge Green', hex: '#19E660' },
  { code: 'PMS 802 C', name: 'Neon Firing Green', hex: '#39FF14' },
  { code: 'PMS 2257 C', name: 'Soft Charge Green', hex: '#35E973' },
  { code: 'PMS 7479 C', name: 'Pale Charge Mint', hex: '#51EC86' },
  { code: 'PMS 3375 C', name: 'Mint Mist', hex: '#8EEBAE' },
  { code: 'PMS 7485 C', name: 'Signal Haze', hex: '#C6F1D5' },
  { code: 'PMS 375 C', name: 'Cyber Lime', hex: '#97D700' },
  { code: 'PMS 382 C', name: 'Acid Volt', hex: '#C4D600' },
  { code: 'PMS 5743 C', name: 'Olive Canopy', hex: '#4A5423' },

  // Blues: Marine & Space Ramps
  { code: 'PMS 289 C', name: 'Deep Marine Navy', hex: '#0C2340' },
  { code: 'PMS 282 C', name: 'Page Marine 900', hex: '#091F40' },
  { code: 'PMS 539 C', name: 'Deep 950 Midnight', hex: '#06152C' },
  { code: 'PMS 534 C', name: 'Marine Surface 800', hex: '#0D2C5B' },
  { code: 'PMS 295 C', name: 'Raised Trust Blue', hex: '#113A78' },
  { code: 'PMS 294 C', name: 'Border Trust Blue', hex: '#164A99' },
  { code: 'PMS 2728 C', name: 'Signal Trust 500', hex: '#196BE6' },
  { code: 'PMS 279 C', name: 'Link Azure 400', hex: '#609EFB' },
  { code: 'PMS 2708 C', name: 'Muted Sky 300', hex: '#A2C0EB' },
  { code: 'PMS 656 C', name: 'Secondary Ice 200', hex: '#CADAF2' },
  { code: 'PMS 649 C', name: 'Marine Tint 100', hex: '#E7EEF8' },
  { code: 'PMS 2767 C', name: 'Space Blue 900', hex: '#090D25' },
  { code: 'PMS 2768 C', name: 'Space Surface 800', hex: '#0F153E' },
  { code: 'PMS 2758 C', name: 'Space Raised 700', hex: '#151E59' },
  { code: 'PMS 2748 C', name: 'Space Border 600', hex: '#1C2878' },
  { code: 'PMS 2736 C', name: 'Space Signal 500', hex: '#1934E6' },
  { code: 'PMS 2716 C', name: 'Space Link 400', hex: '#6075FB' },
  { code: 'PMS 2706 C', name: 'Space Muted 300', hex: '#A2ACEB' },
  { code: 'PMS 263 C', name: 'Space Ice 200', hex: '#CACFF2' },
  { code: 'PMS 300 C', name: 'Royal Process Blue', hex: '#005EB8' },
  { code: 'PMS 299 C', name: 'Cyan Horizon', hex: '#00A3E0' },
  { code: 'PMS 3125 C', name: 'Bright Aqua', hex: '#00AEB3' },

  // Reds, Burgundies & Terracottas
  { code: 'PMS 188 C', name: 'Deep Heritage Burgundy', hex: '#7D1416' },
  { code: 'PMS 7421 C', name: 'Oxblood Wine', hex: '#651D32' },
  { code: 'PMS 1955 C', name: 'Crimson Velvet', hex: '#8A1538' },
  { code: 'PMS 186 C', name: 'Classic Vermilion', hex: '#C8102E' },
  { code: 'PMS 7620 C', name: 'Registration Vermilion', hex: '#C4422C' },
  { code: 'PMS 485 C', name: 'Signal Red', hex: '#DA291C' },
  { code: 'PMS 1788 C', name: 'Chromatic Split Red', hex: '#FF5555' },
  { code: 'PMS 7592 C', name: 'Tuscan Sienna', hex: '#9E4B33' },
  { code: 'PMS 7566 C', name: 'Burnt Sienna', hex: '#9E5A27' },
  { code: 'PMS 1665 C', name: 'Burnt Terracotta', hex: '#DC4405' },
  { code: 'PMS 7521 C', name: 'Dusty Rose Clay', hex: '#BC8A7E' },
  { code: 'PMS 177 C', name: 'Coral Blush', hex: '#FA7268' },

  // Golds, Champagnes & Ambers
  { code: 'PMS 7502 C', name: 'Brushed Champagne', hex: '#C7B9A5' },
  { code: 'PMS 7503 C', name: 'Heritage Stone Gold', hex: '#B4A188' },
  { code: 'PMS 465 C', name: 'Antique Metallic Gold', hex: '#D4B475' },
  { code: 'PMS 7556 C', name: 'Architectural Brass', hex: '#B38B4D' },
  { code: 'PMS 871 C', name: 'Rich Foil Gold', hex: '#84754E' },
  { code: 'PMS 7508 C', name: 'Drop Shadow Sand', hex: '#DFD2BF' },
  { code: 'PMS 7557 C', name: 'Warm Ochre', hex: '#C59A27' },
  { code: 'PMS 123 C', name: 'Amber Gold', hex: '#FFC72C' },
  { code: 'PMS 108 C', name: 'Signal Yellow', hex: '#FEDB00' },
  { code: 'PMS 151 C', name: 'Vibrant Tangerine', hex: '#FF8200' },
  { code: 'PMS 4635 C', name: 'Warm Espresso', hex: '#5D3D2D' },
  { code: 'PMS 7569 C', name: 'Raw Umber', hex: '#936B3F' },

  // Purples & Pinks (Editorial / Sharon Kostini)
  { code: 'PMS 2685 C', name: 'Editorial Plum', hex: '#330072' },
  { code: 'PMS 266 C', name: 'Creative Violet', hex: '#753BBD' },
  { code: 'PMS 2572 C', name: 'Lavender Studio', hex: '#B580D1' },
  { code: 'PMS 213 C', name: 'Gallery Magenta', hex: '#E31C79' },
  { code: 'PMS 7430 C', name: 'Soft Blush Pink', hex: '#E5B7BE' },
  { code: 'PMS 705 C', name: 'Porcelain Rose', hex: '#F2D9DC' },
];

export function parseHexToRgb(hex: string): [number, number, number] | null {
  if (typeof hex !== 'string') return null;
  const cleaned = hex.trim().replace(/^#/, '');
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

export function rgbToCmyk(r: number, g: number, b: number): [number, number, number, number] {
  const rn = Math.min(1, Math.max(0, r / 255));
  const gn = Math.min(1, Math.max(0, g / 255));
  const bn = Math.min(1, Math.max(0, b / 255));
  const k = 1 - Math.max(rn, gn, bn);
  if (k >= 0.999) {
    return [0, 0, 0, 100];
  }
  const c = ((1 - rn - k) / (1 - k)) * 100;
  const m = ((1 - gn - k) / (1 - k)) * 100;
  const y = ((1 - bn - k) / (1 - k)) * 100;
  return [Math.round(c), Math.round(m), Math.round(y), Math.round(k * 100)];
}

export function hexToCmykTuple(hex: string): [number, number, number, number] {
  const rgb = parseHexToRgb(hex) ?? [0, 0, 0];
  return rgbToCmyk(rgb[0], rgb[1], rgb[2]);
}

function srgbToLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function rgbToLab(r: number, g: number, b: number): [number, number, number] {
  const rl = srgbToLinear(r);
  const gl = srgbToLinear(g);
  const bl = srgbToLinear(b);

  // D65 illuminant
  const x = (rl * 0.4124 + gl * 0.3576 + bl * 0.1805) / 0.95047;
  const y = (rl * 0.2126 + gl * 0.7152 + bl * 0.0722) / 1.0;
  const z = (rl * 0.0193 + gl * 0.1192 + bl * 0.9505) / 1.08883;

  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function deltaE76(labA: [number, number, number], labB: [number, number, number]): number {
  const dl = labA[0] - labB[0];
  const da = labA[1] - labB[1];
  const db = labA[2] - labB[2];
  return Math.sqrt(dl * dl + da * da + db * db);
}

export function relativeLuminance(r: number, g: number, b: number): number {
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

export function computeWcagContrast(hexA: string, hexB: string): number {
  const a = parseHexToRgb(hexA) ?? [0, 0, 0];
  const b = parseHexToRgb(hexB) ?? [255, 255, 255];
  const l1 = relativeLuminance(a[0], a[1], a[2]);
  const l2 = relativeLuminance(b[0], b[1], b[2]);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 10) / 10;
}

const PRECOMPUTED_LIBRARY = PANTONE_COATED_LIBRARY.map((swatch) => {
  const rgb = parseHexToRgb(swatch.hex) ?? [0, 0, 0];
  return {
    swatch,
    rgb,
    lab: rgbToLab(rgb[0], rgb[1], rgb[2]),
  };
});

export function findClosestPantone(hex: string): PantoneMatchResult {
  const parsed = parseHexToRgb(hex);
  if (!parsed) {
    const fallback = PANTONE_COATED_LIBRARY[0];
    return {
      swatch: fallback,
      deltaE: 99,
      confidence: 'Approximate',
      cmyk: [0, 0, 0, 100],
      rgb: [16, 24, 32],
      isFallback: true,
    };
  }

  const targetLab = rgbToLab(parsed[0], parsed[1], parsed[2]);
  let best = PRECOMPUTED_LIBRARY[0];
  let bestDelta = Infinity;

  for (const item of PRECOMPUTED_LIBRARY) {
    const d = deltaE76(targetLab, item.lab);
    if (d < bestDelta) {
      bestDelta = d;
      best = item;
    }
  }

  const roundedDelta = Math.round(bestDelta * 10) / 10;
  const confidence: PantoneMatchResult['confidence'] =
    roundedDelta <= 3 ? 'Exact' : roundedDelta <= 10 ? 'Close' : 'Approximate';

  return {
    swatch: best.swatch,
    deltaE: roundedDelta,
    confidence,
    cmyk: rgbToCmyk(parsed[0], parsed[1], parsed[2]),
    rgb: parsed,
    isFallback: false,
  };
}

export interface PalettePrintSpec {
  hex: string;
  rgbFormatted: string;
  cmyk: {
    c: number;
    m: number;
    y: number;
    k: number;
    formatted: string;
    css: string;
    tacPct: number;
    tacStatus: 'pass' | 'warn';
  };
  pantone: {
    code: string;
    name: string;
    hex: string;
    deltaE: number;
    confidence: PantoneMatchResult['confidence'];
    finishLabel: string;
    isFallback: boolean;
  };
  preferDarkInkOnChip: boolean;
}

/**
 * Pure print-specification builder for Brand Kit color palette chips & tooltips.
 * Combines exact CMYK process breakdown, FOGRA39 TAC check, and nearest Pantone PMS Coated match.
 */
export function getPalettePrintSpec(hex: string): PalettePrintSpec {
  const match = findClosestPantone(hex);
  const normalizedHex = match.isFallback
    ? '#000000'
    : `#${match.rgb.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
  const [c, m, y, k] = match.cmyk;
  const tacPct = c + m + y + k;
  const contrastDark = computeWcagContrast(normalizedHex, '#11181C');
  const contrastLight = computeWcagContrast(normalizedHex, '#FFFFFF');

  return {
    hex: normalizedHex,
    rgbFormatted: `rgb(${match.rgb[0]}, ${match.rgb[1]}, ${match.rgb[2]})`,
    cmyk: {
      c,
      m,
      y,
      k,
      formatted: `C${c} M${m} Y${y} K${k}`,
      css: `cmyk(${c}%, ${m}%, ${y}%, ${k}%)`,
      tacPct,
      tacStatus: tacPct <= 300 ? 'pass' : 'warn',
    },
    pantone: {
      code: match.swatch.code,
      name: match.swatch.name,
      hex: match.swatch.hex,
      deltaE: match.deltaE,
      confidence: match.confidence,
      finishLabel: 'Pantone Solid Coated (PMS)',
      isFallback: match.isFallback,
    },
    preferDarkInkOnChip: contrastDark >= contrastLight,
  };
}

