import type { EditionPresetId } from './nostalgiaCrest';

export type MockupSceneId =
  | 'tshirt'
  | 'storefront'
  | 'grocery-bag'
  | 'pantry-box'
  | 'creative-plug-web'
  | 'sharon-gallery-wall'
  | 'sharon-tote'
  | 'sharon-lookbook'
  | 'sharon-crewneck'
  | 'aktops-collection-hub'
  | 'aktops-mens-hoodie'
  | 'aktops-womens-techwear'
  | 'aktops-duffel-bag'
  | 'aktops-backpack'
  | 'aktops-headwear'
  | 'aktops-desk-kit'
  | 'uk-tube-16sheet'
  | 'uk-overground-6sheet'
  | 'uk-roadside-48sheet'
  | 'uk-bus-shelter-6sheet'
  | 'uk-london-bus-tside'
  | 'uk-landmark-96sheet'
  | 'event-welcome-easel';

export type TshirtShadeId = 'ecru' | 'forest' | 'burgundy' | 'charcoal';

export type MockupHubCategory =
  | 'uk-ooh-transit'
  | 'mens-techwear'
  | 'womens-techwear'
  | 'bags-gear'
  | 'hardware-desk'
  | 'apparel-retail'
  | 'editorial-web'
  | 'event-signage';

export type MockupPrintZoneId = 'front' | 'back' | 'left-sleeve' | 'detail';

export interface MockupPrintZoneDef {
  id: MockupPrintZoneId;
  label: string;
  viewBadge: string;
  hint: string;
  placement: MockupPlacementZone;
  framingFilter?: string;
}

export interface MockupPlacementZone {
  centerX: number; // %
  centerY: number; // %
  widthPct: number; // %
  rotateDeg?: number;
  opacity?: number;
  label?: string;
}

export interface TshirtShadeOption {
  id: TshirtShadeId;
  label: string;
  hex: string;
  /** CSS filter applied cleanly to the blank fabric to dye the garment shade */
  tintOverlay: string | null;
  tintBlendMode: 'multiply' | 'normal';
  tintOpacity: number;
  recommendedPreset: EditionPresetId;
  inkNote: string;
}

export interface MockupSceneDef {
  id: MockupSceneId;
  label: string;
  shortLabel: string;
  subtitle: string;
  imageSrc: string;
  defaultPreset: EditionPresetId;
  /** Primary default placement in percentage of the 4:3 mockup frame */
  placement: MockupPlacementZone;
  /** Optional synchronized secondary placements (e.g. Women's 3-piece set, Cap + Beanie, Desk Kit) */
  extraPlacements?: MockupPlacementZone[];
  blendMode: 'normal' | 'multiply';
  crestOpacity: number;
  shadowStyle: string;
  isWebReplica?: boolean;
  isBrandShowcase?: boolean;
  isApparel?: boolean;
  isDarkSurface?: boolean;
  isBoardSignage?: boolean;
  hubCategory?: MockupHubCategory;
  collectionTag?: string;
  silhouettePolygon?: Array<[number, number]>;
  printZones?: MockupPrintZoneDef[];
  /** Optional physical poster/billboard aperture bounds (% of 4:3 stage) for live Safe-Zone overlays */
  frameBounds?: {
    leftPct: number;
    topPct: number;
    widthPct: number;
    heightPct: number;
    safeInsetPct: number;
  };
}

