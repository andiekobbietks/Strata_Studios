/**
 * STRATA STUDIO — Self-Dogfooded Brand Identity & 4 Defensible Logo Variations.
 * Every mark is constructed on an exact 2:1 isometric lattice (26.565 deg pitch)
 * with mathematically parallel edges, uniform negative-space air gaps (surviving
 * 16px favicons and solid #0B0B0B UKIPO monochrome), and pure cubic Bezier paths.
 */

import type { EditionPreset, ProductionSheetMeta, SpotPlateId } from './nostalgiaCrest';
import type { MockupSceneDef, TshirtShadeOption } from './mockupScenes';
import type { BackdropSwatchMeta, SpotPlateUiMeta } from './brandProfiles';
import type { BrandColorSpec, SeparationFilmDef } from '../utils/productionPackExporter';

export const STRATA_BRAND = {
  name: 'Strata Studio',
  subtitle: 'Editable Vector Layer & Brand Production Workbench',
  version: '2.4.0',
};

export const STRATA_UKIPO_PDF_URL =
  '/assets/strata/Strata_Studio_Design_Rights_and_UKIPO_Pack.pdf';

export const STRATA_VECTOR_PATH_COUNT = 24;

export interface StrataLogoVariationMeta {
  id: 'strata-master' | 'strata-seal' | 'strata-monogram' | 'strata-wordmark';
  indexLabel: string;
  name: string;
  role: string;
  primaryUse: string;
  minPrintMm: number;
  minDigitalPx: number;
  geometryRule: string;
  defenseRationale: string;
  svg: string;
}

export const STRATA_BRAND_SWATCHES = [
  { name: 'Carbon Ink', hex: '#0D1114' },
  { name: 'Deep Cypress', hex: '#1C381D' },
  { name: 'Architectural Brass', hex: '#B38B4D' },
  { name: 'Registration Vermilion', hex: '#C4422C' },
  { name: 'Archival Cotton', hex: '#F7F5F0' },
  { name: 'Drafting Slate', hex: '#5B6670' },
  { name: 'Proof Rule Grey', hex: '#D8DCE0' },
  { name: 'Pure White', hex: '#FFFFFF' },
] as const;

export const STRATA_PALETTE_SPECS: BrandColorSpec[] = [
  {
    id: 'carbon-ink',
    name: 'Carbon Ink',
    hex: '#0D1114',
    role: 'Primary emblem foundation, geometric letterforms & UKIPO TM3 monochrome master',
    plateNumber: 1,
  },
  {
    id: 'deep-cypress',
    name: 'Deep Cypress',
    hex: '#1C381D',
    role: 'Signature Strata Studio brand anchor, middle stratum plate & PWA theme colour',
    plateNumber: 2,
  },
  {
    id: 'arch-brass',
    name: 'Architectural Brass',
    hex: '#B38B4D',
    role: 'Central registration datum pin, seal hairline ring & hot-foil monograph ink',
    plateNumber: 3,
  },
  {
    id: 'reg-vermilion',
    name: 'Registration Vermilion',
    hex: '#C4422C',
    role: 'Optical datum tick, proof crosshair accents & clear-space inspection mark',
    plateNumber: 4,
  },
  {
    id: 'archival-cotton',
    name: 'Archival Cotton Paper',
    hex: '#F7F5F0',
    role: 'Museum proof sheet ground & reversed light ink on darkroom exhibition walls',
  },
  {
    id: 'drafting-slate',
    name: 'Drafting Slate',
    hex: '#5B6670',
    role: 'Construction grid callouts, tabular coordinates & micro-technical labels',
  },
  {
    id: 'proof-rule-grey',
    name: 'Proof Rule Grey',
    hex: '#D8DCE0',
    role: 'Archival sheet border hairlines & matte packaging embossing background',
  },
  {
    id: 'pure-white',
    name: 'Pure Registry White',
    hex: '#FFFFFF',
    role: 'Official UKIPO Form TM3 background surface & high-contrast digital proof',
  },
];

export const STRATA_SEPARATION_FILM_DEFS: SeparationFilmDef[] = [
  {
    plate: 'ink',
    plateNumber: 1,
    title: 'Plate 1 · Carbon Ink',
    inkName: 'Carbon Ink',
    hex: '#0D1114',
    filename: 'strata-plate-1-carbon-ink-0D1114',
    description: 'Bottom foundation stratum chevron & primary geometric STRATA wordmark',
  },
  {
    plate: 'green',
    plateNumber: 2,
    title: 'Plate 2 · Deep Cypress',
    inkName: 'Deep Cypress',
    hex: '#1C381D',
    filename: 'strata-plate-2-deep-cypress-1C381D',
    description: 'Top pierced diamond master plate & middle interlocking stratum chevron',
  },
  {
    plate: 'gold',
    plateNumber: 3,
    title: 'Plate 3 · Architectural Brass',
    inkName: 'Architectural Brass',
    hex: '#B38B4D',
    filename: 'strata-plate-3-arch-brass-B38B4D',
    description: 'Central circular registration datum pin & hairline divider rule',
  },
  {
    plate: 'burgundy',
    plateNumber: 4,
    title: 'Plate 4 · Registration Vermilion',
    inkName: 'Registration Vermilion',
    hex: '#C4422C',
    filename: 'strata-plate-4-reg-vermilion-C4422C',
    description: 'Vertical apex datum tick, proof registration crosshairs & edition pin',
  },
];

