/**
 * ANDIEKOBBIETECH. (AKTOps Brand System — Andrea Kwabena Technologies)
 * Official Brand Profile, Exact Layered AK Circuit Vector SVG, Editable Exo 2
 * 404 Split Wordmark Lockup, Trust Blue (Hue 216) + Space Blue (Hue 232) +
 * Pale Charge (Hue 141) Palette, and Complete Male & Female Techwear Collections.
 */

import type { EditionPreset, ProductionSheetMeta } from './nostalgiaCrest';
import type {
  MockupSceneDef,
  MockupSceneId,
  TshirtShadeOption,
} from './mockupScenes';
import {
  HD_TECHWEAR_MOCKUP_SCENES,
  MOCKUP_SCENES,
  TSHIRT_SILHOUETTE_POLYGON,
} from './mockupScenes';
import type { SpotPlateUiMeta, BackdropSwatchMeta } from './brandProfiles';
import type { BrandColorSpec, SeparationFilmDef } from '../utils/productionPackExporter';

export const AKTOPS_TRUST_BLUE_PDF_URL =
  '/assets/aistudio/AKTOps_Trust_Blue_and_Pale_Charge_671d969c.pdf';
export const AKTOPS_WORDMARK_SPLIT_PDF_URL =
  '/assets/aistudio/AKTOps_Wordmark_404_Split_v2_dd328db7.pdf';
export const AKTOPS_MENS_FLATLAY_URL = '/assets/aistudio/image_cda5eabf.png';
export const AKTOPS_WOMENS_FLATLAY_URL = '/assets/aistudio/image_9aa3a813.png';

export const AKTOPS_VECTOR_PATH_COUNT = 26;

export interface AktopsRampSwatch {
  step: string;
  hex: string;
  role: string;
}

export const AKTOPS_MARINE_BLUE_RAMP: AktopsRampSwatch[] = [
  { step: 'Deep 950', hex: '#06152C', role: 'Deep navy structural canvas' },
  { step: 'Page 900', hex: '#091F40', role: 'Working trust page ground' },
  { step: 'Surface 800', hex: '#0D2C5B', role: 'Trust cards & form panels' },
  { step: 'Raised 700', hex: '#113A78', role: 'Elevated interactive surface' },
  { step: 'Border 600', hex: '#164A99', role: '1px hairline card border' },
  { step: 'Signal 500', hex: '#196BE6', role: 'Fills, focus & circuit traces' },
  { step: 'Link 400', hex: '#609EFB', role: 'Links on navy & 2px focus ring' },
  { step: 'Muted 300', hex: '#A2C0EB', role: 'Muted labels (8.8:1 AA)' },
  { step: 'Secondary 200', hex: '#CADAF2', role: 'Secondary prose (11.6:1 AA)' },
  { step: 'Tint 100', hex: '#E7EEF8', role: 'Light neutral tint' },
];

export const AKTOPS_SPACE_BLUE_RAMP: AktopsRampSwatch[] = [
  { step: 'Deep 950', hex: '#040613', role: 'Rare deep hero void' },
  { step: 'Page 900', hex: '#090D25', role: 'Rare violet-navy hero backdrop' },
  { step: 'Surface 800', hex: '#0F153E', role: 'Hero card container' },
  { step: 'Raised 700', hex: '#151E59', role: 'Elevated hero element' },
  { step: 'Border 600', hex: '#1C2878', role: 'Subtle violet-blue rule' },
  { step: 'Signal 500', hex: '#1934E6', role: 'Space signal accent' },
  { step: 'Link 400', hex: '#6075FB', role: 'Space link highlight' },
  { step: 'Muted 300', hex: '#A2ACEB', role: 'Secondary hero metadata' },
  { step: 'Secondary 200', hex: '#CACFF2', role: 'Hero body copy' },
  { step: 'Tint 100', hex: '#E7EAF8', role: 'Cool space tint' },
];

