/**
 * UK Out-of-Home (OOH) & Transit Standards Guide, Realistic London/UK Mockup Scenes,
 * and Pure-Logic Brand Readiness Auditor.
 *
 * Grounded in:
 * - Route UK / Outsmart OOH viewing distance & dwell-time research
 * - Global (TfL Rail / Underground / London Buses), JCDecaux UK, Clear Channel UK, Ocean Outdoor specs
 * - ISO Coated v2 (FOGRA39) print tolerances & UK CAP/ASA/TfL compliance
 * - Cognitive Load Theory (Sweller) & Dual-Coding (Paivio): Dual knowledge modes
 *   ('teen' plain-English analogies vs 'pro' ICP technical production specifications).
 */

import type { MockupSceneDef, MockupSceneId } from './mockupScenes';
import { computeContrastRatio } from '../utils/printPreflightEngine';

export type UkOohAudienceMode = 'teen' | 'pro';

export type UkOohSceneId =
  | 'uk-tube-16sheet'
  | 'uk-overground-6sheet'
  | 'uk-roadside-48sheet'
  | 'uk-bus-shelter-6sheet'
  | 'uk-london-bus-tside'
  | 'uk-landmark-96sheet';

export interface UkOohFormatSpec {
  id: UkOohSceneId;
  ukCode: string;
  title: string;
  shortTitle: string;
  locationLabel: string;
  mediaOwners: string;
  /** Real physical UK dimensions */
  physicalMm: { width: number; height: number };
  visibleMm: { width: number; height: number };
  bleedMm: number;
  safeZoneMm: number;
  /** Standard 1:10 artwork file setup */
  scale1to10Spec: string;
  digitalEquivalentPx: string;
  colorProfile: string;
  maxTacPct: number;
  viewingDistanceM: string;
  avgDwellTime: string;
  complianceNotes: string;
  /** Simple / Teen-friendly plain-English guidance */
  teenSummary: string;
  teenSizeAnalogy: string;
  teenGoldenRule: string;
  teenTooltip: string;
  /** Advanced ICP / Agency technical guidance */
  proSummary: string;
  proCognitiveNote: string;
  proPrintChecklist: string[];
  proTooltip: string;
  /** Mockup scene wiring */
  scene: MockupSceneDef;
}