export const TSHIRT_SHADES: TshirtShadeOption[] = [
  {
    id: 'ecru',
    label: 'Natural Ecru',
    hex: '#F5EFE4',
    tintOverlay: null,
    tintBlendMode: 'multiply',
    tintOpacity: 0,
    recommendedPreset: 'tee-ecru',
    inkNote: '4-colour clean spot print (drop-shadow stripped)',
  },
  {
    id: 'forest',
    label: 'Forest Green',
    hex: '#1C381D',
    tintOverlay: '#1C381D',
    tintBlendMode: 'multiply',
    tintOpacity: 0.92,
    recommendedPreset: 'tee-forest',
    inkNote: '1-screen warm cream plastisol ink (#F4EAD5)',
  },
  {
    id: 'burgundy',
    label: 'Burgundy',
    hex: '#7D1416',
    tintOverlay: '#7D1416',
    tintBlendMode: 'multiply',
    tintOpacity: 0.9,
    recommendedPreset: 'tee-burgundy',
    inkNote: '1-screen crisp ivory heritage ink (#FAF7F0)',
  },
  {
    id: 'charcoal',
    label: 'Charcoal Black',
    hex: '#121212',
    tintOverlay: '#191B1E',
    tintBlendMode: 'multiply',
    tintOpacity: 0.94,
    recommendedPreset: 'tee-charcoal-gold',
    inkNote: 'Luxury 1-screen metallic gold ink (#D4B475)',
  },
];

/** Percentage polygon matching the exact T-shirt garment silhouette on the 4:3 stone flat-lay photo */
export const TSHIRT_SILHOUETTE_POLYGON: Array<[number, number]> = [
  [43.4, 7.2],
  [37.0, 10.3],
  [29.5, 13.7],
  [14.0, 27.0],
  [21.5, 44.7],
  [29.1, 42.8],
  [28.1, 54.0],
  [28.0, 92.4],
  [72.6, 92.5],
  [72.1, 54.0],
  [71.1, 42.8],
  [78.9, 44.7],
  [86.1, 27.1],
  [70.6, 13.7],
  [63.0, 10.2],
  [56.7, 7.2],
  [53.6, 8.6],
  [50.0, 9.2],
  [46.4, 8.6],
];

/** Percentage polygon matching the Men's heavyweight pullover hoodie flat-lay */
export const MENS_HOODIE_SILHOUETTE_POLYGON: Array<[number, number]> = [
  [43.0, 4.5],
  [56.5, 4.5],
  [60.8, 19.0],
  [59.5, 25.0],
  [71.2, 33.0],
  [75.5, 45.0],
  [82.5, 67.0],
  [76.0, 89.5],
  [70.5, 89.0],
  [68.8, 56.5],
  [67.5, 93.2],
  [33.2, 93.2],
  [31.4, 56.5],
  [29.0, 89.5],
  [23.2, 89.5],
  [17.8, 65.5],
  [26.2, 37.0],
  [39.8, 25.0],
  [38.8, 19.5],
];

export const TSHIRT_CLIP_PATH = `polygon(${TSHIRT_SILHOUETTE_POLYGON.map(
  ([x, y]) => `${x}% ${y}%`
).join(', ')})`;

