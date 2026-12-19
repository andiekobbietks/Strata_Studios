import {
  ATTACHED_PDF_URL,
  BRAND_SWATCHES,
  EDITION_PRESETS,
  NOSTALGIA_CREST_SVG,
  PRODUCTION_SHEETS,
  type EditionPreset,
  type ProductionSheetMeta,
  type SpotPlateId,
} from './nostalgiaCrest';
import {
  MOCKUP_SCENES,
  TSHIRT_SHADES,
  type MockupSceneDef,
  type MockupSceneId,
  type TshirtShadeId,
  type TshirtShadeOption,
} from './mockupScenes';
import {
  BRAND_PALETTE_SPECS,
  SEPARATION_FILM_DEFS,
  type BrandColorSpec,
  type SeparationFilmDef,
} from '../utils/productionPackExporter';
import {
  SHARON_BACKDROPS,
  SHARON_BRAND_SWATCHES,
  SHARON_CREWNECK_SHADES,
  SHARON_EDITABLE_TEXT_SVG,
  SHARON_EDITION_PRESETS,
  SHARON_EXACT_VECTOR_SVG,
  SHARON_MOCKUP_SCENES,
  SHARON_PALETTE_SPECS,
  SHARON_PRODUCTION_SHEETS,
  SHARON_REFERENCE_PDF_URL,
  SHARON_SEPARATION_FILM_DEFS,
  SHARON_SPOT_PLATES,
  SHARON_UKIPO_PDF_URL,
  SHARON_VECTOR_PATH_COUNT,
} from './sharonBrand';
import {
  AKTOPS_APPAREL_SHADES,
  AKTOPS_BACKDROPS,
  AKTOPS_BRAND_SWATCHES,
  AKTOPS_EDITABLE_TEXT_SVG,
  AKTOPS_EDITION_PRESETS,
  AKTOPS_EXACT_VECTOR_SVG,
  AKTOPS_MOCKUP_SCENES,
  AKTOPS_PALETTE_SPECS,
  AKTOPS_PRODUCTION_SHEETS,
  AKTOPS_SEPARATION_FILM_DEFS,
  AKTOPS_SPOT_PLATES,
  AKTOPS_TRUST_BLUE_PDF_URL,
  AKTOPS_VECTOR_PATH_COUNT,
} from './aktopsBrand';

import {
  STRATA_APPAREL_SHADES,
  STRATA_BACKDROPS,
  STRATA_BRAND_SWATCHES,
  STRATA_EDITABLE_TEXT_SVG,
  STRATA_EDITION_PRESETS,
  STRATA_EXACT_VECTOR_SVG,
  STRATA_MOCKUP_SCENES,
  STRATA_PALETTE_SPECS,
  STRATA_PRODUCTION_SHEETS,
  STRATA_SEPARATION_FILM_DEFS,
  STRATA_SPOT_PLATES,
  STRATA_UKIPO_PDF_URL,
  STRATA_VECTOR_PATH_COUNT,
} from './strataBrand';

export type BuiltInBrandId = 'nostalgia' | 'sharon' | 'aktops' | 'strata';
export type BrandId = string;

export interface SpotPlateUiMeta {
  id: SpotPlateId;
  label: string;
  swatch: string;
  hint: string;
}

export interface BackdropSwatchMeta {
  id: string;
  label: string;
  hint: string;
  bg: string;
  checkerboard: boolean;
}

export interface BrandProfile {
  id: BrandId;
  isCustom?: boolean;
  name: string;
  shortName: string;
  slug: string;
  tagline: string;
  accentHex: string;
  accentHoverHex: string;
  accentSoftBg: string;
  accentSoftBorder: string;
  defaultSelectedLayerId: string;
  defaultMockupScene: MockupSceneId;
  defaultApparelShade: TshirtShadeId;
  ipoPdfUrl: string;
  ipoPdfFilename: string;
  ipoClassesSummary: string;
  referencePdfUrl?: string;
  referencePdfLabel?: string;
  exactSourceType: 'api-pdf-extract' | 'inline-bezier';
  exactVectorSvg?: string;
  exactVectorPathCount?: number;
  editableTextSvg: string;
  editionPresets: EditionPreset[];
  productionSheets: ProductionSheetMeta[];
  brandSwatches: ReadonlyArray<{ readonly name: string; readonly hex: string }>;
  paletteSpecs: BrandColorSpec[];
  separationFilms: SeparationFilmDef[];
  spotPlates: SpotPlateUiMeta[];
  backdrops: ReadonlyArray<BackdropSwatchMeta>;
  mockupScenes: MockupSceneDef[];
  apparelShades: TshirtShadeOption[];
}

