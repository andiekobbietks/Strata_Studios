# Strata UKIPO Compliance Upgrade
## Product and technical specification — v1.1

**Status:** implementation specification  
**Prepared:** 19 December 2026  
**Scope:** UK trade mark preparation, registered design preparation, provenance, compliance rules, official-source preservation and document viewing.

## 1. Product objective

Move Strata from producing preliminary IP documentation into a traceable UKIPO preparation platform. Strata must distinguish:

1. **Project documented** — assets, contributor statements and working notes are recorded.
2. **Preparation pack checked** — a specific version of Strata's rules has been run against the saved application data.
3. **Application submitted** — the applicant has completed filing through the official UKIPO service and has supplied evidence of submission.

A green Strata status is never a promise that UKIPO will accept, register or protect an application.

## 2. Official source library and anti-drift controls

The source library is a first-class product feature. It must preserve both:
- the official live source page (HTML); and
- the original downloadable document (PDF), where the issuing authority publishes one.

Each source record must include a stable ID, issuing authority, title, canonical URL, source type, jurisdiction, publication/update date where available, retrieved timestamp, final redirected URL, HTTP ETag/Last-Modified, SHA-256 checksum, archived relative path, applicable rule IDs, and review state.

### Versioning rules

- Never overwrite an archived source file. A changed source creates a new immutable version.
- Keep a current pointer separately from historical versions.
- A compliance rule references a specific source ID **and source version/checksum**, not merely a live URL.
- Each application stores the rule-set version and source versions used at validation time.
- New source content is marked **change detected / review required**; it must not silently alter existing rules or prior reports.
- A designated reviewer compares the old and new sources, records the impact, updates the rule set, and publishes a new rule-set version.
- Old application reports remain reproducible against their original rule and source versions.
- The sync job reports missing sources, redirects, HTTP errors, content changes and checksum changes. It does not auto-approve legal changes.
- Build/release checks fail if a required source is missing, a rule has no source mapping, or a published rule points to an unreviewed source version.

This controls Strata's internal drift. It cannot prevent UKIPO, legislation, courts or WIPO from changing external requirements; it makes those changes visible and prevents silent adoption.

### Source archive structure

```text
public/ukipo-sources/
  <source-id>/
    versions/
      <sha256>/
        source.html | source.pdf
        derived-pdf/<pdf-sha256>.pdf  # HTML print rendition only
        metadata.json
    current.json
docs/ukipo/
  source-manifest.json
  SOURCE_LIBRARY_POLICY.md
  UKIPO_COMPLIANCE_UPGRADE_SPEC.md
```

The manifest is the authoritative list of sources to synchronise. The archive is immutable and reviewable in Git history. For large archives, Git LFS or immutable object storage may be used, but the checksum and version metadata remain in Git. Where an issuing authority publishes an official PDF, preserve those exact bytes. Where it publishes only HTML, preserve the raw HTML response; any print-to-PDF rendition is a derived convenience copy and must never be labelled as the official original.

## 3. In-platform PDF reader

Strata already depends on `pdfjs-dist`, but the source-library reader now uses a dedicated PDFium WebAssembly engine via the pinned `@embedpdf/engines` and `@embedpdf/pdfium` packages. The existing PDF.js renderer remains available for the platform's existing PDF workflows.

The reader workspace should provide:
- PDFium WebAssembly worker-based rendering, page navigation and zoom, with direct open/download of the original PDF for native text selection/search;
- source title, authority, revision date, archived version and SHA-256 shown beside the document;
- clear distinction between **archived original** and **current live source**;
- page thumbnails and direct open/download of the exact archived file;
- offline access to archived files included in the app build;
- accessibility controls and keyboard navigation;
- no modification or re-saving of the authoritative original PDF.

**WASM implementation:** the source library uses PDFium compiled to WebAssembly in a dedicated worker. A predev/prebuild script copies the WASM binary from the exact pinned npm package into a versioned `public/vendor/pdfium/<version>/` path and writes a same-origin manifest. The worker reads that manifest; it must not use the package's CDN default URL. The reader is read-only and must be regression-tested against the archived official PDFs. Review package and upstream PDFium licensing, security advisories, bundle size, browser support and worker lifecycle at each dependency update.

## 4. Trade mark preparation

Capture applicant legal name/type, address for service/correspondence, representative where applicable, exact mark representation, mark type, colour claim/representation consistency, proposed series and rationale, goods/services wording, Nice classes, declarations and filing choices.

- Update classification support to Nice Classification 13th Edition (NCL 13-2026, effective 1 January 2026).
- Treat the UKIPO Search UK Trade Mark Classes service and current UKIPO practice guidance as operational references. A class heading is not a complete goods/services specification.
- AI may suggest candidate terms/classes but must not silently decide commercial scope or change applicant wording.
- Preserve the exact wording chosen by the applicant and the date/version of the classification data.
- Do not assume a colour and monochrome version automatically qualify as a series. Require explicit user selection and flag differences for review against the UKIPO series criteria.
- Warn that goods/services generally cannot be added after filing and that the applicant should select terms they genuinely intend to use.

Export a preparation pack containing mark representation, applicant/mark information, goods/services schedule, class summary, validation report, outstanding-items report and provenance appendix. Label it **Strata preparation pack — not a filed TM3 application**.

## 5. Registered design preparation

Capture applicant identity/address, product indication, design count, illustration count and files, representation type, disclaimers/limitations, publication or deferment choice, declarations and filing details.

