export const ATTACHED_PDF_URL =
  '/assets/aistudio/Nostalgia_D_Italia_Design_Righs_and_Trademarkings_740bf233.pdf';

export interface ProductionSheetMeta {
  pageNumber: number;
  shortTitle: string;
  fullTitle: string;
  spec: string;
  presetId: EditionPresetId;
  aspectRatio: '3:4' | '1:1';
  recommendedPrompt: string;
}

export type EditionPresetId =
  | 'billboard-full'
  | 'storefront-green'
  | 'tee-forest'
  | 'tee-burgundy'
  | 'tee-charcoal-gold'
  | 'tee-ecru'
  | 'spot-plates'
  | 'wireframe'
  | 'ukipo-bw';

export type SpotPlateId = 'all' | 'green' | 'burgundy' | 'ink' | 'gold';

export interface EditionPreset {
  id: EditionPresetId;
  sheetNumber: number;
  label: string;
  subtitle: string;
  canvasBg: string;
  checkerboard: boolean;
  backingVisible: boolean;
  backingColor: string;
  monochromeInk: string | null;
  wireframe: boolean;
  dropShadowVisible: boolean;
}

export const BRAND_SWATCHES = [
  { name: 'Forest Green', hex: '#1C381D' },
  { name: 'Burgundy Red', hex: '#7D1416' },
  { name: 'Village Ink', hex: '#0D1306' },
  { name: 'Gold Accent', hex: '#C7B9A5' },
  { name: 'Metallic Gold', hex: '#D4B475' },
  { name: 'Warm Cream', hex: '#FAF6EE' },
  { name: 'Natural Ecru', hex: '#F5EFE4' },
  { name: 'Charcoal Black', hex: '#121212' },
] as const;

