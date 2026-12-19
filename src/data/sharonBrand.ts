import type {
  EditionPreset,
  ProductionSheetMeta,
  SpotPlateId,
} from './nostalgiaCrest';
import type { MockupSceneDef, TshirtShadeOption } from './mockupScenes';
import type { BrandColorSpec, SeparationFilmDef } from '../utils/productionPackExporter';
import {
  SHARON_KS_MONOGRAM_PATH,
  SHARON_VECTOR_LOOP_COUNT,
  SHARON_WORDMARK_FIRST_PATH,
  SHARON_WORDMARK_LAST_PATH,
} from './sharonVectorPaths';

export const SHARON_UKIPO_PDF_URL =
  '/assets/sharon/Sharon_Kostini_Design_Rights_and_UKIPO_Pack.pdf';

export const SHARON_REFERENCE_PDF_URL =
  '/assets/aistudio/Sharonkostini_09431469.pdf';

export const SHARON_VECTOR_PATH_COUNT = SHARON_VECTOR_LOOP_COUNT + 6;

export const SHARON_BRAND_SWATCHES = [
  { name: 'Jet Obsidian', hex: '#0B0B0B' },
  { name: 'Espresso Ink', hex: '#141210' },
  { name: 'Burnt Sienna', hex: '#9E5A27' },
  { name: 'Champagne Gold', hex: '#D6B46C' },
  { name: 'Gallery Linen', hex: '#FAF7F2' },
  { name: 'Natural Canvas', hex: '#F4EFE6' },
  { name: 'Soft Stone', hex: '#E4DCD1' },
  { name: 'Pure White', hex: '#FFFFFF' },
] as const;

export const SHARON_PALETTE_SPECS: BrandColorSpec[] = [
  {
    id: 'jet-obsidian',
    name: 'Jet Obsidian',
    hex: '#0B0B0B',
    role: 'Primary brand ink · interlocking serif KS monogram & UKIPO monochrome master',
    plateNumber: 1,
  },
  {
    id: 'espresso-ink',
    name: 'Espresso Charcoal',
    hex: '#141210',
    role: 'Geometric wordmark ink (SHARON KOSTINI) & luxury apparel garment base',
    plateNumber: 2,
  },
  {
    id: 'burnt-sienna',
    name: 'Shade of Beauty Sienna',
    hex: '#9E5A27',
    role: 'Signature editorial accent · architectural gallery frame & Creative Plug footer',
    plateNumber: 3,
  },
  {
    id: 'champagne-gold',
    name: 'Champagne Gold',
    hex: '#D6B46C',
    role: 'Hot-foil hairline divider, monogram diamond & luxury monograph metallic ink',
    plateNumber: 4,
  },
  {
    id: 'gallery-linen',
    name: 'Gallery Linen Backing',
    hex: '#FAF7F2',
    role: 'Warm off-white editorial badge backing for dark exhibition signage & lookbooks',
  },
  {
    id: 'natural-canvas',
    name: 'Natural Organic Canvas',
    hex: '#F4EFE6',
    role: 'Heavyweight unbleached cotton tote bag & studio crewneck ground',
  },
  {
    id: 'soft-stone',
    name: 'Soft Stone Shadow',
    hex: '#DFD6C8',
    role: 'Subtle monogram relief offset (stripped cleanly on apparel, wireframe & UKIPO)',
  },
  {
    id: 'pure-gallery-white',
    name: 'Pure Gallery White',
    hex: '#FFFFFF',
    role: 'Exhibition wall surface & reversed apparel ink on Shade of Beauty Sienna',
  },
];

export const SHARON_SEPARATION_FILM_DEFS: SeparationFilmDef[] = [
  {
    plate: 'ink',
    plateNumber: 1,
    title: 'Plate 1 · Obsidian Monogram',
    inkName: 'Jet Obsidian',
    hex: '#0B0B0B',
    filename: 'sharon-plate-1-obsidian-monogram-0B0B0B',
    description: 'Interlocking serif KS monogram compound cubic Bezier paths',
  },
  {
    plate: 'green',
    plateNumber: 2,
    title: 'Plate 2 · Wordmark Ink',
    inkName: 'Espresso Charcoal',
    hex: '#141210',
    filename: 'sharon-plate-2-wordmark-ink-141210',
    description: 'SHARON KOSTINI geometric uppercase wordmark lettering',
  },
  {
    plate: 'burgundy',
    plateNumber: 3,
    title: 'Plate 3 · Burnt Sienna Frame',
    inkName: 'Shade of Beauty Sienna',
    hex: '#9E5A27',
    filename: 'sharon-plate-3-burnt-sienna-9E5A27',
    description: 'Double-hairline architectural gallery frame & corner border',
  },
  {
    plate: 'gold',
    plateNumber: 4,
    title: 'Plate 4 · Champagne Gold Foil',
    inkName: 'Champagne Gold',
    hex: '#D6B46C',
    filename: 'sharon-plate-4-champagne-gold-D6B46C',
    description: 'Signature horizontal divider rule & centered diamond accent',
  },
];

