# UKIPO compliance implementation status

Updated: 19 December 2026

## Implemented on feat/ukipo-compliance-v2

- Typed TM3 and DF2A application models in `src/types/compliance/ukipo.ts`.
- Deterministic, source-linked TM3 and DF2A completeness validators in `src/utils/compliance/`.
- Separate pass, review, block and not-assessed outcomes. Human judgement is never silently converted to a pass.
- Effective-dated candidate UKIPO fee schedule and calculation functions for TM3 standard online/paper/Right Start first-stage estimates and DF2A online/paper estimates.
- Candidate ruleset history with stable IDs and source-manifest IDs.
- A 45-class Nice index and edition metadata for NCL 13-2026.
- A WIPO master-file download/archive script with retries, SHA-256 inventory and immutable filename collision protection.
- A Python XML normalizer for the WIPO taxonomy and English/French indications: joins six-digit basic numbers to the official class map, retains master labels, synonyms and sort expressions, and fails closed on missing/extra basic numbers or duplicate masters.
- A reconciliation report design and fixture tests covering 45 classes, master/synonym labels, missing basic numbers and wrong editions.
- A dedicated GitHub Actions import workflow that downloads, normalizes, tests and commits the original WIPO ZIPs plus generated dataset only after the gates pass.
- TM3 exact-term/class cross-checks against normalized WIPO data, with custom or unmatched wording routed to review rather than automatically rejected.
- A Strata Compliance Academy inside Brand Kit, with JavaScript fundamentals and TM3, DF2A, Nice 13 and fee tutorials.
- Interactive TM3 and DF2A draft workbench: applicant fields, mark representation metadata, goods/services lines, illustration metadata, user inspection flags, publication/deferment choice, live validation reports and local SHA-256 fingerprinting. Uploaded file bytes are not sent or retained.
- Driver.js tour for the Academy, inline code examples, answer checks and live calls to the TM3/DF2A validators and fee calculators.
- Regression tests for key validator and fee-calculation boundaries.

## Not yet complete / release blockers

1. **The real WIPO import has not completed successfully.** The XML normalizer and reconciliation code are committed, but GitHub Actions import runs are failing and log retrieval is unavailable. The checked-in generated dataset is still an empty placeholder with completeTerms=false and reconciled=false. Do not treat the full WIPO term set as present until the workflow commits populated JSON, raw ZIP archives, checksums and a passing reconciliation report.
2. **Official class headings and explanatory notes:** the current class-heading index remains manually maintained. These language-dependent WIPO texts are not yet normalized from their own master XML files and reconciled against the source.
3. **UKIPO accepted terms are a separate integration:** WIPO's Nice alphabetical list is a classification reference, not a promise that UKIPO will accept every indication as a filing-ready specification. UKIPO-specific pre-approved terms and examination practice still need their own source integration and review logic.
4. **Fee and rule approval:** values are candidate data based on official GOV.UK schedules, not yet source-review-approved. Rule publication remains gated on exact archived source checksums and human review.
5. **TM3/DF2A full user workspaces:** the draft workbench and validators exist, but secure file upload, persistent historical application snapshots and complete deterministic export packs still need integration.
6. **CI:** latest Quality checks, source archive refresh and WIPO import workflow runs failed. Job log retrieval returned GitHub 404, so the failure cause has not been diagnosed. Re-run and inspect fresh logs before treating the branch as tested.
7. **PDFium reader and source archive population:** browser-render verification and the UKIPO official source archive execution checks remain outstanding.

## Safety and legal boundaries

- A pass means only that the configured deterministic check passed.
- A review status means a human must inspect the issue; it is not a hidden pass.
- Strata does not submit TM3 or DF2A applications.
- Strata does not determine registrability, likelihood of confusion, design novelty/individual character, entitlement, ownership or authorship.
- File hashes demonstrate byte integrity, not authorship, identity or creation date.
- Fee estimates are dated estimates; the official filing service determines the amount payable.
- Existing applications and reports must retain their original rule-set, fee-schedule, Nice-edition and source-checksum references.

## Official reference data

- WIPO NCL 13-2026 master-file directory: https://www.wipo.int/classifications/data/nice/ITSupport_and_download_area/20260101/MasterFiles/
- WIPO Nice Classification and download area: https://www.wipo.int/en/web/classification-nice
- UKIPO trade mark fees: https://www.gov.uk/government/publications/trade-mark-forms-and-fees/trade-mark-forms-and-fees
- UKIPO design fees: https://www.gov.uk/government/publications/design-forms-and-fees/design-forms-and-fees

WIPO states its master files are freely downloadable and may be used in database services subject to its copyright acknowledgement and conditions of use. The normalized dataset must retain that acknowledgement.
