/**
 * Visual Semantics Analyzer & Universal HD Mockup Auto-Matcher.
 * Inspects any uploaded ChatGPT / AI-generated image's ink polarity, hue family,
 * saturation charge, and complexity so Strata Studio automatically recommends
 * the most visually compatible HD product mockups and ink editions on upload.
 */

import type { MockupHubCategory, MockupSceneDef, MockupSceneId } from '../data/mockupScenes';
import { HD_TECHWEAR_MOCKUP_SCENES, MOCKUP_SCENES } from '../data/mockupScenes';
import { SHARON_MOCKUP_SCENES } from '../data/sharonBrand';
import { UK_OOH_MOCKUP_SCENES } from '../data/ukOohGuide';
import type { TracedPlateSummary } from './rasterVectorTracer';
import type { MockupInkMode } from '../components/MockupsPanel';

export type VisualArchetype =
  | 'techwear-neon'
  | 'editorial-monochrome'
  | 'heritage-craft'
  | 'vibrant-streetwear';

export type InkPolarity = 'dark-ground' | 'light-ground' | 'balanced';

export interface MockupSemanticMatch {
  scene: MockupSceneDef;
  score: number; // 0-100
  reason: string;
  recommendedInkMode: MockupInkMode;
}

export interface VisualSemanticsReport {
  archetype: VisualArchetype;
  archetypeLabel: string;
  summary: string;
  polarity: InkPolarity;
  dominantHueFamily: string;
  avgLuminance: number; // 0..1
  maxSaturation: number; // 0..1
  plateCount: number;
  recommendedBackdropHex: string;
  recommendedBackdropLabel: string;
  recommendedInkMode: MockupInkMode;
  topMockupMatches: MockupSemanticMatch[];
}

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) {
    return { h: 0, s: 0, l };
  }
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return { h: Math.round(h), s, l };
}

/**
 * Full 20-item Universal HD Mockup Catalog (14 product/apparel/editorial + 6 UK OOH & Transit)
 * available to ALL brands & guest uploads.
 */
export function getUniversalHdMockupCatalog(): MockupSceneDef[] {
  const sharonPhotos: MockupSceneDef[] = SHARON_MOCKUP_SCENES.filter(
    (s) => !s.isWebReplica
  ).map((s) => ({
    ...s,
    hubCategory: (s.id === 'sharon-crewneck' ? 'apparel-retail' : 'editorial-web') as MockupHubCategory,
    collectionTag: s.id === 'sharon-crewneck' ? 'Unisex Apparel' : 'Editorial & Gallery',
  }));

  return [...UK_OOH_MOCKUP_SCENES, ...HD_TECHWEAR_MOCKUP_SCENES, ...MOCKUP_SCENES, ...sharonPhotos];
}

export function findUniversalMockupById(id: MockupSceneId): MockupSceneDef | undefined {
  return getUniversalHdMockupCatalog().find((s) => s.id === id);
}

/**
 * Deterministically analyzes traced spot plates & artwork metadata to infer
 * Visual Semantics and rank every HD mockup template by visual compatibility.
 */