export const AKTOPS_PALE_CHARGE_RAMP: AktopsRampSwatch[] = [
  { step: 'Firing', hex: '#39FF14', role: '404 fringe only · 14.8:1 on ink' },
  { step: 'Logo Green', hex: '#19E660', role: 'Default charge · Hue 141° S80 L50' },
  { step: 'Soft', hex: '#35E973', role: 'Primary buttons on navy' },
  { step: 'Pale', hex: '#51EC86', role: 'Large areas & hover · 10.7:1 on navy' },
  { step: 'Mist', hex: '#8EEBAE', role: 'Tints and subtle chips' },
  { step: 'Haze', hex: '#C6F1D5', role: 'Backgrounds on light' },
];

export interface ExtractedMerchAsset {
  id: string;
  collection: 'mens' | 'womens';
  name: string;
  category: string;
  spec: string;
  targetSceneId: MockupSceneId;
  /** Approximate region (%) on the original attached flatlay image for interactive hotspots */
  hotspot: { x: number; y: number };
}

export const AKTOPS_EXTRACTED_MERCH_ASSETS: ExtractedMerchAsset[] = [
  // Men's Collection (extracted from image_cda5eabf.png)
  {
    id: 'mens-chest-hoodie',
    collection: 'mens',
    name: 'Heavyweight Obsidian Pullover Hoodie',
    category: 'Outerwear',
    spec: 'Full-chest AK circuit mark + ANDIEKOBBIETECH wordmark · Emerald hood lining',
    targetSceneId: 'aktops-mens-hoodie',
    hotspot: { x: 49, y: 20 },
  },
  {
    id: 'mens-heather-hoodie',
    collection: 'mens',
    name: 'Heather Ash Studio Hoodie',
    category: 'Outerwear',
    spec: 'Left-chest compact AK monogram on athletic heather fleece',
    targetSceneId: 'aktops-mens-hoodie',
    hotspot: { x: 80, y: 22 },
  },
  {
    id: 'mens-gym-duffel',
    collection: 'mens',
    name: 'Ballistic Sneaker-Pocket Gym Duffel',
    category: 'Bags & Carry',
    spec: 'Circuit-etched nylon side panel + crisp front AK lockup',
    targetSceneId: 'aktops-duffel-bag',
    hotspot: { x: 55, y: 44 },
  },
  {
    id: 'mens-snapback-beanie',
    collection: 'mens',
    name: 'Snapback Cap & Ribbed Knit Beanie',
    category: 'Headwear',
    spec: '3D raised puff-embroidery AK emblem on obsidian twill & knit cuff',
    targetSceneId: 'aktops-headwear',
    hotspot: { x: 48, y: 61 },
  },
  {
    id: 'mens-desk-tumbler',
    collection: 'mens',
    name: 'Insulated Steel Tumbler & Desk Kit',
    category: 'Hardware',
    spec: 'Powder-coated bottle, stitched circuit mousepad, phone & earbuds case',
    targetSceneId: 'aktops-desk-kit',
    hotspot: { x: 20, y: 72 },
  },
  {
    id: 'mens-tactical-backpack',
    collection: 'mens',
    name: 'Tactical Commuter Tech Backpack',
    category: 'Bags & Carry',
    spec: 'Weatherproof obsidian ballistic shell · upper pocket AK mark',
    targetSceneId: 'aktops-backpack',
    hotspot: { x: 83, y: 82 },
  },
  {
    id: 'mens-graphic-tee',
    collection: 'mens',
    name: 'Folded Heavyweight Graphic Tee',
    category: 'Apparel',
    spec: 'Clean 3-plate plastisol screenprint on 240gsm cotton',
    targetSceneId: 'tshirt',
    hotspot: { x: 21, y: 88 },
  },
  // Women's Techwear Collection (extracted from image_9aa3a813.png)
  {
    id: 'womens-cropped-hoodie',
    collection: 'womens',
    name: 'Cropped Neon-Lined Tech Hoodie',
    category: "Women's Outerwear",
    spec: 'Obsidian #0E1015 cropped fleece with #3AFF57 neon hood lining & chest crest',
    targetSceneId: 'aktops-womens-techwear',
    hotspot: { x: 25, y: 15 },
  },
  {
    id: 'womens-zip-hoodie',
    collection: 'womens',
    name: 'Full-Zip Fitted Track & Sleeve-Print Hoodie',
    category: "Women's Outerwear",
    spec: 'Vertical sleeve ANDIEKOBBIETECH print + compact chest AK monogram',
    targetSceneId: 'aktops-mens-hoodie',
    hotspot: { x: 75, y: 18 },
  },
  {
    id: 'womens-activewear-set',
    collection: 'womens',
    name: 'Tech Sports Bra, Skort & Compression Shorts',
    category: 'Fitness Apparel',
    spec: 'Breathable matte tech jersey with neon #3AFF57 seam piping & synchronized AK mark',
    targetSceneId: 'aktops-womens-techwear',
    hotspot: { x: 46, y: 36 },
  },
  {
    id: 'womens-gym-duffel',
    collection: 'womens',
    name: "Women's Circuit-Print Gym Duffel",
    category: 'Bags & Carry',
    spec: 'Compact obsidian weekender with full AK circuit graphic & reflective trace',
    targetSceneId: 'aktops-duffel-bag',
    hotspot: { x: 56, y: 61 },
  },
  {
    id: 'womens-headwear-duo',
    collection: 'womens',
    name: "Women's Snapback Cap & Knit Beanie",
    category: 'Headwear',
    spec: 'Matching obsidian twill cap and soft cuffed beanie with high-contrast AK emblem',
    targetSceneId: 'aktops-headwear',
    hotspot: { x: 52, y: 74 },
  },
  {
    id: 'womens-tech-pouch-kit',
    collection: 'womens',
    name: 'Crossbody Tech Pouch, Phone & Earbuds Kit',
    category: 'Accessories',
    spec: 'Matte phone case, wireless earbuds pod, wrist lanyard & zip organizer',
    targetSceneId: 'aktops-desk-kit',
    hotspot: { x: 80, y: 76 },
  },
];

