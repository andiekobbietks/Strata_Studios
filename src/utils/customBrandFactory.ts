/**
 * Factory that turns any traced PNG or uploaded SVG into a full-featured
 * Strata Studio client brand profile (9 editions, 4 spot separation films,
 * copyable palette specs, 4 studio mockups, and UKIPO TM3 defaults).
 */

import type { BrandProfile, SpotPlateUiMeta } from '../data/brandProfiles';
import type { EditionPreset, ProductionSheetMeta } from '../data/nostalgiaCrest';
import {
  SHARON_CREWNECK_POLYGON,
  SHARON_CREWNECK_SHADES,
  SHARON_MOCKUP_SCENES,
} from '../data/sharonBrand';
import { HD_TECHWEAR_MOCKUP_SCENES } from '../data/mockupScenes';
import type { UkipoTm3FilingMeta } from '../data/ukipoKnowledgeHub';
import type { BrandColorSpec, SeparationFilmDef } from './productionPackExporter';
import type { TracedPlateSummary } from './rasterVectorTracer';

export interface CustomBrandInput {
  id?: string;
  name: string;
  tagline: string;
  tracedSvg: string;
  plates: TracedPlateSummary[];
  totalPathCount: number;
  niceClasses: number[];
}

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'custom-brand'
  );
}