export const PRODUCTION_SHEETS: ProductionSheetMeta[] = [
  {
    pageNumber: 1,
    shortTitle: 'Billboard Master',
    fullTitle: '1. Billboard Master — Full Colour (Transparent Exterior)',
    spec: 'Full spot colours on white/transparent canvas',
    presetId: 'billboard-full',
    aspectRatio: '1:1',
    recommendedPrompt:
      'Decompose this Nostalgia D\'Italia full-colour crest into editable SVG <g> layers: outer forest-green crest frame, inner burgundy trim, Tuscan hilltop village, arched "AUTHENTIC ITALIAN GROCERIES" text, "Nostalgia" and "D\'Italia" wordmarks, heart divider, tagline, ribbon banner "IN-STORE & ONLINE", and Italian tricolore accent.',
  },
  {
    pageNumber: 2,
    shortTitle: 'Storefront Badge',
    fullTitle: '2. Billboard / Storefront Badge — On Dark Forest Green',
    spec: 'Solid #FAF6EE crest backing on #1C381D signage',
    presetId: 'storefront-green',
    aspectRatio: '1:1',
    recommendedPrompt:
      'Convert this Nostalgia D\'Italia storefront badge on dark forest green into clean editable SVG <g> layers with a separate cream crest backing layer, borders, village illustration, editable text layers, and ribbon banner.',
  },
  {
    pageNumber: 3,
    shortTitle: 'Forest Green Tee',
    fullTitle: '3. T-Shirt Edition A — Forest Green Tee / Warm Cream Print',
    spec: '1-screen #F4EAD5 plastisol ink on #1C381D cotton',
    presetId: 'tee-forest',
    aspectRatio: '1:1',
    recommendedPrompt:
      'Convert this 1-colour warm cream crest on forest green cotton into editable layered SVG groups for frame, village silhouette, brand typography, and bottom ribbon.',
  },
  {
    pageNumber: 4,
    shortTitle: 'Burgundy Tee',
    fullTitle: '4. T-Shirt Edition B — Burgundy Tee / Crisp Ivory Print',
    spec: '1-screen #FAF7F0 heritage print on #7D1416 cotton',
    presetId: 'tee-burgundy',
    aspectRatio: '1:1',
    recommendedPrompt:
      'Convert this ivory crest on burgundy fabric into clean editable SVG <g> layers with crisp single-ink paths and editable text elements.',
  },
  {
    pageNumber: 5,
    shortTitle: 'Charcoal & Gold',
    fullTitle: '5. T-Shirt Edition C — Charcoal Black Tee / Metallic Gold',
    spec: 'Luxury #D4B475 ochre ink on #121212 garment',
    presetId: 'tee-charcoal-gold',
    aspectRatio: '1:1',
    recommendedPrompt:
      'Convert this metallic gold crest on charcoal black into clean editable SVG <g> layers with separate borders, village engraving, typography, and ribbon.',
  },
  {
    pageNumber: 6,
    shortTitle: 'Natural Ecru Tee',
    fullTitle: '6. T-Shirt Edition D — Natural Ecru Tee (Clean Spot Colours)',
    spec: '4-colour DTF/screenprint on #F5EFE4 cotton',
    presetId: 'tee-ecru',
    aspectRatio: '1:1',
    recommendedPrompt:
      'Convert this 4-colour spot-print crest on natural ecru into clean editable SVG <g> layers without drop-shadow slivers.',
  },
  {
    pageNumber: 7,
    shortTitle: 'Spot Plates (4)',
    fullTitle: '7. Screenprint Spot-Colour Separation Plates (100% Black Film)',
    spec: 'Forest Green · Burgundy Red · Village Ink · Gold Accents',
    presetId: 'spot-plates',
    aspectRatio: '3:4',
    recommendedPrompt:
      'Separate this Nostalgia D\'Italia emblem into 4 clean editable SVG spot-colour <g> layers matching Forest Green (#1C381D), Burgundy Red (#7D1416), Village Ink (#0D1306), and Gold Accents (#C7B9A5).',
  },
  {
    pageNumber: 8,
    shortTitle: 'Wireframe Drawing',
    fullTitle: '8. Ultra-Clean Wireframe Line Drawing (Drop-Shadow Stripped)',
    spec: 'Pure 0.45 pt stroke-only cubic Bezier contours',
    presetId: 'wireframe',
    aspectRatio: '1:1',
    recommendedPrompt:
      'Vectorize this wireframe line drawing of the Nostalgia D\'Italia crest into clean stroke-only editable SVG <g> layers.',
  },
  {
    pageNumber: 9,
    shortTitle: 'UKIPO Monochrome',
    fullTitle: '9. Ultra-Clean UKIPO Monochrome Representation (Solid B&W)',
    spec: 'Full solid black trademark vector with even-odd compound paths',
    presetId: 'ukipo-bw',
    aspectRatio: '1:1',
    recommendedPrompt:
      'Convert this UKIPO solid black monochrome trademark crest into clean editable SVG <g> layers with crisp compound paths and editable text.',
  },
];