/**
 * Exact Layered Cubic Bezier SVG for ANDIEKOBBIETECH. (Official AK Circuit Mark + Split Wordmark)
 * Cleanly separated into toggleable spot-colour plates:
 * - layer-crest-backing (backing): Trust Marine #091F40 architectural badge
 * - layer-drop-shadow (shadow): 404 Chromatic Fringe (#39FF14 left + #FF5555 right)
 * - layer-ak-circuit-grid (burgundy): Marine Blue #196BE6 technical blueprint grid
 * - layer-ak-letter-a (ink): Crisp geometric "A" leg & apex with diagonal bus knockout
 * - layer-ak-letter-k (green): Logo Green #19E660 geometric "K" stem & arms
 * - layer-ak-circuit-bus (gold): Sweeping dual-rail PCB trace + 3 hollow terminal nodes (evenodd)
 * - layer-ak-wordmark (ink): Bold Exo 2 "ANDIEKOBBIETECH." lockup
 */
export const AKTOPS_EXACT_VECTOR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 640" width="800" height="640" role="img" aria-label="ANDIEKOBBIETECH AK Circuit Brand Mark">
  <g id="layer-crest-backing" data-layer-label="Trust Marine Badge (#091F40)" data-plate="backing" display="none">
    <rect x="44" y="44" width="712" height="552" rx="18" fill="#091F40" stroke="#164A99" stroke-width="2.5" />
    <path d="M 64 90 L 64 64 L 90 64 M 736 90 L 736 64 L 710 64 M 64 550 L 64 576 L 90 576 M 736 550 L 736 576 L 710 576" fill="none" stroke="#19E660" stroke-width="3" stroke-linecap="square" />
  </g>
  <g id="layer-drop-shadow" data-layer-label="404 Chromatic Split Fringe" data-plate="shadow">
    <text x="206" y="520" text-anchor="middle" font-family="'Exo 2', 'Plus Jakarta Sans', sans-serif" font-size="60" font-weight="900" letter-spacing="-1.2" fill="#39FF14" opacity="0.7">ANDIE</text>
    <text x="615" y="520" text-anchor="middle" font-family="'Exo 2', 'Plus Jakarta Sans', sans-serif" font-size="60" font-weight="900" letter-spacing="-1.2" fill="#39FF14" opacity="0.7">TECH.</text>
    <text x="212" y="520" text-anchor="middle" font-family="'Exo 2', 'Plus Jakarta Sans', sans-serif" font-size="60" font-weight="900" letter-spacing="-1.2" fill="#FF5555" opacity="0.5">ANDIE</text>
    <text x="621" y="520" text-anchor="middle" font-family="'Exo 2', 'Plus Jakarta Sans', sans-serif" font-size="60" font-weight="900" letter-spacing="-1.2" fill="#FF5555" opacity="0.5">TECH.</text>
  </g>
  <g id="layer-ak-circuit-grid" data-layer-label="Trust Blue Signal Grid (#196BE6)" data-plate="burgundy">
    <path d="M 96 426 L 230 426 L 246 410 L 554 410 L 570 426 L 704 426" fill="none" stroke="#196BE6" stroke-width="2" opacity="0.85" />
    <circle cx="96" cy="426" r="4.5" fill="#196BE6" />
    <circle cx="704" cy="426" r="4.5" fill="#196BE6" />
    <path d="M 118 118 L 154 118 M 646 118 L 682 118" fill="none" stroke="#609EFB" stroke-width="2" opacity="0.75" />
  </g>
  <g id="layer-ak-letter-a" data-layer-label="Monogram A (Plate 1 · White/Ink)" data-plate="ink">
    <path fill-rule="evenodd" d="M 272 110 L 342 110 L 398 242 C 378 248 360 262 346 274 L 306 180 L 248 308 C 228 314 206 318 186 324 L 272 110 Z M 370 326 C 388 310 406 296 422 290 L 456 382 L 390 382 L 370 326 Z" fill="#FFFFFF" stroke="#080808" stroke-width="2.5" stroke-linejoin="miter" />
  </g>
  <g id="layer-ak-letter-k" data-layer-label="Monogram K (Plate 2 · Logo Green)" data-plate="green">
    <path fill-rule="evenodd" d="M 412 110 L 472 110 L 472 214 L 412 214 Z M 486 214 L 566 110 L 638 110 L 552 214 Z M 412 294 L 472 294 L 472 382 L 412 382 Z M 492 294 L 566 294 L 642 382 L 568 382 L 492 294 Z" fill="#19E660" />
  </g>
  <g id="layer-ak-circuit-bus" data-layer-label="PCB Circuit Bus &amp; 3 Nodes (Plate 3)" data-plate="gold">
    <path fill-rule="evenodd" d="M 140 382 C 166 320 206 302 272 292 C 330 284 362 248 398 228 C 414 219 432 216 456 216 L 566 216 L 594 190 L 610 190 C 613 179 623 172 634 172 C 648 172 659 183 659 197 C 659 211 648 222 634 222 C 623 222 613 215 610 204 L 599 204 L 574 228 L 456 228 C 436 228 420 231 405 240 C 370 259 338 296 274 305 C 216 314 180 330 156 382 Z M 634 185 C 627 185 622 190 622 197 C 622 204 627 209 634 209 C 641 209 646 204 646 197 C 646 190 641 185 634 185 Z" fill="#FFFFFF" stroke="#080808" stroke-width="2" />
    <path fill-rule="evenodd" d="M 190 382 C 210 342 238 328 294 318 C 350 308 382 274 416 254 C 429 246 444 244 466 244 L 642 244 C 645 233 655 226 666 226 C 680 226 691 237 691 251 C 691 265 680 276 666 276 C 655 276 645 269 642 258 L 578 258 L 602 284 L 612 284 C 615 273 625 266 636 266 C 650 266 661 277 661 291 C 661 305 650 316 636 316 C 625 316 615 309 612 298 L 596 298 L 560 258 L 466 258 C 448 258 435 260 423 267 C 392 286 358 321 298 332 C 248 340 224 352 208 382 Z M 666 239 C 659 239 654 244 654 251 C 654 258 659 263 666 263 C 673 263 678 258 678 251 C 678 244 673 239 666 239 Z M 636 279 C 629 279 624 284 624 291 C 624 298 629 303 636 303 C 643 303 648 298 648 291 C 648 284 643 279 636 279 Z" fill="#FFFFFF" stroke="#080808" stroke-width="2" />
  </g>
  <g id="layer-ak-wordmark" data-layer-label="Wordmark: ANDIEKOBBIETECH." data-plate="ink">
    <text data-text-id="ak-word-andie" x="209" y="520" text-anchor="middle" font-family="'Exo 2', 'Plus Jakarta Sans', sans-serif" font-size="60" font-weight="900" letter-spacing="-1.2" fill="#FFFFFF" stroke="#080808" stroke-width="1.4" paint-order="stroke">ANDIE</text>
    <text data-text-id="ak-word-kobbie" x="415" y="520" text-anchor="middle" font-family="'Exo 2', 'Plus Jakarta Sans', sans-serif" font-size="60" font-weight="900" letter-spacing="-1.2" fill="#19E660">KOBBIE</text>
    <text data-text-id="ak-word-tech" x="618" y="520" text-anchor="middle" font-family="'Exo 2', 'Plus Jakarta Sans', sans-serif" font-size="60" font-weight="900" letter-spacing="-1.2" fill="#FFFFFF" stroke="#080808" stroke-width="1.4" paint-order="stroke">TECH.</text>
    <text data-text-id="ak-subtitle" x="400" y="560" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="13.5" font-weight="500" letter-spacing="3.5" fill="#A2C0EB">ANDREA KWABENA TECHNOLOGIES · AKTOPS</text>
  </g>
