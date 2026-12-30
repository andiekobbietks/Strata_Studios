/**
 * Complete Driver.js Walkthrough, Feature Hints, Simple Highlight,
 * and Interactive Onboarding Checklist engine for Strata Studio.
 */

import { driver, type DriveStep } from 'driver.js';
import type { WorkspaceTab } from '../components/StudioHeader';
import type { UkOohAudienceMode } from '../data/ukOohGuide';
import {
  PERSONAL_TOOLTIP_LIBRARY,
  SOCIETAL_USER_LEVELS,
  type PersonalTooltipEntry,
  type SocietalUserLevel,
} from '../data/societalTooltipLibrary';

export interface TourCallbacks {
  onSelectTab: (tab: WorkspaceTab) => void;
  onCompleteMilestone?: (id: string) => void;
}

export interface OnboardingChecklistItem {
  id: string;
  title: string;
  description: string;
  targetSelector: string;
  tab: WorkspaceTab;
}

export const ONBOARDING_CHECKLIST_ITEMS: OnboardingChecklistItem[] = [
  {
    id: 'switch-brand',
    title: 'Explore Exemplars (AKTOps, Nostalgia, Sharon, Strata) & Hub',
    description: 'Switch between ANDIEKOBBIETECH, Nostalgia D’Italia, Sharon Kostini, Strata Studio V01–V04, or the Hub.',
    targetSelector: '[data-tour="brand-switcher"]',
    tab: 'layers',
  },
  {
    id: 'interiors-wallpaper',
    title: 'Stage Hand Drawing across 5 UK Rooms (Wallpaper & Paintings)',
    description: 'Preview the preloaded drawing in Nursery, Kids Bedroom, Café, Playgroup & Adult Living Room with roll math.',
    targetSelector: '[data-tour="interiors-room-picker"]',
    tab: 'interiors',
  },
  {
    id: 'forensic-exif-audit',
    title: 'Inspect Adobe-Style EXIF, iPhone Origin & 10-Channel Readiness',
    description: 'Check SHA-256 fingerprint, GPS privacy strip, and Vogue / Super Bowl / Billboard resolution parity.',
    targetSelector: '[data-tour="forensic-exif-panel"]',
    tab: 'interiors',
  },
  {
    id: 'drag-layers',
    title: 'Edit & Drag-Reorder Live Vector Layers',
    description: 'Toggle spot-colour plates, drag layers to change paint order, or undo/redo with Ctrl+Z.',
    targetSelector: '[data-tour="layer-stack"]',
    tab: 'layers',
  },
  {
    id: 'compare-gallery',
    title: 'Inspect All 9 Editions Side-by-Side',
    description: 'Open Gallery compare mode to review every print, apparel, wireframe & UKIPO edition at once.',
    targetSelector: '[data-tour="artboard-toolbar"]',
    tab: 'layers',
  },
  {
    id: 'mockup-drag',
    title: 'Drag & Zoom Artwork on Apparel & UK Billboards',
    description: 'Position logos live on garments, London Tube 16-Sheet, Overground, 48-Sheet & Bus mockups.',
    targetSelector: '[data-tour="mockup-nav"]',
    tab: 'mockups',
  },
  {
    id: 'ukipo-preflight',
    title: 'Hover Pantone/CMYK Swatches & Configure UKIPO TM3 Filing',
    description: 'Inspect Pantone PMS Coated chips, set Nice Classes, and read cited UKIPO rules with superscripts.',
    targetSelector: '[data-tour="brandkit-nav"]',
    tab: 'brandkit',
  },
  {
    id: 'live-ukipo-pdf',
    title: 'Export UKIPO DF2A, Wallpaper Spec or 9-Sheet TM3 PDF',
    description: 'Compile live vector edits or hand-drawn provenance proofs into archival filing PDFs.',
    targetSelector: '[data-tour="live-pdf-btn"]',
    tab: 'layers',
  },
  {
    id: 'strata-restore',
    title: 'Create a Portable .strata Restore Point',
    description: 'Snapshot your workspace locally or export an offline .strata open-container archive.',
    targetSelector: '[data-tour="restore-btn"]',
    tab: 'layers',
  },
];

export interface FeatureHintDef {
  id: string;
  label: string;
  summary: string;
  selector: string;
  tab: WorkspaceTab;
  title: string;
  description: string;
}

export const STUDIO_FEATURE_HINTS: FeatureHintDef[] = [
  {
    id: 'hint-onboard',
    label: 'PNG Auto-Trace Wizard',
    summary: 'Trace uploaded raster logos into layered Bezier SVGs',
    selector: '[data-tour="new-brand-btn"]',
    tab: 'layers',
    title: 'Auto-Trace PNG Logos into Layered SVGs',
    description:
      'Upload any raster logo (even watermarked AI images) to strip backgrounds, separate 1–4 spot colour plates, preview all 9 sheets, and open straight into the editor.',
  },
  {
    id: 'hint-strata',
    label: '.strata Restore Points',
    summary: 'Portable offline ZIP container format like .docx',
    selector: '[data-tour="restore-btn"]',
    tab: 'layers',
    title: 'Portable .strata Open Container Format',
    description:
      'Save named Windows-style restore points in your browser or export a compressed .strata ZIP archive containing manifest.json, SVG masters, TM3 filings, and preferences.',
  },
  {
    id: 'hint-pitch',
    label: 'Client Pitch & Sign-Off',
    summary: 'Full-screen approval presentation deck for clients',
    selector: '[data-tour="pitch-btn"]',
    tab: 'layers',
    title: 'Client-Ready Presentation & Sign-Off Showcase',
    description:
      'Present light/dark proofs, live mockups, preflight checks, and UKIPO TM3 readiness in a clean client view with timestamped approval notes.',
  },
  {
    id: 'hint-undo-gallery',
    label: 'Undo/Redo & 9-Edition Gallery',
    summary: 'Ctrl+Z history plus 3×3 side-by-side edition grid',
    selector: '[data-tour="artboard-toolbar"]',
    tab: 'layers',
    title: 'Undo/Redo History & Side-by-Side Gallery',
    description:
      'Step backwards/forwards through every layer edit with Cmd/Ctrl+Z, or click Gallery to inspect all 9 print & trademark editions side-by-side.',
  },
  {
    id: 'hint-live-pdf',
    label: 'Live 9-Sheet UKIPO PDF',
    summary: 'Compiles current canvas edits to pure-vector PDF',
    selector: '[data-tour="live-pdf-btn"]',
    tab: 'layers',
    title: 'Dynamic 9-Sheet UKIPO Vector PDF Generator',
    description:
      'Generates a real 9-page pure cubic Bezier PDF right in your browser—stamping your live colour overrides and editable UKIPO TM3 filing metadata onto Sheet 9.',
  },
  {
    id: 'hint-ukipo-hub',
    label: 'UKIPO TM3, Preflight & Footnotes',
    summary: 'Nice classes, CMYK/WCAG checks & CMS citation hub',
    selector: '[data-tour="brandkit-nav"]',
    tab: 'brandkit',
    title: 'UKIPO TM3 Studio, Preflight & Reference Hub',
    description:
      'Run live WCAG contrast and CMYK ink coverage checks, edit UKIPO Nice Classes, and click superscript footnotes (¹–⁶) to inspect verified quotes & PDFs.',
  },
  {
    id: 'hint-uk-ooh',
    label: 'UK Billboards & Transit Guide',
    summary: 'London Tube, Overground, 48-Sheet & Bus mockups (Teen & ICP modes)',
    selector: '[data-tour="uk-ooh-panel"]',
    tab: 'mockups',
    title: 'UK Billboards & London Transit Mockups + Dual-Mode Guide',
    description:
      'Test any brand on authentic London Underground, Overground, UK 48-Sheet, Bus Shelter, London Bus & 96-Sheet frames—with Simple/Teen explanations and Advanced ICP print specs.',
  },
];

function waitForElement(selector: string, timeoutMs = 600): Promise<Element | null> {
  return new Promise((resolve) => {
    const existing = document.querySelector(selector);
    if (existing) {
      resolve(existing);
      return;
    }
    const start = Date.now();
    const timer = window.setInterval(() => {
      const el = document.querySelector(selector);
      if (el || Date.now() - start > timeoutMs) {
        window.clearInterval(timer);
        resolve(el);
      }
    }, 50);
  });
}