const NOSTALGIA_SPOT_PLATES: SpotPlateUiMeta[] = [
  { id: 'all', label: 'All Plates', swatch: 'conic-gradient(#1C381D 0 90deg, #7D1416 90deg 180deg, #0D1306 180deg 270deg, #C7B9A5 270deg)', hint: 'Full composite artwork' },
  { id: 'green', label: 'Forest Green', swatch: '#1C381D', hint: 'Plate 1 · #1C381D' },
  { id: 'burgundy', label: 'Burgundy Red', swatch: '#7D1416', hint: 'Plate 2 · #7D1416' },
  { id: 'ink', label: 'Village Ink', swatch: '#0D1306', hint: 'Plate 3 · #0D1306' },
  { id: 'gold', label: 'Gold Accents', swatch: '#C7B9A5', hint: 'Plate 4 · #C7B9A5' },
];

const NOSTALGIA_BACKDROPS: BackdropSwatchMeta[] = [
  { id: 'grid', label: 'Transparent grid', hint: 'Alpha transparency preview', bg: '#FFFFFF', checkerboard: true },
  { id: 'white', label: 'Pure white', hint: '#FFFFFF paper proof', bg: '#FFFFFF', checkerboard: false },
  { id: 'forest', label: 'Forest green', hint: '#1C381D signage / tee', bg: '#1C381D', checkerboard: false },
  { id: 'burgundy', label: 'Burgundy', hint: '#7D1416 heritage tee', bg: '#7D1416', checkerboard: false },
  { id: 'charcoal', label: 'Charcoal black', hint: '#121212 luxury tee', bg: '#121212', checkerboard: false },
  { id: 'ecru', label: 'Natural ecru', hint: '#F5EFE4 cotton / box', bg: '#F5EFE4', checkerboard: false },
];