</svg>`;

export const AKTOPS_EDITABLE_TEXT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 640" width="800" height="640" role="img" aria-label="ANDIEKOBBIETECH Editable Wordmark Lockup">
  <g id="layer-crest-backing" data-layer-label="Trust Marine Badge (#091F40)" data-plate="backing" display="none">
    <rect x="44" y="44" width="712" height="552" rx="18" fill="#091F40" stroke="#164A99" stroke-width="2.5" />
    <path d="M 64 90 L 64 64 L 90 64 M 736 90 L 736 64 L 710 64 M 64 550 L 64 576 L 90 576 M 736 550 L 736 576 L 710 576" fill="none" stroke="#19E660" stroke-width="3" />
  </g>
  <g id="layer-drop-shadow" data-layer-label="404 Chromatic Split Fringe" data-plate="shadow">
    <text x="198" y="346" text-anchor="middle" font-family="'Exo 2', sans-serif" font-size="68" font-weight="900" letter-spacing="-1.4" fill="#39FF14" opacity="0.7">ANDIE</text>
    <text x="618" y="346" text-anchor="middle" font-family="'Exo 2', sans-serif" font-size="68" font-weight="900" letter-spacing="-1.4" fill="#39FF14" opacity="0.7">TECH.</text>
    <text x="206" y="346" text-anchor="middle" font-family="'Exo 2', sans-serif" font-size="68" font-weight="900" letter-spacing="-1.4" fill="#FF5555" opacity="0.5">ANDIE</text>
    <text x="626" y="346" text-anchor="middle" font-family="'Exo 2', sans-serif" font-size="68" font-weight="900" letter-spacing="-1.4" fill="#FF5555" opacity="0.5">TECH.</text>
  </g>
  <g id="layer-ak-circuit-grid" data-layer-label="Marine Signal Divider (#196BE6)" data-plate="burgundy">
    <line x1="88" y1="224" x2="712" y2="224" stroke="#196BE6" stroke-width="2" />
    <line x1="88" y1="406" x2="712" y2="406" stroke="#196BE6" stroke-width="2" />
  </g>
  <g id="layer-ak-letter-a" data-layer-label="Prefix Copy: ANDIE" data-plate="ink">
    <text data-text-id="ak-edit-andie" x="202" y="346" text-anchor="middle" font-family="'Exo 2', sans-serif" font-size="68" font-weight="900" letter-spacing="-1.4" fill="#FFFFFF" stroke="#080808" stroke-width="1.5" paint-order="stroke">ANDIE</text>
  </g>
  <g id="layer-ak-letter-k" data-layer-label="Core Charge Copy: KOBBIE" data-plate="green">
    <text data-text-id="ak-edit-kobbie" x="415" y="346" text-anchor="middle" font-family="'Exo 2', sans-serif" font-size="68" font-weight="900" letter-spacing="-1.4" fill="#19E660">KOBBIE</text>
  </g>
  <g id="layer-ak-circuit-bus" data-layer-label="Suffix Copy: TECH." data-plate="gold">
    <text data-text-id="ak-edit-tech" x="622" y="346" text-anchor="middle" font-family="'Exo 2', sans-serif" font-size="68" font-weight="900" letter-spacing="-1.4" fill="#FFFFFF" stroke="#080808" stroke-width="1.5" paint-order="stroke">TECH.</text>
  </g>
  <g id="layer-ak-wordmark" data-layer-label="System Kicker &amp; Subtitle" data-plate="ink">
    <text data-text-id="ak-edit-kicker" x="400" y="196" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="16" font-weight="500" letter-spacing="5" fill="#19E660">AKTOPS BRAND SYSTEM · V2</text>
    <text data-text-id="ak-edit-sub" x="400" y="454" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="14" font-weight="500" letter-spacing="3.5" fill="#CADAF2">ANDREA KWABENA TECHNOLOGIES · TRUST BLUE &amp; PALE CHARGE</text>
  </g>
</svg>`;