export const STRATA_SPOT_PLATES: SpotPlateUiMeta[] = [
  {
    id: 'all',
    label: 'All Plates',
    swatch:
      'conic-gradient(#0D1114 0 90deg, #1C381D 90deg 180deg, #B38B4D 180deg 270deg, #C4422C 270deg)',
    hint: 'Full 4-plate Strata Studio composite',
  },
  { id: 'ink', label: 'Carbon Ink', swatch: '#0D1114', hint: 'Plate 1 · #0D1114' },
  { id: 'green', label: 'Deep Cypress', swatch: '#1C381D', hint: 'Plate 2 · #1C381D' },
  { id: 'gold', label: 'Arch. Brass', swatch: '#B38B4D', hint: 'Plate 3 · #B38B4D' },
  { id: 'burgundy', label: 'Vermilion Tick', swatch: '#C4422C', hint: 'Plate 4 · #C4422C' },
];

export const STRATA_BACKDROPS: BackdropSwatchMeta[] = [
  {
    id: 'grid',
    label: 'Transparent grid',
    hint: 'Alpha transparency preview',
    bg: '#FFFFFF',
    checkerboard: true,
  },
  {
    id: 'cotton',
    label: 'Archival cotton',
    hint: '#F7F5F0 gallery proof sheet',
    bg: '#F7F5F0',
    checkerboard: false,
  },
  {
    id: 'white',
    label: 'Pure white',
    hint: '#FFFFFF UKIPO TM3 sheet',
    bg: '#FFFFFF',
    checkerboard: false,
  },
  {
    id: 'carbon',
    label: 'Carbon darkroom',
    hint: '#0D1114 exhibition wall',
    bg: '#0D1114',
    checkerboard: false,
  },
  {
    id: 'cypress',
    label: 'Deep cypress',
    hint: '#1C381D studio anchor',
    bg: '#1C381D',
    checkerboard: false,
  },
  {
    id: 'slate',
    label: 'Drafting slate',
    hint: '#2A333B technical proof',
    bg: '#2A333B',
    checkerboard: false,
  },
];

// ---------------------------------------------------------------------------
// PURE GEOMETRIC VECTOR PATHS (Exact 2:1 Isometric Lattice, 26.565 deg)
// ViewBox standard for all Strata marks: 800 x 640 (center X = 400)
// ---------------------------------------------------------------------------

/** Top Master Diamond Plate with pierced circular registration aperture (even-odd) */
export const STRATA_EMBLEM_TOP_PLATE_PATH =
  'M 400 100 L 540 170 L 400 240 L 260 170 Z M 422 170 C 422 182.15 412.15 192 400 192 C 387.85 192 378 182.15 378 170 C 378 157.85 387.85 148 400 148 C 412.15 148 422 157.85 422 170 Z';

/** Middle Stratum Chevron Ribbon (18u air gap below top plate, 22u solid thickness) */
export const STRATA_EMBLEM_MID_CHEVRON_PATH =
  'M 260 218 L 400 288 L 540 218 L 540 242 L 400 312 L 260 242 Z';

/** Bottom Foundation Stratum Chevron Ribbon (20u air gap below mid plate, 22u thickness) */
export const STRATA_EMBLEM_BASE_CHEVRON_PATH =
  'M 260 272 L 400 342 L 540 272 L 540 296 L 400 366 L 260 296 Z';

/** Central Architectural Brass Datum Pin (pure cubic Bezier circle, r = 9) */
export const STRATA_EMBLEM_DATUM_PIN_PATH =
  'M 409 170 C 409 174.97 404.97 179 400 179 C 395.03 179 391 174.97 391 170 C 391 165.03 395.03 161 400 161 C 404.97 161 409 165.03 409 170 Z';

/** Apex Registration Vermilion Crosshair Tick (top & bottom alignment axes) */
export const STRATA_EMBLEM_APEX_TICK_PATH =
  'M 398.5 64 L 401.5 64 L 401.5 84 L 398.5 84 Z';
export const STRATA_EMBLEM_BASE_TICK_PATH =
  'M 398.5 382 L 401.5 382 L 401.5 402 L 398.5 402 Z';