/**
 * Runs a Driver.js Simple Highlight (single-element spotlight with focus ring).
 */
export async function runSimpleHighlight(
  selector: string,
  title: string,
  description: string,
  tab?: WorkspaceTab,
  callbacks?: TourCallbacks
): Promise<void> {
  if (tab && callbacks) {
    callbacks.onSelectTab(tab);
  }
  const el = await waitForElement(selector);
  const d = driver({
    animate: true,
    allowClose: true,
    overlayOpacity: 0.45,
    stagePadding: 8,
    stageRadius: 8,
    popoverClass: 'strata-driver-popover',
  });
  d.highlight({
    element: el ?? undefined,
    popover: {
      title,
      description,
      side: 'bottom',
      align: 'start',
    },
  });
}

/**
 * Runs the full interactive multi-step Strata Studio Product Tour using driver.js.
 */
export function startFullProductTour(callbacks: TourCallbacks): void {
  callbacks.onSelectTab('layers');

  const steps: DriveStep[] = [
    {
      popover: {
        title: 'Welcome to Strata Studio (Guest Demo)',
        description:
          'Explore the Canva-style AI Template & Mockup Hub, ANDIEKOBBIETECH (Male & Female techwear + 404 Split Lab), Nostalgia D’Italia, Sharon Kostini, live 9-sheet UKIPO PDFs, and portable .strata restore points.',
        align: 'center',
      },
    },
    {
      element: '[data-tour="hub-nav"]',
      popover: {
        title: '1. Canva-Style Template & HD Mockup Hub',
        description:
          'Upload any ChatGPT or AI logo to auto-decompose into layered Bezier SVGs, analyze visual semantics, and live-composite across 14 HD studio mockups without creating an account.',
        side: 'bottom',
        align: 'center',
      },
    },
    {
      element: '[data-tour="brand-switcher"]',
      popover: {
        title: '2. Multi-Client Brand Switcher & Exemplars',
        description:
          'ANDIEKOBBIETECH, Nostalgia D’Italia, and Sharon Kostini stay pinned as ready-made showcase exemplars. Switch freely—every edit auto-saves locally in guest mode.',
        side: 'right',
        align: 'start',
      },
    },
    {
      element: '[data-tour="new-brand-btn"]',
      popover: {
        title: '2. Onboard New Brands & Auto-Trace PNG Logos',
        description:
          'Drop any client PNG/JPG logo to strip backgrounds/watermarks, quantize 1–4 spot plates into cubic Bezier paths, preview all 9 sheets in a modal wizard, and launch straight into the editor.',
        side: 'right',
        align: 'start',
      },
    },
    {
      element: '[data-tour="layer-stack"]',
      popover: {
        title: '3. Drag-and-Drop SVG Layer Stack',
        description:
          'Drag any layer row to reorder paint depth, toggle spot-colour plates, or strip drop-shadow slivers for clean DTF and screenprint output.',
        side: 'right',
        align: 'start',
      },
    },
    {
      element: '[data-tour="artboard-toolbar"]',
      popover: {
        title: '4. Undo/Redo, Exact Vectors & 9-Edition Gallery',
        description:
          'Switch between Exact Bezier Vectors and Editable Text, undo/redo with Ctrl+Z, or click Gallery to compare all 9 production editions side-by-side.',
        side: 'bottom',
        align: 'center',
      },
    },
    {
      element: '[data-tour="live-pdf-btn"]',
      popover: {
        title: '5. Live 9-Sheet UKIPO Vector PDF Export',
        description:
          'Generate a fresh 9-page zero-raster PDF right from your current canvas edits and custom UKIPO TM3 filing metadata—or download the pre-built exemplar PDFs.',
        side: 'left',
        align: 'center',
      },
    },
    {
      element: '[data-tour="mockup-nav"]',
      popover: {
        title: '6. Interactive Mockups & Web Replica',
        description:
          'Drag and wheel-zoom artwork directly on garments, totes, signage, and books—plus explore the interactive desktop/mobile replica of Sharon Kostini’s The Creative Plug.',
        side: 'bottom',
        align: 'center',
      },
    },
    {
      element: '[data-tour="brandkit-nav"]',
      popover: {
        title: '7. UKIPO TM3 Filing, Print Preflight & Citation Hub',
        description:
          'Verify WCAG contrast and CMYK ink coverage, pick Nice Classes, and click inline superscript footnotes (¹–⁶) backed by a CMS-pluggable official reference hub.',
        side: 'bottom',
        align: 'center',
      },
    },
    {
      element: '[data-tour="pitch-btn"]',
      popover: {
        title: '8. Client Pitch Presentation & Sign-Off',
        description:
          'Open a clean presentation view tailored for client reviews with light/dark proofs, live mockups, UKIPO readiness, and persistent approval sign-off.',
        side: 'right',
        align: 'start',
      },
    },
    {
      element: '[data-tour="restore-btn"]',
      popover: {
        title: '9. Portable .strata Restore Points',
        description:
          'Create local snapshots like Windows Restore Points or export an open ZIP-based .strata archive (like .docx) carrying your brands, vectors, citations, and preferences offline.',
        side: 'right',
        align: 'start',
      },
    },
  ];

  const tourDriver = driver({
    showProgress: true,
    animate: true,
    allowClose: true,
    overlayOpacity: 0.48,
    stagePadding: 8,
    stageRadius: 8,
    nextBtnText: 'Next →',
    prevBtnText: '← Back',
    doneBtnText: 'Finish Tour',
    popoverClass: 'strata-driver-popover',
    steps,
    onDestroyed: () => {
      callbacks.onCompleteMilestone?.('switch-brand');
    },
  });

  tourDriver.drive();
}

/**
 * Pure step builder for the UK Out-of-Home & Transit interactive walkthrough.
 * Adapts every step dynamically between 'teen' (plain-English analogies & 3-second rule)
 * and 'pro' (UK agency ICP specs: mm, 1:10 DPI, FOGRA39, TfL & Route UK viewing rules).
 */
export function buildUkOohTourSteps(mode: UkOohAudienceMode): DriveStep[] {
  const isTeen = mode === 'teen';
  return [
    {
      popover: {
        title: isTeen
          ? 'Welcome to UK Billboards & London Transit!'
          : 'UK Out-of-Home (OOH) & Transit Production Guide',
        description: isTeen
          ? 'Want to see what Nostalgia D’Italia or Strata Studio looks like inside a London Tube station, on a red bus, or on a huge roadside billboard? This quick 5-step walkthrough explains every rule in plain English—no boring agency jargon.'
          : 'Audit live cubic Bezier brand assets across 6 UK standard OOH formats (TfL Underground 16-Sheet, Overground 6-Sheet, Roadside 48-Sheet, Adshel 6-Sheet, London Bus T-Side, and 96-Sheet Landmark) with ISO Coated v2 (FOGRA39) and Route UK readiness checks.',
        align: 'center',
      },
    },
    {
      element: '[data-tour="uk-ooh-mode-toggle"]',
      popover: {
        title: isTeen
          ? '1. Switch Between Simple Mode & Pro Agency Mode'
          : '1. Progressive Disclosure: Simple vs. Agency ICP Mode',
        description: isTeen
          ? 'Stay in Simple / Teen mode for everyday size comparisons (like "as wide as 2 London taxis" or "tall as a fridge door") and simple 3-second design tips. Flip to Advanced ICP whenever a printer asks for exact millimetres and ink codes.'
          : 'Toggle between client-friendly plain-English guidance and full agency ICP production specifications (exact mm trim/visible apertures, 1:10 scale @ 300 DPI, FOGRA39 TAC ceilings, and TfL/CAP copy rules).',
        side: 'left',
        align: 'start',
      },
    },
    {
      element: '[data-tour="uk-ooh-menu-list"]',
      popover: {
        title: isTeen
          ? '2. Pick Any Real UK Location from the Descriptive Menu'
          : '2. UK Standard Format & Media-Owner Menu',
        description: isTeen
          ? 'Click Tube Platform, Overground, High Street 48-Sheet, Bus Shelter, Red London Bus, or Canary Wharf 96-Sheet. Hover any button for a quick tooltip explaining how long people look at it and why it works.'
          : 'Compare Global (TfL Rail & Buses), JCDecaux UK, Clear Channel Adshel, and Ocean Outdoor formats side-by-side by viewing distance, dwell time, and print/digital D6–D96 parity.',
        side: 'left',
        align: 'start',
      },
    },
    {
      element: '[data-testid="mockup-stage"]',
      popover: {
        title: isTeen
          ? '3. Drag & Zoom Your Live Logo Inside the Frame'
          : '3. Live Vector Compositing & Optical Framing',
        description: isTeen
          ? 'Your active brand logo updates live right onto the poster! Drag it with your finger or mouse to center it, scroll to resize, or switch brands on the left to compare Strata Studio vs. Nostalgia D’Italia.'
          : 'Pure SVG vectors composite live onto calibrated UK photography at 1600×1200 export resolution. Switch active brands or ink editions (Press Auto, UKIPO Black) without rasterizing.',
        side: 'bottom',
        align: 'center',
      },
    },
    {
      element: '[data-tour="uk-ooh-safezone-btn"]',
      popover: {
        title: isTeen
          ? '4. Turn On the Green Safe Box So Edges Never Get Cut'
          : '4. Visible Aperture, Bleed & Safe-Margin Overlay',
        description: isTeen
          ? 'Real billboards have thick metal frames and rubber edges. Tap Safe Zone Box to draw the exact dotted line—keep every letter inside it and your billboard will look crisp from day one.'
          : 'Overlay exact physical visible aperture vs. inner safe zone (75 mm on 6-Sheet, 150 mm on Tube 16-Sheet, 250 mm on 48-Sheet, 300 mm on 96-Sheet gantries) to prevent frame gasket occlusion.',
        side: 'top',
        align: 'start',
      },
    },
    {
      element: '[data-tour="uk-ooh-readiness"]',
      popover: {
        title: isTeen
          ? '5. Instant Pass/Tip Check Before You Print'
          : '5. Live Route UK & Print Readiness Audit',
        description: isTeen
          ? 'Strata Studio automatically checks whether your logo stays sharp at giant billboard size, has enough contrast on a rainy UK day, and passes the 3-second bus test.'
          : 'Automated audit evaluating lossless Bezier scalability to 6096×3048 mm / 12192×3048 mm, WCAG AA luminance contrast against ~12% backlit washout, and Route UK viewing-distance complexity.',
        side: 'left',
        align: 'start',
      },
    },
  ];
}