export const UK_OOH_FORMAT_SPECS: UkOohFormatSpec[] = [
  {
    id: 'uk-tube-16sheet',
    ukCode: '16-Sheet',
    title: 'London Underground Platform',
    shortTitle: 'Tube Platform',
    locationLabel: 'TfL Underground · Across the Tracks',
    mediaOwners: 'Global (Transport for London Rail)',
    physicalMm: { width: 3048, height: 2032 },
    visibleMm: { width: 2948, height: 1932 },
    bleedMm: 50,
    safeZoneMm: 150,
    scale1to10Spec: '304.8 × 203.2 mm @ 300 DPI (30 DPI final)',
    digitalEquivalentPx: '1920 × 1080 px (DEP / DX3) · sRGB',
    colorProfile: 'ISO Coated v2 (FOGRA39) · Backlit Wet-Strength',
    maxTacPct: 300,
    viewingDistanceM: '4 – 8 m across track',
    avgDwellTime: '2 – 4 min (captive wait)',
    complianceNotes: 'TfL Advertising Policy (HFSS food rules apply if showing food products) & UK CAP Code.',
    teenSummary:
      'That big glowing poster right across the Tube tracks while you wait for your train. People stand still staring straight at it for 2 to 4 minutes, so your logo can shine cleanly without needing giant shouting text.',
    teenSizeAnalogy: 'About as wide as a London black cab and taller than a front door (3m × 2m).',
    teenGoldenRule:
      'Keep your logo inside the green safe box so the chunky black metal frame never chops off a letter.',
    teenTooltip: 'Across-the-tracks Tube poster · 2–4 min wait time · Best for clear, memorable logos.',
    proSummary:
      'High-dwell captive London Underground cross-track 16-sheet lightbox. Ideal for heritage crests, typography-led studios, and brand-building announcements where commuters have 120–240 s of unbroken focal time.',
    proCognitiveNote:
      'Captive Dwell Advantage (Route UK): 150+ sec average dwell supports both primary brand mark recognition and secondary strapline recall without overloading working memory.',
    proPrintChecklist: [
      'Supply PDF/X-1a:2001 at 1:10 scale (304.8 × 203.2 mm, 300 ppi effective 30 ppi).',
      'Keep critical marks ≥ 150 mm inside trim to clear black metal bezel & gasket shadow.',
      'Use rich black (C40 M30 Y30 K100, TAC 200%) for backlit density instead of flat 100% K.',
    ],
    proTooltip: '3048×2032 mm · 1:10 @ 300 DPI · Safe 150 mm · Global/TfL Cross-Track FOGRA39.',
    scene: {
      id: 'uk-tube-16sheet',
      label: 'London Underground Cross-Track (16-Sheet)',
      shortLabel: 'Tube 16-Sheet',
      subtitle: 'TfL curved tiled tunnel · 3048×2032 mm backlit cross-track frame',
      imageSrc: '/src/assets/images/uk_ooh_tube_platform_1797635341646.jpg',
      defaultPreset: 'billboard-full',
      placement: { centerX: 50.0, centerY: 48.6, widthPct: 22.0, label: 'Cross-track 16-sheet center' },
      blendMode: 'multiply',
      crestOpacity: 0.94,
      shadowStyle: 'none',
      hubCategory: 'uk-ooh-transit',
      collectionTag: 'UK Transit · TfL Underground',
      frameBounds: { leftPct: 32.3, topPct: 34.4, widthPct: 35.5, heightPct: 28.5, safeInsetPct: 7.5 },
    },
  },
  {
    id: 'uk-overground-6sheet',
    ukCode: '6-Sheet / D6',
    title: 'London Overground Platform',
    shortTitle: 'Overground 6-Sheet',
    locationLabel: 'London Overground & National Rail Stations',
    mediaOwners: 'Global / JCDecaux UK / Clear Channel UK',
    physicalMm: { width: 1200, height: 1800 },
    visibleMm: { width: 1145, height: 1745 },
    bleedMm: 30,
    safeZoneMm: 80,
    scale1to10Spec: '120 × 180 mm @ 300 DPI (30 DPI final)',
    digitalEquivalentPx: '1080 × 1920 px (9:16 D6 Screen) · sRGB',
    colorProfile: 'ISO Coated v2 (FOGRA39) / sRGB Digital D6',
    maxTacPct: 300,
    viewingDistanceM: '1.5 – 6 m on platform',
    avgDwellTime: '90 – 180 sec',
    complianceNotes: 'National Rail / TfL Overground copy clearance; keep QR codes ≥ 90 mm wide for platform scan.',
    teenSummary:
      'The tall glowing poster box right next to the benches on Overground and train platforms. It is the same tall shape as your phone screen, so stacked logos fit naturally with tons of clean breathing room.',
    teenSizeAnalogy: 'Roughly the height and width of a tall kitchen fridge door (1.2m × 1.8m).',
    teenGoldenRule:
      'Because people walk right up to it, pure crisp vector shapes beat blurry screenshots every single time.',
    teenTooltip: 'Tall Overground platform lightbox · Phone-shaped portrait layout · Seen up close.',
    proSummary:
      'Standard UK Rail 6-Sheet portrait panel (1200×1800 mm) with direct 1:1 layout parity to Digital 6-Sheet (D6) 1080×1920 px screens across London Overground, Elizabeth line concourses, and UK National Rail.',
    proCognitiveNote:
      'Eye-Level Proximity (1.5–6 m): Supports fine serif sub-labels and architectural rules that would wash out on roadside billboards, while enforcing vertical visual hierarchy.',
    proPrintChecklist: [
      'Static print: 120 × 180 mm @ 300 DPI CMYK + 3 mm bleed (30 mm full-size).',
      'Digital D6 companion: 1080 × 1920 px RGB PNG/MP4, max 10 MB, 10 s loop.',
      'Maintain ≥ 4.5:1 WCAG contrast to counter open-air overcast canopy reflections.',
    ],
    proTooltip: '1200×1800 mm · D6 1080×1920 px · Bleed 30 mm · Safe 80 mm · Rail Portrait.',
    scene: {
      id: 'uk-overground-6sheet',
      label: 'London Overground Platform (6-Sheet)',
      shortLabel: 'Overground',
      subtitle: 'UK commuter rail pier · 1200×1800 mm illuminated portrait 6-sheet',
      imageSrc: '/src/assets/images/uk_ooh_overground_platform_1797635341386.jpg',
      defaultPreset: 'billboard-full',
      placement: { centerX: 54.45, centerY: 51.0, widthPct: 15.5, label: 'Platform 6-sheet center' },
      blendMode: 'multiply',
      crestOpacity: 0.94,
      shadowStyle: 'none',
      hubCategory: 'uk-ooh-transit',
      collectionTag: 'UK Transit · Overground & Rail',
      frameBounds: { leftPct: 44.3, topPct: 30.5, widthPct: 20.3, heightPct: 41.7, safeInsetPct: 7.0 },
    },
  },
  {
    id: 'uk-roadside-48sheet',
    ukCode: '48-Sheet',
    title: 'UK Roadside 48-Sheet Billboard',
    shortTitle: '48-Sheet Roadside',
    locationLabel: 'British High Street & Railway Viaducts',
    mediaOwners: 'JCDecaux UK / Clear Channel / Global / Ocean',
    physicalMm: { width: 6096, height: 3048 },
    visibleMm: { width: 5996, height: 2948 },
    bleedMm: 50,
    safeZoneMm: 250,
    scale1to10Spec: '609.6 × 304.8 mm @ 300 DPI (30 DPI final)',
    digitalEquivalentPx: '1408 × 704 px / 2048 × 1024 px (D48)',
    colorProfile: 'ISO Coated v2 (FOGRA39) · Blueback Paper / PVC',
    maxTacPct: 280,
    viewingDistanceM: '15 – 60 m road & pavement',
    avgDwellTime: '2 – 5 sec (moving traffic)',
    complianceNotes: 'UK Highway Safety & CAP Code: avoid distracting flashing copy or road-sign lookalike arrows.',
    teenSummary:
      'The classic massive UK billboard bolted onto brick railway bridges and main roads. Drivers and bus riders only see it for 3 seconds—if a friend on a moving bus cannot recognize your logo instantly, make it simpler and bigger.',
    teenSizeAnalogy: 'Two London black cabs parked nose-to-tail wide, and as tall as a single-decker bus (6m × 3m).',
    teenGoldenRule:
      'The 3-Second Rule: 1 giant logo + max 7 words. Anything smaller disappears from across the road.',
    teenTooltip: 'Classic 6m × 3m UK roadside billboard · 3-second glance · Bold, uncluttered marks win.',
    proSummary:
      'The workhorse of UK national OOH (20ft × 10ft, exact 2:1 aspect ratio). Viewed from 15–60 m by vehicular and pedestrian traffic; pure vector outlines are mandatory to avoid raster aliasing at 6-metre scale.',
    proCognitiveNote:
      '3-Second Processing Budget (Miller’s Law + Route UK): Short gaze window demands high figure-ground contrast and minimal element count (≤ 3 focal chunks) for brand recall.',
    proPrintChecklist: [
      'Exact 2:1 canvas at 1:10 scale: 609.6 × 304.8 mm @ 300 DPI, 5 mm bleed (50 mm real).',
      'Minimum letter cap-height ≥ 180 mm (18 mm at 1:10) for 35 m vehicular legibility.',
      'Keep ink TAC ≤ 280% on 115 gsm blueback wet-paste paper to prevent drying smear.',
    ],
    proTooltip: '6096×3048 mm (2:1) · Safe 250 mm · TAC ≤ 280% · 15–60 m vehicular viewing.',
    scene: {
      id: 'uk-roadside-48sheet',
      label: 'UK Roadside 48-Sheet Billboard',
      shortLabel: '48-Sheet',
      subtitle: 'Victorian brick railway viaduct · 6096×3048 mm (2:1 UK standard)',
      imageSrc: '/src/assets/images/uk_ooh_48sheet_billboard_1797635343481.jpg',
      defaultPreset: 'billboard-full',
      placement: { centerX: 50.0, centerY: 48.9, widthPct: 26.5, label: '48-sheet billboard center' },
      blendMode: 'multiply',
      crestOpacity: 0.94,
      shadowStyle: 'none',
      hubCategory: 'uk-ooh-transit',
      collectionTag: 'UK Roadside · 48-Sheet (6m×3m)',
      frameBounds: { leftPct: 24.3, topPct: 30.6, widthPct: 51.4, heightPct: 36.6, safeInsetPct: 6.5 },
    },
  },
  {
    id: 'uk-bus-shelter-6sheet',
    ukCode: 'Adshel 6-Sheet',
    title: 'London High Street Bus Shelter',
    shortTitle: 'Bus Shelter',
    locationLabel: 'UK High Street Pavements & Town Centres',
    mediaOwners: 'Clear Channel UK (Adshel) / JCDecaux UK',
    physicalMm: { width: 1200, height: 1800 },
    visibleMm: { width: 1150, height: 1750 },
    bleedMm: 25,
    safeZoneMm: 75,
    scale1to10Spec: '120 × 180 mm @ 300 DPI (30 DPI final)',
    digitalEquivalentPx: '1080 × 1920 px (Adshel Live D6)',
    colorProfile: 'ISO Coated v2 (FOGRA39) · 150 gsm Backlit Paper',
    maxTacPct: 300,
    viewingDistanceM: '1 – 8 m pavement & queue',
    avgDwellTime: '3 – 6 min (bus wait)',
    complianceNotes: 'Local council street-furniture rules + ASA/CAP Code; glass glare increases at dusk.',
    teenSummary:
      'The glowing glass frame built right into a London bus stop. Shoppers walk past two steps away and commuters sit beside it for minutes—making it the best street format for showing off detailed logos, packaging, or local stores.',
    teenSizeAnalogy: 'Standing eye-level right beside you on the pavement—about the height of an adult.',
    teenGoldenRule:
      'Put your logo in the upper-middle third so a parked pram, umbrella, or bench never blocks it.',
    teenTooltip: 'Eye-level London bus stop frame · 3–6 min dwell · Great for local high-street brands.',
    proSummary:
      'High-frequency UK street furniture 6-sheet lightbox (Clear Channel Adshel / JCDecaux). Captures both high-dwell bus queues (3–6 min) and close-range high-street pedestrian footfall at eye level.',
    proCognitiveNote:
      'Eye-Level Proximity + Optical Centre: Placing the primary emblem slightly above geometric midpoint (~45% from top) matches natural standing eye-line and avoids lower-pavement occlusion.',
    proPrintChecklist: [
      'Visible aperture 1150 × 1750 mm; keep logos & text ≥ 75 mm inside trim edge.',
      'Compensate for ~12% backlit washout by keeping rich dark spot ink density.',
      'Check WCAG AA contrast (≥ 4.5:1) for twilight wet-glass reflection resilience.',
    ],
    proTooltip: '1200×1800 mm · Visible 1150×1750 mm · Safe 75 mm · Clear Channel / JCDecaux.',
    scene: {
      id: 'uk-bus-shelter-6sheet',
      label: 'London Bus Shelter (Adshel 6-Sheet)',
      shortLabel: 'Bus Shelter',
      subtitle: 'Georgian high street pavement · 1200×1800 mm backlit 6-sheet',
      imageSrc: '/src/assets/images/uk_ooh_bus_shelter_1797635344244.jpg',
      defaultPreset: 'billboard-full',
      placement: { centerX: 54.75, centerY: 54.0, widthPct: 16.5, label: 'Bus shelter 6-sheet optical center' },
      blendMode: 'multiply',
      crestOpacity: 0.94,
      shadowStyle: 'none',
      hubCategory: 'uk-ooh-transit',
      collectionTag: 'UK Street · Adshel 6-Sheet',
      frameBounds: { leftPct: 44.1, topPct: 33.4, widthPct: 21.3, heightPct: 44.9, safeInsetPct: 6.5 },
    },
  },
  {
    id: 'uk-london-bus-tside',
    ukCode: 'Bus T-Side',
    title: 'London Double-Decker Bus',
    shortTitle: 'London Bus',
    locationLabel: 'Central London TfL Red Bus Routes',
    mediaOwners: 'Global (Transport for London Buses)',
    physicalMm: { width: 3810, height: 1270 },
    visibleMm: { width: 3710, height: 1170 },
    bleedMm: 50,
    safeZoneMm: 100,
    scale1to10Spec: '381 × 127 mm @ 300 DPI (30 DPI final)',
    digitalEquivalentPx: 'Static vinyl print only (3M Cast Vinyl)',
    colorProfile: 'ISO Coated v2 (FOGRA39) · UV Laminated Cast Vinyl',
    maxTacPct: 300,
    viewingDistanceM: '5 – 35 m moving street view',
    avgDwellTime: '3 – 8 sec (moving vehicle)',
    complianceNotes: 'TfL Bus Livery Rule: cannot obscure bus fleet numbers, roundel, or emergency exit windows.',
    teenSummary:
      'A moving billboard riding right down Oxford Street and local high streets on an iconic red London bus! Because the red paint is super bright, putting your logo on a clean white strip makes eyes snap straight to it.',
    teenSizeAnalogy: 'A long, slim horizontal strip stretched between the upstairs and downstairs windows.',
    teenGoldenRule:
      'Use a clean white panel with high-contrast dark ink—never put dark red text on a red bus!',
    teenTooltip: 'Moving red London double-decker bus strip · Instant street visibility · High contrast wins.',
    proSummary:
      'Iconic TfL red double-decker side panel (Superside / T-Side strip, 3:1 aspect). Delivers high-reach mobile impressions across central London pedestrian zones and arterial bus corridors.',
    proCognitiveNote:
      'Von Restorff Isolation Effect: High-chroma TfL red livery (Pantone 485 C) acts as a natural frame; a restrained archival white panel with Carbon/Cypress mark creates immediate figure-ground pop.',
    proPrintChecklist: [
      'Print on 3M Controltac cast polymeric vinyl with anti-graffiti UV gloss/satin laminate.',
      'Maintain 100 mm safe margin from upper-deck window rubber seals and chamfer edge.',
      'Vector paths required; avoid hairline strokes < 4 mm real-world width (motion blur).',
    ],
    proTooltip: '3810×1270 mm (3:1) · Safe 100 mm · 3M Cast Vinyl · TfL Bus Livery compliant.',
    scene: {
      id: 'uk-london-bus-tside',
      label: 'London Double-Decker Bus Side (T-Side)',
      shortLabel: 'London Bus',
      subtitle: 'Central London red bus · 3810×1270 mm horizontal vinyl panel',
      imageSrc: '/src/assets/images/uk_ooh_london_bus_1797635345277.jpg',
      defaultPreset: 'billboard-full',
      placement: { centerX: 42.2, centerY: 45.9, widthPct: 5.8, label: 'Bus side panel center' },
      blendMode: 'multiply',
      crestOpacity: 0.96,
      shadowStyle: 'none',
      hubCategory: 'uk-ooh-transit',
      collectionTag: 'UK Transit · TfL London Bus',
      frameBounds: { leftPct: 27.5, topPct: 42.6, widthPct: 28.5, heightPct: 6.6, safeInsetPct: 10.0 },
    },
  },
  {
    id: 'uk-landmark-96sheet',
    ukCode: '96-Sheet',
    title: 'Canary Wharf Landmark Gantry',
    shortTitle: '96-Sheet Landmark',
    locationLabel: 'Canary Wharf, Arterial Gateways & Major UK Cities',
    mediaOwners: 'Ocean Outdoor / JCDecaux UK / Global',
    physicalMm: { width: 12192, height: 3048 },
    visibleMm: { width: 12092, height: 2948 },
    bleedMm: 75,
    safeZoneMm: 300,
    scale1to10Spec: '1219.2 × 304.8 mm @ 300 DPI (30 DPI final)',
    digitalEquivalentPx: '2816 × 704 px (4:1 Digital 96-Sheet)',
    colorProfile: 'ISO Coated v2 (FOGRA39) · Frontlit Mesh / Vinyl',
    maxTacPct: 280,
    viewingDistanceM: '25 – 120 m gateway & plaza',
    avgDwellTime: '4 – 10 sec',
    complianceNotes: 'Structural gantry shadow clearance (300 mm); high-altitude wind-mesh ink absorption compensation.',
    teenSummary:
      'The ultimate mega-billboard you see towering over Canary Wharf and major UK roads—twice as wide as a normal billboard! It proves a brand has truly arrived, so give your logo massive whitespace like an art gallery.',
    teenSizeAnalogy: 'As wide as a full London double-decker bus parked sideways (12.2 metres wide!).',
    teenGoldenRule:
      'Whitespace equals luxury. Center your emblem with huge clean margins—never stretch a logo sideways to fill the space.',
    teenTooltip: 'Colossal 12m × 3m UK landmark gantry · Massive brand authority · Never stretch logos.',
    proSummary:
      'Flagship UK 96-Sheet panoramic gantry (40ft × 10ft, exact 4:1 aspect ratio). Used for category-defining launches in Canary Wharf, Cromwell Road, and major UK motorway gateways.',
    proCognitiveNote:
      'Prestige Framing & Spatial Restraint: Generous negative space on 12-metre architectural spans signals institutional authority and lowers visual search latency from 100 m away.',
    proPrintChecklist: [
      'Pure cubic Bezier vector PDF/X-4 or 1:10 scale (1219.2 × 304.8 mm @ 300 DPI).',
      'Mandatory 300 mm structural safe margin clears steel gantry lip and eyelet pockets.',
      'Never non-uniformly scale logos to match 4:1 width; preserve exact 1:1 aspect ratio.',
    ],
    proTooltip: '12192×3048 mm (4:1) · Safe 300 mm · 25–120 m · Ocean / JCDecaux Landmark.',
    scene: {
      id: 'uk-landmark-96sheet',
      label: 'Canary Wharf Landmark Gantry (96-Sheet)',
      shortLabel: '96-Sheet',
      subtitle: 'London architectural gantry · 12192×3048 mm (4:1 panoramic)',
      imageSrc: '/src/assets/images/uk_ooh_96sheet_landmark_1797635345435.jpg',
      defaultPreset: 'billboard-full',
      placement: { centerX: 50.0, centerY: 48.0, widthPct: 16.0, label: '96-sheet panoramic center' },
      blendMode: 'multiply',
      crestOpacity: 0.94,
      shadowStyle: 'none',
      hubCategory: 'uk-ooh-transit',
      collectionTag: 'UK Landmark · 96-Sheet (12m×3m)',
      frameBounds: { leftPct: 15.8, topPct: 37.6, widthPct: 68.4, heightPct: 20.9, safeInsetPct: 6.0 },
    },
  },
];