/** High-definition Male & Female Techwear + Gear Studio Mockups (Generated 8K blanks) */
export const HD_TECHWEAR_MOCKUP_SCENES: MockupSceneDef[] = [
  {
    id: 'aktops-mens-hoodie',
    label: "Men's Heavyweight Tech Hoodie",
    shortLabel: "Men's Hoodie",
    subtitle: 'Matte obsidian fleece · emerald inner hood · chest print',
    imageSrc: '/src/assets/images/hd_mens_tech_hoodie_1797582401516.jpg',
    defaultPreset: 'billboard-full',
    placement: {
      centerX: 50,
      centerY: 46,
      widthPct: 24,
      label: 'Center chest',
    },
    blendMode: 'normal',
    crestOpacity: 0.96,
    shadowStyle: '0 2px 6px rgba(0, 0, 0, 0.35)',
    isApparel: true,
    isDarkSurface: true,
    hubCategory: 'mens-techwear',
    collectionTag: "Men's Collection",
    silhouettePolygon: MENS_HOODIE_SILHOUETTE_POLYGON,
    printZones: [
      {
        id: 'front',
        label: 'Front Chest',
        viewBadge: 'FRONT VIEW',
        hint: 'Full chest lockup · 280mm max screen',
        placement: { centerX: 50, centerY: 46, widthPct: 24, label: 'Center chest' },
      },
      {
        id: 'back',
        label: 'Back Oversized',
        viewBadge: 'BACK VIEW',
        hint: 'Statement back plate · 340mm DTG/Screen',
        placement: { centerX: 50, centerY: 44, widthPct: 33, label: 'Upper back plate' },
        framingFilter: 'brightness(0.92) contrast(1.06)',
      },
      {
        id: 'left-sleeve',
        label: 'Left Sleeve',
        viewBadge: 'SLEEVE HIT',
        hint: 'Vertical forearm print · 90mm wide',
        placement: { centerX: 73.5, centerY: 57, widthPct: 10.5, rotateDeg: 74, label: 'Left forearm sleeve' },
      },
      {
        id: 'detail',
        label: 'Neck Tag',
        viewBadge: 'DETAIL / TAG',
        hint: 'Woven interior neck label · 45mm badge',
        placement: { centerX: 50, centerY: 28, widthPct: 11, label: 'Interior woven tag' },
      },
    ],
  },
  {
    id: 'aktops-womens-techwear',
    label: "Women's Techwear 3-Piece Set",
    shortLabel: "Women's Set",
    subtitle: 'Cropped lime-lined hoodie, sports bra & compression shorts',
    imageSrc: '/src/assets/images/hd_womens_techwear_set_1797582401953.jpg',
    defaultPreset: 'billboard-full',
    placement: {
      centerX: 32,
      centerY: 36,
      widthPct: 16,
      label: 'Cropped hoodie chest',
    },
    extraPlacements: [
      {
        centerX: 31.2,
        centerY: 79.5,
        widthPct: 8.8,
        opacity: 0.94,
        label: 'Sports bra center',
      },
      {
        centerX: 79.5,
        centerY: 45,
        widthPct: 7.4,
        opacity: 0.92,
        label: 'Compression shorts thigh',
      },
    ],
    blendMode: 'normal',
    crestOpacity: 0.96,
    shadowStyle: '0 2px 6px rgba(0, 0, 0, 0.35)',
    isDarkSurface: true,
    hubCategory: 'womens-techwear',
    collectionTag: "Women's Collection",
    printZones: [
      {
        id: 'front',
        label: 'Front Set',
        viewBadge: 'FRONT SET',
        hint: 'Synced chest, sports bra & shorts thigh hits',
        placement: { centerX: 32, centerY: 36, widthPct: 16, label: 'Cropped hoodie chest' },
      },
      {
        id: 'back',
        label: 'Back Yoke',
        viewBadge: 'BACK YOKE',
        hint: 'Reflective back shoulder emblem · 220mm wide',
        placement: { centerX: 32, centerY: 31, widthPct: 22, label: 'Back yoke emblem' },
        framingFilter: 'brightness(0.93) contrast(1.08)',
      },
      {
        id: 'left-sleeve',
        label: 'Sleeve / Cuff',
        viewBadge: 'SLEEVE HIT',
        hint: 'High-visibility forearm accent mark',
        placement: { centerX: 48.5, centerY: 39, widthPct: 8.2, rotateDeg: 68, label: 'Left sleeve cuff' },
      },
      {
        id: 'detail',
        label: 'Hem Detail',
        viewBadge: 'DETAIL / TAG',
        hint: 'Minimal heat-transfer hip seal',
        placement: { centerX: 79.5, centerY: 45, widthPct: 8.5, label: 'Shorts hem transfer' },
      },
    ],
  },
  {
    id: 'aktops-duffel-bag',
    label: 'Ballistic Tech Gym Duffel',
    shortLabel: 'Gym Duffel',
    subtitle: 'Unisex Men & Women · matte nylon front panel print',
    imageSrc: '/src/assets/images/hd_tactical_duffel_bag_1797582401703.jpg',
    defaultPreset: 'billboard-full',
    placement: {
      centerX: 59,
      centerY: 59,
      widthPct: 22,
      rotateDeg: -1,
      label: 'Front cargo panel',
    },
    blendMode: 'normal',
    crestOpacity: 0.94,
    shadowStyle: '0 2px 8px rgba(0, 0, 0, 0.4)',
    isDarkSurface: true,
    hubCategory: 'bags-gear',
    collectionTag: 'Male + Female Gear',
  },
  {
    id: 'aktops-backpack',
    label: 'Tactical Commuter Backpack',
    shortLabel: 'Backpack',
    subtitle: 'Weatherproof matte shell · upper front panel crest',
    imageSrc: '/src/assets/images/hd_tactical_backpack_1797582404276.jpg',
    defaultPreset: 'billboard-full',
    placement: {
      centerX: 50,
      centerY: 41.5,
      widthPct: 19,
      label: 'Upper front pocket',
    },
    blendMode: 'normal',
    crestOpacity: 0.95,
    shadowStyle: '0 2px 6px rgba(0, 0, 0, 0.35)',
    isDarkSurface: true,
    hubCategory: 'bags-gear',
    collectionTag: "Men's Collection",
  },
  {
    id: 'aktops-headwear',
    label: 'Snapback Cap & Knit Beanie Duo',
    shortLabel: 'Cap & Beanie',
    subtitle: 'Synchronized 3D puff embroidery on cap crown & cuff',
    imageSrc: '/src/assets/images/hd_headwear_cap_beanie_1797582404029.jpg',
    defaultPreset: 'billboard-full',
    placement: {
      centerX: 28.5,
      centerY: 47,
      widthPct: 15,
      label: 'Snapback front crown',
    },
    extraPlacements: [
      {
        centerX: 73,
        centerY: 66,
        widthPct: 12.5,
        opacity: 0.94,
        label: 'Beanie front cuff',
      },
    ],
    blendMode: 'normal',
    crestOpacity: 0.95,
    shadowStyle: '0 2px 5px rgba(0, 0, 0, 0.45)',
    isDarkSurface: true,
    hubCategory: 'mens-techwear',
    collectionTag: 'Male + Female Headwear',
  },
  {
    id: 'aktops-desk-kit',
    label: 'Tumbler, Desk Mat & Hardware Kit',
    shortLabel: 'Tech Desk Kit',
    subtitle: 'Insulated steel tumbler, stitched pad, phone & earbuds',
    imageSrc: '/src/assets/images/hd_tech_desk_tumbler_kit_1797582405434.jpg',
    defaultPreset: 'billboard-full',
    placement: {
      centerX: 50,
      centerY: 50,
      widthPct: 21,
      label: 'Stitched desk mousepad',
    },
    extraPlacements: [
      {
        centerX: 18.8,
        centerY: 50,
        widthPct: 9.2,
        opacity: 0.94,
        label: 'Insulated steel tumbler',
      },
      {
        centerX: 81.2,
        centerY: 41.5,
        widthPct: 7.4,
        opacity: 0.95,
        label: 'Phone case back',
      },
      {
        centerX: 81.2,
        centerY: 68.5,
        widthPct: 5.5,
        opacity: 0.92,
        label: 'Earbuds charging case',
      },
    ],
    blendMode: 'normal',
    crestOpacity: 0.95,
    shadowStyle: '0 1px 4px rgba(0, 0, 0, 0.4)',
    isDarkSurface: true,
    hubCategory: 'hardware-desk',
    collectionTag: 'Hardware & Accessories',
  },
];