export const AKTOPS_EDITION_PRESETS: EditionPreset[] = [
  {
    id: 'billboard-full',
    sheetNumber: 1,
    label: 'AK Master — Deep Ink Shell',
    subtitle: 'Official #FFFFFF A + #19E660 K + 404 split on #080808 ink',
    canvasBg: '#080808',
    checkerboard: false,
    backingVisible: false,
    backingColor: '#091F40',
    monochromeInk: null,
    wireframe: false,
    dropShadowVisible: true,
  },
  {
    id: 'storefront-green',
    sheetNumber: 2,
    label: 'Trust Marine Blue Badge',
    subtitle: 'Marine Page 900 (#091F40) plaque + Logo Green #19E660 charge',
    canvasBg: '#06152C',
    checkerboard: false,
    backingVisible: true,
    backingColor: '#091F40',
    monochromeInk: null,
    wireframe: false,
    dropShadowVisible: false,
  },
  {
    id: 'tee-forest',
    sheetNumber: 3,
    label: "Men's Obsidian Tech Hoodie",
    subtitle: 'Clean 2-plate DTF/screenprint on #0E1015 matte cotton (404 off)',
    canvasBg: '#0E1015',
    checkerboard: false,
    backingVisible: false,
    backingColor: 'none',
    monochromeInk: null,
    wireframe: false,
    dropShadowVisible: false,
  },
  {
    id: 'tee-burgundy',
    sheetNumber: 4,
    label: "Women's Pale Charge Edition",
    subtitle: '1-screen #51EC86 pale charge ink on #091F40 marine navy',
    canvasBg: '#091F40',
    checkerboard: false,
    backingVisible: false,
    backingColor: 'none',
    monochromeInk: '#51EC86',
    wireframe: false,
    dropShadowVisible: false,
  },
  {
    id: 'tee-charcoal-gold',
    sheetNumber: 5,
    label: 'Space Blue — Firing Neon',
    subtitle: 'Rare hero #090D25 space navy with #39FF14 firing charge ink',
    canvasBg: '#090D25',
    checkerboard: false,
    backingVisible: false,
    backingColor: 'none',
    monochromeInk: '#39FF14',
    wireframe: false,
    dropShadowVisible: false,
  },
  {
    id: 'tee-ecru',
    sheetNumber: 6,
    label: 'Heather Grey / Light Garment',
    subtitle: 'Deep ink #080808 + Logo Green on #E7EEF8 tint / ash fleece',
    canvasBg: '#E7EEF8',
    checkerboard: false,
    backingVisible: false,
    backingColor: 'none',
    monochromeInk: '#091F40',
    wireframe: false,
    dropShadowVisible: false,
  },
  {
    id: 'spot-plates',
    sheetNumber: 7,
    label: 'Spot Separation Plates',
    subtitle: '4 individual 100% black UV screenprint films',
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
    subtitle: 'Pure 0.45 pt stroke-only laser-etch & vinyl cutter paths',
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
    subtitle: 'Solid #0B0B0B trademark filing mark with even-odd PCB nodes',
    canvasBg: '#FFFFFF',
    checkerboard: false,
    backingVisible: false,
    backingColor: 'none',
    monochromeInk: '#0B0B0B',
    wireframe: false,
    dropShadowVisible: false,
  },
];

