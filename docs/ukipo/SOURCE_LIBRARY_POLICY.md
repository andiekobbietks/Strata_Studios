# UKIPO source library — preservation and change-control policy

## Purpose
Keep Strata's UKIPO preparation logic tied to identifiable, reviewable versions of official source material.

## Source classes
1. Primary legislation and regulations.
2. UKIPO application forms, guidance, practice manuals, fee schedules and online-service instructions.
3. WIPO Nice Classification and other relevant international classification material.
4. Government policy reports used for explanatory context, clearly separated from binding law or UKIPO filing requirements.

## Archive procedure
Run `node scripts/sync-ukipo-sources.mjs` to fetch each manifest URL. The script must:
- preserve the response body byte-for-byte (PDF) or as the received HTML response;
- follow redirects but record both requested and final URLs;
- compute SHA-256 over the exact archived bytes;
- write retrieval time, content type, ETag, Last-Modified, final URL and source-manifest version;
- store each version under its checksum and never overwrite it;
- update the current pointer only after a successful download and integrity check.

The script is an archive tool, not a legal review tool. A changed checksum creates a candidate version marked for human review.

## Activation and rule changes
- Only an approved source version may support an active compliance rule.
- Each rule must cite a source ID and immutable source checksum.
- Rule changes require a new semantic rule-set version, reviewer, reason, effective date and regression result.
- Previously generated reports retain their original source/rule-set references.
- Never mutate historical validation results when a source changes.

## Drift controls
- CI should run source-manifest completeness and rule-to-source integrity checks.
- A scheduled sync can detect changes, but it must open a review task rather than auto-publish changed guidance.
- A release must be blocked when required sources are missing, unreviewed or referenced by dangling IDs.
- Display the date last checked and warn when a source exceeds its configured review interval.
- Do not infer that a page is legally stale solely because its HTTP metadata changes; review the actual content.

## Licensing and attribution
Respect Crown copyright, WIPO and other source terms. Keep attribution, source URL, retrieval date and document identifiers. Before redistributing archived documents publicly, confirm applicable reuse terms. For private internal product use, retain originals with provenance and do not remove official notices.

## Reader
The existing repository uses `pdfjs-dist` in `src/utils/pdfRenderer.ts`. Reuse it as the initial in-app reader. PDF.js is not a fully WASM PDF engine; do not claim otherwise. A fully WASM PDFium/MuPDF implementation is a separate technical decision requiring licence, security, browser and performance review.
