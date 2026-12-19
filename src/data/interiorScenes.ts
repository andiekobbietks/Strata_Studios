/**
 * Interior Room Backdrops, Framed Fine-Art Painting Profiles, Repeat Presets,
 * and Preloaded Showcase Artwork Configuration (Sharonita Kostini brief + attached drawing).
 */

import type { WallpaperRepeatMode } from '../utils/wallpaperInteriorEngine';

export type InteriorRoomId =
  | 'nursery-school'
  | 'kids-bedroom'
  | 'kids-restaurant'
  | 'playgroup-studio'
  | 'adult-funky-living';

export type InteriorDisplayMode = 'wallpaper' | 'painting';

export type PaintingFrameId = 'canvas' | 'oak' | 'black' | 'float';

export type PaintingSizeId = 'a2' | 'a1' | 'a0' | 'gallery-90x120';

export interface WallPlaneRect {
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
}

export interface InteriorRoomPreset {
  id: InteriorRoomId;
  name: string;
  shortLabel: string;
  audienceTag: 'Kids & Education' | 'Kids Hospitality' | 'Adult Funky Interiors';
  imageUrl: string;
  defaultDisplayMode: InteriorDisplayMode;
  defaultWallWidthM: number;
  defaultWallHeightM: number;
  wallPlane: WallPlaneRect;
  paintingPlacement: WallPlaneRect;
  teenTip: string;
  proSpec: string;
  commercialUseCase: string;
}

export interface PaintingFramePreset {
  id: PaintingFrameId;
  name: string;
  shortLabel: string;
  borderColor: string;
  innerMatBg: string;
  frameThicknessPx: number;
  matPaddingPx: number;
  shadowCss: string;
  teenTip: string;
  proSpec: string;
}

export interface PaintingSizePreset {
  id: PaintingSizeId;
  label: string;
  dimensionsCm: string;
  scaleFactor: number;
  printSpec: string;
}

export interface RepeatModeMeta {
  id: WallpaperRepeatMode;
  label: string;
  shortLabel: string;
  teenSummary: string;
  proSummary: string;
}

export const PRELOADED_SHOWCASE_ARTWORK = {
  id: 'sharon-playful-figures-01',
  title: 'Playful Figures — Original Hand-Drawn Series',
  subtitle: 'Preloaded from attached Photo.pdf · Ready for Nursery Wallpaper, Adult Paintings & UKIPO DF2A',
  originalPdfUrl: '/assets/aistudio/Photo_33b45a1d.pdf',
  originalImageUrl: '/assets/interiors/sharon-drawing-original.jpg',
  restoredImageUrl: '/assets/interiors/sharon-drawing-restored.jpg',
  fileName: 'Photo.pdf (iOS Quartz PDFContext)',
  knownPdfContext: {
    producer: 'iOS Version 27.2 (Build 24B119) Quartz PDFContext',
    creator: 'Photos',
    creationDate: '2026-12-18 23:59:06 UTC',
    sourceNote: 'Captured on iPhone video frame (1290×1822px) and exported via Apple Photos PDF wrapper.',
  },
};