export const SHARON_SPOT_PLATES: Array<{
  id: SpotPlateId;
  label: string;
  swatch: string;
  hint: string;
}> = [
  { id: 'all', label: 'All Plates', swatch: 'conic-gradient(#0B0B0B 0 90deg, #141210 90deg 180deg, #9E5A27 180deg 270deg, #D6B46C 270deg)', hint: 'Full composite artwork' },
  { id: 'ink', label: 'Obsidian KS', swatch: '#0B0B0B', hint: 'Plate 1 · #0B0B0B interlocking KS monogram' },
  { id: 'green', label: 'Wordmark', swatch: '#141210', hint: 'Plate 2 · #141210 SHARON KOSTINI lettering' },
  { id: 'burgundy', label: 'Burnt Sienna', swatch: '#9E5A27', hint: 'Plate 3 · #9E5A27 architectural gallery frame' },
  { id: 'gold', label: 'Champagne Gold', swatch: '#D6B46C', hint: 'Plate 4 · #D6B46C hot-foil divider & diamond' },
];

export const SHARON_BACKDROPS = [
  { id: 'grid', label: 'Transparent grid', hint: 'Alpha transparency preview', bg: '#FFFFFF', checkerboard: true },
  { id: 'white', label: 'Gallery white', hint: '#FFFFFF exhibition proof', bg: '#FFFFFF', checkerboard: false },
  { id: 'obsidian', label: 'Jet obsidian', hint: '#0B0B0B studio crewneck', bg: '#0B0B0B', checkerboard: false },
  { id: 'sienna', label: 'Burnt sienna', hint: '#9E5A27 Shade of Beauty', bg: '#9E5A27', checkerboard: false },
  { id: 'espresso', label: 'Espresso charcoal', hint: '#141210 monograph foil', bg: '#141210', checkerboard: false },
  { id: 'linen', label: 'Natural linen', hint: '#F4EFE6 cotton tote', bg: '#F4EFE6', checkerboard: false },
] as const;