/**
 * Launches the interactive Driver.js UK OOH & Transit walkthrough in Simple/Teen or Advanced ICP mode.
 */
export async function startUkOohTour(
  mode: UkOohAudienceMode,
  callbacks: TourCallbacks & { onEnsureUkOohOpen?: () => void }
): Promise<void> {
  callbacks.onSelectTab('mockups');
  callbacks.onEnsureUkOohOpen?.();
  await waitForElement('[data-tour="uk-ooh-menu-list"]', 900);

  const steps = buildUkOohTourSteps(mode);
  const tourDriver = driver({
    showProgress: true,
    animate: true,
    allowClose: true,
    overlayOpacity: 0.48,
    stagePadding: 8,
    stageRadius: 8,
    nextBtnText: 'Next →',
    prevBtnText: '← Back',
    doneBtnText: mode === 'teen' ? 'Got It!' : 'Complete Spec Tour',
    popoverClass: 'strata-driver-popover',
    steps,
    onDestroyed: () => {
      callbacks.onCompleteMilestone?.('mockup-drag');
    },
  });

  tourDriver.drive();
}

export interface ExpandableTourStepSpec {
  id: string;
  element?: string;
  subTab?: 'interiors' | 'artwork' | 'forensics' | 'ip-pdfs';
  title: string;
  description: string;
  expandLabel: string;
  useCases: string[];
  sequenceTip: string;
  side?: 'top' | 'bottom' | 'left' | 'right';
  align?: 'start' | 'center' | 'end';
}

/**
 * Pure step builder for the Interiors, Seamless Wallpaper & Framed Painting Guided Wizard.
 * Every step includes an expandable "Why this matters & real-world use cases" drawer
 * plus plain-English (teen) vs. Pro Agency depth adaptation.
 */
export function buildInteriorsWizardSteps(
  mode: 'teen' | 'pro'
): ExpandableTourStepSpec[] {
  const isTeen = mode === 'teen';
  return [
    {
      id: 'wiz-welcome',
      subTab: 'interiors',
      title: isTeen
        ? 'Welcome: Turn Any Drawing into Wallpaper & Paintings'
        : 'Interiors, Wallpaper Repeat & Fine-Art Staging Wizard',
      description: isTeen
        ? 'No experience needed! This 6-step guided tour walks you through turning your attached hand drawing into nursery wallpaper, kids café murals, and framed paintings for funky adult homes—with Skip available anytime.'
        : 'Guided end-to-end staging workflow covering 5 calibrated UK interior environments, mathematical repeat tiling, BS EN 15102 roll estimation, and EXIF campaign auditing.',
      expandLabel: 'Why follow this exact sequence & real-world use cases',
      useCases: [
        'Pitching a nursery school chain or family café owner with realistic room visuals before paying for print samples.',
        'Turning a single marker sketch into BOTH £75/roll kids wallpaper and £450+ framed statement paintings for adults.',
        'Checking if an iPhone photo is sharp enough for Vogue editorial print or Super Bowl 4K LED screens.',
      ],
      sequenceTip: 'Best order: Pick Room -> Test Repeat/Frame -> Verify Before/After & EXIF -> Export IP PDFs.',
      align: 'center',
    },
    {
      id: 'wiz-rooms',
      element: '[data-tour="interiors-room-picker"]',
      subTab: 'interiors',
      title: isTeen
        ? '1. Pick Any of the 5 Real Rooms'
        : '1. Five Calibrated UK Interior Environments',
      description: isTeen
        ? 'Tap Nursery School, Kids Bedroom, Kids Restaurant, Playgroup, or Adult Funky Living Room. Each room automatically adjusts wall width and switches between wallpaper and framed painting mode.'
        : 'Each environment maps calibrated perspective wall planes and default physical dimensions (3.8–6.2 m width) aligned to UK residential and contract hospitality standards.',
      expandLabel: 'Use cases for each room type',
      useCases: [
        'Nursery School & Playgroup: Pitch early-years directors with Euroclass B-s1,d0 fire-safe wipeable mural concepts.',
        'Kids Bedroom: Sell direct-to-consumer 53 cm × 10 m paste-the-wall rolls on your website or Etsy/Shopify.',
        'Adult Funky Living Room: Present the exact same artwork framed above a velvet sofa to interior stylists & collectors.',
      ],
      sequenceTip: 'Try tapping "Adult Living Room" next to see the artwork switch automatically into a gallery painting.',
      side: 'bottom',
      align: 'start',
    },
    {
      id: 'wiz-modality',
      element: '[data-tour="interiors-modality-bar"]',
      subTab: 'interiors',
      title: isTeen
        ? '2. Flip Between Wallpaper, Painting & Marker vs. Flat Vector'
        : '2. Modality Switch & Optical Finish Selection',
      description: isTeen
        ? 'Use Seamless Wallpaper for full walls or Framed Fine-Art Painting for gallery prints. You can also choose Authentic Marker (keeps real paper & marker texture) or Flat Vector (crisp graphic print finish).'
        : 'Toggle seamlessly between full-wall multiply-blended repeat wallpaper and four architectural frame profiles, sourcing either the restored archival raster or separated Bezier vector edition.',
      expandLabel: 'When to use Authentic Marker vs. Flat Vector',
      useCases: [
        'Authentic Marker Finish: Ideal for fine-art giclée prints, collector canvases, and tactile children’s book illustrations.',
        'Flat Vector Finish: Essential for rotary screenprint textiles, Pantone spot-colour wallpaper mills, and giant 48-sheet billboards.',
      ],
      sequenceTip: 'Compare both finishes inside the same room before sending proofs to a client.',
      side: 'bottom',
      align: 'start',
    },
    {
      id: 'wiz-repeat',
      element: '[data-tour="wallpaper-repeat-builder"]',
      subTab: 'interiors',
      title: isTeen
        ? '3. Build Zero-Seam Wallpaper Repeats'
        : '3. Mathematical Repeat Builder & Seam Verification',
      description: isTeen
        ? 'Half-Drop shifts every second strip halfway down so patterns look natural and flowing. Mirror flips edges like a kaleidoscope so there are zero hard lines! Slide the pattern height to scale the characters up or down.'
        : 'Configure Full-Drop, Half-Drop (50% vertical offset), Half-Brick (50% horizontal offset), or 2×2 Mirror symmetry tiles with live seam-grid inspection and 1400px+ seamless PNG export.',
      expandLabel: 'Which repeat mode should you choose?',
      useCases: [
        'Mirror Seamless: Fastest way to turn an edge-to-edge hand drawing into a completely invisible repeat with zero border lines.',
        'Half-Drop Repeat: The British designer gold standard for nurseries & boutique hotels—hides horizontal striping across wide walls.',
        'Full-Drop Grid: Uses the least roll wastage when clients have a tight room budget.',
      ],
      sequenceTip: 'Turn on "Seam Grid ON" to inspect exact tile boundaries before exporting your seamless PNG.',
      side: 'top',
      align: 'start',
    },
    {
      id: 'wiz-rolls',
      element: '[data-tour="uk-roll-calculator"]',
      subTab: 'interiors',
      title: isTeen
        ? '4. Instant UK Wallpaper Roll Calculator'
        : '4. UK/EU 53 cm × 10.05 m Roll Yield & Compliance',
      description: isTeen
        ? 'Type any wall width and height in metres—Strata calculates exact vertical drops, pattern-match spare length, and how many 53 cm UK rolls to order (plus a 10% safety buffer).'
        : 'Computes drops required, effective matched drop height including half-drop offset wastage, drops per 10.05 m roll, and BS EN 15102 fire/washability guidance for nurseries and hospitality.',
      expandLabel: 'Why UK decorators & nurseries ask for this math',
      useCases: [
        'Preventing mid-install roll shortages (different print batches can shift colour slightly—always order matched batch rolls together).',
        'Quoting commercial café or nursery fit-outs accurately on the spot during a client meeting.',
      ],
      sequenceTip: 'Switch Roll Width to 70 cm (Contract) when quoting heavy-duty restaurant or playgroup vinyl.',
      side: 'top',
      align: 'start',
    },
    {
      id: 'wiz-exif',
      element: '[data-tour="forensic-exif-panel"]',
      subTab: 'interiors',
      title: isTeen
        ? '5. Adobe-Style Forensic EXIF & Global Campaign Checker'
        : '5. Forensic Metadata, EXIF Origin & 10-Channel Campaign Audit',
      description: isTeen
        ? 'This right-hand panel inspects your original file like Adobe Bridge—detecting iPhone origin, checking GPS privacy, and telling you if your art is ready for Vogue print, Super Bowl 4K TV, billboards, or wallpaper.'
        : 'Parses raw JPEG/PNG/WebP/PDF binary headers, computes a deterministic SHA-256 fingerprint, flags GPS exposure, and benchmarks raw raster vs. layered vector readiness across 10 commercial channels.',
      expandLabel: 'How marketing & fashion teams use this panel',
      useCases: [
        'Proving your raw phone photo has been upgraded from ~10–20% commercial readiness to 100% vector-solved readiness across Vogue, 4K broadcast, and OOH.',
        'Catching embedded GPS home coordinates in camera uploads before emailing files to external mills or PR agencies.',
      ],
      sequenceTip: 'Next, launch the "IP Sequence Tour" to lock legal proof and download your DF2A & Wallpaper Spec PDFs.',
      side: 'left',
      align: 'start',
    },
  ];
}

