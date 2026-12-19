# Strata Studio

**Editable Vector Layer, Hand-Drawing Restoration, Interiors & Wallpaper Staging, Forensic EXIF Auditing, and UKIPO Intellectual Property Production Workbench.**

Strata Studio is a mobile-first Progressive Web App (PWA) and desktop creative production suite built with React 19, TypeScript, Vite, Tailwind CSS, Express, Three.js, `pdfjs-dist`, `driver.js`, and `@radix-ui/react-tooltip`. It turns raw phone photos of hand-drawn artwork, ChatGPT/AI logos, and multi-sheet vector PDFs into editable cubic Bezier layers, calibrated UK interior wallpaper & framed fine-art mockups, London transit & UK billboard proofs, forensic camera/campaign audits, and filing-ready UKIPO IP PDF dossiers—entirely client-side and offline-first, with optional server-side AI cleanup.


**Project status:** Pre-alpha, pre-release software. Strata Studio is under active development; core UKIPO compliance workflows and their source data are not yet fully implemented and verified. Capabilities, validation coverage and release readiness may change. Check the implementation status, automated tests and current CI results before relying on any compliance-related output.

> **Pre-alpha notice:** This is not production-ready and is not a UKIPO filing service or a substitute for professional legal advice. The current build must not be treated as confirming registrability, legal ownership, filing eligibility or successful submission. TM3 and DF2A outputs are preparation aids only. Do not rely on them for a filing until the relevant workflow, source data, validation rules and exported documents have been independently checked.

### Project maturity and release gates

Strata Studio is currently classified as **Pre-alpha**. The application has substantial creative-production functionality and an emerging UKIPO compliance workbench, but the compliance upgrade has not yet met the evidence required for an Alpha milestone.

| Stage | Exit evidence | Current position |
| :--- | :--- | :--- |
| **Pre-alpha** | Core architecture and major features are being built; important integrations, data and validation remain incomplete. | **Current stage.** |
| **Alpha** | Essential workflows are implemented end-to-end; source datasets are populated and reconciled; repeatable internal tests pass; critical CI checks are green; known limitations are documented. | Not yet achieved. |
| **Beta** | Feature scope is substantially complete; broader user testing has exercised realistic workflows; high-priority defects and usability issues are addressed. | Not yet achieved. |
| **Release candidate** | Release-specific verification, security review, documentation and release gates pass with no unresolved release-blocking defects. | Not yet achieved. |
| **Stable 1.0** | A supported, versioned release is approved and its compatibility, limitations and maintenance commitments are documented. | Not yet achieved. |

**Alpha is the next maturity milestone, not a calendar-date promise.** It should be declared only after the essential TM3 and DF2A preparation journeys work end-to-end, the WIPO Nice Classification data is genuinely imported and reconciled with its provenance and licensing recorded, UKIPO-specific terms and guidance remain distinct, PDF viewing/export and tutorial journeys are tested, and the relevant automated tests and CI workflows pass. Beta requires feature-complete scope and meaningful external testing after Alpha.

The maturity label is separate from the package version. A placeholder such as `0.0.0` is not itself a maturity assessment or a release. No release or version tag should be treated as approved until the release checks pass.

**Current evidence and limitations:** [UKIPO compliance implementation status](docs/ukipo/COMPLIANCE_IMPLEMENTATION_STATUS.md), [compliance upgrade specification](docs/ukipo/UKIPO_COMPLIANCE_UPGRADE_SPEC.md), and the repository's current test and CI results. A mergeable pull request or a committed versioning policy does not, by itself, satisfy these maturity gates.

---

## Table of Contents