export const AKTOPS_PRODUCTION_SHEETS: ProductionSheetMeta[] = AKTOPS_EDITION_PRESETS.map(
  (preset) => ({
    pageNumber: preset.sheetNumber,
    shortTitle: preset.label,
    fullTitle: `${preset.sheetNumber}. ${preset.label}`,
    spec: preset.subtitle,
    presetId: preset.id,
    aspectRatio: preset.sheetNumber === 7 ? '3:4' : '1:1',
    recommendedPrompt: `Compile ANDIEKOBBIETECH sheet ${preset.sheetNumber} (${preset.label}) into clean infinite-scale SVG vectors.`,
  })
);

export const AKTOPS_BRAND_SWATCHES = [
  { name: 'Logo Green', hex: '#19E660' },
  { name: 'Firing Green (404)', hex: '#39FF14' },
  { name: 'Pale Charge', hex: '#51EC86' },
  { name: 'Marine Page 900', hex: '#091F40' },
  { name: 'Marine Signal 500', hex: '#196BE6' },
  { name: 'Marine Link 400', hex: '#609EFB' },
  { name: 'Space Page 900', hex: '#090D25' },
  { name: 'Obsidian Ink', hex: '#080808' },
] as const;

export const AKTOPS_PALETTE_SPECS: BrandColorSpec[] = [
  {
    id: 'ak-logo-green',
    name: 'Logo Green (Default Charge)',
    hex: '#19E660',
    role: 'Hue 141° · S80% L50% · Official K mark & KOBBIE wordmark (11.9:1 on ink)',
    plateNumber: 2,
  },
  {
    id: 'ak-marine-900',
    name: 'Trust Marine Page 900',
    hex: '#091F40',
    role: 'Hue 216° · Working trust blue for security, forms & public sector (16.4:1 white)',
    plateNumber: 1,
  },
  {
    id: 'ak-signal-500',
    name: 'Marine Signal 500',
    hex: '#196BE6',
    role: 'Primary marine fills, circuit accents & focus highlights',
    plateNumber: 3,
  },
  {
    id: 'ak-pale-charge',
    name: 'Pale Charge',
    hex: '#51EC86',
    role: 'Large interactive areas & hover states on navy (10.7:1 AA)',
  },
  {
    id: 'ak-firing-404',
    name: 'Firing Green (404 Fringe)',
    hex: '#39FF14',
    role: 'Hue 111° · Strictly for 404 chromatic left fringe (opacity 0.70 screen)',
  },
  {
    id: 'ak-obsidian-ink',
    name: 'Obsidian Tech Shell',
    hex: '#0E1015',
    role: 'Male & Female matte techwear cotton/nylon garment ground',
    plateNumber: 4,
  },
];