export const BRAND_PROFILES: Record<BrandId, BrandProfile> = {
  nostalgia: {
    id: 'nostalgia',
    name: "Nostalgia D'Italia",
    shortName: "Nostalgia D'Italia",
    slug: 'nostalgia-d-italia',
    tagline: 'Authentic Italian Groceries · Heritage Crest',
    accentHex: '#1C381D',
    accentHoverHex: '#152B16',
    accentSoftBg: '#EEF3EE',
    accentSoftBorder: '#D4E2D5',
    defaultSelectedLayerId: 'layer-wordmark-nostalgia',
    defaultMockupScene: 'tshirt',
    defaultApparelShade: 'ecru',
    ipoPdfUrl: ATTACHED_PDF_URL,
    ipoPdfFilename: 'Nostalgia_D_Italia_Design_Rights_and_Trademarkings.pdf',
    ipoClassesSummary: 'UKIPO TM3 Solid B&W · Classes 29, 30, 35 (Fine Groceries & Retail)',
    exactSourceType: 'api-pdf-extract',
    editableTextSvg: NOSTALGIA_CREST_SVG,
    editionPresets: EDITION_PRESETS,
    productionSheets: PRODUCTION_SHEETS,
    brandSwatches: BRAND_SWATCHES,
    paletteSpecs: BRAND_PALETTE_SPECS,
    separationFilms: SEPARATION_FILM_DEFS,
    spotPlates: NOSTALGIA_SPOT_PLATES,
    backdrops: NOSTALGIA_BACKDROPS,
    mockupScenes: MOCKUP_SCENES,
    apparelShades: TSHIRT_SHADES,
  },
  sharon: {
    id: 'sharon',
    name: 'Sharon Kostini',
    shortName: 'Sharon Kostini',
    slug: 'sharon-kostini',
    tagline: 'Creative Director · The Creative Plug Cymru',
    accentHex: '#9E5A27',
    accentHoverHex: '#84491E',
    accentSoftBg: '#FAF3EC',
    accentSoftBorder: '#E5D1BE',
    defaultSelectedLayerId: 'layer-monogram-ks',
    defaultMockupScene: 'creative-plug-web',
    defaultApparelShade: 'ecru',
    ipoPdfUrl: SHARON_UKIPO_PDF_URL,
    ipoPdfFilename: 'Sharon_Kostini_Design_Rights_and_UKIPO_Pack.pdf',
    ipoClassesSummary: 'UKIPO TM3 Solid B&W · Classes 25, 35, 41, 42 (Apparel, Exhibitions & Creative Direction)',
    referencePdfUrl: SHARON_REFERENCE_PDF_URL,
    referencePdfLabel: 'The Creative Plug Site Capture (5 pp.)',
    exactSourceType: 'inline-bezier',
    exactVectorSvg: SHARON_EXACT_VECTOR_SVG,
    exactVectorPathCount: SHARON_VECTOR_PATH_COUNT,
    editableTextSvg: SHARON_EDITABLE_TEXT_SVG,
    editionPresets: SHARON_EDITION_PRESETS,
    productionSheets: SHARON_PRODUCTION_SHEETS,
    brandSwatches: SHARON_BRAND_SWATCHES,
    paletteSpecs: SHARON_PALETTE_SPECS,
    separationFilms: SHARON_SEPARATION_FILM_DEFS,
    spotPlates: SHARON_SPOT_PLATES,
    backdrops: SHARON_BACKDROPS,
    mockupScenes: SHARON_MOCKUP_SCENES,
    apparelShades: SHARON_CREWNECK_SHADES,
  },
  aktops: {
    id: 'aktops',
    name: 'ANDIEKOBBIETECH.',
    shortName: 'ANDIEKOBBIETECH',
    slug: 'andiekobbietech',
    tagline: 'AKTOps Brand System · Andrea Kwabena Technologies',
    accentHex: '#196BE6',
    accentHoverHex: '#164A99',
    accentSoftBg: '#EAF1FC',
    accentSoftBorder: '#BDD4F7',
    defaultSelectedLayerId: 'layer-ak-letter-k',
    defaultMockupScene: 'aktops-collection-hub',
    defaultApparelShade: 'charcoal',
    ipoPdfUrl: '',
    ipoPdfFilename: 'ANDIEKOBBIETECH_AKTOps_UKIPO_9_Sheet_Pack.pdf',
    ipoClassesSummary: 'UKIPO TM3 Solid B&W · Classes 9, 18, 25, 35, 42 (Techwear, Carry, Software & Hardware)',
    referencePdfUrl: AKTOPS_TRUST_BLUE_PDF_URL,
    referencePdfLabel: 'AKTOps Trust Blue & Pale Charge (5 pp.)',
    exactSourceType: 'inline-bezier',
    exactVectorSvg: AKTOPS_EXACT_VECTOR_SVG,
    exactVectorPathCount: AKTOPS_VECTOR_PATH_COUNT,
    editableTextSvg: AKTOPS_EDITABLE_TEXT_SVG,
    editionPresets: AKTOPS_EDITION_PRESETS,
    productionSheets: AKTOPS_PRODUCTION_SHEETS,
    brandSwatches: AKTOPS_BRAND_SWATCHES,
    paletteSpecs: AKTOPS_PALETTE_SPECS,
    separationFilms: AKTOPS_SEPARATION_FILM_DEFS,
    spotPlates: AKTOPS_SPOT_PLATES,
    backdrops: AKTOPS_BACKDROPS,
    mockupScenes: AKTOPS_MOCKUP_SCENES,
    apparelShades: AKTOPS_APPAREL_SHADES,
  },
  strata: {
    id: 'strata',
    name: 'Strata Studio',
    shortName: 'Strata Studio',
    slug: 'strata-studio',
    tagline: 'Vector Foundry · Self-Dogfooded 4-Mark Identity & Audit Pack',
    accentHex: '#1C381D',
    accentHoverHex: '#142915',
    accentSoftBg: '#EEF2EE',
    accentSoftBorder: '#CFD8CF',
    defaultSelectedLayerId: 'layer-stratum-top',
    defaultMockupScene: 'sharon-lookbook',
    defaultApparelShade: 'ecru',
    ipoPdfUrl: STRATA_UKIPO_PDF_URL,
    ipoPdfFilename: 'Strata_Studio_Design_Rights_and_UKIPO_Pack.pdf',
    ipoClassesSummary: 'UKIPO TM3 Solid B&W · Classes 9, 16, 25, 35, 42 (Vector Software, Print & Design)',
    exactSourceType: 'inline-bezier',
    exactVectorSvg: STRATA_EXACT_VECTOR_SVG,
    exactVectorPathCount: STRATA_VECTOR_PATH_COUNT,
    editableTextSvg: STRATA_EDITABLE_TEXT_SVG,
    editionPresets: STRATA_EDITION_PRESETS,
    productionSheets: STRATA_PRODUCTION_SHEETS,
    brandSwatches: STRATA_BRAND_SWATCHES,
    paletteSpecs: STRATA_PALETTE_SPECS,
    separationFilms: STRATA_SEPARATION_FILM_DEFS,
    spotPlates: STRATA_SPOT_PLATES,
    backdrops: STRATA_BACKDROPS,
    mockupScenes: STRATA_MOCKUP_SCENES,
    apparelShades: STRATA_APPAREL_SHADES,
  },
};

export const BRAND_PROFILE_LIST: BrandProfile[] = [
  BRAND_PROFILES.nostalgia,
  BRAND_PROFILES.sharon,
  BRAND_PROFILES.aktops,
  BRAND_PROFILES.strata,
];