export const SHARON_EDITION_PRESETS: EditionPreset[] = [
  {
    id: 'billboard-full',
    sheetNumber: 1,
    label: 'Master Editorial Lockup',
    subtitle: 'Transparent exterior · Obsidian, Sienna & Gold',
    canvasBg: '#FFFFFF',
    checkerboard: true,
    backingVisible: false,
    backingColor: '#FAF7F2',
    monochromeInk: null,
    wireframe: false,
    dropShadowVisible: false,
  },
  {
    id: 'storefront-green',
    sheetNumber: 2,
    label: 'Gallery Signage Badge',
    subtitle: 'Linen #FAF7F2 plaque on #9E5A27 Burnt Sienna',
    canvasBg: '#9E5A27',
    checkerboard: false,
    backingVisible: true,
    backingColor: '#FAF7F2',
    monochromeInk: null,
    wireframe: false,
    dropShadowVisible: false,
  },
  {
    id: 'tee-forest',
    sheetNumber: 3,
    label: 'Obsidian Crewneck',
    subtitle: '#FAF7F2 warm ivory ink on #0B0B0B cotton',
    canvasBg: '#0B0B0B',
    checkerboard: false,
    backingVisible: false,
    backingColor: 'none',
    monochromeInk: '#FAF7F2',
    wireframe: false,
    dropShadowVisible: false,
  },
  {
    id: 'tee-burgundy',
    sheetNumber: 4,
    label: 'Burnt Sienna Edition',
    subtitle: '#FFFFFF crisp white on #9E5A27 Shade of Beauty',
    canvasBg: '#9E5A27',
    checkerboard: false,
    backingVisible: false,
    backingColor: 'none',
    monochromeInk: '#FFFFFF',
    wireframe: false,
    dropShadowVisible: false,
  },
  {
    id: 'tee-charcoal-gold',
    sheetNumber: 5,
    label: 'Espresso & Foil Gold',
    subtitle: '#D6B46C champagne gold on #141210',
    canvasBg: '#141210',
    checkerboard: false,
    backingVisible: false,
    backingColor: 'none',
    monochromeInk: '#D6B46C',
    wireframe: false,
    dropShadowVisible: false,
  },
  {
    id: 'tee-ecru',
    sheetNumber: 6,
    label: 'Natural Linen & Tote',
    subtitle: '4-colour editorial print on #F4EFE6 canvas',
    canvasBg: '#F4EFE6',
    checkerboard: false,
    backingVisible: false,
    backingColor: 'none',
    monochromeInk: null,
    wireframe: false,
    dropShadowVisible: false,
  },
  {
    id: 'spot-plates',
    sheetNumber: 7,
    label: 'Spot Separation Plates',
    subtitle: 'Isolate 100% black exposure & foil films',
    canvasBg: '#FFFFFF',
    checkerboard: false,
    backingVisible: false,
    backingColor: 'none',
    monochromeInk: '#000000',
    wireframe: false,
    dropShadowVisible: false,
  },
  {
    id: 'wireframe',
    sheetNumber: 8,
    label: 'Wireframe Contours',
    subtitle: '0.45 pt stroke-only deboss & plotter paths',
    canvasBg: '#FFFFFF',
    checkerboard: false,
    backingVisible: false,
    backingColor: 'none',
    monochromeInk: null,
    wireframe: true,
    dropShadowVisible: false,
  },
  {
    id: 'ukipo-bw',
    sheetNumber: 9,
    label: 'UKIPO Monochrome',
    subtitle: 'Solid 100% black TM3 trademark filing vector',
    canvasBg: '#FFFFFF',
    checkerboard: false,
    backingVisible: false,
    backingColor: 'none',
    monochromeInk: '#0B0B0B',
    wireframe: false,
    dropShadowVisible: false,
  },
];