export const AKTOPS_SEPARATION_FILM_DEFS: SeparationFilmDef[] = [
  {
    plate: 'ink',
    plateNumber: 1,
    title: 'Plate 1 · White / Obsidian Base (A & Wordmark)',
    inkName: 'Crisp White / Ink',
    hex: '#0E1015',
    filename: 'aktops-plate-1-base-ink',
    description: 'Primary A monogram & ANDIE / TECH. letterforms',
  },
  {
    plate: 'green',
    plateNumber: 2,
    title: 'Plate 2 · Logo Green (#19E660)',
    inkName: 'Logo Green Charge',
    hex: '#19E660',
    filename: 'aktops-plate-2-logo-green',
    description: 'Official K monogram & solid KOBBIE wordmark channel',
  },
  {
    plate: 'gold',
    plateNumber: 3,
    title: 'Plate 3 · PCB Circuit Bus & 3 Nodes',
    inkName: 'Circuit Trace Highlight',
    hex: '#FFFFFF',
    filename: 'aktops-plate-3-circuit-bus',
    description: 'Dual-rail sweeping bus with 3 even-odd terminal rings',
  },
  {
    plate: 'burgundy',
    plateNumber: 4,
    title: 'Plate 4 · Trust Marine Signal (#196BE6)',
    inkName: 'Trust Signal Blue',
    hex: '#196BE6',
    filename: 'aktops-plate-4-trust-blue',
    description: 'Secondary technical circuit grid & Trust Blue accents',
  },
];