/** Horizontal Precision Divider Rule (Brass foil line flanking centered diamond) */
export const STRATA_RULE_LEFT_PATH = 'M 250 499 L 386 499 L 386 501 L 250 501 Z';
export const STRATA_RULE_RIGHT_PATH = 'M 414 499 L 550 499 L 550 501 L 414 501 Z';
export const STRATA_RULE_DIAMOND_PATH = 'M 400 493 L 407 500 L 400 507 L 393 500 Z';

/**
 * Pure Vector Geometric Outlines for "STRATA" (zero font-substitution risk in PDF/UKIPO!).
 * Baseline y = 480, cap height = 46 (y = 434..480), stroke width = 8.5, tracked cleanly
 * across x = 250..550 (exact width = 300, optically matched to the 280u emblem width).
 */
export const STRATA_WORDMARK_VECTOR_PATHS: string[] = [
  // S (x: 250..286)
  'M 285 443 L 260 443 L 259 452 L 285 452 L 286 480 L 250 480 L 250 471 L 276 471 L 276 461 L 250 461 L 250 434 L 285 434 Z',
  // T (x: 300..338)
  'M 300 434 L 338 434 L 338 443 L 323.5 443 L 323.5 480 L 314.5 480 L 314.5 443 L 300 443 Z',
  // R (x: 352..390) - outer + inner counter (even-odd)
  'M 352 434 L 381 434 L 389 442 L 389 453 L 380 460 L 391 480 L 380 480 L 370 461 L 361 461 L 361 480 L 352 480 Z M 361 443 L 361 452 L 379 452 L 379 443 Z',
  // A (x: 404..446) - outer + inner triangle counter (even-odd)
  'M 421 434 L 429 434 L 446 480 L 436 480 L 432 469 L 418 469 L 414 480 L 404 480 Z M 425 445 L 420.5 460 L 429.5 460 Z',
  // T (x: 458..496)
  'M 458 434 L 496 434 L 496 443 L 481.5 443 L 481.5 480 L 472.5 480 L 472.5 443 L 458 443 Z',
  // A (x: 508..550) - outer + inner triangle counter (even-odd)
  'M 525 434 L 533 434 L 550 480 L 540 480 L 536 469 L 522 469 L 518 480 L 508 480 Z M 529 445 L 524.5 460 L 533.5 460 Z',
];

/** Exact pure vector path for circular seal rings */
function makeCirclePath(cx: number, cy: number, r: number): string {
  const k = r * 0.55228475;
  return [
    `M ${cx + r} ${cy}`,
    `C ${cx + r} ${cy + k} ${cx + k} ${cy + r} ${cx} ${cy + r}`,
    `C ${cx - k} ${cy + r} ${cx - r} ${cy + k} ${cx - r} ${cy}`,
    `C ${cx - r} ${cy - k} ${cx - k} ${cy - r} ${cx} ${cy - r}`,
    `C ${cx + k} ${cy - r} ${cx + r} ${cy - k} ${cx + r} ${cy}`,
    'Z',
  ].join(' ');
}

export const STRATA_SEAL_OUTER_RING = makeCirclePath(400, 316, 212);
export const STRATA_SEAL_INNER_RING = makeCirclePath(400, 316, 178);

/** Variation 03: Folded Isometric Ribbon "S" Monogram (pure geometric interlocking planes) */
export const STRATA_MONOGRAM_UPPER_PATH =
  'M 488 158 L 368 158 L 314 212 L 314 258 L 434 258 L 468 224 L 368 224 L 368 202 L 488 202 Z';
export const STRATA_MONOGRAM_LOWER_PATH =
  'M 312 368 L 432 368 L 486 314 L 486 268 L 366 268 L 332 302 L 432 302 L 432 324 L 312 324 Z';
export const STRATA_MONOGRAM_PIN_PATH =
  'M 400 249 L 414 263 L 400 277 L 386 263 Z';

// ---------------------------------------------------------------------------
// 4 STANDALONE GALLERY-READY VARIATION SVGs (800 x 640 viewBox)
// ---------------------------------------------------------------------------