export const MOCKUP_SCENES: MockupSceneDef[] = [
  {
    id: 'tshirt',
    label: 'Heritage Cotton T-Shirt',
    shortLabel: 'T-Shirt',
    subtitle: 'Switchable cotton colourways · Editions A–D',
    imageSrc: '/src/assets/images/mockup_tshirt_blank_1797516704764.jpg',
    defaultPreset: 'tee-ecru',
    placement: {
      centerX: 50,
      centerY: 45,
      widthPct: 30,
    },
    blendMode: 'normal',
    crestOpacity: 0.96,
    shadowStyle: 'none',
    isApparel: true,
    hubCategory: 'apparel-retail',
    collectionTag: 'Unisex Apparel',
    silhouettePolygon: TSHIRT_SILHOUETTE_POLYGON,
    printZones: [
      {
        id: 'front',
        label: 'Front Chest',
        viewBadge: 'FRONT VIEW',
        hint: 'Standard chest crest · 260mm print area',
        placement: { centerX: 50, centerY: 45, widthPct: 30, label: 'Front chest' },
      },
      {
        id: 'back',
        label: 'Back Print',
        viewBadge: 'BACK VIEW',
        hint: 'Full back poster crest · 320mm print area',
        placement: { centerX: 50, centerY: 43, widthPct: 36, label: 'Back center' },
        framingFilter: 'brightness(0.96) contrast(1.04)',
      },
      {
        id: 'left-sleeve',
        label: 'Left Sleeve',
        viewBadge: 'SLEEVE HIT',
        hint: 'Embroidered sleeve badge · 75mm wide',
        placement: { centerX: 77, centerY: 31, widthPct: 10.5, rotateDeg: -26, label: 'Left sleeve' },
      },
      {
        id: 'detail',
        label: 'Neck Label',
        viewBadge: 'DETAIL / TAG',
        hint: 'Pad-printed inside collar size tag',
        placement: { centerX: 50, centerY: 16.5, widthPct: 10, label: 'Inside collar' },
      },
    ],
  },
  {
    id: 'storefront',
    label: 'Outdoor Storefront Sign',
    shortLabel: 'Storefront',
    subtitle: 'Dark forest green wooden fascia · Sheet 2 badge',
    imageSrc: '/src/assets/images/mockup_storefront_sign_1797516704020.jpg',
    defaultPreset: 'storefront-green',
    placement: {
      centerX: 50.8,
      centerY: 24.1,
      widthPct: 18,
    },
    blendMode: 'normal',
    crestOpacity: 0.98,
    shadowStyle: '0 2px 6px rgba(0, 0, 0, 0.32)',
    isDarkSurface: true,
    hubCategory: 'apparel-retail',
    collectionTag: 'Signage & Retail',
  },
  {
    id: 'grocery-bag',
    label: 'Kraft Paper Grocery Bag',
    shortLabel: 'Grocery Bag',
    subtitle: 'Natural recycled kraft bag · matte ink print',
    imageSrc: '/src/assets/images/mockup_grocery_bag_1797516703922.jpg',
    defaultPreset: 'tee-ecru',
    placement: {
      centerX: 50,
      centerY: 60.5,
      widthPct: 26,
    },
    blendMode: 'multiply',
    crestOpacity: 0.92,
    shadowStyle: 'none',
    hubCategory: 'apparel-retail',
    collectionTag: 'Packaging & Retail',
  },
  {
    id: 'pantry-box',
    label: 'Artisan Pantry Packaging',
    shortLabel: 'Pantry Box',
    subtitle: 'Matte cream pasta & grocery gift box',
    imageSrc: '/src/assets/images/mockup_pantry_box_1797516705260.jpg',
    defaultPreset: 'billboard-full',
    placement: {
      centerX: 49.5,
      centerY: 51,
      widthPct: 32,
      rotateDeg: 0,
    },
    blendMode: 'multiply',
    crestOpacity: 0.95,
    shadowStyle: 'none',
    hubCategory: 'apparel-retail',
    collectionTag: 'Packaging & Retail',
  },
  {
    id: 'event-welcome-easel',
    label: 'Event & Wedding Welcome Easel (A1 Board)',
    shortLabel: 'Welcome Easel',
    subtitle: 'Walnut easel · matte ivory A1/A2 Foamex board · floral aisle',
    imageSrc: '/src/assets/images/mockup_event_welcome_easel_1798569082676.jpg',
    defaultPreset: 'billboard-full',
    placement: {
      centerX: 49.96,
      centerY: 40.51,
      widthPct: 20.5,
      label: 'A1 Foamex welcome board center',
    },
    blendMode: 'multiply',
    crestOpacity: 0.96,
    shadowStyle: 'none',
    isBoardSignage: true,
    hubCategory: 'event-signage',
    collectionTag: 'Events, Galas & Weddings',
    frameBounds: {
      leftPct: 37.85,
      topPct: 17.08,
      widthPct: 24.3,
      heightPct: 46.87,
      safeInsetPct: 6.5,
    },
  },
];