function createEditableTextVariant(name: string, tagline: string, accentHex: string): string {
  const safeName = name.replace(/[<>&"]/g, '').toUpperCase() || 'CLIENT BRAND';
  const safeTag = (tagline || 'BRAND IDENTITY · STUDIO EDITION').replace(/[<>&"]/g, '').toUpperCase();
  const initials = safeName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('') || 'CB';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 640" width="800" height="640" role="img" aria-label="${safeName} Editable Text Lockup">
  <g id="layer-crest-backing" data-layer-label="Badge Linen Backing" data-plate="backing" display="none">
    <rect x="96" y="44" width="608" height="552" fill="#FAF7F2" stroke="none" />
  </g>
  <g id="layer-drop-shadow" data-layer-label="Soft Relief Shadow" data-plate="shadow" display="none">
    <text x="404" y="344" text-anchor="middle" font-family="'Playfair Display', Georgia, serif" font-size="220" font-weight="700" fill="#DFD6C8">${initials}</text>
  </g>
  <g id="layer-accent-frame" data-layer-label="Editorial Frame" data-plate="burgundy">
    <rect x="96" y="44" width="608" height="552" fill="none" stroke="${accentHex}" stroke-width="2.4" />
    <rect x="108" y="56" width="584" height="528" fill="none" stroke="${accentHex}" stroke-width="0.9" />
  </g>
  <g id="layer-monogram-custom" data-layer-label="Display Monogram" data-plate="ink">
    <text data-text-id="text-custom-monogram" x="400" y="340" text-anchor="middle" font-family="'Playfair Display', Georgia, serif" font-size="220" font-weight="700" fill="#0B0B0B">${initials}</text>
  </g>
  <g id="layer-divider-custom" data-layer-label="Metallic Divider Rule" data-plate="gold">
    <line x1="210" y1="454" x2="384" y2="454" stroke="#D4B475" stroke-width="1.6" />
    <polygon points="400,449 405,454 400,459 395,454" fill="#D4B475" />
    <line x1="416" y1="454" x2="590" y2="454" stroke="#D4B475" stroke-width="1.6" />
  </g>
  <g id="layer-wordmark-custom" data-layer-label="Primary Wordmark" data-plate="green">
    <text data-text-id="text-custom-wordmark" x="400" y="512" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-size="38" font-weight="600" letter-spacing="6" fill="#141210">${safeName}</text>
  </g>
  <g id="layer-subtitle-custom" data-layer-label="Brand Tagline" data-plate="burgundy">
    <text data-text-id="text-custom-tagline" x="400" y="548" text-anchor="middle" font-family="'Playfair Display', Georgia, serif" font-size="12.5" font-weight="500" letter-spacing="3" fill="${accentHex}">${safeTag}</text>
  </g>
</svg>`;
}

export function buildCustomBrandProfile(input: CustomBrandInput): {
  profile: BrandProfile;
  tm3Meta: UkipoTm3FilingMeta;
} {
  const slug = slugify(input.name);
  const id = input.id || `custom-${slug}-${Date.now().toString(36).slice(-4)}`;
  const primaryHex = input.plates[0]?.hex || '#11181C';
  const secondaryHex = input.plates[1]?.hex || '#1C381D';
  const accentHex =
    input.plates.find((p) => p.hex !== '#0B0B0B' && p.hex !== '#000000' && p.hex !== '#11181C')
      ?.hex ||
    (primaryHex !== '#000000' ? primaryHex : '#2D4A3E');

  const safePlates: TracedPlateSummary[] =
    input.plates.length > 0
      ? input.plates
      : [
          {
            plateId: 'ink',
            layerId: 'layer-plate-1-ink',
            label: 'Plate 1: Primary Ink',
            hex: primaryHex,
            pathCount: Math.max(1, input.totalPathCount),
            pixelSharePct: 100,
          },
        ];

  const slotOrder: Array<'ink' | 'green' | 'burgundy' | 'gold'> = [
    'ink',
    'green',
    'burgundy',
    'gold',
  ];

  const separationFilms: SeparationFilmDef[] = slotOrder.map((slot, idx) => {
    const found = safePlates.find((p) => p.plateId === slot) ?? safePlates[idx];
    const hex = found?.hex ?? (idx === 0 ? '#0B0B0B' : idx === 1 ? '#1C381D' : idx === 2 ? '#7D1416' : '#C7B9A5');
    return {
      plate: slot,
      plateNumber: idx + 1,
      title: `Plate ${idx + 1} · ${found ? found.label.replace(/^Plate \d+:\s*/, '') : `Spot Channel ${idx + 1}`}`,
      inkName: found ? found.label.replace(/^Plate \d+:\s*/, '') : `Spot Ink ${idx + 1}`,
      hex,
      filename: `${slug}-plate-${idx + 1}-${hex.replace('#', '')}`,
      description: found
        ? `Auto-traced vector separation (${found.pathCount} paths · ${found.pixelSharePct}% ink area)`
        : 'Optional secondary spot exposure plate',
    };
  });

  const paletteSpecs: BrandColorSpec[] = [
    ...safePlates.map((p, idx) => ({
      id: `${slug}-plate-${idx + 1}`,
      name: p.label.replace(/^Plate \d+:\s*/, ''),
      hex: p.hex,
      role: `Extracted spot plate ${idx + 1} (${p.pixelSharePct}% coverage · ${p.pathCount} vector paths)`,
      plateNumber: idx + 1,
    })),
    {
      id: `${slug}-linen-backing`,
      name: 'Gallery Linen Backing',
      hex: '#FAF7F2',
      role: 'Warm off-white plaque backing for high-contrast dark signage',
    },
    {
      id: `${slug}-natural-ecru`,
      name: 'Natural Organic Cotton',
      hex: '#F4EFE6',
      role: 'Heavyweight unbleached textile & packaging ground',
    },
  ];

  const brandSwatches = [
    ...safePlates.map((p) => ({ name: p.label.replace(/^Plate \d+:\s*/, ''), hex: p.hex })),
    { name: 'Jet Obsidian', hex: '#0B0B0B' },
    { name: 'Champagne Gold', hex: '#D4B475' },
    { name: 'Gallery Linen', hex: '#FAF7F2' },
    { name: 'Natural Cotton', hex: '#F4EFE6' },
  ].slice(0, 8);

  const spotPlates: SpotPlateUiMeta[] = [
    {
      id: 'all',
      label: 'All Plates',
      swatch: `conic-gradient(${separationFilms[0].hex} 0 90deg, ${separationFilms[1].hex} 90deg 180deg, ${separationFilms[2].hex} 180deg 270deg, ${separationFilms[3].hex} 270deg)`,
      hint: 'Full composite artwork',
    },
    ...separationFilms.map((f) => ({
      id: f.plate,
      label: f.inkName,
      swatch: f.hex,
      hint: `${f.title} · ${f.hex}`,
    })),
  ];

  const editionPresets: EditionPreset[] = [
    {
      id: 'billboard-full',
      sheetNumber: 1,
      label: 'Full Colour Master',
      subtitle: 'Transparent exterior · Traced spot plates',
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
      label: 'Signage Badge Edition',
      subtitle: `Solid #FAF7F2 backing on ${accentHex}`,
      canvasBg: accentHex,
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
      label: 'Apparel Edition A (Dark)',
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
      label: 'Apparel Edition B (Accent)',
      subtitle: `#FFFFFF crisp ink on ${accentHex}`,
      canvasBg: accentHex,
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
      label: 'Luxury Foil Edition C',
      subtitle: '#D4B475 metallic gold ink on #141210',
      canvasBg: '#141210',
      checkerboard: false,
      backingVisible: false,
      backingColor: 'none',
      monochromeInk: '#D4B475',
      wireframe: false,
      dropShadowVisible: false,
    },
    {
      id: 'tee-ecru',
      sheetNumber: 6,
      label: 'Natural Cotton Edition D',
      subtitle: 'Clean spot-colour print on #F4EFE6 linen',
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
      subtitle: 'Isolate 100% black exposure films',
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
      subtitle: '0.45 pt stroke-only deboss & vinyl paths',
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
      label: 'UKIPO TM3 Monochrome',
      subtitle: 'Solid 100% black trademark filing vector',
      canvasBg: '#FFFFFF',
      checkerboard: false,
      backingVisible: false,
      backingColor: 'none',
      monochromeInk: '#0B0B0B',
      wireframe: false,
      dropShadowVisible: false,
    },
  ];

  const productionSheets: ProductionSheetMeta[] = editionPresets.map((preset) => ({
    pageNumber: preset.sheetNumber,
    shortTitle: preset.label,
    fullTitle: `${preset.sheetNumber}. ${preset.label}`,
    spec: preset.subtitle,
    presetId: preset.id,
    aspectRatio: preset.sheetNumber === 7 ? '3:4' : '1:1',
    recommendedPrompt: `Refine ${input.name} sheet ${preset.sheetNumber} (${preset.label}) into clean editable SVG vector groups.`,
  }));

  // Combine HD techwear studio mockups + editorial gallery/tote/lookbook/crewneck scenes
  const universalMockups = [
    ...SHARON_MOCKUP_SCENES.filter((s) => !s.isWebReplica).map((s) =>
      s.isApparel ? { ...s, silhouettePolygon: SHARON_CREWNECK_POLYGON } : s
    ),
    ...HD_TECHWEAR_MOCKUP_SCENES,
  ];

  const classesStr =
    input.niceClasses.length > 0 ? input.niceClasses.join(', ') : '25, 35, 42';

  const profile: BrandProfile = {
    id,
    isCustom: true,
    name: input.name,
    shortName: input.name.length > 16 ? `${input.name.slice(0, 15)}…` : input.name,
    slug,
    tagline: input.tagline || 'Custom Onboarded Client Brand',
    accentHex,
    accentHoverHex: secondaryHex,
    accentSoftBg: '#F4F6F5',
    accentSoftBorder: '#D5DDD9',
    defaultSelectedLayerId: safePlates[0].layerId,
    defaultMockupScene: universalMockups[0].id,
    defaultApparelShade: 'ecru',
    ipoPdfUrl: '', // Live dynamically generated!
    ipoPdfFilename: `${slug}-live-ukipo-9-sheet.pdf`,
    ipoClassesSummary: `UKIPO TM3 Solid B&W · Classes ${classesStr}`,
    exactSourceType: 'inline-bezier',
    exactVectorSvg: input.tracedSvg,
    exactVectorPathCount: input.totalPathCount,
    editableTextSvg: createEditableTextVariant(input.name, input.tagline, accentHex),
    editionPresets,
    productionSheets,
    brandSwatches,
    paletteSpecs,
    separationFilms,
    spotPlates,
    backdrops: [
      { id: 'grid', label: 'Transparent grid', hint: 'Alpha preview', bg: '#FFFFFF', checkerboard: true },
      { id: 'white', label: 'Gallery white', hint: '#FFFFFF proof', bg: '#FFFFFF', checkerboard: false },
      { id: 'obsidian', label: 'Jet obsidian', hint: '#0B0B0B garment', bg: '#0B0B0B', checkerboard: false },
      { id: 'accent', label: 'Brand accent', hint: `${accentHex} brand colour`, bg: accentHex, checkerboard: false },
      { id: 'espresso', label: 'Deep charcoal', hint: '#141210 foil ground', bg: '#141210', checkerboard: false },
      { id: 'linen', label: 'Natural linen', hint: '#F4EFE6 organic cotton', bg: '#F4EFE6', checkerboard: false },
    ],
    mockupScenes: universalMockups,
    apparelShades: SHARON_CREWNECK_SHADES,
  };

  const tm3Meta: UkipoTm3FilingMeta = {
    applicantName: input.name,
    markTitle: `${input.name} Brand Mark`,
    markType: 'Series of 2',
    jurisdiction: 'UKIPO (United Kingdom)',
    niceClasses: input.niceClasses.length > 0 ? input.niceClasses : [25, 35, 42],
    goodsSummary: `${input.tagline || 'Branded apparel, print matter, and creative direction services.'}`,
    seriesNote: 'Mark 1: Full spot-colour master (Sheet 1). Mark 2: Solid 100% black monochrome filing vector (Sheet 9).',
    filingDate: new Date().toISOString().slice(0, 10),
  };

  return { profile, tm3Meta };
}
