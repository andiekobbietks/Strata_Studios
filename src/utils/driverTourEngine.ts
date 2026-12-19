/**
 * Complete Driver.js Walkthrough, Feature Hints, Simple Highlight,
 * and Interactive Onboarding Checklist engine for Strata Studio.
 */

import { driver, type DriveStep } from 'driver.js';
import type { WorkspaceTab } from '../components/StudioHeader';
import type { UkOohAudienceMode } from '../data/ukOohGuide';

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
    title: 'Explore Exemplars (AKTOps, Nostalgia, Sharon) or Hub',
    description: 'Switch between ANDIEKOBBIETECH (Male & Female techwear), Nostalgia D’Italia, Sharon Kostini, or open the Canva-style Hub.',
    targetSelector: '[data-tour="brand-switcher"]',
    tab: 'layers',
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
    title: 'Drag & Zoom Artwork Directly on Mockups',
    description: 'Position logos live on garments, totes, signage, or test Sharon’s interactive Creative Plug replica.',
    targetSelector: '[data-tour="mockup-nav"]',
    tab: 'mockups',
  },
  {
    id: 'ukipo-preflight',
    title: 'Configure UKIPO TM3 Filing, Preflight & Footnotes',
    description: 'Set Nice Classes, inspect WCAG/CMYK preflight checks, and read cited UKIPO rules with superscripts.',
    targetSelector: '[data-tour="brandkit-nav"]',
    tab: 'brandkit',
  },
  {
    id: 'live-ukipo-pdf',
    title: 'Generate a Live 9-Sheet UKIPO Vector PDF',
    description: 'Compile your live edits and TM3 metadata into a zero-raster 9-sheet A4 filing PDF.',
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