/**
 * Pure step builder for the IP Protection & Filing Sequence Walkthrough.
 * Zero assumed legal knowledge; teaches exact protection order with expandable use cases & Skip.
 */
export function buildIpProtectionSequenceSteps(
  mode: 'teen' | 'pro'
): ExpandableTourStepSpec[] {
  const isTeen = mode === 'teen';
  return [
    {
      id: 'ip-seq-intro',
      subTab: 'artwork',
      title: isTeen
        ? 'IP Protection Made Simple: Exact 5-Step Order'
        : 'End-to-End Intellectual Property Filing & Audit Sequence',
      description: isTeen
        ? 'Never post your new drawing or wallpaper on Instagram before locking proof! Follow these 5 short steps in order—every step has an expandable real-world guide and you can Skip anytime.'
        : 'Structured provenance and registration sequence combining UK CDPA 1988 copyright timestamping, UKIPO Form DF2A Registered Design filing, BS EN 15102 mill handoff, and UKIPO TM3 brand protection.',
      expandLabel: 'Why the exact sequence matters legally',
      useCases: [
        'UK Copyright starts the second you draw it, but winning a copycat dispute requires timestamped proof linking your raw original capture to the finished commercial wallpaper.',
        'UKIPO Registered Design (DF2A) gives a 12-month grace period after public launch—filing early stops high-street retailers from cloning your pattern.',
      ],
      sequenceTip: 'Sequence: (1) Lock Original SHA-256 -> (2) Clean & Vectorize -> (3) DF2A Audit PDF -> (4) Wallpaper Tech Spec -> (5) TM3 Trademark.',
      align: 'center',
    },
    {
      id: 'ip-seq-before-after',
      element: '[data-tour="artwork-mode-bar"]',
      subTab: 'artwork',
      title: isTeen
        ? 'Step 1: Keep Your Raw Photo Alongside Your Cleaned Master'
        : 'Step 1: Immutable Before / After Chain-of-Custody',
      description: isTeen
        ? 'Never delete the messy original phone photo! Strata keeps your exact Before photo (even with the tilt and play icon) right next to the Restored Master and Flat Vector so anyone can verify you created it by hand.'
        : 'Preserves the unaltered source binary alongside the restored authentic master and separated vector plates to establish continuous authorial lineage for IP examiners and licensing counsel.',
      expandLabel: 'Real-world proof scenarios',
      useCases: [
        'Marketplace takedowns (Etsy/Amazon/Instagram): Showing the original phone capture + SHA-256 hash wins counterfeit reports fast.',
        'Gallery & publisher provenance: Buyers pay a premium for verified hand-drawn origin rather than generic stock graphics.',
      ],
      sequenceTip: 'Drag the Before/After divider to verify every hand-drawn figure remained faithful before exporting PDFs.',
      side: 'bottom',
      align: 'start',
    },
    {
      id: 'ip-seq-plates',
      element: '[data-tour="artwork-vector-plates"]',
      subTab: 'artwork',
      title: isTeen
        ? 'Step 2: Lock Separate Color Plates & Pantone Codes'
        : 'Step 2: Multi-Plate Spot Separation & Pantone PMS Schedule',
      description: isTeen
        ? 'Strata splits your marker colors into separate clickable layers and matches every color to official Pantone and CMYK printer codes so factories print your exact shades every time.'
        : 'Deterministic K-means Bezier separation creates toggleable color plates with CIE76 Pantone PMS Coated and FOGRA39 CMYK values—ready for screenprint, textile yardage, and wallpaper mills.',
      expandLabel: 'Commercial licensing utility',
      useCases: [
        'Licensing one drawing across 3 colorways (e.g. Pastel Nursery, Primary Playgroup, Monochrome Adult Loft) simply by recolouring plates.',
        'Preventing colour drift when printing matching wallpaper, cushions, and tote bags at different UK suppliers.',
      ],
      sequenceTip: 'Hover any color square to inspect exact CMYK percentages and Pantone PMS Coated matches.',
      side: 'top',
      align: 'start',
    },
    {
      id: 'ip-seq-df2a',
      element: '[data-tour="ip-card-df2a"]',
      subTab: 'ip-pdfs',
      title: isTeen
        ? 'Step 3: Download Your UKIPO DF2A & Copyright Proof PDF'
        : 'Step 3: UKIPO Form DF2A Registered Design & Copyright Dossier',
      description: isTeen
        ? 'Enter your name and artwork title above, then click Download DF2A & Audit PDF. It builds a 3-page legal pack with your Before/After photos, digital fingerprint (SHA-256), and exact UKIPO filing checklist.'
        : 'Compiles a 3-sheet A4 dossier containing cryptographic SHA-256 digests, iOS/EXIF acquisition forensics, Locarno Class 05-06 (Wallpapers) & 32-00 guidance, embedded visual proof plates, and 10-channel campaign specs.',
      expandLabel: 'How to use this PDF in practice',
      useCases: [
        'Upload the clean representation plates directly when submitting UKIPO Form DF2A (£50 online fee for 1 design, or £70 for up to 10 designs).',
        'Attach to NDA / licensing pitch emails sent to wallpaper brands, nurseries, or art agents so ownership is documented upfront.',
      ],
      sequenceTip: 'Store this PDF alongside your original Phone Photo in cloud backup immediately.',
      side: 'top',
      align: 'start',
    },
    {
      id: 'ip-seq-wallpaper-pdf',
      element: '[data-tour="ip-card-wallpaper-spec"]',
      subTab: 'ip-pdfs',
      title: isTeen
        ? 'Step 4: Send the Wallpaper Factory Tech Spec PDF'
        : 'Step 4: BS EN 15102 Mill & Nursery Technical Specification PDF',
      description: isTeen
        ? 'When a nursery school, restaurant, or print mill asks for technical specs, download this 2-page PDF—it lists repeat size, roll count, Pantone colors, and UK fire/washability safety rules.'
        : 'Exports a 2-sheet factory-ready production document with embedded 2×2 repeat tile proof, UK 53 cm roll math, Pantone/CMYK colorway chips, Euroclass B-s1,d0 fire classification, and VOC A+ ink requirements.',
      expandLabel: 'Why commercial buyers love this sheet',
      useCases: [
        'UK nurseries and kids cafés legally require Euroclass B-s1,d0 fire-rated, wipeable wallcoverings—showing you already know BS EN 15102 builds instant buyer trust.',
        'Eliminates costly back-and-forth emails with UK digital wallpaper printers.',
      ],
      sequenceTip: 'Pair this PDF with the Seamless Tile PNG and Layered SVG when requesting mill strike-off samples.',
      side: 'top',
      align: 'start',
    },
    {
      id: 'ip-seq-tm3',
      element: '[data-tour="ip-card-tm3"]',
      subTab: 'ip-pdfs',
      title: isTeen
        ? 'Step 5: Protect Your Studio Brand Name with UKIPO TM3'
        : 'Step 5: UKIPO TM3 Trademark 9-Sheet Pack Integration',
      description: isTeen
        ? 'DF2A protects the drawing & wallpaper look; TM3 protects your brand name and logo! Click here anytime to open Strata’s 9-sheet UKIPO TM3 Trademark Pack in Classes 27 (Wallpapers) and 16 (Art Prints).'
        : 'Completes the dual-layer IP moat: Registered Design (DF2A) protects surface aesthetics while Registered Trademark (TM3) protects brand identifiers across Nice Classes 16, 25, 27, 35, and 42.',
      expandLabel: 'Complete IP strategy summary',
      useCases: [
        'Building a sellable licensing brand (e.g., selling patterned wallpaper collections, framed prints, and kids apparel under one registered house mark).',
        'Unlocking Amazon Brand Registry and wholesale retail contracts that require proof of registered IP.',
      ],
      sequenceTip: 'You are ready! Download your PDFs or jump back to Interiors to stage more rooms.',
      side: 'top',
      align: 'start',
    },
  ];
}