/** Variation 01 — Master Monolith Emblem + Geometric Wordmark (Exact Vector) */
export const STRATA_EXACT_VECTOR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 640" fill="none">
  <g id="layer-backing" data-layer-label="Archival Cotton Backing" data-plate="backing" opacity="0">
    <rect x="130" y="34" width="540" height="572" rx="12" fill="#F7F5F0" stroke="#D8DCE0" stroke-width="2" />
  </g>
  <g id="layer-reg-ticks" data-layer-label="Registration Datum Ticks" data-plate="burgundy">
    <path d="${STRATA_EMBLEM_APEX_TICK_PATH}" fill="#C4422C" />
    <path d="${STRATA_EMBLEM_BASE_TICK_PATH}" fill="#C4422C" />
  </g>
  <g id="layer-stratum-base" data-layer-label="Stratum III · Foundation Plate" data-plate="ink">
    <path d="${STRATA_EMBLEM_BASE_CHEVRON_PATH}" fill="#0D1114" />
  </g>
  <g id="layer-stratum-mid" data-layer-label="Stratum II · Separation Plate" data-plate="green">
    <path d="${STRATA_EMBLEM_MID_CHEVRON_PATH}" fill="#1C381D" />
  </g>
  <g id="layer-stratum-top" data-layer-label="Stratum I · Master Proof Plate" data-plate="green">
    <path d="${STRATA_EMBLEM_TOP_PLATE_PATH}" fill="#1C381D" fill-rule="evenodd" />
  </g>
  <g id="layer-datum-pin" data-layer-label="Brass Datum Aperture Pin" data-plate="gold">
    <path d="${STRATA_EMBLEM_DATUM_PIN_PATH}" fill="#B38B4D" />
  </g>
  <g id="layer-wordmark-strata" data-layer-label="Wordmark: STRATA (Vector Paths)" data-plate="ink">
    ${STRATA_WORDMARK_VECTOR_PATHS.map((d) => `<path d="${d}" fill="#0D1114" fill-rule="evenodd" />`).join('\n    ')}
  </g>
  <g id="layer-brass-rule" data-layer-label="Architectural Brass Hairline Rule" data-plate="gold">
    <path d="${STRATA_RULE_LEFT_PATH}" fill="#B38B4D" />
    <path d="${STRATA_RULE_RIGHT_PATH}" fill="#B38B4D" />
    <path d="${STRATA_RULE_DIAMOND_PATH}" fill="#B38B4D" />
  </g>
  <g id="layer-subtitle-studio" data-layer-label="Sub-label: STUDIO" data-plate="ink">
    <text data-text-id="text-strata-studio" x="400" y="534" text-anchor="middle" font-family="'Inter', 'Helvetica Neue', Arial, sans-serif" font-size="22" font-weight="400" letter-spacing="14" fill="#0D1114">STUDIO</text>
  </g>
  <g id="layer-colophon" data-layer-label="Colophon: Vector Foundry" data-plate="green">
    <text data-text-id="text-strata-colophon" x="400" y="566" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="10.5" font-weight="500" letter-spacing="3" fill="#5B6670">VECTOR FOUNDRY · EST. 2026</text>
  </g>
</svg>`;

/** Editable-text companion version (live <text> nodes for fast copy edits) */
export const STRATA_EDITABLE_TEXT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 640" fill="none">
  <g id="layer-backing" data-layer-label="Archival Cotton Backing" data-plate="backing" opacity="0">
    <rect x="130" y="34" width="540" height="572" rx="12" fill="#F7F5F0" stroke="#D8DCE0" stroke-width="2" />
  </g>
  <g id="layer-reg-ticks" data-layer-label="Registration Datum Ticks" data-plate="burgundy">
    <path d="${STRATA_EMBLEM_APEX_TICK_PATH}" fill="#C4422C" />
    <path d="${STRATA_EMBLEM_BASE_TICK_PATH}" fill="#C4422C" />
  </g>
  <g id="layer-stratum-base" data-layer-label="Stratum III · Foundation Plate" data-plate="ink">
    <path d="${STRATA_EMBLEM_BASE_CHEVRON_PATH}" fill="#0D1114" />
  </g>
  <g id="layer-stratum-mid" data-layer-label="Stratum II · Separation Plate" data-plate="green">
    <path d="${STRATA_EMBLEM_MID_CHEVRON_PATH}" fill="#1C381D" />
  </g>
  <g id="layer-stratum-top" data-layer-label="Stratum I · Master Proof Plate" data-plate="green">
    <path d="${STRATA_EMBLEM_TOP_PLATE_PATH}" fill="#1C381D" fill-rule="evenodd" />
  </g>
  <g id="layer-datum-pin" data-layer-label="Brass Datum Aperture Pin" data-plate="gold">
    <path d="${STRATA_EMBLEM_DATUM_PIN_PATH}" fill="#B38B4D" />
  </g>
  <g id="layer-wordmark-strata" data-layer-label="Wordmark: STRATA" data-plate="ink">
    <text data-text-id="text-strata-wordmark" x="400" y="482" text-anchor="middle" font-family="'Inter', 'Helvetica Neue', Arial, sans-serif" font-size="64" font-weight="800" letter-spacing="14" fill="#0D1114">STRATA</text>
  </g>
  <g id="layer-brass-rule" data-layer-label="Architectural Brass Hairline Rule" data-plate="gold">
    <path d="${STRATA_RULE_LEFT_PATH}" fill="#B38B4D" />
    <path d="${STRATA_RULE_RIGHT_PATH}" fill="#B38B4D" />
    <path d="${STRATA_RULE_DIAMOND_PATH}" fill="#B38B4D" />
  </g>
  <g id="layer-subtitle-studio" data-layer-label="Sub-label: STUDIO" data-plate="ink">
    <text data-text-id="text-strata-studio" x="400" y="534" text-anchor="middle" font-family="'Inter', 'Helvetica Neue', Arial, sans-serif" font-size="22" font-weight="400" letter-spacing="14" fill="#0D1114">STUDIO</text>
  </g>
  <g id="layer-colophon" data-layer-label="Colophon: Vector Foundry" data-plate="green">
    <text data-text-id="text-strata-colophon" x="400" y="566" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="10.5" font-weight="500" letter-spacing="3" fill="#5B6670">VECTOR FOUNDRY · EST. 2026</text>
  </g>
</svg>`;