export function analyzeVisualSemantics(params: {
  plates: Array<{ hex: string; pixelSharePct?: number }>;
  totalPathCount?: number;
  brandName?: string;
}): VisualSemanticsReport {
  const { plates, totalPathCount = 12, brandName = '' } = params;
  const safePlates =
    plates.length > 0 ? plates : [{ hex: '#0B0B0B', pixelSharePct: 100 }];

  const hslList = safePlates.map((p) => ({
    ...hexToHsl(p.hex),
    hex: p.hex.toUpperCase(),
    weight: p.pixelSharePct ?? 100 / safePlates.length,
  }));

  const totalWeight = hslList.reduce((acc, p) => acc + p.weight, 0) || 1;
  const avgLuminance =
    hslList.reduce((acc, p) => acc + p.l * p.weight, 0) / totalWeight;
  const maxSaturation = Math.max(...hslList.map((p) => p.s));
  const hasHighChargeGreenOrCyan = hslList.some(
    (p) => p.s >= 0.55 && p.l >= 0.36 && p.h >= 95 && p.h <= 235
  );
  const hasWhiteOrBrightPlate = hslList.some((p) => p.l >= 0.72);
  const hasWarmEarthOrBurgundy = hslList.some(
    (p) =>
      p.s >= 0.25 &&
      ((p.h >= 340 || p.h <= 45) || (p.h >= 100 && p.h <= 155 && p.l <= 0.28))
  );
  const isMono = maxSaturation < 0.22;

  const polarity: InkPolarity =
    hasWhiteOrBrightPlate || avgLuminance > 0.52
      ? 'dark-ground'
      : avgLuminance < 0.3
        ? 'light-ground'
        : 'balanced';

  const lowerName = brandName.toLowerCase();
  let archetype: VisualArchetype;
  let archetypeLabel: string;
  let summary: string;

  if (
    hasHighChargeGreenOrCyan ||
    lowerName.includes('tech') ||
    lowerName.includes('aktops') ||
    lowerName.includes('cyber')
  ) {
    archetype = 'techwear-neon';
    archetypeLabel = 'Dark-Ground Techwear & Neon Charge';
    summary =
      'High-energy fluorescent & crisp contrast geometry calibrated for obsidian fleece, ballistic nylon gear, and dark hardware surfaces.';
  } else if (isMono && totalPathCount <= 120) {
    archetype = 'editorial-monochrome';
    archetypeLabel = 'Minimalist Editorial Monogram';
    summary =
      'Architectural high-contrast mark suited to gallery walls, hardcover lookbooks, organic linen totes, and foil-stamped apparel.';
  } else if (hasWarmEarthOrBurgundy || totalPathCount > 180) {
    archetype = 'heritage-craft';
    archetypeLabel = 'Heritage Crest & Retail Packaging';
    summary =
      'Rich multi-plate ink hierarchy built for unbleached ecru cotton, kraft grocery bags, matte gift boxes, and outdoor fascia signage.';
  } else {
    archetype = 'vibrant-streetwear';
    archetypeLabel = 'Contemporary Streetwear & Merch';
    summary =
      'Balanced multi-tone emblem adaptable across heavyweight hoodies, activewear sets, headwear embroidery, and everyday carry.';
  }

  // Determine dominant hue label
  const mostSaturated = [...hslList].sort((a, b) => b.s - a.s)[0];
  let dominantHueFamily = 'Obsidian Monochrome';
  if (mostSaturated && mostSaturated.s >= 0.2) {
    const h = mostSaturated.h;
    if (h >= 95 && h < 165) dominantHueFamily = 'Emerald / Fluorescent Green';
    else if (h >= 165 && h < 255) dominantHueFamily = 'Trust Marine / Electric Blue';
    else if (h >= 255 && h < 325) dominantHueFamily = 'Ultraviolet / Plum';
    else if (h >= 325 || h < 20) dominantHueFamily = 'Heritage Burgundy / Crimson';
    else dominantHueFamily = 'Warm Ochre / Champagne Gold';
  }

  const recommendedBackdropHex =
    archetype === 'techwear-neon' || polarity === 'dark-ground'
      ? '#0E1015'
      : archetype === 'editorial-monochrome'
        ? '#FAF7F2'
        : '#F5EFE4';
  const recommendedBackdropLabel =
    recommendedBackdropHex === '#0E1015'
      ? 'Matte Obsidian (#0E1015)'
      : recommendedBackdropHex === '#FAF7F2'
        ? 'Gallery Linen (#FAF7F2)'
        : 'Natural Ecru (#F5EFE4)';
  const recommendedInkMode: MockupInkMode =
    archetype === 'techwear-neon' ? 'live' : 'auto';

  // Score every HD mockup template in the universal catalog
  const catalog = getUniversalHdMockupCatalog();
  const scored: MockupSemanticMatch[] = catalog.map((scene) => {
    let score = 68;
    let reason = 'Clean vector surface compatibility with live drag-and-zoom placement.';
    let inkMode: MockupInkMode = 'auto';

    if (scene.hubCategory === 'uk-ooh-transit') {
      if (archetype === 'editorial-monochrome') {
        score = 95;
        reason = 'Architectural contrast stays legible across UK backlit Tube lightboxes and 48/96-sheet gantries.';
        inkMode = 'auto';
      } else if (archetype === 'heritage-craft') {
        score = 93;
        reason = 'Multi-plate heritage colour prints cleanly on backlit UK 6-sheet bus shelters & cross-track posters.';
        inkMode = 'auto';
      } else if (archetype === 'techwear-neon') {
        score = 86;
        reason = 'Auto-switches to high-contrast dark ink on white UK paper/vinyl panels for daylight pop.';
        inkMode = 'ukipo';
      } else {
        score = 90;
        reason = 'Pure vector geometry scales losslessly to 6-metre 48-sheet and 12-metre 96-sheet UK billboards.';
        inkMode = 'auto';
      }
    } else if (archetype === 'techwear-neon') {
      if (scene.isDarkSurface) {
        score = scene.hubCategory === 'mens-techwear' || scene.hubCategory === 'womens-techwear' ? 98 : 94;
        reason = 'Fluorescent & crisp light plates maintain maximum contrast on matte obsidian fabric & hardware.';
        inkMode = 'live';
      } else {
        score = 72;
        reason = 'Auto-switches to Trust Marine / Ink monochrome edition for crisp readability on light stock.';
        inkMode = 'ukipo';
      }
    } else if (archetype === 'editorial-monochrome') {
      if (scene.hubCategory === 'editorial-web') {
        score = 97;
        reason = 'High-contrast architectural linework harmonizes with gallery plaster, linen weave, and foil bookcloth.';
        inkMode = 'auto';
      } else if (scene.isDarkSurface) {
        score = 88;
        reason = 'Auto-inverts cleanly to Gallery Ivory or Champagne Foil on dark matte techwear.';
        inkMode = 'cream';
      } else {
        score = 84;
        reason = 'Sharp solid monochrome stamp preserves legibility on natural cotton and packaging.';
        inkMode = 'ukipo';
      }
    } else if (archetype === 'heritage-craft') {
      if (scene.hubCategory === 'apparel-retail') {
        score = 97;
        reason = 'Multi-plate spot colours print cleanly onto ecru cotton, kraft paper, and timber fascia signage.';
        inkMode = 'auto';
      } else if (scene.isDarkSurface) {
        score = 84;
        reason = 'Uses single-screen Warm Cream or Metallic Gold ink mode to keep fine detail razor-sharp on dark apparel.';
        inkMode = 'gold';
      } else {
        score = 80;
        reason = 'Clean neutral presentation surface for proof reviews.';
        inkMode = 'auto';
      }
    } else {
      // vibrant-streetwear
      if (
        scene.hubCategory === 'mens-techwear' ||
        scene.hubCategory === 'womens-techwear' ||
        scene.hubCategory === 'bags-gear'
      ) {
        score = 94;
        reason = 'Balanced colour contrast translates seamlessly onto streetwear hoodies, activewear & carry gear.';
        inkMode = 'live';
      } else {
        score = 82;
        reason = 'Versatile print zone with automatic background polarity matching.';
        inkMode = 'auto';
      }
    }

    return {
      scene,
      score,
      reason,
      recommendedInkMode: inkMode,
    };
  });

  scored.sort((a, b) => b.score - a.score);

  return {
    archetype,
    archetypeLabel,
    summary,
    polarity,
    dominantHueFamily,
    avgLuminance: Math.round(avgLuminance * 100) / 100,
    maxSaturation: Math.round(maxSaturation * 100) / 100,
    plateCount: safePlates.length,
    recommendedBackdropHex,
    recommendedBackdropLabel,
    recommendedInkMode,
    topMockupMatches: scored,
  };
}

export function buildPlatesFromTracedSummary(
  plates: TracedPlateSummary[]
): Array<{ hex: string; pixelSharePct: number }> {
  return plates.map((p) => ({ hex: p.hex, pixelSharePct: p.pixelSharePct }));
}