/**
 * Shared Driver.js launcher that mounts an accessible expandable `<details>` use-case
 * drawer AND a Skip Tour button safely via DOM nodes inside `onPopoverRender`.
 */
function runExpandableDriverTour(
  stepSpecs: ExpandableTourStepSpec[],
  options: {
    doneBtnText: string;
    onSelectSubTab?: (tab: 'interiors' | 'artwork' | 'forensics' | 'ip-pdfs') => void;
  }
): void {
  let activeDriver: ReturnType<typeof driver> | null = null;

  const steps: DriveStep[] = stepSpecs.map((spec) => ({
    element: spec.element,
    popover: {
      title: spec.title,
      description: spec.description,
      side: spec.side ?? 'bottom',
      align: spec.align ?? 'start',
    },
  }));

  const navigateWithSubTab = async (targetIdx: number) => {
    if (!activeDriver) return;
    if (targetIdx < 0 || targetIdx >= stepSpecs.length) {
      activeDriver.destroy();
      return;
    }
    const targetSpec = stepSpecs[targetIdx];
    if (targetSpec.subTab && options.onSelectSubTab) {
      options.onSelectSubTab(targetSpec.subTab);
      if (targetSpec.element) {
        await waitForElement(targetSpec.element, 750);
      }
    }
    activeDriver.moveTo(targetIdx);
  };

  activeDriver = driver({
    showProgress: true,
    progressText: 'Step {{current}} of {{total}}',
    animate: true,
    allowClose: true,
    overlayOpacity: 0.48,
    stagePadding: 8,
    stageRadius: 8,
    nextBtnText: 'Next →',
    prevBtnText: '← Back',
    doneBtnText: options.doneBtnText,
    popoverClass: 'strata-driver-popover strata-driver-expandable',
    steps,
    onNextClick: (_el, _step, state) => {
      const idx = state.state.activeIndex ?? 0;
      if (idx >= stepSpecs.length - 1) {
        activeDriver?.destroy();
      } else {
        void navigateWithSubTab(idx + 1);
      }
    },
    onPrevClick: (_el, _step, state) => {
      const idx = state.state.activeIndex ?? 0;
      if (idx > 0) {
        void navigateWithSubTab(idx - 1);
      }
    },
    onPopoverRender: (popover, { state }) => {
      const idx = state.activeIndex ?? 0;
      const spec = stepSpecs[idx];
      if (!spec) return;

      // Remove any previously injected expandable box or skip button
      popover.wrapper
        .querySelectorAll('.strata-driver-details, .strata-driver-skip-btn')
        .forEach((node) => node.remove());

      // Safely build expandable <details> accordion with pure DOM APIs (zero innerHTML injection)
      const details = document.createElement('details');
      details.className = 'strata-driver-details';
      details.setAttribute('data-testid', `driver-expand-${spec.id}`);

      const summary = document.createElement('summary');
      summary.className = 'strata-driver-summary';
      summary.textContent = `▸ ${spec.expandLabel}`;
      details.addEventListener('toggle', () => {
        summary.textContent = `${details.open ? '▾' : '▸'} ${spec.expandLabel}`;
        activeDriver?.refresh();
      });
      details.appendChild(summary);

      const body = document.createElement('div');
      body.className = 'strata-driver-details-body';

      const list = document.createElement('ul');
      list.className = 'strata-driver-usecase-list';
      for (const uc of spec.useCases) {
        const li = document.createElement('li');
        li.textContent = uc;
        list.appendChild(li);
      }
      body.appendChild(list);

      const seq = document.createElement('div');
      seq.className = 'strata-driver-seq-tip';
      seq.textContent = spec.sequenceTip;
      body.appendChild(seq);

      details.appendChild(body);
      popover.description.insertAdjacentElement('afterend', details);

      // Add explicit "Skip Tour" button inside footer controls
      const skipBtn = document.createElement('button');
      skipBtn.type = 'button';
      skipBtn.className = 'strata-driver-skip-btn';
      skipBtn.setAttribute('data-testid', 'driver-skip-btn');
      skipBtn.textContent = 'Skip Tour';
      skipBtn.addEventListener('click', () => {
        activeDriver?.destroy();
      });
      popover.footerButtons.prepend(skipBtn);
    },
  });

  activeDriver.drive();
}

export async function startInteriorsWallpaperWizard(
  mode: 'teen' | 'pro',
  callbacks: { onSelectSubTab: (tab: 'interiors' | 'artwork' | 'forensics' | 'ip-pdfs') => void }
): Promise<void> {
  callbacks.onSelectSubTab('interiors');
  await waitForElement('[data-tour="interiors-room-picker"]', 700);
  const specs = buildInteriorsWizardSteps(mode);
  runExpandableDriverTour(specs, {
    doneBtnText: mode === 'teen' ? 'Start Creating!' : 'Finish Wizard',
    onSelectSubTab: callbacks.onSelectSubTab,
  });
}

export async function startIpProtectionSequenceTour(
  mode: 'teen' | 'pro',
  callbacks: { onSelectSubTab: (tab: 'interiors' | 'artwork' | 'forensics' | 'ip-pdfs') => void }
): Promise<void> {
  callbacks.onSelectSubTab('artwork');
  await waitForElement('[data-tour="artwork-mode-bar"]', 700);
  const specs = buildIpProtectionSequenceSteps(mode);
  runExpandableDriverTour(specs, {
    doneBtnText: mode === 'teen' ? 'Ready to Protect IP!' : 'Complete IP Sequence',
    onSelectSubTab: callbacks.onSelectSubTab,
  });
}