/** Variation 02 — Architectural Proof Seal / Registration Stamp */
export const STRATA_SEAL_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 640" fill="none">
  <g id="seal-rings">
    <path d="${STRATA_SEAL_OUTER_RING}" stroke="#0D1114" stroke-width="4" />
    <path d="${STRATA_SEAL_INNER_RING}" stroke="#B38B4D" stroke-width="1.8" stroke-dasharray="6 5" />
  </g>
  <g id="seal-crosshairs" stroke="#C4422C" stroke-width="2.5">
    <line x1="400" y1="80" x2="400" y2="122" />
    <line x1="400" y1="510" x2="400" y2="552" />
    <line x1="164" y1="316" x2="206" y2="316" />
    <line x1="594" y1="316" x2="636" y2="316" />
  </g>
  <g transform="translate(208 198) scale(0.48)">
    <path d="${STRATA_EMBLEM_BASE_CHEVRON_PATH}" fill="#0D1114" />
    <path d="${STRATA_EMBLEM_MID_CHEVRON_PATH}" fill="#1C381D" />
    <path d="${STRATA_EMBLEM_TOP_PLATE_PATH}" fill="#1C381D" fill-rule="evenodd" />
    <path d="${STRATA_EMBLEM_DATUM_PIN_PATH}" fill="#B38B4D" />
  </g>
  <text x="400" y="212" text-anchor="middle" font-family="'Inter', sans-serif" font-size="14" font-weight="700" letter-spacing="5" fill="#0D1114">STRATA STUDIO</text>
  <text x="400" y="426" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="600" letter-spacing="3" fill="#5B6670">UKIPO · PROOF</text>
</svg>`;

/** Variation 03 — Folded Isometric Ribbon "S" Monogram */
export const STRATA_MONOGRAM_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 640" fill="none">
  <path d="${STRATA_MONOGRAM_UPPER_PATH}" fill="#1C381D" />
  <path d="${STRATA_MONOGRAM_LOWER_PATH}" fill="#0D1114" />
  <path d="${STRATA_MONOGRAM_PIN_PATH}" fill="#B38B4D" />
  <line x1="296" y1="263" x2="366" y2="263" stroke="#C4422C" stroke-width="2" />
  <line x1="434" y1="263" x2="504" y2="263" stroke="#C4422C" stroke-width="2" />
  <g transform="translate(0 18)">
    ${STRATA_WORDMARK_VECTOR_PATHS.map((d) => `<path d="${d}" fill="#0D1114" fill-rule="evenodd" />`).join('\n    ')}
  </g>
  <text x="400" y="540" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="11" letter-spacing="4" fill="#5B6670">MONOGRAM · VAR. 03</text>
</svg>`;

/** Variation 04 — Horizontal Exhibition & Header Gallery Wordmark */
export const STRATA_WORDMARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 640" fill="none">
  <g transform="translate(-52 192) scale(0.56)">
    <path d="${STRATA_EMBLEM_APEX_TICK_PATH}" fill="#C4422C" />
    <path d="${STRATA_EMBLEM_BASE_CHEVRON_PATH}" fill="#0D1114" />
    <path d="${STRATA_EMBLEM_MID_CHEVRON_PATH}" fill="#1C381D" />
    <path d="${STRATA_EMBLEM_TOP_PLATE_PATH}" fill="#1C381D" fill-rule="evenodd" />
    <path d="${STRATA_EMBLEM_DATUM_PIN_PATH}" fill="#B38B4D" />
    <path d="${STRATA_EMBLEM_BASE_TICK_PATH}" fill="#C4422C" />
  </g>
  <line x1="296" y1="244" x2="296" y2="396" stroke="#B38B4D" stroke-width="3" />
  <g transform="translate(106 -140)">
    ${STRATA_WORDMARK_VECTOR_PATHS.map((d) => `<path d="${d}" fill="#0D1114" fill-rule="evenodd" />`).join('\n    ')}
  </g>
  <text x="358" y="384" font-family="'Inter', sans-serif" font-size="22" font-weight="400" letter-spacing="13" fill="#1C381D">STUDIO</text>
  <rect x="656" y="370" width="24" height="5" fill="#C4422C" />
