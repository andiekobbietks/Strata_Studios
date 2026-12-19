# UKIPO compliance implementation status

Updated: 19 December 2026

## Implemented on feat/ukipo-compliance-v2

- Typed TM3 and DF2A application models in `src/types/compliance/ukipo.ts`.
- Deterministic, source-linked TM3 and DF2A completeness validators in `src/utils/compliance/`.
- Separate pass, review, block and not-assessed outcomes. Human judgement is never silently converted to a pass.
- Effective-dated candidate UKIPO fee schedule and calculation functions for TM3 standard online/paper/Right Start first-stage estimates and DF2A online/paper estimates.
- Candidate ruleset history with stable IDs and source-manifest IDs.
- A 45-class Nice index and edition metadata for NCL 13-2026.
- A WIPO master-file download/archive script. It preserves the source ZIPs and produces an inventory.
- A Strata Compliance Academy inside Brand Kit, with JavaScript fundamentals and TM3, DF2A, Nice 13 and fee tutorials.
- Interactive TM3 and DF2A draft workbench: applicant fields, mark representation metadata, goods/services lines, illustration metadata, user inspection flags, publication/deferment choice, live validation reports and local SHA-256 fingerprinting. Uploaded file bytes are not sent or retained.
- Driver.js tour for the Academy, inline code examples, answer checks and live calls to the TM3/DF2A validators and fee calculators.
- Regression tests for key validator and fee-calculation boundaries.

## Not yet complete / release blockers

1. **Complete Nice accepted-term database:** the current TypeScript dataset contains a class index and heading descriptions only. The WIPO source import script currently downloads and preserves the official master ZIPs but does not yet parse the official XML into normalized searchable terms. `NICE13_DATA.completeTerms` is intentionally false. Do not represent this as a complete goods/services term database.
2. **WIPO schema adapter and licence review:** inspect the exact downloaded XML schema, normalize class/term/basic-number/status/language fields, preserve source checksums, acknowledge WIPO copyright and verify term counts against WIPO NCLPUB before enabling accepted-term search.
3. **Fee and rule approval:** values are candidate data based on official GOV.UK schedules, not yet source-review-approved. Right Start estimate reports the initial payment stage only; the second payment and total should be surfaced distinctly before release.
4. **TM3/DF2A full user workspaces:** validators are implemented and exercised by the Academy using deliberately incomplete sample records. The complete guided data-entry, secure file upload, representation inspection, historical application snapshot and deterministic export flows still need integration.
5. **Source version pinning:** rule records point to manifest IDs, but the final published rule set must pin the exact archived source checksum/version. Candidate source snapshots must be reviewed before publication.
6. **CI:** the latest observed Quality checks and source archive refresh runs failed. Job log retrieval returned a GitHub 404, so the failure cause has not been diagnosed. Re-run and inspect fresh logs before treating the branch as tested.
7. **PDFium reader and source archive population:** the previously documented browser-render and source archive execution checks remain outstanding.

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
