/**
 * Universal 3-Level Societal Tooltip & Personal Guide Library for Strata Studio.
 *
 * Grounded in Cognitive Load Theory (Sweller), Progressive Disclosure (Nielsen),
 * and Dual Coding (Paivio): every studio capability is explained at three distinct
 * depth tiers so any user—from a teen or first-time artist to a small-business founder
 * or agency IP/print specialist—understands what every tool does, why it matters,
 * and the exact step-by-step sequence to maximize results.
 */

import type { WorkspaceTab } from '../components/StudioHeader';

export type SocietalUserLevel = 'everyday' | 'builder' | 'specialist';

export interface SocietalLevelMeta {
  id: SocietalUserLevel;
  label: string;
  shortLabel: string;
  audienceTag: string;
  summary: string;
}

export const SOCIETAL_USER_LEVELS: SocietalLevelMeta[] = [
  {
    id: 'everyday',
    label: 'Everyday & Starter',
    shortLabel: 'Everyday',
    audienceTag: 'Teens · Parents · First-Time Artists · Curious Visitors',
    summary:
      'Friendly, plain-English explanations using everyday comparisons—zero design, print, or legal jargon.',
  },
  {
    id: 'builder',
    label: 'Brand Builder & Business',
    shortLabel: 'Brand Builder',
    audienceTag: 'Founders · Nursery & Café Owners · Illustrators · Indie Brands',
    summary:
      'Practical workflows for pitching clients, calculating UK wallpaper rolls, pricing art prints, and protecting IP.',
  },
  {
    id: 'specialist',
    label: 'Pro Agency, Legal & Print',
    shortLabel: 'Pro Specialist',
    audienceTag: 'Creative Directors · Print Mills · IP Attorneys · Media Buyers',
    summary:
      'Exact statutory & engineering specs: ISO Coated v2 (FOGRA39), BS EN 15102, UKIPO DF2A/TM3, SHA-256 & Route UK.',
  },
];

export type TooltipLibraryCategory =
  | 'all'
  | 'artwork-interiors'
  | 'vectors-branding'
  | 'mockups-ooh'
  | 'forensics-ip'
  | 'workflow-files';

export interface PersonalTooltipEntry {
  id: string;
  order: number;
  category: Exclude<TooltipLibraryCategory, 'all'>;
  title: string;
  tab: WorkspaceTab;
  targetSelector: string;
  /** Tailored explanation for each societal user tier */
  byLevel: Record<
    SocietalUserLevel,
    {
      headline: string;
      explanation: string;
      realWorldTip: string;
    }
  >;
  expandLabel: string;
  useCases: string[];
  sequenceTip: string;
}