export const SHARON_PRODUCTION_SHEETS: ProductionSheetMeta[] = [
  {
    pageNumber: 1,
    shortTitle: 'Master Lockup',
    fullTitle: '1. Master Brand Lockup — Full Editorial Colour (Transparent Exterior)',
    spec: 'Jet Obsidian KS monogram, SHARON KOSTINI wordmark, Sienna frame & Gold rule',
    presetId: 'billboard-full',
    aspectRatio: '1:1',
    recommendedPrompt:
      'Decompose the Sharon Kostini KS monogram and SHARON KOSTINI wordmark into clean layered SVG groups with obsidian monogram, wordmark, burnt sienna architectural frame, and champagne gold hairline divider.',
  },
  {
    pageNumber: 2,
    shortTitle: 'Gallery Badge',
    fullTitle: '2. Editorial Gallery Badge — On Shade of Beauty Burnt Sienna',
    spec: 'Solid #FAF7F2 gallery linen backing on #9E5A27 architectural signage',
    presetId: 'storefront-green',
    aspectRatio: '1:1',
    recommendedPrompt:
      'Convert this Sharon Kostini gallery badge on burnt sienna into editable SVG layers with separate linen backing, sienna frame, KS monogram, and SHARON KOSTINI wordmark.',
  },
  {
    pageNumber: 3,
    shortTitle: 'Obsidian Tee',
    fullTitle: '3. Studio Apparel Edition A — Jet Obsidian / Warm Ivory Print',
    spec: '1-screen #FAF7F2 ivory ink on #0B0B0B heavyweight cotton',
    presetId: 'tee-forest',
    aspectRatio: '1:1',
    recommendedPrompt:
      'Convert this warm ivory Sharon Kostini emblem on obsidian black apparel into single-ink layered SVG paths.',
  },
  {
    pageNumber: 4,
    shortTitle: 'Sienna Edition',
    fullTitle: '4. Studio Apparel Edition B — Burnt Sienna / Gallery White',
    spec: '1-screen #FFFFFF crisp ink on #9E5A27 Shade of Beauty garment',
    presetId: 'tee-burgundy',
    aspectRatio: '1:1',
    recommendedPrompt:
      'Convert this crisp white Sharon Kostini lockup on burnt sienna fabric into clean editable SVG groups.',
  },
  {
    pageNumber: 5,
    shortTitle: 'Espresso & Foil',
    fullTitle: '5. Luxury Edition C — Espresso Charcoal / Champagne Gold Foil',
    spec: 'Hot-foil #D6B46C metallic ink on #141210 monograph or garment',
    presetId: 'tee-charcoal-gold',
    aspectRatio: '1:1',
    recommendedPrompt:
      'Convert this champagne gold foil Sharon Kostini monogram on deep espresso into editable layered SVG paths.',
  },
  {
    pageNumber: 6,
    shortTitle: 'Natural Linen',
    fullTitle: '6. Gallery Tote & Linen Edition D — Natural Linen (Spot Colours)',
    spec: '4-colour editorial print on #F4EFE6 unbleached organic canvas',
    presetId: 'tee-ecru',
    aspectRatio: '1:1',
    recommendedPrompt:
      'Convert this Sharon Kostini natural linen tote lockup into clean 4-colour spot SVG layers.',
  },
  {
    pageNumber: 7,
    shortTitle: 'Spot Plates (4)',
    fullTitle: '7. Screenprint & Foil Separation Plates (100% Black Film)',
    spec: 'Obsidian KS · Wordmark Ink · Burnt Sienna Frame · Champagne Gold',
    presetId: 'spot-plates',
    aspectRatio: '3:4',
    recommendedPrompt:
      'Separate the Sharon Kostini mark into 4 crisp 100% black exposure plates for Obsidian KS, Wordmark Ink, Burnt Sienna Frame, and Champagne Gold Rule.',
  },
  {
    pageNumber: 8,
    shortTitle: 'Wireframe',
    fullTitle: '8. Ultra-Clean Wireframe Line Drawing (Deboss & Plotter Ready)',
    spec: 'Pure 0.45 pt stroke-only cubic Bezier contours',
    presetId: 'wireframe',
    aspectRatio: '1:1',
    recommendedPrompt:
      'Convert this Sharon Kostini wireframe contour drawing into stroke-only SVG vector paths for blind debossing.',
  },
  {
    pageNumber: 9,
    shortTitle: 'UKIPO TM3 B&W',
    fullTitle: '9. Ultra-Clean UKIPO Monochrome Representation (Solid B&W)',
    spec: '100% solid black trademark filing vector (Classes 25, 35, 41, 42)',
    presetId: 'ukipo-bw',
    aspectRatio: '1:1',
    recommendedPrompt:
      'Convert this UKIPO solid black monochrome Sharon Kostini trademark lockup into even-odd compound vector paths.',
  },
];

/** Folded studio crewneck silhouette polygon on the 4:3 concrete flat-lay photo */
export const SHARON_CREWNECK_POLYGON: Array<[number, number]> = [
  [26.3, 19.2],
  [39.6, 14.5],
  [44.2, 17.6],
  [50.0, 18.6],
  [55.8, 17.6],
  [59.8, 14.3],
  [72.9, 19.0],
  [73.3, 37.2],
  [74.4, 37.6],
  [76.0, 74.2],
  [72.5, 74.3],
  [72.2, 85.6],
  [27.4, 85.8],
  [27.4, 75.0],
  [24.1, 74.3],
  [25.7, 38.0],
  [26.5, 37.8],
];

export const SHARON_CREWNECK_SHADES: TshirtShadeOption[] = [
  {
    id: 'ecru',
    label: 'Natural Cream',
    hex: '#F4EFE6',
    tintOverlay: null,
    tintBlendMode: 'multiply',
    tintOpacity: 0,
    recommendedPreset: 'tee-ecru',
    inkNote: '4-colour editorial spot print on unbleached heavyweight cotton',
  },
  {
    id: 'forest',
    label: 'Jet Obsidian',
    hex: '#0B0B0B',
    tintOverlay: '#161618',
    tintBlendMode: 'multiply',
    tintOpacity: 0.94,
    recommendedPreset: 'tee-forest',
    inkNote: '1-screen warm gallery ivory plastisol ink (#FAF7F2)',
  },
  {
    id: 'burgundy',
    label: 'Burnt Sienna',
    hex: '#9E5A27',
    tintOverlay: '#9E5A27',
    tintBlendMode: 'multiply',
    tintOpacity: 0.88,
    recommendedPreset: 'tee-burgundy',
    inkNote: '1-screen crisp gallery white ink (#FFFFFF) — Shade of Beauty',
  },
  {
    id: 'charcoal',
    label: 'Espresso Foil',
    hex: '#141210',
    tintOverlay: '#1C1814',
    tintBlendMode: 'multiply',
    tintOpacity: 0.93,
    recommendedPreset: 'tee-charcoal-gold',
    inkNote: 'Metallic champagne gold ink (#D6B46C) on deep espresso',
  },
];