export const EDITION_PRESETS: EditionPreset[] = [
  {
    id: 'billboard-full',
    sheetNumber: 1,
    label: 'Full Colour Master',
    subtitle: 'Transparent exterior · 4 spot colours',
    canvasBg: '#FFFFFF',
    checkerboard: true,
    backingVisible: true,
    backingColor: '#FAF6EE',
    monochromeInk: null,
    wireframe: false,
    dropShadowVisible: true,
  },
  {
    id: 'storefront-green',
    sheetNumber: 2,
    label: 'Storefront Badge',
    subtitle: 'Cream backing on #1C381D signage',
    canvasBg: '#1C381D',
    checkerboard: false,
    backingVisible: true,
    backingColor: '#FAF6EE',
    monochromeInk: null,
    wireframe: false,
    dropShadowVisible: true,
  },
  {
    id: 'tee-forest',
    sheetNumber: 3,
    label: 'Forest Green Tee',
    subtitle: '#F4EAD5 warm cream ink on #1C381D',
    canvasBg: '#1C381D',
    checkerboard: false,
    backingVisible: false,
    backingColor: 'none',
    monochromeInk: '#F4EAD5',
    wireframe: false,
    dropShadowVisible: false,
  },
  {
    id: 'tee-burgundy',
    sheetNumber: 4,
    label: 'Burgundy Tee',
    subtitle: '#FAF7F0 crisp ivory ink on #7D1416',
    canvasBg: '#7D1416',
    checkerboard: false,
    backingVisible: false,
    backingColor: 'none',
    monochromeInk: '#FAF7F0',
    wireframe: false,
    dropShadowVisible: false,
  },
  {
    id: 'tee-charcoal-gold',
    sheetNumber: 5,
    label: 'Charcoal & Gold',
    subtitle: '#D4B475 metallic gold on #121212',
    canvasBg: '#121212',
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
    label: 'Natural Ecru Tee',
    subtitle: 'Clean 4-colour spot print on #F5EFE4',
    canvasBg: '#F5EFE4',
    checkerboard: false,
    backingVisible: true,
    backingColor: '#FAF6EE',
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
    monochromeInk: '#111111',
    wireframe: false,
    dropShadowVisible: false,
  },
  {
    id: 'wireframe',
    sheetNumber: 8,
    label: 'Wireframe Contours',
    subtitle: 'Stroke-only Bezier line drawing',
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
    subtitle: 'Solid black trademark filing vector',
    canvasBg: '#FFFFFF',
    checkerboard: false,
    backingVisible: false,
    backingColor: 'none',
    monochromeInk: '#0B0B0B',
    wireframe: false,
    dropShadowVisible: false,
  },
];

/**
 * Editable multi-layer vector reconstruction of the Nostalgia D'Italia
 * trademark crest from the attached 9-sheet production PDF.
 * Every visual zone sits in its own semantic <g> layer with live editable <text>.
 */