</svg>`;

export const STRATA_LOGO_VARIATIONS: StrataLogoVariationMeta[] = [
  {
    id: 'strata-master',
    indexLabel: 'VAR. 01',
    name: 'Monolith Emblem & Lockup',
    role: 'Primary Master Mark',
    primaryUse: 'UKIPO Series Mark 1, brand cover, apparel chest, hero signage',
    minPrintMm: 18,
    minDigitalPx: 48,
    geometryRule: 'Exact 2:1 isometric lattice (26.565 deg) · 18–20u optical air gaps',
    defenseRationale:
      'Three stacked plates literally enact what Strata Studio does: decompose one flat image into independent, registration-locked vector strata. Open V-chevrons keep all three planes distinct even in solid #0B0B0B UKIPO monochrome.',
    svg: STRATA_EXACT_VECTOR_SVG,
  },
  {
    id: 'strata-seal',
    indexLabel: 'VAR. 02',
    name: 'Architectural Proof Seal',
    role: 'Audit & Authenticity Stamp',
    primaryUse: 'PDF colophons, blind-deboss packaging, sleeve patches, certificates',
    minPrintMm: 22,
    minDigitalPx: 56,
    geometryRule: 'Concentric r=212 / r=178 rings · 4 cardinal printer crosshairs',
    defenseRationale:
      'Borrows the historical visual authority of Swiss press registration proofs and museum collection stamps. Signals forensic print accuracy and IP audit readiness on official handoff documents.',
    svg: STRATA_SEAL_SVG,
  },
  {
    id: 'strata-monogram',
    indexLabel: 'VAR. 03',
    name: 'Folded Ribbon "S" Monogram',
    role: 'Compact App Icon & Favicon',
    primaryUse: '16–32px favicons, PWA home-screen badges, enamel pins, avatars',
    minPrintMm: 8,
    minDigitalPx: 16,
    geometryRule: 'Dual interlocking ribbons · uniform 10u split channel + 45 deg datum',
    defenseRationale:
      'Distills the brand into a single initial "S" folded into front/back planes separated by a crisp cut line — surviving ultra-small rasterization on watch faces, tabs, and mobile launchers without stroke collapse.',
    svg: STRATA_MONOGRAM_SVG,
  },
  {
    id: 'strata-wordmark',
    indexLabel: 'VAR. 04',
    name: 'Horizontal Gallery Wordmark',
    role: 'Wide Header & Fascia Lockup',
    primaryUse: 'App top bar, exhibition fascia, stationery headers, press banners',
    minPrintMm: 28,
    minDigitalPx: 96,
    geometryRule: 'Emblem : divider : wordmark optically locked to cap-height baseline',
    defenseRationale:
      'Balances vertical architectural weight on the left with disciplined wide-tracked letterforms on the right, bridged by an Architectural Brass hairline rule for calm, museum-grade typographic hierarchy.',
    svg: STRATA_WORDMARK_SVG,
  },
];

export const STRATA_EDITION_PRESETS: EditionPreset[] = [
  {
    id: 'billboard-full',
    sheetNumber: 1,
    label: 'Archival Cotton Master',
    subtitle: 'Full 4-plate spot colours on gallery proof stock',
    canvasBg: '#F7F5F0',
    checkerboard: false,
    backingVisible: false,
    backingColor: '#F7F5F0',
    monochromeInk: null,
    wireframe: false,
    dropShadowVisible: false,
  },
  {
    id: 'storefront-green',
    sheetNumber: 2,
    label: 'Framed Proof Plaque',
    subtitle: 'Archival Cotton backing card for dark surfaces',
    canvasBg: '#1C381D',
    checkerboard: false,
    backingVisible: true,
    backingColor: '#F7F5F0',
    monochromeInk: null,
    wireframe: false,
    dropShadowVisible: false,
  },
  {
    id: 'tee-forest',
    sheetNumber: 3,
    label: 'Reversed on Carbon',
    subtitle: 'High-contrast Cotton & Brass on #0D1114 darkroom wall',
    canvasBg: '#0D1114',
    checkerboard: false,
    backingVisible: false,
    backingColor: '#F7F5F0',
    monochromeInk: '#F7F5F0',
    wireframe: false,
    dropShadowVisible: false,
  },
  {
    id: 'tee-burgundy',
    sheetNumber: 4,
    label: 'Registration Vermilion Edition',
    subtitle: 'Monochrome proof stamp ink (#C4422C)',
    canvasBg: '#F7F5F0',
    checkerboard: false,
    backingVisible: false,
    backingColor: '#F7F5F0',
    monochromeInk: '#C4422C',
    wireframe: false,
    dropShadowVisible: false,
  },
  {
    id: 'tee-charcoal-gold',
    sheetNumber: 5,
    label: 'Architectural Brass Foil',
    subtitle: 'Hot-foil stamping preview (#B38B4D) on obsidian',
    canvasBg: '#0D1114',
    checkerboard: false,
    backingVisible: false,
    backingColor: '#F7F5F0',
    monochromeInk: '#B38B4D',
    wireframe: false,
    dropShadowVisible: false,
  },
  {
    id: 'tee-ecru',
    sheetNumber: 6,
    label: 'Single-Plate Deep Cypress',
    subtitle: '1-colour screenprint / letterpress (#1C381D)',
    canvasBg: '#FFFFFF',
    checkerboard: false,
    backingVisible: false,
    backingColor: '#FFFFFF',
    monochromeInk: '#1C381D',
    wireframe: false,
    dropShadowVisible: false,
  },
  {
    id: 'spot-plates',
    sheetNumber: 7,
    label: '4-Plate Separation Inspection',
    subtitle: 'Pure solid black film exposure audit view',
    canvasBg: '#FFFFFF',
    checkerboard: false,
    backingVisible: false,
    backingColor: '#FFFFFF',
    monochromeInk: '#000000',
    wireframe: false,
    dropShadowVisible: false,
  },
  {
    id: 'wireframe',
    sheetNumber: 8,
    label: 'Pure Bezier Wireframe Audit',
    subtitle: '0.35pt CAD outline · zero embedded rasters',
    canvasBg: '#FFFFFF',
    checkerboard: false,
    backingVisible: false,
    backingColor: '#FFFFFF',
    monochromeInk: null,
    wireframe: true,
    dropShadowVisible: false,
  },
  {
    id: 'ukipo-bw',
    sheetNumber: 9,
    label: 'UKIPO TM3 Solid Monochrome',
    subtitle: 'Statutory 80×80mm solid #0B0B0B filing mark',
    canvasBg: '#FFFFFF',
    checkerboard: false,
    backingVisible: false,
    backingColor: '#FFFFFF',
    monochromeInk: '#0B0B0B',
    wireframe: false,
    dropShadowVisible: false,
  },
];

export const STRATA_PRODUCTION_SHEETS: ProductionSheetMeta[] = [
  {
    pageNumber: 1,
    shortTitle: 'Master Lockup',
    fullTitle: 'Sheet 1 · Master Primary Lockup (Full Spot Colour)',
    spec: 'Variation 01 Monolith Emblem with printer colour bar & crop marks',
    presetId: 'billboard-full',
    recommendedPrompt: 'Strata Studio geometric layered vector emblem on archival cotton stock',
    aspectRatio: '3:4',
  },
  {
    pageNumber: 2,
    shortTitle: 'Darkroom Reversal',
    fullTitle: 'Sheet 2 · Reversed Darkroom Exhibition Sheet',
    spec: 'WCAG AAA contrast test on #0D1114 Carbon Ink wall',
    presetId: 'tee-forest',
    recommendedPrompt: 'Minimalist reversed Strata Studio emblem on matte charcoal gallery wall',
    aspectRatio: '3:4',
  },
  {
    pageNumber: 3,
    shortTitle: 'Construction Grid',
    fullTitle: 'Sheet 3 · Mathematical 2:1 Lattice & Clear-Space Law',
    spec: 'Isometric ratios, 1X exclusion zone & optical center crosshair',
    presetId: 'billboard-full',
    recommendedPrompt: 'Architectural logo construction grid with isometric 26.5 degree guides',
    aspectRatio: '3:4',
  },
  {
    pageNumber: 4,
    shortTitle: '4 Logo Variations',
    fullTitle: 'Sheet 4 · Complete 4-Mark Gallery Identity Matrix',
    spec: 'Monolith, Seal, Folded-Ribbon S Monogram & Horizontal Wordmark',
    presetId: 'billboard-full',
    recommendedPrompt: 'Four geometric identity logo variations arranged in a 2x2 Swiss grid',
    aspectRatio: '3:4',
  },
  {
    pageNumber: 5,
    shortTitle: 'Spot Separations',
    fullTitle: 'Sheet 5 · 4-Plate Spot Separation Exposure Films',
    spec: 'Carbon, Deep Cypress, Brass & Vermilion 100% K exposure films',
    presetId: 'spot-plates',
    recommendedPrompt: 'Four-plate screenprint spot colour film separation sheet',
    aspectRatio: '3:4',
  },
  {
    pageNumber: 6,
    shortTitle: 'Colour & WCAG',
    fullTitle: 'Sheet 6 · HEX, CMYK, Pantone PMS & WCAG 2.1 Audit',
    spec: 'Full print/digital colour tolerances & contrast verification matrix',
    presetId: 'billboard-full',
    recommendedPrompt: 'Editorial print colour specification sheet with CMYK and Pantone codes',
    aspectRatio: '3:4',
  },
  {
    pageNumber: 7,
    shortTitle: 'Min-Size Ladder',
    fullTitle: 'Sheet 7 · Optical Scaling & Minimum-Size Legibility',
    spec: 'Live vector proofs at 64mm, 32mm, 16mm, 10mm & 5mm',
    presetId: 'tee-ecru',
    recommendedPrompt: 'Optical minimum size logo reproduction ladder chart',
    aspectRatio: '3:4',
  },
  {
    pageNumber: 8,
    shortTitle: 'Wireframe Audit',
    fullTitle: 'Sheet 8 · Pure Cubic Bezier Wireframe & Provenance',
    spec: '0.35pt CAD outline proof, path counts & zero-raster audit log',
    presetId: 'wireframe',
    recommendedPrompt: 'Pure vector wireframe blueprint showing clean Bezier geometry',
    aspectRatio: '3:4',
  },
  {
    pageNumber: 9,
    shortTitle: 'UKIPO TM3',
    fullTitle: 'Sheet 9 · Official UKIPO Form TM3 Filing Sheet',
    spec: 'Statutory 80×80mm solid #0B0B0B Series of 2 filing marks',
    presetId: 'ukipo-bw',
    recommendedPrompt: 'Pure solid black monochrome trademark filing emblem on white paper',
    aspectRatio: '3:4',
  },
];

export const STRATA_APPAREL_SHADES: TshirtShadeOption[] = [
  {
    id: 'ecru',
    label: 'Archival Cotton',
    hex: '#F7F5F0',
    tintOverlay: null,
    tintBlendMode: 'multiply',
    tintOpacity: 0,
    recommendedPreset: 'billboard-full',
    inkNote: '4-plate full spot colour on unbleached gallery cotton',
  },
  {
    id: 'charcoal',
    label: 'Carbon Ink',
    hex: '#0D1114',
    tintOverlay: '#0D1114',
    tintBlendMode: 'multiply',
    tintOpacity: 0.82,
    recommendedPreset: 'tee-forest',
    inkNote: 'Reversed Archival Cotton & Brass foil ink on obsidian',
  },
  {
    id: 'forest',
    label: 'Deep Cypress',
    hex: '#1C381D',
    tintOverlay: '#1C381D',
    tintBlendMode: 'multiply',
    tintOpacity: 0.72,
    recommendedPreset: 'tee-charcoal-gold',
    inkNote: 'Hot-foil Architectural Brass emblem on studio cypress',
  },
  {
    id: 'burgundy',
    label: 'Vermilion Proof',
    hex: '#C4422C',
    tintOverlay: '#C4422C',
    tintBlendMode: 'multiply',
    tintOpacity: 0.72,
    recommendedPreset: 'tee-forest',
    inkNote: 'Crisp cotton-white reversed print on registration red',
  },
];

export const STRATA_MOCKUP_SCENES: MockupSceneDef[] = [
  {
    id: 'sharon-lookbook',
    label: 'Audit Monograph Cover',
    shortLabel: 'Monograph',
    subtitle: 'Archival matte A4 print book · Deep Cypress & Carbon ink',
    imageSrc: '/src/assets/images/sharon_lookbook_cover_1797541324927.jpg',
    defaultPreset: 'billboard-full',
    placement: { centerX: 50, centerY: 48, widthPct: 36 },
    blendMode: 'multiply',
    crestOpacity: 0.94,
    shadowStyle: 'none',
    hubCategory: 'editorial-web',
    collectionTag: 'Strata Identity',
  },
  {
    id: 'sharon-gallery-wall',
    label: 'Gallery Exhibition Wall',
    shortLabel: 'Gallery Wall',
    subtitle: 'Concrete & plaster architectural signage proof',
    imageSrc: '/src/assets/images/sharon_gallery_wall_1797541323533.jpg',
    defaultPreset: 'billboard-full',
    placement: { centerX: 48.8, centerY: 42.5, widthPct: 26 },
    blendMode: 'multiply',
    crestOpacity: 0.9,
    shadowStyle: 'none',
    hubCategory: 'editorial-web',
    collectionTag: 'Strata Identity',
  },
  {
    id: 'sharon-tote',
    label: 'Archival Canvas Tote',
    shortLabel: 'Canvas Tote',
    subtitle: 'Unbleached organic cotton carryall · Deep Cypress print',
    imageSrc: '/src/assets/images/sharon_editorial_tote_1797541324296.jpg',
    defaultPreset: 'tee-ecru',
    placement: { centerX: 50.5, centerY: 61.5, widthPct: 27 },
    blendMode: 'multiply',
    crestOpacity: 0.9,
    shadowStyle: 'none',
    hubCategory: 'bags-gear',
    collectionTag: 'Strata Identity',
  },
  {
    id: 'sharon-crewneck',
    label: 'Studio Heavyweight Crewneck',
    shortLabel: 'Crewneck',
    subtitle: 'Heavyweight cotton fleece · front chest emblem',
    imageSrc: '/src/assets/images/sharon_studio_crewneck_1797541325163.jpg',
    defaultPreset: 'billboard-full',
    placement: { centerX: 50, centerY: 47, widthPct: 30 },
    blendMode: 'multiply',
    crestOpacity: 0.92,
    shadowStyle: 'none',
    isApparel: true,
    hubCategory: 'apparel-retail',
    collectionTag: 'Strata Identity',
  },
];