export const SHARON_MOCKUP_SCENES: MockupSceneDef[] = [
  {
    id: 'creative-plug-web',
    label: 'The Creative Plug Live Replica',
    shortLabel: 'Creative Plug',
    subtitle: 'Interactive sharonkostini.com/the-creative-plug-1 replica',
    imageSrc: '/assets/sharon/gallery-wall.jpg',
    defaultPreset: 'billboard-full',
    placement: { centerX: 50, centerY: 50, widthPct: 26 },
    blendMode: 'normal',
    crestOpacity: 1,
    shadowStyle: 'none',
    isWebReplica: true,
  },
  {
    id: 'sharon-gallery-wall',
    label: 'Cardiff Gallery Wall Signage',
    shortLabel: 'Gallery Wall',
    subtitle: 'Minimalist plaster exhibition wall · matte architectural lettering',
    imageSrc: '/src/assets/images/sharon_gallery_wall_1797541323533.jpg',
    defaultPreset: 'billboard-full',
    placement: {
      centerX: 48.8,
      centerY: 42.5,
      widthPct: 25,
    },
    blendMode: 'multiply',
    crestOpacity: 0.9,
    shadowStyle: 'none',
  },
  {
    id: 'sharon-tote',
    label: 'Organic Canvas Gallery Tote',
    shortLabel: 'Canvas Tote',
    subtitle: 'Unbleached cotton exhibition tote · Edition D spot print',
    imageSrc: '/src/assets/images/sharon_editorial_tote_1797541324296.jpg',
    defaultPreset: 'tee-ecru',
    placement: {
      centerX: 50.5,
      centerY: 61.5,
      widthPct: 27,
    },
    blendMode: 'multiply',
    crestOpacity: 0.9,
    shadowStyle: 'none',
  },
  {
    id: 'sharon-lookbook',
    label: 'Exhibition Monograph Cover',
    shortLabel: 'Lookbook',
    subtitle: 'Linen hardcover photography book · deboss / ink lockup',
    imageSrc: '/src/assets/images/sharon_lookbook_cover_1797541324927.jpg',
    defaultPreset: 'billboard-full',
    placement: {
      centerX: 51.5,
      centerY: 49.5,
      widthPct: 27,
    },
    blendMode: 'multiply',
    crestOpacity: 0.92,
    shadowStyle: 'none',
  },
  {
    id: 'sharon-crewneck',
    label: 'Studio Heavyweight Crewneck',
    shortLabel: 'Crewneck',
    subtitle: 'Switchable cotton colourways · Editions A–D',
    imageSrc: '/src/assets/images/sharon_studio_crewneck_1797541325163.jpg',
    defaultPreset: 'tee-ecru',
    placement: {
      centerX: 49.8,
      centerY: 56.0,
      widthPct: 25,
    },
    blendMode: 'normal',
    crestOpacity: 0.95,
    shadowStyle: 'none',
    isApparel: true,
    silhouettePolygon: SHARON_CREWNECK_POLYGON,
  },
];

/**
 * Exact sub-pixel cubic Bezier vector reconstruction of Sharon Kostini's
 * attached KS monogram + SHARON KOSTINI wordmark (image_2aadfdf1.png),
 * separated into clean toggleable spot-colour <g> layers.
 */