/**
 * Pure step builder for the 5-Step Lay-Person Vector Trace & Element Cleanup Driver.js Walkthrough.
 * Explains WHERE every control lives and WHY Resolution (1440px Ultra), Color-to-Alpha,
 * and Plate count (2–3) transform blurry AI images into editable Inkscape-grade vectors.
 */
export function buildVectorTraceCleanupSteps(
  hasLoadedImage = true
): ExpandableTourStepSpec[] {
  return [
    {
      id: 'trace-step-upload',
      element: '[data-tour="hub-upload-logo"]',
      title: '1. Go to Hub → Click "Upload ChatGPT / AI Logo"',
      description:
        'Start right here on the Hub tab (or click "+ Brand" inside Layers). Drop your original PNG or JPG file—Strata immediately converts tiny square pixels into smooth, zoom-proof vector shapes.',
      expandLabel: 'Why re-uploading your original photo makes it sharp',
      useCases: [
        'Regular images (PNG/JPG) are made of tiny coloured squares that look blocky when blown up onto hoodies or signs.',
        'Vector tracing redraws every letter and curve with math—just like Nostalgia D’Italia—so it prints cleanly at any size from a business card to a billboard.',
      ],
      sequenceTip:
        'Best order: Upload original image → Pick 1440px Ultra + Color-to-Alpha + 2–3 Plates → Clean & Edit Elements → Export PDF.',
      side: 'left',
      align: 'start',
    },
    {
      id: 'trace-step-res',
      element: hasLoadedImage ? '[data-tour="hub-res-group"]' : undefined,
      title: '2. Keep Resolution at "2048px TTF" (or "1440px Ultra")',
      description:
        'Right under your uploaded preview, the "Separation Quality" bar appears. Keep "2048px TTF" selected (or "1440px Ultra"). Think of this like putting a high-power magnifying glass over your image before tracing so thin letters like "IN WORLDS OF", "He Found", "THE", and "COLOUR" trace like sharp .ttf font outlines instead of jagged polygons.',
      expandLabel: 'Plain-English rationale: Why 2048px TTF makes letters look font-sharp',
      useCases: [
        'At low resolution, a thin letter stroke is narrower than 1 pixel—so the tracer leaves gaps or turns curved "O"s into flat polygons.',
        '2048px TTF supersamples your artwork first, detects crisp serif corners, keeps straight stems ruler-straight, and fits smooth curves around bowls like a true font.',
        'Only drop to 640px for big, chunky block icons when you want instant speed.',
      ],
      sequenceTip:
        'Rule of thumb: Small taglines or serif fonts = always keep 2048px TTF or 1440px Ultra.',
      side: 'top',
      align: 'start',
    },
    {
      id: 'trace-step-alpha',
      element: hasLoadedImage ? '[data-tour="hub-color-to-alpha"]' : undefined,
      title: '3. Keep "Color-to-Alpha matte" Checked ON',
      description:
        'Leave "Color-to-Alpha matte" ticked. Standard tracing sees the faded grey/pink pixels along the edges of black or red letters as a whole extra colour—creating messy grey borders. Color-to-Alpha peels the white paper out of soft edges (like Inkscape) so curves stay smooth and clean.',
      expandLabel: 'Why this prevents muddy grey halos & jagged edges',
      useCases: [
        'Stops anti-aliased letter borders from spawning fake "Warm Stone" or grey confetti plates on Sheet 7.',
        'Stops a single dark shadow or smudge in one corner from confusing the background detector.',
        'Keeps Sheet 8 Wireframe outlines smooth and single-line for cutting machines and foil stamps.',
      ],
      sequenceTip:
        'If light background haze still shows up, drag the "Paper strip" slider beside it slightly lower (around 220–236).',
      side: 'top',
      align: 'start',
    },
    {
      id: 'trace-step-plates',
      element: hasLoadedImage ? '[data-tour="hub-plates-group"]' : undefined,
      title: '4. Pick 2 or 3 Plates (Not More Than Your Real Colours)',
      description:
        'Count the real ink colours in your logo—for example Black + Deep Crimson = 2 Plates (or 3 if you have a gold/accent detail). Asking for too many plates forces the tracer to invent fake brownish-grey noise out of edge shadows. Keep "Smart Elements" selected too!',
      expandLabel: 'Why fewer plates + Smart Elements gives cleaner separation',
      useCases: [
        '2 Plates: Ideal for crisp 2-ink designs (e.g. Black typography + Red flourish).',
        '3 Plates: Ideal when your artwork also has a distinct third colour (forest green, gold, or blue).',
        'Smart Elements keeps separate words, icons, and corner marks in their own individual layers instead of gluing everything into one locked sheet.',
      ],
      sequenceTip:
        'Never pick 4+ plates for a 2-colour logo—extra slots only capture compression dust.',
      side: 'top',
      align: 'start',
    },
    {
      id: 'trace-step-cleanup',
      element: hasLoadedImage ? '[data-tour="hub-edit-elements"]' : undefined,
      title: '5. Clean Stray Marks & Export Your 9-Sheet UKIPO PDF',
      description:
        'Click "Clean & Edit Elements" to open the Layers editor. If any unwanted blob or corner smudge traced, click it and press "Remove" (or "Break Apart" to split shapes even further—Ctrl+Z undoes anything). Then click "Download 9-Sheet PDF" or "Generate Live UKIPO PDF".',
      expandLabel: 'How element removal gives you Inkscape-style control',
      useCases: [
        'Remove a stray background smudge or unwanted watermark fragment in one click without re-uploading.',
        'Hide or recolour individual parts (e.g. turn a red swoosh gold) while Sheet 7 still groups your real spot-colour films automatically.',
        'Export a pure-vector 9-sheet PDF with zero blurry embedded images.',
      ],
      sequenceTip:
        'Upload → 1440px Ultra → Color-to-Alpha ON → 2–3 Plates → Clean & Edit Elements → 9-Sheet PDF.',
      side: 'bottom',
      align: 'center',
    },
  ];
}

/**
 * Launches the 5-step Driver.js walkthrough showing where to upload, calibrate
 * (1440px Ultra, Color-to-Alpha, 2–3 Plates), clean elements, and export PDF.
 */
export async function startVectorTraceCleanupTour(callbacks: {
  onSelectTab: (tab: WorkspaceTab) => void;
  onCompleteMilestone?: (id: string) => void;
}): Promise<void> {
  callbacks.onSelectTab('hub');
  await waitForElement('[data-tour="hub-upload-logo"]', 800);
  const hasLoadedImage = Boolean(document.querySelector('[data-tour="hub-res-group"]'));
  const specs = buildVectorTraceCleanupSteps(hasLoadedImage);
  runExpandableDriverTour(specs, {
    doneBtnText: 'Got It!',
  });
  callbacks.onCompleteMilestone?.('switch-brand');
}

/**
 * Pure step builder for the complete 6-Step Welcome Sign High-Res & Print Ordering SOP.
 * Covers upload, 9-pass proof PDF, Trace Lab (Hybrid 3x vs Inkscape alpha/beta vs VTracer),
 * Finish Calibration (UV Gloss S-Curve White-Backed Acrylic vs Cotton Canvas vs Foamex),
 * Safe A1 25mm margin check, and exact UK online print-preview ordering rules.
 */