export const NOSTALGIA_CREST_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 640" width="800" height="640" role="img" aria-label="Nostalgia D'Italia Editable Brand Crest">
  <defs>
    <path id="top-groceries-arc" d="M 196 158 A 278 124 0 0 1 604 158" fill="none" />
    <path id="ribbon-text-arc" d="M 268 525 Q 400 554 532 525" fill="none" />
  </defs>

  <g id="layer-crest-backing" data-layer-label="Crest Backing" data-plate="backing">
    <path d="M 400 44 C 520 44 612 80 658 134 C 668 148 678 158 696 164 C 724 174 742 198 738 228 C 736 244 744 256 756 270 C 776 296 776 346 756 372 C 744 386 736 398 738 414 C 742 444 724 468 696 478 C 678 484 668 494 658 508 C 612 562 520 598 400 598 C 280 598 188 562 142 508 C 132 494 122 484 104 478 C 76 468 58 444 62 414 C 64 398 56 386 44 372 C 24 346 24 296 44 270 C 56 256 64 244 62 228 C 58 198 76 174 104 164 C 122 158 132 148 142 134 C 188 80 280 44 400 44 Z" fill="#FAF6EE" stroke="none" />
  </g>

  <g id="layer-outer-frame" data-layer-label="Outer Forest Frame" data-plate="green">
    <path d="M 400 44 C 520 44 612 80 658 134 C 668 148 678 158 696 164 C 724 174 742 198 738 228 C 736 244 744 256 756 270 C 776 296 776 346 756 372 C 744 386 736 398 738 414 C 742 444 724 468 696 478 C 678 484 668 494 658 508 C 612 562 520 598 400 598 C 280 598 188 562 142 508 C 132 494 122 484 104 478 C 76 468 58 444 62 414 C 64 398 56 386 44 372 C 24 346 24 296 44 270 C 56 256 64 244 62 228 C 58 198 76 174 104 164 C 122 158 132 148 142 134 C 188 80 280 44 400 44 Z" fill="none" stroke="#1C381D" stroke-width="6.5" stroke-linejoin="round" />
  </g>

  <g id="layer-inner-trim" data-layer-label="Inner Burgundy Trim" data-plate="burgundy">
    <path d="M 400 58 C 513 58 601 92 645 143 C 656 157 667 169 687 176 C 710 184 725 203 722 228 C 720 248 729 263 742 278 C 759 300 759 342 742 364 C 729 379 720 394 722 414 C 725 439 710 458 687 466 C 667 473 656 485 645 499 C 601 550 513 584 400 584 C 287 584 199 550 155 499 C 144 485 133 473 113 466 C 90 458 75 439 78 414 C 80 394 71 379 58 364 C 41 342 41 300 58 278 C 71 263 80 248 78 228 C 75 203 90 184 113 176 C 133 169 144 157 155 143 C 199 92 287 58 400 58 Z" fill="none" stroke="#7D1416" stroke-width="2.4" stroke-linejoin="round" />
  </g>

  <g id="layer-top-arc-text" data-layer-label="Top Arc Heading" data-plate="green">
    <circle cx="196" cy="152" r="3.1" fill="#7D1416" />
    <circle cx="604" cy="152" r="3.1" fill="#7D1416" />
    <text data-text-id="text-top-arc" font-family="'Playfair Display', Georgia, serif" font-size="18.5" font-weight="600" letter-spacing="2.2" fill="#1C381D">
      <textPath href="#top-groceries-arc" startOffset="50%" text-anchor="middle">AUTHENTIC ITALIAN GROCERIES</textPath>
    </text>
  </g>

  <g id="layer-tuscan-village" data-layer-label="Tuscan Hilltop Village" data-plate="ink">
    <!-- Rolling hillside contours & vineyard hatching -->
    <path d="M 168 226 Q 224 202 282 212 Q 398 194 520 210 Q 582 198 638 224" fill="none" stroke="#0D1306" stroke-width="1.5" stroke-linecap="round" />
    <path d="M 196 239 Q 264 218 342 230 Q 418 214 502 230 Q 568 216 620 237" fill="none" stroke="#0D1306" stroke-width="1.35" stroke-linecap="round" />
    <path d="M 240 250 Q 320 232 402 241 Q 486 230 572 248" fill="none" stroke="#0D1306" stroke-width="1.2" stroke-linecap="round" />
    <path d="M 278 260 Q 348 248 424 258 Q 492 248 542 260" fill="none" stroke="#1C381D" stroke-width="1.1" stroke-dasharray="9 6" />
    <path d="M 218 232 L 252 222 M 256 245 L 296 230 M 310 252 L 352 238 M 446 238 L 488 252 M 506 230 L 548 244 M 560 226 L 598 234" fill="none" stroke="#0D1306" stroke-width="1.15" stroke-linecap="round" />

    <!-- Cypress trees (left and right flank) -->
    <path d="M 274 214 C 270 194 272 174 278 158 C 284 174 286 194 282 214 Z" fill="#1C381D" />
    <path d="M 295 212 C 291 190 294 168 300 150 C 306 168 309 190 305 212 Z" fill="#1C381D" />
    <path d="M 499 212 C 495 190 498 168 504 152 C 510 168 513 190 509 212 Z" fill="#1C381D" />
    <path d="M 520 216 C 517 196 519 178 525 162 C 531 178 533 196 529 216 Z" fill="#1C381D" />
    <ellipse cx="263" cy="212" rx="11" ry="7.5" fill="#1C381D" />
    <ellipse cx="536" cy="212" rx="12" ry="7.5" fill="#1C381D" />

    <!-- Central campanile / bell tower -->
    <rect x="389" y="142" width="22" height="58" fill="#FAF6EE" stroke="#0D1306" stroke-width="1.7" />
    <polygon points="386,143 400,126 414,143" fill="#7D1416" stroke="#0D1306" stroke-width="1.5" />
    <line x1="400" y1="119" x2="400" y2="127" stroke="#0D1306" stroke-width="1.5" />
    <rect x="396" y="150" width="8" height="10" rx="4" fill="#0D1306" />
    <rect x="397" y="168" width="6" height="8" fill="#0D1306" />

    <!-- Village stone houses -->
    <rect x="315" y="180" width="37" height="34" fill="#FAF6EE" stroke="#0D1306" stroke-width="1.6" />
    <polygon points="311,181 333,168 356,181" fill="#7D1416" stroke="#0D1306" stroke-width="1.5" />
    <rect x="323" y="189" width="6" height="7" fill="#0D1306" />
    <rect x="336" y="189" width="6" height="7" fill="#0D1306" />
    <rect x="330" y="203" width="7" height="11" fill="#0D1306" />

    <rect x="348" y="165" width="44" height="49" fill="#FAF6EE" stroke="#0D1306" stroke-width="1.7" />
    <polygon points="344,166 370,151 396,166" fill="#7D1416" stroke="#0D1306" stroke-width="1.5" />
    <rect x="357" y="175" width="7" height="8" fill="#0D1306" />
    <rect x="374" y="175" width="7" height="8" fill="#0D1306" />
    <rect x="357" y="190" width="7" height="8" fill="#0D1306" />
    <rect x="374" y="190" width="7" height="8" fill="#0D1306" />

    <rect x="408" y="169" width="44" height="45" fill="#FAF6EE" stroke="#0D1306" stroke-width="1.7" />
    <polygon points="404,170 430,156 456,170" fill="#7D1416" stroke="#0D1306" stroke-width="1.5" />
    <rect x="417" y="179" width="7" height="8" fill="#0D1306" />
    <rect x="434" y="179" width="7" height="8" fill="#0D1306" />
    <rect x="425" y="195" width="8" height="11" fill="#0D1306" />

    <rect x="448" y="184" width="37" height="30" fill="#FAF6EE" stroke="#0D1306" stroke-width="1.6" />
    <polygon points="444,185 466,172 489,185" fill="#7D1416" stroke="#0D1306" stroke-width="1.5" />
    <rect x="456" y="193" width="6" height="7" fill="#0D1306" />
    <rect x="470" y="193" width="6" height="7" fill="#0D1306" />

    <!-- Foreground villa & arched gate -->
    <rect x="380" y="193" width="42" height="28" fill="#FAF6EE" stroke="#0D1306" stroke-width="1.6" />
    <polygon points="376,194 401,181 426,194" fill="#7D1416" stroke="#0D1306" stroke-width="1.4" />
    <path d="M 396 221 L 396 207 A 5 5 0 0 1 406 207 L 406 221 Z" fill="#0D1306" />

    <!-- Birds in sky -->
    <path d="M 342 138 Q 348 134 353 138 Q 358 134 363 138" fill="none" stroke="#0D1306" stroke-width="1.2" stroke-linecap="round" />
    <path d="M 434 135 Q 440 131 445 135 Q 450 131 456 136" fill="none" stroke="#0D1306" stroke-width="1.2" stroke-linecap="round" />
  </g>

  <g id="layer-gold-shadow" data-layer-label="Warm Gold Drop Shadow" data-plate="gold">
    <text data-text-id="text-nostalgia-shadow" x="404" y="348" text-anchor="middle" font-family="'Playfair Display', Georgia, serif" font-size="132" font-weight="700" letter-spacing="-2" fill="#C7B9A5" opacity="0.65">Nostalgia</text>
    <text data-text-id="text-ditalia-shadow" x="415" y="425" text-anchor="middle" font-family="'Playfair Display', Georgia, serif" font-size="98" font-weight="700" font-style="italic" letter-spacing="-1" fill="#C7B9A5" opacity="0.65">D'Italia</text>
  </g>

  <g id="layer-wordmark-nostalgia" data-layer-label="Wordmark: Nostalgia" data-plate="green">
    <text data-text-id="text-nostalgia" x="400" y="344" text-anchor="middle" font-family="'Playfair Display', Georgia, serif" font-size="132" font-weight="700" letter-spacing="-2" fill="#1C381D">Nostalgia</text>
    <path d="M 556 364 Q 618 378 672 354" fill="none" stroke="#1C381D" stroke-width="6.5" stroke-linecap="round" />
  </g>

  <g id="layer-wordmark-ditalia" data-layer-label="Wordmark: D'Italia" data-plate="burgundy">
    <text data-text-id="text-ditalia" x="412" y="422" text-anchor="middle" font-family="'Playfair Display', Georgia, serif" font-size="98" font-weight="700" font-style="italic" letter-spacing="-1" fill="#7D1416">D'Italia</text>
    <path d="M 244 439 C 336 426 468 424 574 438" fill="none" stroke="#7D1416" stroke-width="5" stroke-linecap="round" />
  </g>

  <g id="layer-heart-divider" data-layer-label="Heart &amp; Hairline Rule" data-plate="burgundy">
    <line x1="328" y1="454" x2="376" y2="454" stroke="#C7B9A5" stroke-width="1.6" />
    <path d="M 400 464 C 398 461 389 456 389 450 C 389 446 392 444 395.5 444 C 397.8 444 399.3 445.3 400 446.8 C 400.7 445.3 402.2 444 404.5 444 C 408 444 411 446 411 450 C 411 456 402 461 400 464 Z" fill="#7D1416" />
    <line x1="424" y1="454" x2="472" y2="454" stroke="#C7B9A5" stroke-width="1.6" />
  </g>

  <g id="layer-tagline" data-layer-label="Tagline Copy" data-plate="green">
    <circle cx="184" cy="482" r="3.1" fill="#7D1416" />
    <text data-text-id="text-tagline" x="400" y="488" text-anchor="middle" font-family="'Playfair Display', Georgia, serif" font-size="18.5" font-weight="600" letter-spacing="2.6" fill="#1C381D">BRINGING ITALY CLOSER TO HOME</text>
    <circle cx="616" cy="482" r="3.1" fill="#7D1416" />
  </g>

  <g id="layer-ribbon-banner" data-layer-label="Ribbon Banner" data-plate="green">
    <!-- Left & right notched ribbon tails -->
    <path d="M 220 508 L 266 516 L 260 546 L 212 536 L 228 523 Z" fill="#1C381D" />
    <path d="M 580 508 L 534 516 L 540 546 L 588 536 L 572 523 Z" fill="#1C381D" />
    <!-- Curved main ribbon body -->
    <path d="M 254 501 Q 400 532 546 501 L 550 534 Q 400 565 250 534 Z" fill="#1C381D" />
    <circle cx="272" cy="521" r="2.7" fill="none" stroke="#FAF6EE" stroke-width="1.4" />
    <circle cx="528" cy="521" r="2.7" fill="none" stroke="#FAF6EE" stroke-width="1.4" />
    <text data-text-id="text-ribbon" font-family="'Playfair Display', Georgia, serif" font-size="18.5" font-weight="600" letter-spacing="2.6" fill="#FAF6EE">
      <textPath href="#ribbon-text-arc" startOffset="50%" text-anchor="middle">IN-STORE &amp; ONLINE</textPath>
    </text>
  </g>

  <g id="layer-tricolore-bar" data-layer-label="Italian Tricolore Bar" data-plate="green">
    <rect x="337" y="556" width="42" height="11" rx="1" fill="#1C381D" />
    <rect x="379" y="556" width="42" height="11" rx="1" fill="#FFFFFF" stroke="#C7B9A5" stroke-width="0.7" />
    <rect x="421" y="556" width="42" height="11" rx="1" fill="#7D1416" />
  </g>
</svg>`;