export const SHARON_EXACT_VECTOR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 640" width="800" height="640" role="img" aria-label="Sharon Kostini Exact Vector Monogram and Wordmark">
  <g id="layer-crest-backing" data-layer-label="Gallery Linen Backing" data-plate="backing" display="none">
    <path d="M 102 44 L 698 44 L 698 596 L 102 596 Z" fill="#FAF7F2" stroke="none" />
  </g>

  <g id="layer-drop-shadow" data-layer-label="Soft Stone Relief Shadow" data-plate="shadow" display="none">
    <path d="${SHARON_KS_MONOGRAM_PATH}" transform="translate(4 4)" fill="#DFD6C8" fill-rule="evenodd" opacity="0.65" />
  </g>

  <g id="layer-accent-frame" data-layer-label="Burnt Sienna Frame" data-plate="burgundy">
    <path d="M 102 44 L 698 44 L 698 596 L 102 596 Z" fill="none" stroke="#9E5A27" stroke-width="2.4" stroke-linejoin="miter" />
    <path d="M 114 56 L 686 56 L 686 584 L 114 584 Z" fill="none" stroke="#9E5A27" stroke-width="0.9" stroke-linejoin="miter" />
  </g>

  <g id="layer-divider-rule" data-layer-label="Champagne Gold Rule" data-plate="gold">
    <path d="M 206 505 L 382 505" fill="none" stroke="#D6B46C" stroke-width="1.6" stroke-linecap="round" />
    <path d="M 400 500 L 405 505 L 400 510 L 395 505 Z" fill="#D6B46C" />
    <path d="M 418 505 L 594 505" fill="none" stroke="#D6B46C" stroke-width="1.6" stroke-linecap="round" />
  </g>

  <g id="layer-monogram-ks" data-layer-label="Interlocking KS Monogram" data-plate="ink">
    <path d="${SHARON_KS_MONOGRAM_PATH}" fill="#0B0B0B" fill-rule="evenodd" />
  </g>

  <g id="layer-wordmark-sharon" data-layer-label="Wordmark: SHARON" data-plate="green">
    <path d="${SHARON_WORDMARK_FIRST_PATH}" fill="#141210" fill-rule="evenodd" />
  </g>

  <g id="layer-wordmark-kostini" data-layer-label="Wordmark: KOSTINI" data-plate="green">
    <path d="${SHARON_WORDMARK_LAST_PATH}" fill="#141210" fill-rule="evenodd" />
  </g>
</svg>`;

/**
 * Live Editable Text variant of Sharon Kostini's brand mark so users can
 * edit the display copy, resize lettering, or swap exhibition subtitles
 * while preserving the exact KS monogram and architectural framing.
 */
export const SHARON_EDITABLE_TEXT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 640" width="800" height="640" role="img" aria-label="Sharon Kostini Editable Brand Lockup">
  <g id="layer-crest-backing" data-layer-label="Gallery Linen Backing" data-plate="backing" display="none">
    <rect x="102" y="44" width="596" height="552" fill="#FAF7F2" stroke="none" />
  </g>

  <g id="layer-drop-shadow" data-layer-label="Soft Stone Relief Shadow" data-plate="shadow" display="none">
    <path d="${SHARON_KS_MONOGRAM_PATH}" transform="translate(4 4)" fill="#DFD6C8" fill-rule="evenodd" opacity="0.65" />
  </g>

  <g id="layer-accent-frame" data-layer-label="Burnt Sienna Frame" data-plate="burgundy">
    <rect x="102" y="44" width="596" height="552" fill="none" stroke="#9E5A27" stroke-width="2.4" />
    <rect x="114" y="56" width="572" height="528" fill="none" stroke="#9E5A27" stroke-width="0.9" />
  </g>

  <g id="layer-divider-rule" data-layer-label="Champagne Gold Rule" data-plate="gold">
    <line x1="206" y1="504" x2="382" y2="504" stroke="#D6B46C" stroke-width="1.6" stroke-linecap="round" />
    <polygon points="400,499 405,504 400,509 395,504" fill="#D6B46C" />
    <line x1="418" y1="504" x2="594" y2="504" stroke="#D6B46C" stroke-width="1.6" stroke-linecap="round" />
  </g>

  <g id="layer-monogram-ks" data-layer-label="Interlocking KS Monogram" data-plate="ink">
    <path d="${SHARON_KS_MONOGRAM_PATH}" fill="#0B0B0B" fill-rule="evenodd" />
  </g>

  <g id="layer-wordmark-sharon" data-layer-label="Wordmark: SHARON KOSTINI" data-plate="green">
    <text data-text-id="text-sharon-wordmark" x="400" y="546" text-anchor="middle" font-family="'Inter', 'Helvetica Neue', Arial, sans-serif" font-size="38" font-weight="300" letter-spacing="8.5" fill="#141210">SHARON KOSTINI</text>
  </g>

  <g id="layer-exhibition-subtitle" data-layer-label="Editorial Subtitle" data-plate="burgundy">
    <text data-text-id="text-sharon-subtitle" x="400" y="572" text-anchor="middle" font-family="'Playfair Display', Georgia, serif" font-size="11.5" font-weight="500" letter-spacing="3.6" fill="#9E5A27">SHADE OF BEAUTY · CARDIFF CYMRU</text>
  </g>
</svg>`;