Representation checks should flag:
- design not isolated or obscured by unrelated objects/backgrounds;
- inconsistent representation formats or views that may not depict the same design;
- unnecessary captions, borders, dimensions or explanatory content;
- insufficient or inconsistent views;
- mismatch between design and illustration counts;
- repeat patterns that do not show the complete pattern;
- mockups or presentation boards supplied where a clean representation is required.

Keep separate artefact types: presentation board, production mockup, provenance dossier and actual design representation. The application representation export should not contain decorative mockup material by default.

The official design guidance currently permits up to 12 illustrations per design for online filing; fees depend on the number of designs, not the number of illustrations. The exact current rules and fees must always be resolved from the versioned source library.

Export individual representation files, application information sheet, illustration index, product indication schedule, provenance record, compliance report and outstanding-items report. Label as a preparation pack, not a filed DF2A.

## 6. Human contribution and AI provenance

Record a chronological event stream. Each event contains:
- contributor/person or organisation;
- event type and timestamp;
- asset reference and immutable asset hash;
- description of the human action or AI-assisted step;
- evidence reference (prompt, source image, SVG diff, export, approval, etc.);
- origin classification: human, AI-assisted, imported or unknown;
- verification level: self-declared, reviewed or externally verified.

Track creative direction, selection/rejection, editing, vector reconstruction, typography, palette, composition, adaptation, production and approval. Separate factual system metadata from contributor statements and reviewer assessments.

SHA-256 establishes file integrity/fingerprint only. It does not prove identity, creation date, AI status, authorship or ownership. Human contribution records are evidence aids, not legal conclusions.

## 7. Compliance engine and status model

Use four statuses:
- **Green — checks satisfied:** the defined machine-checkable requirements passed.
- **Amber — review required:** partial evidence, judgment or unresolved ambiguity.
- **Red — blocking gap:** required data/evidence is missing or a defined check failed.
- **Grey — not assessed / disputed:** no assessment or conflicting evidence.

Every rule needs a stable ID, application type, severity, description, required evidence, deterministic validation method where possible, source ID/version, rule-set version, effective date and reviewer metadata.

A green result means only that the documented Strata checks passed. It is not legal advice or a guarantee of acceptance, registrability, validity, novelty or ownership.

## 8. Fees and effective dates

Store fee schedules as versioned records with jurisdiction, application route, fee components, effective-from/to dates, official source ID/version and retrieval date. Calculate estimates only from the applicable schedule. Show route assumptions and the date checked. The amount payable at filing is determined by the official service.

## 9. Proposed architecture

```text
src/
  data/ukipo/
    sourceRegistry.ts
    rules/trademark.rules.ts
    rules/design.rules.ts
    rules/provenance.rules.ts
    fees/ukipoFees.ts
    classification/nice13Terms.ts
  types/compliance/
    application.ts
    evidence.ts
    validation.ts
    sources.ts
  utils/compliance/
    ruleEngine.ts
    trademarkValidator.ts
    designValidator.ts
    evidenceValidator.ts
  utils/exports/
    trademarkPackBuilder.ts
    designPackBuilder.ts
    provenancePackBuilder.ts
  components/compliance/
    ComplianceDashboard.tsx
    TrademarkApplicationWorkspace.tsx
    DesignApplicationWorkspace.tsx
    EvidenceTimeline.tsx
    ComplianceReport.tsx
    SourceLibraryView.tsx
    SourceDocumentReader.tsx
  scripts/
    sync-ukipo-sources.mjs
docs/ukipo/
  UKIPO_COMPLIANCE_UPGRADE_SPEC.md
  SOURCE_LIBRARY_POLICY.md
  source-manifest.json
public/ukipo-sources/
```

This is a target architecture. Existing files should be reused where sound; proposed paths must not be described as implemented until they exist.

## 10. Delivery phases

1. Audit current code and map existing fields/checks to this specification.
2. Implement source manifest, immutable archive, checksum sync and source review workflow.
3. Add source library UI and PDF reader using existing PDF.js foundation.
4. Create versioned rule engine and application schemas.
5. Implement trade mark workspace and current Nice 13 data strategy.
6. Implement registered design workspace and representation checks.
7. Connect provenance timeline and contribution map.
8. Version fees, export reproducible packs and build regression/security tests.
9. Consider patent preparation only as a separately scoped specialist workflow.

## 11. Acceptance criteria

- Every published compliance rule links to a specific, archived source version.
- Archived sources are immutable; changed upstream content creates a new version.
- Existing applications retain their original rule/source version references.
- Missing, changed, stale and unreviewed sources are visible and cannot silently become active.
- The PDF reader opens archived originals in-app and shows checksum/version metadata.
- The reader does not alter the authoritative source file.
- Trade mark and design packs clearly distinguish preparation from submission.
- Nice classification and fee records are date-versioned.
- Provenance distinguishes self-declared facts from reviewed/verified evidence.
- Nostalgia D'Italia is used as a regression project.
- Lint, build, unit and PDF regression checks pass before release.

## 12. Legal and product boundaries

Strata is a preparation and evidence-management tool, not a substitute for a qualified trade mark/design attorney. It must not promise registration, novelty, ownership or copyright subsistence. Copyright in the UK generally arises automatically where requirements are met; the UKIPO does not provide an official copyright registration service. Patent filing is out of scope for this release.