export function buildWelcomeSignPrintSopSteps(): ExpandableTourStepSpec[] {
  return [
    {
      id: 'sign-sop-upload',
      element: '[data-testid="upload-event-sign-btn"]',
      title: '1. Upload Sign Artwork (or Pick Preloaded Case Study)',
      description:
        'Start on Mockups → Welcome Easel. Upload any JPG/PNG sign or choose one of the loaded presets below. Never send a small ~1005 px WhatsApp/ChatGPT photo straight to an A1 board (~43 DPI looks soft)—Strata prepares 3× lossless and vector masters automatically.',
      expandLabel: 'Why raw WhatsApp/ChatGPT photos fail A1 checks',
      useCases: [
        'WhatsApp compresses images and strips EXIF/C2PA tags; enlarging 1005 px to A1 (594×841 mm) stretches each pixel over half a millimetre.',
        'Use Upload Sign PNG/JPG for any custom sign—every Trace Lab and PDF tool below automatically adapts to your upload.',
      ],
      sequenceTip:
        'SOP Step 1: Load sign → Step 2: Generate 9-Pass Proof PDF → Step 3–4: Calibrate & Export → Step 5–6: Safe A1 & Order Online.',
      side: 'right',
      align: 'start',
    },
    {
      id: 'sign-sop-pdf',
      element: '[data-testid="welcome-export-all-variants-pdf-btn"]',
      title: '2. Generate All-Variants Print & Mobile Proof PDF (9 Passes)',
      description:
        'Click here once to auto-render all 9 useful variations—Hybrid 3× Master, three Inkscape α/β Potrace passes (26, 34, 18 colors), two VTracer Spline passes (32, 24 colors), Walnut Easel, Acrylic UV Gloss, and Cotton Canvas—into one ~8.4 MB mobile & print comparison PDF.',
      expandLabel: 'What this SOP automatically skips & includes',
      useCases: [
        'Automatically omits monochrome stamps, low-detail 12-color flat cutouts, and IG reference clutter.',
        'Includes 3× macro face, Akwaaba calligraphy, and knot zoom strips per page so you can compare on WhatsApp or desktop without clicking presets one by one.',
      ],
      sequenceTip:
        'Review the 10-page PDF on desktop or phone first to pick your favourite finish before exporting the full 3015×4695 press master.',
      side: 'right',
      align: 'start',
    },
    {
      id: 'sign-sop-tracelab',
      element: '[data-testid="open-trace-lab-btn"]',
      title: '3. Choose Engine in Before/After Trace Lab (Hybrid vs Vector)',
      description:
        'Open Before / After Trace Lab to inspect split-screen 3× zoom comparisons. Pick Hybrid A1 (3× Lossless 3015×4695 PNG + 63 Vector Paths) to preserve natural photographic skin & kente threads, or Inkscape α/β / VTracer Ultra for pure scalable Bezier paths.',
      expandLabel: 'Decision rule: Hybrid 3× vs Inkscape α/β vs VTracer',
      useCases: [
        'Couples portraits & skin texture: Choose Hybrid A1 (14.16 MP · 129 DPI @ A1 / 182 DPI @ A2) for authentic faces + razor-sharp oval lettering.',
        'Pure vector vinyl cutters or >2 m banners: Choose Inkscape α/β Smooth (zero white seams, tunable Alpha/Beta curves) or VTracer Ultra.',
      ],
      sequenceTip:
        'Always zoom to Faces 3× and Akwaaba 3× on the split stage before committing to a press export.',
      side: 'right',
      align: 'start',
    },
    {
      id: 'sign-sop-finish',
      element: '[data-testid="preset-sign-hybrid"]',
      title: '4. Apply Substrate Calibration & Export 3015×4695 Master',
      description:
        'Inside Trace Lab’s Finish Calibration bar, pick UV Gloss S-Curve (Acrylic) for 3–5 mm Clear/White-Backed Perspex or Gloss UV Foamex (+6% depth & crisp white backing), Cotton Canvas & Mobile for uncoated matte ink lift, or Standard Master for Matte Ivory Foamex—then click PNG (UV Gloss S-Curve).',
      expandLabel: 'Why substrate calibration prevents washed-out prints',
      useCases: [
        'Clear Acrylic + White Ink / Gloss UV reflects room light and flattens midtones unless compensated with an S-curve contrast punch.',
        'Uncoated Cotton Canvas absorbs dark black ink—Cotton Canvas Lift raises deep shadows (+9 lift) so hair and black attire never crush.',
      ],
      sequenceTip:
        'Export the calibrated 3015×4695 PNG (12 MB) or Hybrid SVG directly from Trace Lab for your print upload.',
      side: 'right',
      align: 'start',
    },
    {
      id: 'sign-sop-safezone',
      element: '[data-testid="toggle-sign-safe-zones-btn"]',
      title: '5. Verify Safe A1 (25 mm) Margin & Easel Clearance',
      description:
        'Apply the artwork with Safe A1 and switch on Show Trim & Safe Margin Box. Ensure the gold oval, "Akwaaba" flourishes, and "Samuel & Joanita" sit cleanly inside the green dashed box (~25 mm inside the red A1 cut line).',
      expandLabel: 'Pre-press margin & clamping tolerances',
      useCases: [
        'Physical guillotines drift ±2–3 mm and wooden easel ledges or brass stand-off bolts cover ~15–25 mm along the top/bottom edges.',
        'Exporting with Fit / No-Crop preserves this exact 25 mm cushion at A1 (594×841 mm) and A2 (420×594 mm).',
      ],
      sequenceTip:
        'If outer swirls touch the green dashed box, switch sign placement to "Safe A1" before exporting.',
      side: 'right',
      align: 'start',
    },
    {
      id: 'sign-sop-order',
      title: '6. Online Print Preview & Mandatory Ordering Checklist',
      description:
        'Upload your 3015×4695 calibrated PNG to a UK printer with live preview: WhiteWall (95% — best interactive preview + Acrylic Glass w/ solid backing), Printed.com (90% — exact 5 mm Clear Perspex + White Ink backing), or Vistaprint / Solopress / Instantprint (93–96% — instant Foamex board proofing).',
      expandLabel: 'Mandatory pre-checkout checklist (Never skip)',
      useCases: [
        'NEVER select unbacked clear acrylic when your design has a solid ivory backdrop—always specify Full White Ink Backing or Gallery Backing.',
        'Select exact A1 (594×841 mm) or A2 (420×594 mm) with Fit / No-Crop enabled so printer auto-crop does not shave the Akwaaba oval.',
        'If hanging with brass stand-offs instead of an easel, inspect drill-hole previews so corner bolts sit outside the border.',
      ],
      sequenceTip:
        'Full SOP: Upload → All-Variants PDF → Trace Lab (Hybrid + UV Gloss S-Curve) → Safe A1 Box → Export PNG → Order White-Backed Acrylic / Foamex.',
      align: 'center',
    },
  ];
}

export async function startWelcomeSignPrintSopTour(callbacks: {
  onOpenWelcomeEasel: () => void;
  onCompleteMilestone?: (id: string) => void;
}): Promise<void> {
  callbacks.onOpenWelcomeEasel();
  await waitForElement('[data-testid="upload-event-sign-btn"]', 900);
  const specs = buildWelcomeSignPrintSopSteps();
  runExpandableDriverTour(specs, {
    doneBtnText: 'Finish Print SOP',
  });
  callbacks.onCompleteMilestone?.('export-mockup');
}

export interface SocietalTourStepSpec extends ExpandableTourStepSpec {
  tab: WorkspaceTab;
}

/**
 * Pure step builder for the Universal 3-Level Societal Studio Tour.
 * Adapts every step across Everyday/Starter, Brand Builder/Business, and Pro Specialist
 * while walking across Hub, Interiors/Wallpaper/EXIF/IP, Layers, Mockups/UK OOH, Brand Kit & PDFs.
 */
