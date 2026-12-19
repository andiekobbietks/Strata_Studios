# Nice Classification 13-2026: normalization and reconciliation

## Purpose

This pipeline converts the authentic WIPO NCL 13-2026 master XML into a searchable Strata dataset while preserving the original ZIP archives. It does not infer missing terms or silently correct official source text.

NCL 13-2026 entered into force on 1 January 2026. WIPO publishes master files and XML specifications in its Download and IT Support area. WIPO's FAQ describes 34 goods classes, 11 services classes, the alphabetical list, explanatory notes and the distinction between class headings and individual indications.

## Official source archives

The importer downloads these exact WIPO archives from:

https://www.wipo.int/classifications/data/nice/ITSupport_and_download_area/20260101/MasterFiles/

- ncl-20260101-classification_texts-20260715.zip
- ncl-20260101-classification_top_structure-20250610.zip
- ncl-20260101-classification_information_files-20251117.zip

The ZIP bytes are preserved under data/official/wipo/ncl-13-2026/. IMPORT_INVENTORY.json records the URL, byte size and SHA-256 digest. Existing files are immutable: if WIPO serves different bytes under an already archived filename, the importer fails instead of overwriting the archive.

## Source data model

The WIPO taxonomy is language-independent. It contains ClassesOfGoods and ClassesOfServices, each containing Class elements. Group elements contain GoodOrService leaves with six-digit basicNumber attributes. Strata uses this source to map every basic number to one class.

Each language-specific Indications XML file contains GoodOrService elements keyed by the same basicNumber. Each has one master Indication and may have SynonymIndication entries. Each indication contains a Label, optional SortExpression, and optional AlternateSortExpression values.

The normalizer joins these sources on basicNumber; it does not guess a class from the wording.

## Normalized record

Each record preserves:

- exact WIPO label text;
- class number and goods/services type;
- six-digit basic number;
- source language (en or fr);
- whether it is the master indication or a synonym;
- primary and alternate sort expressions;
- official-data status.

The normalized file is src/data/ukipo/classification/nice13-2026.terms.json. The reconciliation report is nice13-2026.reconciliation.json.

## Reconciliation gates

The normalizer fails closed unless all of these checks pass:

1. The taxonomy identifies edition 13, version 2026 and the 2026-01-01 effective date.
2. All 34 goods classes and 11 services classes are present.
3. Every active six-digit basic number maps to one class only.
4. Every indication basic number exists in the taxonomy.
5. Every imported language has exactly the taxonomy's active basic-number set.
6. Every basic number has exactly one master Indication per language.
7. Synonym labels are preserved as separate records.
8. Duplicate normalized labels for the same basic number and language are rejected.
9. Source ZIP checksums are present in the inventory.

The output is marked completeTerms: true and reconciled: true only after these checks pass. The committed placeholder remains false/empty until the importer has completed successfully.

## Test and run

- bun run ukipo:nice13:import downloads, archives, normalizes and reconciles the official files.
- bun run ukipo:nice13:test runs XML fixture tests for class mapping, synonyms, missing basic numbers and edition mismatch.
- bun run test includes the XML normalizer tests.
- GitHub Actions workflow WIPO Nice 13 normalization and reconciliation runs the import, tests, typecheck and production build, then commits the raw source ZIPs and generated data only if every step succeeds.

## Legal and product boundary

The Nice Classification is a classification reference, not a guarantee that a particular goods/services wording will be accepted by the UKIPO. The UKIPO may apply its own examination practice and pre-approved term resources. Strata therefore labels exact WIPO matches as classification-reference matches only; custom wording and mismatches remain review items. A class heading is not a substitute for a carefully drafted goods/services specification.

WIPO attribution must remain visible anywhere the data is displayed: Nice Classification data © World Intellectual Property Organization (WIPO).

## Official references

- WIPO Nice Classification: https://www.wipo.int/en/web/classification-nice
- WIPO Nice Classification FAQ: https://www.wipo.int/en/web/classification-nice/faq
- WIPO NCL Publication: https://nclpub.wipo.int/enfr/
- WIPO Nice master-file documentation: https://www.wipo.int/en/web/classification-nice/ncl_10_2015_documentation