export const INTERIOR_ROOMS: InteriorRoomPreset[] = [
  {
    id: 'nursery-school',
    name: 'UK Nursery School Classroom',
    shortLabel: 'Nursery School',
    audienceTag: 'Kids & Education',
    imageUrl: '/assets/interiors/nursery-school.jpg',
    defaultDisplayMode: 'wallpaper',
    defaultWallWidthM: 4.4,
    defaultWallHeightM: 2.7,
    wallPlane: { leftPct: 30, topPct: 14.5, widthPct: 50.5, heightPct: 47.5 },
    paintingPlacement: { leftPct: 45.5, topPct: 21, widthPct: 19.5, heightPct: 36 },
    teenTip:
      'Kids love spotting playful characters at eye level! Keeping a bold, colourful pattern across the main feature wall turns a quiet Montessori classroom into a joyful story wall.',
    proSpec:
      'Commercial Nursery Spec: BS EN 15102 Euroclass B-s1,d0 fire rated, EN 235 Extra-Washable / Scrubbable non-woven vinyl, VOC A+ phthalate-free latex inks.',
    commercialUseCase:
      'Licensing pitch for UK private nurseries, Ofsted-rated early years settings, and pediatric waiting rooms.',
  },
  {
    id: 'kids-bedroom',
    name: 'Contemporary Kids Bedroom',
    shortLabel: 'Kids Bedroom',
    audienceTag: 'Kids & Education',
    imageUrl: '/assets/interiors/kids-bedroom.jpg',
    defaultDisplayMode: 'wallpaper',
    defaultWallWidthM: 3.8,
    defaultWallHeightM: 2.5,
    wallPlane: { leftPct: 19.5, topPct: 5, widthPct: 67, heightPct: 48.5 },
    paintingPlacement: { leftPct: 42.5, topPct: 14, widthPct: 19, heightPct: 34 },
    teenTip:
      'One statement wallpaper wall behind the bed gives huge personality without making the bedroom feel busy—and parents can hang it in an afternoon with paste-the-wall rolls.',
    proSpec:
      'Residential UK/EU Standard 53 cm × 10.05 m Non-Woven 180 gsm Matte Paste-the-Wall · Spongeable · Lightfastness >6 Blue Wool Scale.',
    commercialUseCase:
      'Direct-to-consumer e-commerce rolls (per-roll pricing £65–£110) and interior-designer trade sample books.',
  },
  {
    id: 'kids-restaurant',
    name: 'Family Kids Restaurant & Café',
    shortLabel: 'Kids Restaurant',
    audienceTag: 'Kids Hospitality',
    imageUrl: '/assets/interiors/kids-restaurant.jpg',
    defaultDisplayMode: 'wallpaper',
    defaultWallWidthM: 6.2,
    defaultWallHeightM: 2.8,
    wallPlane: { leftPct: 12.2, topPct: 14, widthPct: 75.6, heightPct: 50.2 },
    paintingPlacement: { leftPct: 39.5, topPct: 20, widthPct: 21, heightPct: 37 },
    teenTip:
      'A funky mural wall right above the dining booths gives families an instant photo backdrop—kids stay entertained spotting figures while parents order coffee!',
    proSpec:
      'Hospitality Contract Grade: 300 gsm Type II Textured Vinyl · Euroclass B-s1,d0 · Stain & Splash Wipeable · Half-Drop 53 cm Commercial Repeat.',
    commercialUseCase:
      'B2B commercial contracts for family cafés, ice-cream parlours, boutique hotels, and children’s party venues.',
  },
  {
    id: 'playgroup-studio',
    name: 'Creative Playgroup & Soft-Play Studio',
    shortLabel: 'Playgroup',
    audienceTag: 'Kids & Education',
    imageUrl: '/assets/interiors/playgroup-studio.jpg',
    defaultDisplayMode: 'wallpaper',
    defaultWallWidthM: 4.8,
    defaultWallHeightM: 2.7,
    wallPlane: { leftPct: 19.5, topPct: 17.5, widthPct: 61.3, heightPct: 43 },
    paintingPlacement: { leftPct: 42, topPct: 22, widthPct: 18, heightPct: 33 },
    teenTip:
      'Soft-play rooms have lots of toys on the floor, so placing crisp, colourful hand-drawn artwork on the upper wall makes the whole studio look like a designer gallery for kids.',
    proSpec:
      'High-Traffic Commercial Wallcovering · Impact-Resistant Non-Woven Backing · Matte Anti-Glare Finish under Overhead Skylights.',
    commercialUseCase:
      'Bespoke mural licensing for community playgroups, kids art clubs, and sensory play franchises.',
  },
  {
    id: 'adult-funky-living',
    name: 'Adult Funky Living Room & Gallery',
    shortLabel: 'Adult Living Room',
    audienceTag: 'Adult Funky Interiors',
    imageUrl: '/assets/interiors/adult-funky-living.jpg',
    defaultDisplayMode: 'painting',
    defaultWallWidthM: 4.5,
    defaultWallHeightM: 2.9,
    wallPlane: { leftPct: 25, topPct: 2, widthPct: 66.5, heightPct: 62 },
    paintingPlacement: { leftPct: 45, topPct: 11, widthPct: 25.5, heightPct: 47 },
    teenTip:
      'Pop-art hand drawings aren’t just for kids! Framed big above a terracotta sofa, the exact same artwork becomes a £400–£2,500 funky statement painting for design-loving adults.',
    proSpec:
      'Archival Fine-Art Giclée on 310 gsm Hahnemühle Photo Rag or 380 gsm Cotton Duck Canvas · 12-Ink Archival Pigment · Signed Edition COA.',
    commercialUseCase:
      'Limited-edition fine-art prints, gallery exhibitions, Saatchi/Artsy drops, and interior stylist commissions.',
  },
];