export function buildSocietalStudioTourSteps(
  level: SocietalUserLevel
): SocietalTourStepSpec[] {
  const levelMeta =
    SOCIETAL_USER_LEVELS.find((l) => l.id === level) ?? SOCIETAL_USER_LEVELS[0];

  const welcomeByLevel: Record<SocietalUserLevel, { title: string; description: string }> = {
    everyday: {
      title: `Welcome to Strata Studio (${levelMeta.label})`,
      description:
        'Everything here is explained in friendly plain English! In 7 quick steps you will see how to turn drawings or logos into bedroom wallpaper, London Tube posters, gallery paintings, and legal proof PDFs—with Skip available anytime.',
    },
    builder: {
      title: `Strata Studio Guided Tour (${levelMeta.label})`,
      description:
        'Walk through the full commercial workflow: AI/hand-drawing vectorization, 5 UK interior room scenes + roll math, 20 HD apparel & billboard mockups, Pantone/CMYK Brand Kits, and UKIPO DF2A/TM3 PDFs.',
    },
    specialist: {
      title: `Strata Studio Technical Architecture Tour (${levelMeta.label})`,
      description:
        'Inspect end-to-end production pipelines: cubic Bezier plate separation, binary EXIF/PDF forensics + SHA-256 provenance, BS EN 15102 repeat staging, ISO Coated v2 Pantone/CMYK preflight, and open `.strata` containers.',
    },
  };

  const featuredIds = [
    'hub-marketplace',
    'interiors-5-rooms-wallpaper',
    'forensic-exif-campaign',
    'vector-layers-stack',
    'uk-ooh-billboards',
    'pantone-cmyk-brandkit',
    'strata-restore-points-pwa',
  ];

  const mappedSteps: SocietalTourStepSpec[] = featuredIds
    .map((id) => PERSONAL_TOOLTIP_LIBRARY.find((entry) => entry.id === id))
    .filter((entry): entry is PersonalTooltipEntry => Boolean(entry))
    .map((entry, idx) => {
      const copy = entry.byLevel[level];
      return {
        id: `soc-${entry.id}`,
        tab: entry.tab,
        element: entry.targetSelector,
        title: `${idx + 1}. ${entry.title}`,
        description: `${copy.headline}. ${copy.explanation} Tip: ${copy.realWorldTip}`,
        expandLabel: entry.expandLabel,
        useCases: entry.useCases,
        sequenceTip: entry.sequenceTip,
        side: entry.tab === 'interiors' ? 'bottom' : 'bottom',
        align: 'start',
      };
    });

  return [
    {
      id: 'soc-welcome',
      tab: 'hub',
      title: welcomeByLevel[level].title,
      description: welcomeByLevel[level].description,
      expandLabel: 'Who this depth level is designed for',
      useCases: [
        `Audience profile: ${levelMeta.audienceTag}.`,
        'You can switch between Everyday, Brand Builder, and Pro Specialist at any time inside the Guide Library.',
        'Every step includes an expandable real-world guide and an explicit Skip Tour button.',
      ],
      sequenceTip:
        'Recommended journey: Hub -> Interiors & Wallpaper -> EXIF & IP PDFs -> Layers -> UK Billboards -> Brand Kit.',
      align: 'center',
    },
    ...mappedSteps,
  ];
}

/**
 * Launches the Universal 3-Level Societal Studio Tour across top-level tabs with
 * safe DOM-built expandable `<details>` accordions and Skip Tour control.
 */
export async function startSocietalStudioTour(
  level: SocietalUserLevel,
  callbacks: TourCallbacks
): Promise<void> {
  const stepSpecs = buildSocietalStudioTourSteps(level);
  let activeDriver: ReturnType<typeof driver> | null = null;

  const navigateWithTab = async (targetIdx: number) => {
    if (!activeDriver) return;
    if (targetIdx < 0 || targetIdx >= stepSpecs.length) {
      activeDriver.destroy();
      return;
    }
    const targetSpec = stepSpecs[targetIdx];
    callbacks.onSelectTab(targetSpec.tab);
    if (targetSpec.element) {
      await waitForElement(targetSpec.element, 800);
    }
    activeDriver.moveTo(targetIdx);
  };

  const steps: DriveStep[] = stepSpecs.map((spec) => ({
    element: spec.element,
    popover: {
      title: spec.title,
      description: spec.description,
      side: spec.side ?? 'bottom',
      align: spec.align ?? 'start',
    },
  }));

  activeDriver = driver({
    showProgress: true,
    progressText: 'Step {{current}} of {{total}}',
    animate: true,
    allowClose: true,
    overlayOpacity: 0.48,
    stagePadding: 8,
    stageRadius: 8,
    nextBtnText: 'Next →',
    prevBtnText: '← Back',
    doneBtnText:
      level === 'everyday'
        ? 'Start Creating!'
        : level === 'builder'
          ? 'Finish Brand Tour'
          : 'Complete Technical Tour',
    popoverClass: 'strata-driver-popover strata-driver-expandable',
    steps,
    onNextClick: (_el, _step, state) => {
      const idx = state.state.activeIndex ?? 0;
      if (idx >= stepSpecs.length - 1) {
        activeDriver?.destroy();
      } else {
        void navigateWithTab(idx + 1);
      }
    },
    onPrevClick: (_el, _step, state) => {
      const idx = state.state.activeIndex ?? 0;
      if (idx > 0) {
        void navigateWithTab(idx - 1);
      }
    },
    onPopoverRender: (popover, { state }) => {
      const idx = state.activeIndex ?? 0;
      const spec = stepSpecs[idx];
      if (!spec) return;

      popover.wrapper
        .querySelectorAll('.strata-driver-details, .strata-driver-skip-btn')
        .forEach((node) => node.remove());

      const details = document.createElement('details');
      details.className = 'strata-driver-details';
      details.setAttribute('data-testid', `driver-expand-${spec.id}`);

      const summary = document.createElement('summary');
      summary.className = 'strata-driver-summary';
      summary.textContent = `▸ ${spec.expandLabel}`;
      details.addEventListener('toggle', () => {
        summary.textContent = `${details.open ? '▾' : '▸'} ${spec.expandLabel}`;
        activeDriver?.refresh();
      });
      details.appendChild(summary);

      const body = document.createElement('div');
      body.className = 'strata-driver-details-body';

      const list = document.createElement('ul');
      list.className = 'strata-driver-usecase-list';
      for (const uc of spec.useCases) {
        const li = document.createElement('li');
        li.textContent = uc;
        list.appendChild(li);
      }
      body.appendChild(list);

      const seq = document.createElement('div');
      seq.className = 'strata-driver-seq-tip';
      seq.textContent = spec.sequenceTip;
      body.appendChild(seq);

      details.appendChild(body);
      popover.description.insertAdjacentElement('afterend', details);

      const skipBtn = document.createElement('button');
      skipBtn.type = 'button';
      skipBtn.className = 'strata-driver-skip-btn';
      skipBtn.setAttribute('data-testid', 'driver-skip-btn');
      skipBtn.textContent = 'Skip Tour';
      skipBtn.addEventListener('click', () => {
        activeDriver?.destroy();
      });
      popover.footerButtons.prepend(skipBtn);
    },
    onDestroyed: () => {
      callbacks.onCompleteMilestone?.('switch-brand');
    },
  });

  activeDriver.drive();
}

/**
 * Spotlights any single entry from the Personal Tooltip Library with its active
 * societal-level copy and an expandable `<details>` use-case drawer.
 */
export async function runExpandableSpotlight(
  entry: PersonalTooltipEntry,
  level: SocietalUserLevel,
  callbacks: TourCallbacks
): Promise<void> {
  callbacks.onSelectTab(entry.tab);
  const el = await waitForElement(entry.targetSelector, 800);
  const copy = entry.byLevel[level];

  const spotlightDriver = driver({
    animate: true,
    allowClose: true,
    overlayOpacity: 0.48,
    stagePadding: 8,
    stageRadius: 8,
    popoverClass: 'strata-driver-popover strata-driver-expandable',
    onPopoverRender: (popover) => {
      popover.wrapper
        .querySelectorAll('.strata-driver-details')
        .forEach((node) => node.remove());

      const details = document.createElement('details');
      details.className = 'strata-driver-details';
      details.setAttribute('data-testid', `driver-expand-spotlight-${entry.id}`);

      const summary = document.createElement('summary');
      summary.className = 'strata-driver-summary';
      summary.textContent = `▸ ${entry.expandLabel}`;
      details.addEventListener('toggle', () => {
        summary.textContent = `${details.open ? '▾' : '▸'} ${entry.expandLabel}`;
        spotlightDriver.refresh();
      });
      details.appendChild(summary);

      const body = document.createElement('div');
      body.className = 'strata-driver-details-body';

      const list = document.createElement('ul');
      list.className = 'strata-driver-usecase-list';
      for (const uc of entry.useCases) {
        const li = document.createElement('li');
        li.textContent = uc;
        list.appendChild(li);
      }
      body.appendChild(list);

      const seq = document.createElement('div');
      seq.className = 'strata-driver-seq-tip';
      seq.textContent = entry.sequenceTip;
      body.appendChild(seq);

      details.appendChild(body);
      popover.description.insertAdjacentElement('afterend', details);
    },
  });

  spotlightDriver.highlight({
    element: el ?? undefined,
    popover: {
      title: entry.title,
      description: `${copy.headline}. ${copy.explanation} Tip: ${copy.realWorldTip}`,
      side: 'bottom',
      align: 'start',
    },
  });
}