1. [Quick Start](#1-quick-start)
2. [Environment Variables & Offline-First Architecture](#2-environment-variables--offline-first-architecture)
3. [Design Constitution & Cognitive-Science UX Principles](#3-design-constitution--cognitive-science-ux-principles)
4. [Core Studio Modalities](#4-core-studio-modalities)
5. [Universal 3-Level Societal Tooltip & Personal Guide Library](#5-universal-3-level-societal-tooltip--personal-guide-library)
6. [Complete Artifacts & Personal Library Inventory](#6-complete-artifacts--personal-library-inventory)
   - [6.1 UKIPO & Design Rights PDF Dossiers](#61-ukipo--design-rights-pdf-dossiers)
   - [6.2 Preloaded Hand-Drawing & Source Attachments](#62-preloaded-hand-drawing--source-attachments)
   - [6.3 Calibrated UK Interior & Wallpaper Room Scenes](#63-calibrated-uk-interior--wallpaper-room-scenes)
   - [6.4 UK Out-of-Home (OOH) & London Transit Scenes](#64-uk-out-of-home-ooh--london-transit-scenes)
   - [6.5 HD Studio Apparel, Retail & Editorial Mockup Assets](#65-hd-studio-apparel-retail--editorial-mockup-assets)
   - [6.6 Personal Brand Library Packs](#66-personal-brand-library-packs)
   - [6.7 Pure Domain Engines & Client-Side Generators](#67-pure-domain-engines--client-side-generators)
   - [6.8 Automated Unit & BDD Test Suites](#68-automated-unit--bdd-test-suites)
7. [Backend API Reference](#7-backend-api-reference)
8. [Repository Structure](#8-repository-structure)
9. [Image Provenance Audit, ClickOps & Command-Line Runbooks](#9-image-provenance-audit-clickops--command-line-runbooks)
10. [Testing, Portability & Security](#10-testing-portability--security)

---

## 1. Quick Start

### Prerequisites

- **Node.js** `>= 20.x`
- **npm** (or **bun**)

### Install Dependencies

```bash
npm install
```

### Run Development Server (Port 3000)

```bash
npm run dev
```

Express starts on `http://localhost:3000` with Vite mounted as middleware in development (`tsx server.ts`).

### Production Build & Start

```bash
npm run build
NODE_ENV=production npm start
```

### Typecheck & Unit/BDD Test Suite

```bash
# Strict TypeScript check
npm run lint

# Run all 11 pure-logic unit & BDD test suites
npx --yes tsx --test src/utils/*.test.ts
```

---

## 2. Environment Variables & Offline-First Architecture

Copy `.env.example` to `.env` if running locally outside AI Studio:

| Variable | Required? | Purpose |
| :--- | :---: | :--- |
| `GEMINI_API_KEY` | Optional | Enables optional server-side Gemini Nano Banana 3 endpoints (`/api/artwork/restore`, `/api/layers/svg`, `/api/layers/raster`, `/api/layers/cutout`). Kept strictly server-side in `process.env`. |
| `APP_URL` | Optional | Public URL of the deployed application instance. |
| `PORT` | Optional | HTTP server port (defaults to `3000`). |

**Offline-First Guarantee:** Local multi-plate Bezier vectorization, Before/After comparison, all 5 UK interior room wallpaper & framed painting tools, binary EXIF/PDF forensics, SHA-256 provenance hashing, 10-channel commercial campaign auditing, Pantone/CMYK matching, UKIPO DF2A / Wallpaper BS EN 15102 / TM3 PDF generation, UK OOH mockups, and `.strata` restore points run **100% client-side with zero API key or network dependency**.

---

## 3. Design Constitution & Cognitive-Science UX Principles

Strata Studio is engineered around established HCI, cognitive psychology, and editorial craft literature:

- **Strict Zero-Gradient Surface Discipline:** Pure flat architectural surfaces, sharp `1px` structural hairlines, and high-contrast typography—never decorative CSS gradients or neon glow clutter.
- **Cognitive Load Theory (Sweller) & Hick's Law:** Navigation is bounded to 6 top-level workspace tabs and `<= 4` sub-tabs per modality, minimizing extraneous choice paralysis.
- **Progressive Disclosure (Nielsen):** Complex print, legal, and forensic controls stay cleanly tucked behind expandable accordions, pinned tooltips, and a **3-Level Societal Audience Switcher** (`Everyday & Starter` · `Brand Builder & Business` · `Pro Agency, Legal & Print`).
- **Dual Coding (Paivio):** Every technical metric (repeat dimensions, safe-zone frames, Pantone swatches, Before/After fidelity, UK OOH viewing distances) pairs visual proof directly with plain-language or specialist copy.
- **Fitts's Law & Mobile-First PWA Ergonomics:** Primary touch targets enforce `>= 40–44px` height, mobile navigation sits in the thumb-zone bottom bar (`60px`), and `vite-plugin-pwa` caches studio assets for offline use.
- **Peak-End Rule (Kahneman):** Export workflows culminate in crisp confirmation states, downloadable archival PDFs, and portable `.strata` checkpoints.

---

## UI System & Component Catalogue

Strata's reusable interface foundations live in `src/data/designTokens.ts` and `src/components/ui/StrataPrimitives.tsx`. The Contribution workspace includes an in-app **Component catalogue** (a lightweight Storybook-style reference) showing semantic status states, progress indicators, surface primitives and the identity palette.

The catalogue and usage contract are documented in [docs/design-system/README.md](docs/design-system/README.md). It deliberately reuses Strata's self-dogfooded identity system: Forest Green `#1C381D`, Ink `#11181C`, Warm Cream `#FAF6EE`, Burgundy `#7D1416`, flat white surfaces and structural hairlines.

The Human Contribution Map is a workflow evidence register, not an automated legal authorship or ownership assessment. Its statuses mean:
- **Green / Verified:** every listed item is checked and marked reviewed by the creator.
- **Amber / Unverified:** some evidence or an existing project artefact is present, but the checklist is incomplete or unreviewed.
- **Red / Missing:** no evidence has been recorded for that area.
- **Grey / Disputed:** the creator has flagged a conflict for human review.

Project notes and checklist states are saved in browser local storage on the current device. This initial implementation does not upload evidence files or sync records across devices.

---

## UKIPO Source Library & Compliance Version Control

The Contribution workspace includes an official-source library for UKIPO forms and guidance, WIPO classification references, relevant legislation and government policy reports.

- Original official PDF files are preserved byte-for-byte and identified by SHA-256.
- HTML-only source pages are preserved as retrieved HTML snapshots. Strata also creates a separate, checksum-addressed PDF rendering for convenient reading; it is explicitly labelled as a derived copy, never an official PDF.
- Each source version records its canonical URL, retrieval time, redirect destination, HTTP metadata, checksum and review state.
- PDF documents are rendered in-app with PDFium compiled to WebAssembly in a dedicated Web Worker.
- Changed sources create candidate versions for human review. They do not silently update compliance rules or historical application reports.

Run `bun run ukipo:sources:validate` to validate the manifest. To populate the archive locally, install Playwright Chromium with `bunx playwright install chromium`, then run `bun run ukipo:sources:sync`.

See [the compliance upgrade specification](docs/ukipo/UKIPO_COMPLIANCE_UPGRADE_SPEC.md), [source library policy](docs/ukipo/SOURCE_LIBRARY_POLICY.md) and [source manifest](docs/ukipo/source-manifest.json).

**Scope note:** this source library is the foundation for compliance version control. It does not by itself complete the trade mark/design validation engine or submit applications to UKIPO.

---

## 4. Core Studio Modalities

| Tab | Workspace | Key Capabilities |
| :--- | :--- | :--- |
| **Hub** | `TemplateMarketplaceHub.tsx` | Guest-mode launchpad, PNG/AI logo uploader & auto-decomposer, visual semantics recommender, 20-scene HD mockup marketplace, and 1-click showcase launchers. |
| **Interiors** | `InteriorsWallpaperStudio.tsx` | Preloaded hand-drawing showcase, **3-Mode Before/After & Layered Vector Comparator**, **5 calibrated UK interior rooms**, **Seamless Wallpaper Repeat Builder** (Full-Drop, Half-Drop, Half-Brick, Mirror + UK 53 cm × 10.05 m roll calculator), **Framed Fine-Art Painting Studio** (4 frames × 4 sizes), **Adobe-Style Forensic EXIF & 10-Channel Campaign Auditor**, and **UKIPO DF2A + BS EN 15102 PDF Exporters**. |
| **Layers** | `ArtboardCanvas.tsx`, `LayerStackPanel.tsx`, `LayerInspectorPanel.tsx` | Drag-and-drop SVG layer stack, spot-colour plate isolation, drop-shadow stripping, live `<text>` editing, undo/redo history (`Ctrl+Z`), 3×3 9-Edition Gallery compare view, Client Pitch sign-off, `#review=` read-only share links, and `.strata` restore points. |
| **Mockups** | `MockupViewport.tsx`, `UkOohGuideMenu.tsx`, `Mockup3DViewport.tsx` | Interactive drag/zoom compositing across 20 HD scenes (Men's/Women's Techwear, Bags, Hardware, Heritage Retail, Editorial, Creative Plug Web Replica, and **6 authentic UK Billboards & London Transit formats**) plus Three.js 3D preview and Route UK safe-zone overlays. |
| **Brand Kit** | `BrandKitViewport.tsx`, `PaletteSwatchTooltip.tsx`, `UkipoPreflightHubView.tsx` | Interactive **Pantone PMS Coated + CMYK** swatch tooltips (hover + click-to-pin), WCAG AA/AAA & FOGRA39 TAC preflight checks, 4 black spot-separation films, editable UKIPO TM3 Nice Classes with superscript footnotes (`¹–⁶`), Brand Guidelines PDF, and bulk ZIP export. |
| **PDF Sheets** | `PdfSheetsPanel.tsx` | Live 9-sheet PDF renderer, server-side cubic Bezier PDF path extraction (`1,186` exact paths on Nostalgia D'Italia), and optional Nano Banana 3 layered SVG/RGBA/cutout tools. |

---

## 5. Universal 3-Level Societal Tooltip & Personal Guide Library

Click **Guide** in the top header bar from any screen to open `StudioGuideModal.tsx`, powered by `src/data/societalTooltipLibrary.ts`, `driver.js`, and `@radix-ui/react-tooltip`:

1. **Three Universal Audience Tiers** (persisted to `localStorage`):
   - **Everyday & Starter** — Teens, students, parents, first-time artists, and curious visitors (friendly analogies, zero jargon).
   - **Brand Builder & Business** — Founders, nursery/café owners, independent illustrators, and e-commerce sellers (practical roll math, print margins, commercial licensing, UKIPO basics).
   - **Pro Agency, Legal & Print** — Creative directors, master printers, IP attorneys, and global campaign buyers (FOGRA39 CMYK TAC, BS EN 15102 Euroclass B-s1,d0, Locarno 05-06, UKIPO TM3, CIE76 Pantone Lab matching, SHA-256 chain-of-custody, Route UK viewing physics).
2. **Four Interactive Driver.js Walkthrough Wizards** (each featuring safe DOM-constructed expandable `<details>` real-world use-case drawers and an explicit **Skip Tour** button):
   - **Complete Platform Tour (8 Steps)** — Adapts live across all 3 societal levels.
   - **Interiors, Wallpaper & Paintings Wizard (6 Steps)** — Covers all 5 UK rooms, repeat modes, roll calculator, and forensic EXIF.
   - **IP Protection Filing Sequence (6 Steps)** — Teaches the exact legal protection sequence with zero assumed knowledge.
   - **UK Billboards & London Transit Tour (6 UK Sites)** — Simple/Teen and Advanced ICP modes.
3. **Searchable 12-Module Personal Tooltip Library** — Filter by category (`Drawing & Interiors`, `EXIF & IP PDFs`, `Vectors & Brand Kit`, `UK Billboards & OOH`, `Pitch & .strata Files`), expand real-world use cases inline, or click **Spotlight** to jump directly to the live UI control with a Driver.js highlight popover.

---

## 6. Complete Artifacts & Personal Library Inventory

Every static document, visual asset, personal library brand pack, pure engine, and test suite in this repository is catalogued below.

### 6.1 UKIPO & Design Rights PDF Dossiers

| Artifact Path | Format | Description & Purpose |
| :--- | :--- | :--- |
| `public/assets/strata/Strata_Studio_Design_Rights_and_UKIPO_Pack.pdf` | 9-Sheet Vector PDF | Self-dogfooded Strata Studio identity pack: 4 gallery marks (`V01`–`V04`) on a 2:1 isometric lattice (`26.565°`), 4-plate spot separations, Pantone/CMYK/WCAG audit, and statutory `80×80 mm` UKIPO TM3 boxes (Classes 9, 16, 25, 35, 42). |
| `public/assets/aistudio/Nostalgia_D_Italia_Design_Righs_and_Trademarkings_740bf233.pdf` | 9-Sheet Vector PDF | Nostalgia D'Italia heritage brand dossier (Classes 29, 30, 35); Page 2 serves as the live source for server-side extraction of `1,186` exact cubic Bezier paths. |
| `public/assets/sharon/Sharon_Kostini_Design_Rights_and_UKIPO_Pack.pdf` | 9-Sheet Vector PDF | Sharon Kostini architectural `KS` monogram & Creative Plug brand filing dossier (Classes 25, 35, 41, 42). |
| `public/assets/aistudio/AKTOps_Trust_Blue_and_Pale_Charge_671d969c.pdf` | Brand Spec PDF | ANDIEKOBBIETECH (`AKTOps`) primary brand palette (`Trust Blue` & `Pale Charge`) & identity specification. |
| `public/assets/aistudio/AKTOps_Wordmark_404_Split_v2_dd328db7.pdf` | Brand Spec PDF | ANDIEKOBBIETECH `404 Split` editorial wordmark & typographic grid specification. |
| `public/assets/aistudio/Sharonkostini_09431469.pdf` | Reference PDF | Original Sharon Kostini creative brief & visual reference document. |

### 6.2 Preloaded Hand-Drawing & Source Attachments

| Artifact Path | Format | Description & Purpose |
| :--- | :--- | :--- |
| `public/assets/aistudio/Photo_33b45a1d.pdf` | Source PDF (`1290×1822`) | Original unaltered hand-drawn colorful figure artwork wrapped in `iOS Version 27.2 (Build 24B119) Quartz PDFContext` (`Photos`); parsed live in-browser by `forensicExifEngine.ts` for authentic EXIF/PDF metadata & SHA-256 provenance. |
| `public/assets/interiors/sharon-drawing-original.jpg` | Raw JPEG (`1290×1822`) | Unaltered raw image extracted directly from `Photo_33b45a1d.pdf` (retaining original tilt & video play overlay) for Before/After legal chain-of-custody verification. |
| `public/assets/interiors/sharon-drawing-restored.jpg` | Restored Master JPEG | Archival museum-flat restored master of the preloaded hand drawing (play button removed, de-skewed, paper & marker pigment fidelity preserved). |
| `public/assets/aistudio/IMG_9940_b654c2c1.png` | Source Brief PNG | Sharonita Kostini WhatsApp product brief specifying the 5 interior environments (nursery schools, kids bedrooms, kids restaurants, playgroups, adult funky living rooms) and framed painting modality. |
| `public/assets/aistudio/image_2aadfdf1.png`, `image_9aa3a813.png`, `image_cda5eabf.png` | Source PNGs | Reference artwork images stored in the workspace asset library. |

### 6.3 Calibrated UK Interior & Wallpaper Room Scenes

| Artifact Path | Room Environment | Default Mode & Commercial Spec |
| :--- | :--- | :--- |
| `public/assets/interiors/nursery-school.jpg` | UK Nursery School Classroom | Seamless Wallpaper · `4.4 × 2.7 m` · BS EN 15102 Euroclass B-s1,d0 scrubbable vinyl |
| `public/assets/interiors/kids-bedroom.jpg` | Contemporary Kids Bedroom | Seamless Wallpaper · `3.8 × 2.5 m` · UK 53 cm × 10.05 m 180 gsm paste-the-wall |
| `public/assets/interiors/kids-restaurant.jpg` | Family Kids Restaurant & Café | Seamless Wallpaper · `6.2 × 2.8 m` · 300 gsm Type II Contract Vinyl |
| `public/assets/interiors/playgroup-studio.jpg` | Creative Playgroup & Soft-Play Studio | Seamless Wallpaper · `4.8 × 2.7 m` · Impact-resistant matte anti-glare wallcovering |
| `public/assets/interiors/adult-funky-living.jpg` | Adult Funky Living Room & Gallery | Framed Fine-Art Painting · `4.5 × 2.9 m` · Hahnemühle 310 gsm / 380 gsm archival canvas |

*(High-resolution source archives also mirrored under `src/assets/images/interior_*` and `src/assets/images/restored_figurative_master_*`.)*

### 6.4 UK Out-of-Home (OOH) & London Transit Scenes

| Artifact Path | UK Standard Format | Physical Aperture / Scale |
| :--- | :--- | :--- |
| `src/assets/images/uk_ooh_tube_platform_1797635341646.jpg` | London Underground Cross-Track (`16-Sheet`) | `2032 × 3048 mm` (`150 mm` safe margin) |
| `src/assets/images/uk_ooh_overground_platform_1797635341386.jpg` | London Overground Platform (`6-Sheet`) | `1200 × 1800 mm` (`75 mm` safe margin) |
| `src/assets/images/uk_ooh_48sheet_billboard_1797635343481.jpg` | UK Roadside Billboard (`48-Sheet`) | `6096 × 3048 mm` (`250 mm` safe margin) |
| `src/assets/images/uk_ooh_bus_shelter_1797635344244.jpg` | London Bus Shelter (`Adshel 6-Sheet`) | `1200 × 1800 mm` backlit street frame |
| `src/assets/images/uk_ooh_london_bus_1797635345277.jpg` | London Double-Decker Bus (`T-Side`) | TfL moving transit side format |
| `src/assets/images/uk_ooh_96sheet_landmark_1797635345435.jpg` | Canary Wharf Landmark Gantry (`96-Sheet`) | `12192 × 3048 mm` (`300 mm` safe margin) |

### 6.5 HD Studio Apparel, Retail & Editorial Mockup Assets

| Category | Asset Paths |
| :--- | :--- |
| **Techwear & Hardware (`AKTOps`)** | `src/assets/images/hd_mens_tech_hoodie_1797582401516.jpg`, `hd_womens_techwear_set_1797582401953.jpg`, `hd_tactical_duffel_bag_1797582401703.jpg`, `hd_tactical_backpack_1797582404276.jpg`, `hd_headwear_cap_beanie_1797582404029.jpg`, `hd_tech_desk_tumbler_kit_1797582405434.jpg` |
| **Heritage Food & Retail (`Nostalgia`)** | `src/assets/images/mockup_tshirt_blank_1797516704764.jpg`, `mockup_storefront_sign_1797516704020.jpg`, `mockup_grocery_bag_1797516703922.jpg`, `mockup_pantry_box_1797516705260.jpg` |
| **Editorial & Gallery (`Sharon`)** | `src/assets/images/sharon_gallery_wall_1797541323533.jpg`, `sharon_editorial_tote_1797541324296.jpg`, `sharon_lookbook_cover_1797541324927.jpg`, `sharon_studio_crewneck_1797541325163.jpg`, plus photography in `public/assets/sharon/` (`creative-plug-badge.png`, `dancer-jump.jpg`, `gallery-entrance.jpg`, `gallery-talk.jpg`, `gallery-wall.jpg`, `studio-shoot.jpg`) |

### 6.6 Personal Brand Library Packs

| Brand / Showcase Pack | Data Module | Highlights |
| :--- | :--- | :--- |
| **Playful Figures (Hand Drawing)** | `src/data/interiorScenes.ts` | Preloaded original photo + restored master + 7-plate layered vector + 5 UK rooms + EXIF/Campaign audit + DF2A & Wallpaper Spec PDFs. |
| **Strata Studio (Self-Dogfooded)** | `src/data/strataBrand.ts` | 4 gallery logo marks (`V01` Monolith Emblem, `V02` Architectural Proof Seal, `V03` Folded Ribbon S Monogram, `V04` Horizontal Gallery Wordmark) + 9-sheet UKIPO PDF generator (`src/utils/strataIdentityPdf.ts`). |
| **Nostalgia D'Italia** | `src/data/nostalgiaCrest.ts` | 1,186 exact cubic Bezier paths, 4 spot-colour plates, heritage mockups, and 9-sheet UKIPO pack. |
| **ANDIEKOBBIETECH (`AKTOps`)** | `src/data/aktopsBrand.ts` | Men's (`Trust Blue` & `Pale Charge`) + Women's (`#3AFF57` & Obsidian) techwear packs + interactive `404 Split` lab. |
| **Sharon Kostini** | `src/data/sharonBrand.ts`, `src/data/sharonVectorPaths.ts` | Architectural `KS` monogram + interactive `The Creative Plug` desktop/mobile web replica (`CreativePlugReplica.tsx`). |

### 6.7 Pure Domain Engines & Client-Side Generators

| Module Path | Responsibility |
| :--- | :--- |
| `src/utils/forensicExifEngine.ts` | Binary JPEG (EXIF IFD0/ExifIFD/GPS, XMP, ICC), PNG (`IHDR`/`pHYs`/`eXIf`), WebP, and PDF (`/Producer`, `/Creator`, `/CreationDate`) forensic parser, Web Crypto SHA-256 digester, and 10-channel marketing campaign readiness evaluator. |
| `src/utils/wallpaperInteriorEngine.ts` | Client-side K-means multi-plate hand-drawing SVG vectorizer, 2×2 seamless tile renderer (Full-Drop, Half-Drop, Half-Brick, Mirror), and UK 53 cm × 10.05 m roll calculator. |
| `src/utils/artworkIpPdfBuilder.ts` | Pure binary PDF 1.4 generator for the 3-sheet UKIPO DF2A & Copyright Provenance Audit PDF and 2-sheet BS EN 15102 Commercial Wallpaper Spec PDF with embedded JPEG proof plates. |
| `src/utils/driverTourEngine.ts` | Driver.js walkthrough & spotlight engine supporting all 4 interactive tours, safe DOM-built expandable `<details>` use-case drawers, Skip buttons, and 3-level societal adaptation. |
| `src/utils/pantoneMatcher.ts` | Exact sRGB -> CIE Lab perceptual (`ΔE76`) Pantone Solid Coated & CMYK converter powering interactive swatch tooltips. |
| `src/utils/svgLayerEngine.ts` & `svgDomBridge.ts` | Pure SVG layer manipulation (visibility, locking, drag-reorder, alignment, spot-plate black films, DOMPurify sanitization, PNG export). |
| `src/utils/liveSvgToPdf.ts` & `ukipoPdfBuilder.ts` | Client-side zero-raster 9-sheet cubic Bezier UKIPO TM3 PDF compiler. |
| `src/utils/strataIdentityPdf.ts`, `brandGuidelinesPdf.ts`, `printReadyPdf.ts`, `clientLookbookPdf.ts` | Specialized PDF compilers for Strata Identity Audit, Brand Guidelines, CMYK Print-Ready proofs, and Client Lookbooks. |
| `src/utils/printPreflightEngine.ts` | Automated WCAG luminance contrast, CMYK Total Area Coverage (TAC), and UKIPO compliance auditor. |
| `src/utils/strataPackageFormat.ts` & `strataDiffEngine.ts` | Portable `.strata` ZIP container serializer/deserializer (like `.docx`) and side-by-side snapshot diff engine. |
| `src/utils/shareReviewLink.ts` | Tamper-checked read-only `#review=` client proof URL encoder/decoder. |
| `src/utils/rasterVectorTracer.ts`, `pdfVectorExtractor.ts`, `visualSemanticsEngine.ts` | Client-side PNG logo tracer, PDF operator-list Bezier path extractor, and visual semantic mockup ranker. |

### 6.8 Automated Unit & BDD Test Suites

Run all suites via `npx --yes tsx --test src/utils/*.test.ts`:

| Test Suite | Coverage |
| :--- | :--- |
| `src/utils/interiorsForensicIp.test.ts` | Forensic `Photo.pdf` iOS Quartz parser, 10-channel campaign readiness, UK roll calculator, multi-plate hand-drawing vectorizer, DF2A & Wallpaper PDF binary verification, and Interiors/IP Driver.js tours. |
| `src/utils/societalTooltipLibrary.test.ts` | All 12 Personal Tooltip Library modules across Everyday, Brand Builder, and Pro Specialist levels, Driver.js universal societal tour builder, and README artifact path verification. |
| `src/utils/pantoneTooltip.test.ts` | Exact CMYK and Pantone PMS Coated perceptual matching & tooltip formatting. |
| `src/utils/ukOohGuide.test.ts` | All 6 UK Billboard & London Transit formats, Route UK readiness auditor, and Dual-Mode Teen/ICP Driver.js tours. |
| `src/utils/strataIdentityPdf.test.ts` | Self-dogfooded Strata Studio 4 gallery marks (`V01`–`V04`) & 9-sheet UKIPO PDF compilation. |
| `src/utils/pdfVectorExtractor.test.ts` | Exact PDF Bezier operator extraction & coordinate transform math. |
| `src/utils/productionPackExporter.test.ts` | Bulk production ZIP export & 4-plate spot film packaging. |
| `src/utils/sharonBrand.test.ts` | Sharon Kostini brand profile, vector paths, and UKIPO defaults. |
| `src/utils/svgLayerEngine.test.ts` | Layer visibility, locking, paint-order drag-reordering, text editing, and spot-plate isolation. |
| `src/utils/studioUpgrades.test.ts` | PNG auto-tracer, print preflight, `.strata` ZIP archive round-trip, undo/redo history stack, UKIPO citations, and AKTOps/semantics engines. |
| `src/utils/studioBdd.test.ts` | End-to-end BDD suites for `#review=` client proof links, `.strata` version diffing, and multi-select geometric alignment. |

---

## 7. Backend API Reference

Defined in `server.ts` (Express on port `3000`):

| Method & Route | Auth / Key | Description |
| :--- | :--- | :--- |
| `GET /api/health` | None | Returns `{ ok: true, apiKeyConfigured: boolean }`. |
| `GET /api/pdf/extract-vectors` | None | Extracts and caches `1,186` exact cubic Bezier paths from Page 2 of the attached Nostalgia D'Italia UKIPO PDF. |
| `POST /api/pdf/extract-vectors` | None | Extracts exact cubic Bezier vector paths from any uploaded base64 PDF page. |
| `POST /api/artwork/restore` | Server `GEMINI_API_KEY` | Optional Gemini Nano Banana 3 (`v1beta`, `store: false`) archival hand-drawing restoration (de-skew, shadow/UI icon removal). Enforces MIME allowlist (`png`/`jpeg`/`webp`) and `14 MB` payload cap. |
| `POST /api/layers/svg` | Server `GEMINI_API_KEY` | Optional Gemini Nano Banana 3 `svg_layering` decomposition from uploaded raster artwork. |
| `POST /api/layers/raster` | Server `GEMINI_API_KEY` | Optional Gemini Nano Banana 3 `3`–`6` full-canvas RGBA raster layer decomposition. |
| `POST /api/layers/cutout` | Server `GEMINI_API_KEY` | Optional Gemini Nano Banana 3 transparent-alpha cutout isolation. |

---

## 8. Repository Structure

```text
.
├── .env.example                 # Environment variable template (zero secrets)
├── index.html                   # App shell & synchronized SEO/OpenGraph metadata
├── metadata.json                # Application manifest & capabilities
├── package.json                 # Scripts & dependencies
├── README.md                    # Complete repository documentation & artifact inventory
├── server.ts                    # Express server, PDF vector extractor & optional Gemini proxy
├── tsconfig.json                # Strict TypeScript compiler configuration
├── vite.config.ts               # Vite + Tailwind + vite-plugin-pwa configuration
├── public/
│   └── assets/
│       ├── aistudio/            # Original attached PDFs & reference PNG briefs
│       ├── interiors/           # 5 UK interior room scenes + original/restored hand drawing
│       ├── sharon/              # Sharon Kostini gallery photography & UKIPO PDF
│       └── strata/              # Self-dogfooded Strata Studio 9-sheet UKIPO Audit PDF
└── src/
    ├── App.tsx                  # Root workspace shell & state orchestration
    ├── main.tsx                 # React 19 entry point + StudioTooltipProvider
    ├── index.css                # Tailwind v4 global flat zero-gradient styling & Driver.js theme
    ├── assets/images/           # High-resolution HD mockups & 6 UK OOH/Transit photographs
    ├── components/              # Modular UI views (Interiors, Forensic EXIF, Comparator, Guide, Hub, Layers, Mockups, Brand Kit)
    ├── data/                    # Brand packs, 5 interior rooms, 6 UK OOH specs, UKIPO citations, 3-level Societal Tooltip Library
    ├── hooks/                   # Offline status & PWA install hooks
    └── utils/                   # Pure engines (Forensics, Wallpaper, PDF Builders, Pantone, SVG, .strata) + *.test.ts suites
```

---

## 9. Image Provenance Audit, ClickOps & Command-Line Runbooks

The repository includes the original findings report and two repeatable ways to perform future reviews:

- [Image Provenance Audit](docs/IMAGE_PROVENANCE_AUDIT.md) — audit scope, four-commit history review, 47-raster inventory assessment, per-asset-group findings, metadata observations, duplicate/derivative analysis, limitations of the forensic engine, recommended provenance labels and register schema.
- [Image Provenance ClickOps Runbook](docs/IMAGE_PROVENANCE_CLICKOPS.md) — step-by-step GitHub UI and desktop metadata-inspector procedure to review commits, inventory images, inspect EXIF/XMP/PDF metadata, compare duplicates, classify assets and preserve evidence without a terminal.
- [Image Provenance Command-Line & AI-Assisted Runbook](docs/IMAGE_PROVENANCE_CLI_RUNBOOK.md) — Git history commands, Bash/macOS/Linux and Windows PowerShell inventory, ExifTool metadata extraction, file-format/dimension checks, SHA-256 duplicate detection, PDF inspection, optional Python inventory, safe AI-assisted analysis and a review-before-commit workflow.
- [Image Provenance Registry & Review Policy](docs/IMAGE_PROVENANCE_REGISTRY.md) — typed origin/assessment register, evidence and rights requirements, badge-promotion rules, artwork lineage, regression checks and CI workflow.

**Provenance policy:** JPEG/PNG/WebP format, photographic appearance, Git commit date, or missing EXIF does not prove camera capture or AI generation. Record origin type separately from evidence status, preserve unknowns as unknown, and never invent prompts, creators, licences or capture details. SHA-256 fingerprints file bytes; it does not establish authorship or capture history.

## 10. Testing, Portability & Security

Image provenance checks are included in CI and can be run locally with `bun run lint`, `bun run test`, and `bun run build` (see `.github/workflows/quality.yml`).

- **Security by Default:** All optional AI requests proxy strictly through `server.ts` using `process.env.GEMINI_API_KEY` with `store: false`, MIME validation, and payload limits. All user-uploaded SVGs are sanitized via `DOMPurify`, and Driver.js expandable popovers are constructed exclusively via safe DOM APIs (`createElement` + `textContent`) with zero `innerHTML` injection.
- **Privacy on Export:** The Forensic EXIF Inspector flags embedded smartphone GPS coordinates and strips EXIF/GPS metadata automatically during canvas re-encoding for exported seamless wallpaper PNG tiles.
- **Zero Lock-In Portability:** Every workspace state can be saved locally as a named Restore Point or exported as an open `.strata` ZIP archive (`manifest.json` + pure SVGs + TM3 metadata) that can be inspected or restored offline on any machine.


## UKIPO compliance workbench

The Brand Kit now includes a **Compliance Academy** with Driver.js guided tours and tutorials for JavaScript fundamentals, TM3 preparation, DF2A preparation, Nice Classification and effective-dated fee estimates. Typed TM3 and DF2A validators and candidate rule/fee version data live under src/utils/compliance/ and src/data/ukipo/.

Implementation status and release blockers: [UKIPO compliance implementation status](docs/ukipo/COMPLIANCE_IMPLEMENTATION_STATUS.md). The NCL 13-2026 class index is present, but the complete accepted goods/services term list is not yet normalized or enabled; the official WIPO master-file import currently archives source files only. Do not treat this build as fully UKIPO-compliant or as a filing service.

## OpenCode CLI and agent handoff

This repository includes native OpenCode project instructions and a reusable maintenance skill:

- [`AGENTS.md`](AGENTS.md) — repository-wide operating rules loaded as project instructions by compatible coding agents.
- [`strata-maintenance` skill](.opencode/skills/strata-maintenance/SKILL.md) — Git/GitHub workflow, issue and PR discipline, ClickOps label setup, CI diagnosis, UKIPO/WIPO handoff and SemVer procedures.
- [OpenCode setup and ClickOps runbook](docs/agents/OPENCODE_CLICKOPS.md) — human and agent instructions for starting OpenCode, creating/applying GitHub labels, verifying permissions and continuing the backlog.

Start OpenCode from the repository root and ask it to read `AGENTS.md` and load `@strata-maintenance` before continuing repository maintenance. OpenCode can run the local Git executable through its terminal tools; GitHub remote actions still require valid authentication and repository permissions. These files do not grant permissions or imply that pending ClickOps has been performed.