export const AKTOPS_SPOT_PLATES: SpotPlateUiMeta[] = [
  {
    id: 'all',
    label: 'All Plates',
    swatch:
      'conic-gradient(#0E1015 0 90deg, #19E660 90deg 180deg, #196BE6 180deg 270deg, #51EC86 270deg)',
    hint: 'Full AKTOps composite',
  },
  { id: 'ink', label: 'A & Wordmark', swatch: '#0E1015', hint: 'Plate 1 · Base A & ANDIE TECH.' },
  { id: 'green', label: 'Logo Green', swatch: '#19E660', hint: 'Plate 2 · #19E660 K & KOBBIE' },
  { id: 'gold', label: 'PCB Bus', swatch: '#51EC86', hint: 'Plate 3 · Circuit trace & 3 nodes' },
  { id: 'burgundy', label: 'Trust Blue', swatch: '#196BE6', hint: 'Plate 4 · #196BE6 signal grid' },
];

export const AKTOPS_BACKDROPS: BackdropSwatchMeta[] = [
  { id: 'ink', label: 'Deep ink', hint: '#080808 AKTOps shell', bg: '#080808', checkerboard: false },
  { id: 'marine', label: 'Trust Marine 900', hint: '#091F40 working navy', bg: '#091F40', checkerboard: false },
  { id: 'space', label: 'Space Blue 900', hint: '#090D25 rare hero navy', bg: '#090D25', checkerboard: false },
  { id: 'obsidian', label: 'Techwear Black', hint: '#0E1015 apparel fleece', bg: '#0E1015', checkerboard: false },
  { id: 'grid', label: 'Transparent grid', hint: 'Alpha export check', bg: '#FFFFFF', checkerboard: true },
  { id: 'white', label: 'UKIPO white', hint: '#FFFFFF filing ground', bg: '#FFFFFF', checkerboard: false },
];

export const AKTOPS_APPAREL_SHADES: TshirtShadeOption[] = [
  {
    id: 'charcoal',
    label: 'Obsidian Black',
    hex: '#0E1015',
    tintOverlay: null,
    tintBlendMode: 'multiply',
    tintOpacity: 0,
    recommendedPreset: 'tee-forest',
    inkNote: 'Crisp White + Logo Green #19E660 plastisol on matte obsidian',
  },
  {
    id: 'forest',
    label: 'Trust Marine',
    hex: '#091F40',
    tintOverlay: '#091F40',
    tintBlendMode: 'multiply',
    tintOpacity: 0.82,
    recommendedPreset: 'tee-burgundy',
    inkNote: 'Pale Charge #51EC86 ink on Trust Marine Page 900 (#091F40)',
  },
  {
    id: 'burgundy',
    label: 'Space Blue',
    hex: '#090D25',
    tintOverlay: '#151E59',
    tintBlendMode: 'multiply',
    tintOpacity: 0.78,
    recommendedPreset: 'tee-charcoal-gold',
    inkNote: 'Firing Charge #39FF14 accent on Space Blue (#090D25)',
  },
  {
    id: 'ecru',
    label: 'Heather Ash',
    hex: '#D4D8DE',
    tintOverlay: null,
    tintBlendMode: 'normal',
    tintOpacity: 0,
    recommendedPreset: 'tee-ecru',
    inkNote: 'Deep Ink #091F40 + Logo Green on light heather athletic fleece',
  },
];

export const AKTOPS_MOCKUP_SCENES: MockupSceneDef[] = [
  {
    id: 'aktops-collection-hub',
    label: 'AKTOps Collection & 404 Lab',
    shortLabel: 'Collection + 404',
    subtitle: "Men's & Women's flatlay extractor + interactive 404 split",
    imageSrc: AKTOPS_MENS_FLATLAY_URL,
    defaultPreset: 'billboard-full',
    placement: { centerX: 50, centerY: 50, widthPct: 24 },
    blendMode: 'normal',
    crestOpacity: 1,
    shadowStyle: 'none',
    isBrandShowcase: true,
    isDarkSurface: true,
    hubCategory: 'mens-techwear',
    collectionTag: 'Male + Female Showcase',
  },
  ...HD_TECHWEAR_MOCKUP_SCENES,
  {
    ...MOCKUP_SCENES[0],
    id: 'tshirt',
    label: 'Athletic Graphic Tech Tee',
    shortLabel: 'Graphic Tee',
    subtitle: 'Heavyweight 240gsm jersey · switchable colourways',
    silhouettePolygon: TSHIRT_SILHOUETTE_POLYGON,
  },
];