export const PERSONAL_TOOLTIP_LIBRARY: PersonalTooltipEntry[] = [
  {
    id: 'hub-marketplace',
    order: 1,
    category: 'vectors-branding',
    title: 'Template & HD Mockup Hub (Guest Studio)',
    tab: 'hub',
    targetSelector: '[data-tour="hub-nav"]',
    byLevel: {
      everyday: {
        headline: 'Start here: drop any picture or try a ready-made showcase',
        explanation:
          'Think of the Hub as your creative launchpad. You can click any preloaded brand or drawing right away without making an account, or drop your own AI image to see it come to life.',
        realWorldTip:
          'Tap the top showcase buttons first to see finished examples before uploading your own artwork.',
      },
      builder: {
        headline: 'Instant AI-to-Vector onboarding & 20-scene commercial preview',
        explanation:
          'Upload any ChatGPT or raster logo to decompose it into editable spot-colour plates, automatically score visual compatibility, and preview it live on apparel, packaging, and UK billboards.',
        realWorldTip:
          'Use "Publish Active Brand to Hub" to save custom workspace packs locally for client demos.',
      },
      specialist: {
        headline: 'Zero-auth semantic classification & multi-zone SVG compositing',
        explanation:
          'Runs deterministic visual-semantics profiling (contrast polarity, path complexity, heritage vs. techwear palette) to rank 20 calibrated mockup canvases and live-bind cubic Bezier masters.',
        realWorldTip:
          'Inspect the self-dogfooded Strata Studio V01–V04 2:1 isometric identity pack directly from the Hub.',
      },
    },
    expandLabel: 'How different users start from the Hub',
    useCases: [
      'Students & teens exploring how flat sketches become real T-shirts, Tube posters, and bedroom wallpaper.',
      'Entrepreneurs testing a new logo across 20 real-world products in 60 seconds before hiring a print house.',
      'Agencies presenting 4 complete exemplar brand systems (ANDIEKOBBIETECH, Nostalgia D’Italia, Sharon Kostini, Strata Studio).',
    ],
    sequenceTip: 'Start at Hub -> Pick a Showcase or Upload -> Jump to Interiors or Layers -> Export PDFs.',
  },
  {
    id: 'before-after-restoration',
    order: 2,
    category: 'artwork-interiors',
    title: 'Hand-Drawing Restoration & 3-Mode Before/After',
    tab: 'interiors',
    targetSelector: '[data-testid="interiors-subtab-artwork"]',
    byLevel: {
      everyday: {
        headline: 'Turn a messy phone photo into a crisp clean artwork',
        explanation:
          'Even if you photographed a drawing on your desk with shadows, tilt, or a video play button in the middle, Strata keeps your original photo safe while creating a clean flat copy and clickable color layers.',
        realWorldTip:
          'Slide the Before / After divider left and right so you can always prove your cleaned art matches your real drawing.',
      },
      builder: {
        headline: 'Keep authentic marker fidelity while unlocking scalable vector plates',
        explanation:
          'Switch instantly between Original Photo, Restored Authentic Master (preserves true paper/marker feel), and 4–8 plate Layered Vector—plus optional server-side Studio AI Cleanup for newly photographed sketches.',
        realWorldTip:
          'Never delete the raw phone photo; keeping Before + After together proves authorship when licensing to retailers.',
      },
      specialist: {
        headline: 'Immutable chain-of-custody + K-means Bezier separation',
        explanation:
          'Maintains the unaltered raw binary alongside a perspective-corrected archival master and quantized multi-plate SVG, pairing visual fidelity verification with dual SHA-256 provenance hashes.',
        realWorldTip:
          'Toggle individual color plates to generate colorway variants or screenprint separation films without redrawing.',
      },
    },
    expandLabel: 'When to use Original vs. Restored vs. Layered Vector',
    useCases: [
      'Original Photo: Legal proof of hand-drawn creation (keeps exact iPhone capture timestamp & binary hash).',
      'Restored Authentic: Fine-art giclée prints, collector framed paintings, and children’s picture books.',
      'Layered Vector: Infinite-scale billboards, rotary wallpaper mills, and Pantone spot-colour textile runs.',
    ],
    sequenceTip: 'Step 1: Verify Before/After fidelity -> Step 2: Check Pantone plates -> Step 3: Stage in rooms.',
  },
  {
    id: 'interiors-5-rooms-wallpaper',
    order: 3,
    category: 'artwork-interiors',
    title: '5 UK Interior Rooms & Seamless Wallpaper Builder',
    tab: 'interiors',
    targetSelector: '[data-tour="interiors-room-picker"]',
    byLevel: {
      everyday: {
        headline: 'See your art on real walls—from nurseries to funky living rooms',
        explanation:
          'Tap any of the 5 real rooms (Nursery School, Kids Bedroom, Kids Restaurant, Playgroup, or Adult Living Room) to see your drawing repeat seamlessly across the wall like real designer wallpaper.',
        realWorldTip:
          'Try "Mirror" mode to flip edges smoothly so you never see hard rectangular lines between tiles.',
      },
      builder: {
        headline: 'Seamless repeat math + UK 53 cm × 10.05 m roll calculator',
        explanation:
          'Test Full-Drop, Half-Drop, Half-Brick, and Mirror Seamless repeats, adjust physical pattern height (18–68 cm), inspect the Seam Grid, and auto-calculate exact UK wallpaper rolls with 10% wastage.',
        realWorldTip:
          'Switch roll width to 70 cm Contract Vinyl when quoting nurseries, cafés, or high-traffic playgroups.',
      },
      specialist: {
        headline: 'Calibrated architectural wall staging & BS EN 15102 yield calculation',
        explanation:
          'Composites 2×2 mathematical repeat super-tiles with multiply ambient illumination onto calibrated UK room elevations, calculating matched drop allowances and Euroclass B-s1,d0 / VOC A+ commercial specs.',
        realWorldTip:
          'Export the 1400 px EXIF-stripped seamless tile PNG alongside the 2-sheet BS EN 15102 Technical Spec PDF.',
      },
    },
    expandLabel: 'Commercial opportunities across all 5 UK rooms',
    useCases: [
      'UK Nurseries & Playgroups: Pitch wipeable, fire-rated Euroclass B-s1,d0 story walls to early-years directors.',
      'Kids Bedrooms: Launch direct-to-consumer UK 53 cm paste-the-wall rolls (£65–£110/roll).',
      'Family Cafés & Restaurants: Offer bespoke washable booth murals that double as organic social backdrops.',
    ],
    sequenceTip: 'Pick Room -> Choose Half-Drop or Mirror -> Verify Seam Grid -> Export Seamless PNG & Roll Spec PDF.',
  },
  {
    id: 'framed-fine-art-paintings',
    order: 4,
    category: 'artwork-interiors',
    title: 'Framed Fine-Art Painting Studio (Adult & Gallery)',
    tab: 'interiors',
    targetSelector: '[data-tour="interiors-modality-bar"]',
    byLevel: {
      everyday: {
        headline: 'Turn the exact same drawing into a gallery-worthy painting',
        explanation:
          'Switch from Wallpaper to Framed Fine-Art Painting to see how your drawing looks in a wooden oak frame, sharp matte-black gallery frame, frameless canvas, or floating shadow box.',
        realWorldTip:
          'Tap "Adult Living Room" to see how playful hand-drawn art becomes a bold statement piece above a modern sofa.',
      },
      builder: {
        headline: 'Multi-product revenue: sell prints from A2 up to 90×120 cm',
        explanation:
          'Preview 4 architectural frames (Gallery Canvas Wrap, Solid Oak, Matte Black, Shadow-Gap Float) across A2, A1, A0, and 90×120 cm sizes, switching between Authentic Marker texture and Flat Vector finish.',
        realWorldTip:
          'Offer signed A1/A0 limited editions alongside wallpaper rolls so adults who rent can still buy your art.',
      },
      specialist: {
        headline: 'Archival giclée framing profiles & 300 DPI print parity',
        explanation:
          'Maps proportional frame moulding, conservation mountboard rebates, and Hahnemühle Photo Rag 310 gsm / 380 gsm Cotton Duck archival output specifications across ISO A-series and gallery formats.',
        realWorldTip:
          'Pair flat vector SVG masters for A0+ silkscreens and restored archival masters for 12-ink pigment giclée.',
      },
    },
    expandLabel: 'Framing choices & collector positioning',
    useCases: [
      'Solid Oak Box Frame: Warm, high-trust finish for bright London apartments, studios, and boutique nurseries.',
      'Matte Black Architectural Frame: High-contrast gallery framing that makes bright markers pop like Keith Haring prints.',
      'Shadow-Gap Float Mount: Contemporary exhibition look for stretched cotton canvas or Dibond panels.',
    ],
    sequenceTip: 'Select Adult Living Room -> Toggle Framed Painting -> Compare Oak vs. Matte Black -> Set A1/A0 scale.',
  },
  {
    id: 'forensic-exif-campaign',
    order: 5,
    category: 'forensics-ip',
    title: 'Adobe-Style Forensic EXIF & 10-Channel Campaign Audit',
    tab: 'interiors',
    targetSelector: '[data-tour="forensic-exif-panel"]',
    byLevel: {
      everyday: {
        headline: 'X-ray vision for your photo: camera origin, privacy & size check',
        explanation:
          'Just like Adobe’s File Info panel, this reads hidden camera details inside your file—telling you if it came from an iPhone, checking if your home GPS location is hidden inside, and showing where it can be printed.',
        realWorldTip:
          'Keep "Strip EXIF/GPS on export" switched ON so you never accidentally share your home address inside a photo.',
      },
      builder: {
        headline: 'Know instantly if your file is ready for Vogue, Super Bowl or billboards',
        explanation:
          'Evaluates both your raw upload and your Strata Vector Master across 10 real marketing channels—from Fashion Magazine print and 4K TV broadcasts to Piccadilly 8K DOOH, Tube posters, and wallpaper rolls.',
        realWorldTip:
          'Filter by "Fashion / Print", "Broadcast / OOH", or "Wallpaper / Art" to answer agency production questions fast.',
      },
      specialist: {
        headline: 'Binary JPEG/PNG/WebP/PDF header parser, SHA-256 & print-channel matrix',
        explanation:
          'Extracts real IFD0/ExifIFD/GPS tags, XMP/ICC profiles, and PDF /Producer + /Creator dictionaries (e.g., iOS Quartz PDFContext), computes Web Crypto SHA-256 digests, and compares raw effective DPI vs. vector-solved parity.',
        realWorldTip:
          'Embed the forensic report straight into the 3-sheet UKIPO DF2A PDF for verifiable evidentiary provenance.',
      },
    },
    expandLabel: 'Why marketing campaigns (Fashion, Broadcast, OOH) check this first',
    useCases: [
      'Fashion Editorial (Vogue / Elle): Requires 300 DPI CMYK at A4+ with zero JPEG ringing—solved by Strata’s vector/restored pipeline.',
      'Super Bowl & 4K Broadcast / Piccadilly 8K LED: Requires clean 16:9 / 3840×2160+ framing with high luminance contrast.',
      'Privacy & Security: Detects GPS EXIF coordinates on smartphone photos and strips them cleanly on export.',
    ],
    sequenceTip: 'Upload or Inspect Preloaded File -> Check Origin & GPS -> Review 10-Channel Matrix -> Export Proof PDF.',
  },
  {
    id: 'ip-protection-pdfs',
    order: 6,
    category: 'forensics-ip',
    title: 'Complete IP Protection PDF Suite (DF2A · Wallpaper · TM3)',
    tab: 'interiors',
    targetSelector: '[data-testid="interiors-subtab-ip-pdfs"]',
    byLevel: {
      everyday: {
        headline: 'Protect your creative ideas BEFORE posting them online',
        explanation:
          'Never post your best drawing on social media without proof first! Strata builds ready-to-save legal proof PDFs showing your original photo, cleaned artwork, digital fingerprint, and step-by-step UK filing guide.',
        realWorldTip:
          'Launch the "IP Sequence Tour" button at the top to walk through all 5 protection steps with zero legal confusion.',
      },
      builder: {
        headline: 'Three commercial dossiers: DF2A Design, Mill Tech Spec & TM3 Brand',
        explanation:
          'Generate (1) a 3-sheet UKIPO Registered Design (DF2A) & Copyright Provenance Audit PDF, (2) a 2-sheet BS EN 15102 Wallpaper Factory Spec PDF, and (3) jump straight into the 9-sheet UKIPO TM3 Trademark Pack.',
        realWorldTip:
          'Attach the DF2A Proof PDF to licensing pitch emails and NDAs so buyers know your design rights are documented.',
      },
      specialist: {
        headline: 'Pure binary PDF 1.4 generators for UK CDPA 1988, Locarno 05-06 & Nice Classes',
        explanation:
          'Compiles multi-page A4 dossiers client-side with embedded JPEG visual proofs, SHA-256 digests, Locarno Class 05-06 (Wallpapers) & 32-00 checklists, Pantone/CMYK schedules, and Nice Class 16/25/27/35/42 TM3 sheets.',
        realWorldTip:
          'Combine DF2A (surface pattern aesthetics) with TM3 (house brand mark) to build a defensible dual-layer IP moat.',
      },
    },
    expandLabel: 'Exact 5-step IP filing order',
    useCases: [
      '1. Lock Original SHA-256 hash & EXIF provenance immediately after photographing the drawing.',
      '2. Clean & separate color plates while keeping the raw Before/After chain intact.',
      '3. Download UKIPO DF2A Audit PDF (£50 online filing) + BS EN 15102 Mill Spec + TM3 Trademark Pack.',
    ],
    sequenceTip: 'Always complete Step 1–3 before public Instagram, Etsy, or trade-show reveals.',
  },
  {
    id: 'vector-layers-stack',
    order: 7,
    category: 'vectors-branding',
    title: 'Live SVG Layer Stack, Spot Plates & 9-Edition Gallery',
    tab: 'layers',
    targetSelector: '[data-tour="layer-stack"]',
    byLevel: {
      everyday: {
        headline: 'Click, recolor, hide, or drag any part of a logo like digital stickers',
        explanation:
          'Unlike flat PNG images where everything is glued together, Strata separates every shape and word onto its own layer. You can hide shadows, change colors, fix typos, or hit Undo (Ctrl+Z) anytime.',
        realWorldTip:
          'Click "Gallery" above the canvas to see all 9 print and apparel versions of your logo side-by-side at once.',
      },
      builder: {
        headline: 'Multi-plate spot isolation, drag-reorder & live text editing',
        explanation:
          'Drag layers to adjust paint order, isolate individual spot-colour plates for T-shirt screenprinting, strip drop-shadow slivers for clean DTF transfers, and edit live `<text>` headings without Adobe Illustrator.',
        realWorldTip:
          'Toggle "UKIPO Monochrome" to check that your mark stays unmistakable in pure black-and-white.',
      },
      specialist: {
        headline: 'Pure cubic Bezier DOM editing, black-film plates & zero-raster PDF compile',
        explanation:
          'Direct SVG DOM layer control with deterministic undo/redo history, multi-select geometric alignment, spot-plate film compilation, and live in-browser 9-sheet cubic Bezier PDF export.',
        realWorldTip:
          'Switch between Exact PDF Bezier Vectors (1,186 paths on Nostalgia) and Editable Text modes effortlessly.',
      },
    },
    expandLabel: 'Real-world print & brand edits solved here',
    useCases: [
      'Removing unwanted AI-generated drop shadows before sending files to a DTF or embroidery shop.',
      'Exporting 4 separate 100% black film positives for traditional silkscreen printing.',
      'Comparing Light, Dark, Monochrome, T-Shirt, Wireframe, and UKIPO editions in one 3×3 Gallery view.',
    ],
    sequenceTip: 'Select Brand -> Inspect Layer Stack -> Preview 9-Edition Gallery -> Export SVG or Live 9-Sheet PDF.',
  },
  {
    id: 'pantone-cmyk-brandkit',
    order: 8,
    category: 'vectors-branding',
    title: 'Brand Kit: Interactive Pantone PMS Coated & CMYK Tooltips',
    tab: 'brandkit',
    targetSelector: '[data-tour="brandkit-nav"]',
    byLevel: {
      everyday: {
        headline: 'Hover any color square to get exact printer paint codes',
        explanation:
          'Screens use glowing light (RGB) while printers mix real ink (CMYK & Pantone). Hover or tap any color chip in the Brand Kit to see the exact ink recipe so your reds and greens never print muddy.',
        realWorldTip:
          'Click a color chip to pin the tooltip open while copying codes into an email for your printer.',
      },
      builder: {
        headline: 'WCAG contrast checks, CMYK ink limits & 1-click Brand Guidelines PDF',
        explanation:
          'Inspect exact HEX, RGB, CMYK, and nearest Pantone PMS Coated matches with perceptual delta-E ratings, run automated WCAG contrast and ink-coverage preflight checks, and download a complete Brand Kit ZIP.',
        realWorldTip:
          'Use the Reference Hub footnotes (¹–⁶) inside UKIPO TM3 view to cite official UK government guidance.',
      },
      specialist: {
        headline: 'CIE76 Lab Pantone matching, FOGRA39 TAC audit & UKIPO TM3 Preflight',
        explanation:
          'Performs perceptual Lab color matching against Pantone Solid Coated references, enforces Total Area Coverage (TAC ≤ 300%) for ISO Coated v2, and compiles Nice Class TM3 sheets with verified citations.',
        realWorldTip:
          'Export the complete bulk production ZIP containing master SVGs, 4 black spot films, PNGs, and print PDFs.',
      },
    },
    expandLabel: 'Why exact Pantone & CMYK tooltips save thousands in reprints',
    useCases: [
      'Guaranteeing brand colors match across paper grocery bags, cotton T-shirts, vinyl signage, and wallpaper rolls.',
      'Spotting over-saturated dark inks (>300% TAC) that smudge on coated magazine or brochure paper.',
      'Giving investors and printers a single authoritative Brand Guidelines PDF.',
    ],
    sequenceTip: 'Open Brand Kit -> Hover/Pin Swatches for PMS/CMYK -> Check UKIPO Preflight -> Download Guidelines PDF.',
  },
  {
    id: 'uk-ooh-billboards',
    order: 9,
    category: 'mockups-ooh',
    title: 'UK Billboards & London Transit OOH Mockup Guide (6 Sites)',
    tab: 'mockups',
    targetSelector: '[data-tour="mockup-nav"]',
    byLevel: {
      everyday: {
        headline: 'See your brand on the London Tube, red buses & giant billboards',
        explanation:
          'Test how your logo looks on real UK streets—London Underground platforms, Overground stations, Adshel bus shelters, red double-decker buses, roadside 48-sheets, and Canary Wharf 96-sheet gantries.',
        realWorldTip:
          'Turn on the green Safe Zone Box so metal billboard frames never chop off the edges of your letters.',
      },
      builder: {
        headline: 'Route UK 3-second readability test + live drag/zoom staging',
        explanation:
          'Drag and zoom live vector artwork right inside 6 calibrated UK outdoor frames, toggle physical bleed/safe margins, and get instant pass/tip feedback on contrast and viewing-distance legibility.',
        realWorldTip:
          'Compare Nostalgia D’Italia vs. Strata Studio across Tube 16-Sheet and Bus Shelter 6-Sheet before booking media.',
      },
      specialist: {
        headline: 'TfL, JCDecaux, Clear Channel & Ocean Outdoor D6–D96 spec parity',
        explanation:
          'Enforces exact visible aperture margins (75–300 mm), 1:10 scale @ 300 DPI print specs, ~12% backlit washout contrast compensation, and Route UK viewing-distance cognitive load thresholds.',
        realWorldTip:
          'Use the built-in Dual-Mode UK OOH Driver.js tour to explain outdoor specs cleanly to junior clients or media planners.',
      },
    },
    expandLabel: 'All 6 authentic UK out-of-home environments included',
    useCases: [
      'London Underground Cross-Track (16-Sheet) & Overground Platform (6-Sheet): High dwell time (2–5 min wait).',
      'UK Roadside 48-Sheet (6m×3m) & Canary Wharf 96-Sheet (12m×3m): Iconic prestige & 3-second high-speed impact.',
      'London Bus Shelter (Adshel 6-Sheet) & Double-Decker T-Side: Hyper-local high-street & commuter reach.',
    ],
    sequenceTip: 'Open Mockups -> Pick any UK OOH scene -> Enable Safe Zone Box -> Run Readiness Audit -> Export 2× PNG.',
  },
  {
    id: 'personal-brand-library',
    order: 10,
    category: 'vectors-branding',
    title: 'Personal Brand Library & Self-Dogfooded Strata Identity',
    tab: 'layers',
    targetSelector: '[data-tour="brand-switcher"]',
    byLevel: {
      everyday: {
        headline: '5 ready-to-explore real projects loaded right inside your browser',
        explanation:
          'Switch between ANDIEKOBBIETECH streetwear, Nostalgia D’Italia Italian deli crest, Sharon Kostini’s editorial gallery brand, Strata Studio’s own 4 gallery logos, and your preloaded hand drawing.',
        realWorldTip:
          'Everything auto-saves locally in your browser—experiment freely without breaking any master template.',
      },
      builder: {
        headline: 'Compare multi-industry brand packs & onboard unlimited client brands',
        explanation:
          'Use the pinned exemplars as blueprints for food/retail, men’s & women’s techwear, fine-art editorial, and SaaS architecture—or click "+ New Brand" to auto-trace any client PNG in seconds.',
        realWorldTip:
          'Open Strata Studio’s 4 logo variations (V01–V04) to see gallery-grade isometric design paired with a 9-sheet IP pack.',
      },
      specialist: {
        headline: 'Multi-tenant local workspace state with exact PDF vector extraction',
        explanation:
          'Maintains isolated SVG documents, layer stacks, TM3 metadata, preflight reports, and approval sign-offs per brand—including server-parsed 1,186-path cubic Bezier extraction from attached PDF sheets.',
        realWorldTip:
          'Inspect `Strata_Studio_Design_Rights_and_UKIPO_Pack.pdf` for statutory 80×80 mm TM3 boxes and 26.565° lattice grids.',
      },
    },
    expandLabel: 'Complete Personal Library packs included out of the box',
    useCases: [
      'Playful Figures (Your Attached Drawing): Preloaded in Interiors Studio for wallpaper, paintings, EXIF & DF2A.',
      'Strata Studio (Self-Dogfooded): 4 gallery marks (V01–V04) + 9-sheet UKIPO & Design Rights audit PDF.',
      'Nostalgia D’Italia, ANDIEKOBBIETECH (Male/Female + 404 Split Lab), & Sharon Kostini (The Creative Plug replica).',
    ],
    sequenceTip: 'Use the Brand Switcher on the left in Layers, or jump directly from the Hub showcase cards.',
  },
  {
    id: 'client-pitch-review-links',
    order: 11,
    category: 'workflow-files',
    title: 'Client Pitch Mode & Read-Only #review= Proof Links',
    tab: 'layers',
    targetSelector: '[data-tour="pitch-btn"]',
    byLevel: {
      everyday: {
        headline: 'Show your work cleanly without distracting studio buttons',
        explanation:
          'When you want to show a friend, teacher, or customer your finished design, Pitch Mode hides all editing panels and presents your art on light & dark backgrounds with a simple Approve button.',
        realWorldTip:
          'Generate a shareable read-only link so anyone can view your proof without accidentally editing your layers.',
      },
      builder: {
        headline: 'Present proofs, log timestamped client sign-off & close faster',
        explanation:
          'Walk clients through light/dark proofs, live mockups, preflight pass rates, and UKIPO readiness in a full-screen deck, capturing persistent approval status and sign-off notes.',
        realWorldTip:
          'Use `#review=` URL hash proofs to send zero-login client snapshots via WhatsApp or email.',
      },
      specialist: {
        headline: 'Deterministic client sign-off state & tamper-checked hash payloads',
        explanation:
          'Encodes immutable brand approval snapshots (approval status, preflight score, Nice classes) into compressed URL hash tokens with graceful validation guards against malformed links.',
        realWorldTip:
          'Combine Client Pitch approval records with `.strata` restore points for full audit traceability.',
      },
    },
    expandLabel: 'How creative studios use Pitch Mode & #review= links',
    useCases: [
      'Live Zoom/in-person presentations where you want gallery calm rather than complex inspector chrome.',
      'Async WhatsApp/email client sign-offs before committing to £1,000+ print or billboard runs.',
    ],
    sequenceTip: 'Finalize Layers & Preflight -> Open Client Pitch -> Capture Sign-Off -> Save .strata Restore Point.',
  },
  {
    id: 'strata-restore-points-pwa',
    order: 12,
    category: 'workflow-files',
    title: 'Portable .strata Archives, Version Diff & Offline PWA',
    tab: 'layers',
    targetSelector: '[data-tour="restore-btn"]',
    byLevel: {
      everyday: {
        headline: 'Save backups like video-game checkpoints—works offline too!',
        explanation:
          'Create named Restore Points right inside your browser so you can jump back to an earlier version anytime, or download a single `.strata` file to email yourself or move to another computer.',
        realWorldTip:
          'Install Strata Studio to your phone or laptop home screen so your studio opens fast even without Wi-Fi.',
      },
      builder: {
        headline: 'Open ZIP container (.strata) + side-by-side version comparison',
        explanation:
          'Just like `.docx` for Word, a `.strata` archive bundles your SVGs, brand packs, UKIPO TM3 filings, citations, and approvals into one portable offline file—with side-by-side version diffing.',
        realWorldTip:
          'Archive a `.strata` file at every major client revision so you can prove exactly what changed between v1 and v2.',
      },
      specialist: {
        headline: 'Versioned manifest.json open-container spec & zero-server persistence',
        explanation:
          'Serializes full `StrataWorkspaceSnapshot` trees via JSZip into portable `.strata` packages with deterministic structural diffing across visibility, fills, transforms, Nice classes, and approvals.',
        realWorldTip:
          'Pair `.strata` archives with Git repositories or client handover folders for long-term vendor-free archival.',
      },
    },
    expandLabel: 'Why portable .strata files & PWA offline support matter',
    useCases: [
      'Zero vendor lock-in: unzip any `.strata` file to inspect plain JSON manifests and clean SVG vectors.',
      'Working on London Underground commutes or studio visits with spotty signal thanks to PWA offline caching.',
    ],
    sequenceTip: 'Click Restore Points -> Save Local Checkpoint -> Export .strata Archive for permanent backup.',
  },
];

export const TOOLTIP_LIBRARY_CATEGORIES: Array<{
  id: TooltipLibraryCategory;
  label: string;
}> = [
  { id: 'all', label: 'All 12 Guides' },
  { id: 'artwork-interiors', label: 'Drawing & Interiors' },
  { id: 'forensics-ip', label: 'EXIF & IP PDFs' },
  { id: 'vectors-branding', label: 'Vectors & Brand Kit' },
  { id: 'mockups-ooh', label: 'UK Billboards & OOH' },
  { id: 'workflow-files', label: 'Pitch & .strata Files' },
];