export const UK_OOH_MOCKUP_SCENES: MockupSceneDef[] = UK_OOH_FORMAT_SPECS.map((s) => s.scene);

export function findUkOohSpecBySceneId(sceneId: MockupSceneId): UkOohFormatSpec | undefined {
  return UK_OOH_FORMAT_SPECS.find((s) => s.id === sceneId);
}

export function isUkOohSceneId(sceneId: MockupSceneId): sceneId is UkOohSceneId {
  return UK_OOH_FORMAT_SPECS.some((s) => s.id === sceneId);
}

export interface UkOohReadinessCheck {
  id: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  teenMessage: string;
  proMessage: string;
}

export interface UkOohReadinessReport {
  formatId: UkOohSceneId;
  ukCode: string;
  brandName: string;
  overallStatus: 'ready' | 'review' | 'action-needed';
  contrastRatioOnWhite: number;
  checks: UkOohReadinessCheck[];
}

function contrastOnWhite(hex: string): number {
  return computeContrastRatio(hex, '#FFFFFF');
}

/**
 * Pure-logic UK OOH Brand Readiness Auditor.
 * Validates a brand's active vector artwork against the chosen UK billboard or transit format.
 */
export function evaluateBrandForUkOoh(params: {
  formatId: UkOohSceneId;
  brandName: string;
  primaryHexes: string[];
  isPureVector: boolean;
  pathCount: number;
  maxLayerCount: number;
}): UkOohReadinessReport {
  const spec = UK_OOH_FORMAT_SPECS.find((s) => s.id === params.formatId);
  if (!spec) {
    throw new Error(`Unknown UK OOH format ID: "${String(params.formatId)}".`);
  }

  const safeHexes = params.primaryHexes.length > 0 ? params.primaryHexes : ['#0D1114'];
  const bestContrast = Math.max(...safeHexes.map((h) => contrastOnWhite(h)));
  const checks: UkOohReadinessCheck[] = [];

  // 1. Infinite Vector Scalability (crucial for 6m 48-sheet & 12m 96-sheet)
  checks.push({
    id: 'vector-scale',
    label: 'Large-Format Vector Sharpness',
    status: params.isPureVector ? 'pass' : 'fail',
    teenMessage: params.isPureVector
      ? `Your logo is pure vector math—so blowing it up to ${spec.physicalMm.width / 1000}m wide stays razor sharp with zero blur.`
      : `Raster images turn blurry when printed ${spec.physicalMm.width / 1000}m wide—trace it to SVG vectors first.`,
    proMessage: params.isPureVector
      ? `PASS: Resolution-independent cubic Bezier geometry scales losslessly to ${spec.physicalMm.width}×${spec.physicalMm.height} mm (${spec.scale1to10Spec}).`
      : `FAIL: Embedded bitmap detected. UK ${spec.ukCode} requires vector PDF/X-4 or 300 ppi @ 1:10 scale.`,
  });

  // 2. Figure-Ground Contrast on UK White / Backlit Panel
  const contrastStatus: 'pass' | 'warn' | 'fail' =
    bestContrast >= 4.5 ? 'pass' : bestContrast >= 3.0 ? 'warn' : 'fail';
  checks.push({
    id: 'contrast',
    label: 'Distance Contrast & Daylight Pop',
    status: contrastStatus,
    teenMessage:
      contrastStatus === 'pass'
        ? `Strong contrast (${bestContrast}:1) — people will spot ${params.brandName} cleanly even on a rainy London afternoon.`
        : contrastStatus === 'warn'
          ? `Medium contrast (${bestContrast}:1) — consider switching to UKIPO Black or Carbon ink for brighter street pop.`
          : `Too faint on white paper (${bestContrast}:1) — switch Ink Edition to UKIPO Black or a darker plate so commuters can read it.`,
    proMessage:
      contrastStatus === 'pass'
        ? `PASS: Peak ink luminance ratio ${bestContrast}:1 on #FFFFFF clears WCAG AA (4.5:1) & ~12% backlit washout margin.`
        : `ACTION: Peak contrast ${bestContrast}:1 falls below 4.5:1 threshold for ${spec.viewingDistanceM} viewing distance.`,
  });

  // 3. Viewing-Distance Cognitive Load / Complexity
  const isFastMoving =
    spec.id === 'uk-roadside-48sheet' ||
    spec.id === 'uk-london-bus-tside' ||
    spec.id === 'uk-landmark-96sheet';
  const highDetail = params.pathCount > 400;
  const loadStatus: 'pass' | 'warn' = isFastMoving && highDetail ? 'warn' : 'pass';
  checks.push({
    id: 'cognitive-load',
    label: isFastMoving ? '3-Second Glance Readability' : 'Station Dwell Legibility',
    status: loadStatus,
    teenMessage:
      loadStatus === 'pass'
        ? isFastMoving
          ? `Clean silhouette (${params.pathCount} paths) — fast enough for someone on a moving bus or car to recognize in 3 seconds.`
          : `Ideal detail level for ${spec.avgDwellTime} commuter dwell time while waiting on the platform.`
        : `Detailed crest (${params.pathCount} paths) — looks awesome up close, but on a fast ${spec.shortTitle} try scaling it up or using the bold single-ink edition!`,
    proMessage:
      loadStatus === 'pass'
        ? `PASS: Geometry complexity (${params.pathCount} paths, ${params.maxLayerCount} layers) matches ${spec.avgDwellTime} Route UK dwell profile.`
        : `ADVISORY: High path count (${params.pathCount}) on fast-transit ${spec.ukCode} (${spec.viewingDistanceM}). Verify cap-height ≥ 180 mm and strip fine drop-shadows.`,
  });

  // 4. Safe Zone & Trim Clearance
  checks.push({
    id: 'safe-zone',
    label: `UK Frame Safe Margin (${spec.safeZoneMm} mm)`,
    status: 'pass',
    teenMessage: `Toggle "Safe Zone Box" to see the exact inner box—keep every letter inside it so the frame never hides your edges.`,
    proMessage: `SPEC: Trim ${spec.physicalMm.width}×${spec.physicalMm.height} mm · Visible ${spec.visibleMm.width}×${spec.visibleMm.height} mm · Bleed ${spec.bleedMm} mm · Safe Margin ${spec.safeZoneMm} mm.`,
  });

  const hasFail = checks.some((c) => c.status === 'fail');
  const hasWarn = checks.some((c) => c.status === 'warn');

  return {
    formatId: spec.id,
    ukCode: spec.ukCode,
    brandName: params.brandName,
    overallStatus: hasFail ? 'action-needed' : hasWarn ? 'review' : 'ready',
    contrastRatioOnWhite: bestContrast,
    checks,
  };
}