export const PAINTING_FRAMES: PaintingFramePreset[] = [
  {
    id: 'canvas',
    name: 'Gallery Canvas Wrap',
    shortLabel: 'Canvas Wrap',
    borderColor: '#E8E3D9',
    innerMatBg: '#FAF7F0',
    frameThicknessPx: 3,
    matPaddingPx: 0,
    shadowCss: '0 18px 34px rgba(17, 24, 28, 0.28), 0 4px 10px rgba(17, 24, 28, 0.16)',
    teenTip: 'Frameless 38 mm thick stretched canvas—modern, bold, and lets the artwork fill every edge.',
    proSpec: '38 mm kiln-dried pine stretcher bar, mirror-edge gallery wrap, 380 gsm matte archival cotton canvas.',
  },
  {
    id: 'oak',
    name: 'Warm Solid Oak Box Frame',
    shortLabel: 'Oak Frame',
    borderColor: '#B58958',
    innerMatBg: '#FFFFFF',
    frameThicknessPx: 11,
    matPaddingPx: 12,
    shadowCss: '0 16px 32px rgba(17, 24, 28, 0.25), inset 0 0 0 1px rgba(92, 62, 31, 0.45)',
    teenTip: 'Natural warm wood with a crisp white border—looks super high-end in bright London flats and nurseries.',
    proSpec: '22 mm FSC European solid oak box moulding, 50 mm acid-free conservation mountboard, anti-reflective UV70 museum glass.',
  },
  {
    id: 'black',
    name: 'Matte Black Architectural Frame',
    shortLabel: 'Matte Black',
    borderColor: '#18181B',
    innerMatBg: '#FFFFFF',
    frameThicknessPx: 10,
    matPaddingPx: 14,
    shadowCss: '0 18px 36px rgba(17, 24, 28, 0.30)',
    teenTip: 'Sharp black outline makes bright marker colours pop off the wall like a Keith Haring gallery print.',
    proSpec: '20 mm matte-black anodised aluminium/ash gallery profile, 60 mm museum white mount, archival dry-mount backing.',
  },
  {
    id: 'float',
    name: 'Museum Shadow-Gap Float Mount',
    shortLabel: 'Float Mount',
    borderColor: '#2B2623',
    innerMatBg: '#141413',
    frameThicknessPx: 8,
    matPaddingPx: 5,
    shadowCss: '0 20px 38px rgba(17, 24, 28, 0.34)',
    teenTip: 'A slim dark shadow gap around the canvas makes the painting look like it is floating inside the frame.',
    proSpec: '10 mm dark-walnut/ebony tray frame with 6 mm recessed shadow gap for stretched canvas or Dibond aluminium panels.',
  },
];

export const PAINTING_SIZES: PaintingSizePreset[] = [
  { id: 'a2', label: 'A2 Collector', dimensionsCm: '42 × 59.4 cm', scaleFactor: 0.72, printSpec: '300 DPI · 4961 × 7016 px' },
  { id: 'a1', label: 'A1 Feature', dimensionsCm: '59.4 × 84.1 cm', scaleFactor: 0.9, printSpec: '300 DPI · 7016 × 9933 px' },
  { id: 'a0', label: 'A0 Statement', dimensionsCm: '84.1 × 118.9 cm', scaleFactor: 1.06, printSpec: '300 DPI · 9933 × 14043 px' },
  { id: 'gallery-90x120', label: 'Gallery 90×120', dimensionsCm: '90 × 120 cm', scaleFactor: 1.18, printSpec: 'Vector / 200+ DPI Canvas' },
];

export const REPEAT_MODES: RepeatModeMeta[] = [
  {
    id: 'half-drop',
    label: 'Half-Drop Repeat',
    shortLabel: 'Half-Drop',
    teenSummary: 'Shifts every second strip halfway down—the #1 trick pro wallpaper designers use so rows never look blocky.',
    proSummary: 'Offset 50% vertical step per alternating drop; increases diagonal rhythm and hides horizontal seam lines (+half-repeat match allowance).',
  },
  {
    id: 'mirror',
    label: 'Mirror Seamless (Zero-Seam)',
    shortLabel: 'Mirror',
    teenSummary: 'Flips tiles edge-to-edge like a kaleidoscope so every border connects smoothly with zero hard lines.',
    proSummary: '2×2 mirrored dihedral symmetry tile guaranteeing 100% continuous edge boundaries for hand-drawn illustrations.',
  },
  {
    id: 'brick',
    label: 'Half-Brick Repeat',
    shortLabel: 'Brick',
    teenSummary: 'Staggers horizontal rows like brickwork—great for playful nursery walls and wide café murals.',
    proSummary: '50% horizontal offset on alternating rows; effective for wide-width commercial vinyl murals and textile yardage.',
  },
  {
    id: 'full-drop',
    label: 'Full-Drop Grid',
    shortLabel: 'Grid',
    teenSummary: 'Lines every tile straight across and straight down—uses the least extra paper when hanging rolls.',
    proSummary: 'Straight-match vertical/horizontal repeat with minimum pattern-match trim wastage.',
  },
];
