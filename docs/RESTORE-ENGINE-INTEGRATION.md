# Restore Engine Integration Plan

Status: research and implementation plan; no third-party source has been copied yet.
Target branch: `feat/restore-engine-integration`

## Objective

Evolve Strata Studio's existing restore-point implementation into a reusable, application-independent snapshot engine while preserving the `.strata` portable archive as the domain-specific interchange format.

## Existing Strata baseline

The current implementation already contains:
- `src/utils/strataPackageFormat.ts`: workspace snapshot types and ZIP pack/unpack operations.
- `src/utils/strataIndexedDb.ts`: IndexedDB persistence, localStorage migration/fallback, quota/statistics helpers and restore-point storage.
- `src/utils/strataDiffEngine.ts`: workspace snapshot comparison.
- `src/components/RestorePointModal.tsx`: React user interface for manual restore, import/export and deletion.

The current package test script does not run the restore/package test file. Before refactoring, wire all relevant tests into CI and establish passing baseline results.

## Upstream candidates and decisions

| Project | Upstream licence observed | Reuse decision | Candidate concepts |
|---|---|---|---|
| Yjs (yjs/yjs) | MIT in LICENSE file | Study patterns; do not add CRDT dependency for single-user restore points | Snapshot semantics, history boundaries, future collaborative state |
| Travels (mutativejs/travels) | MIT | Preferred candidate for a bounded patch-history prototype after API and dependency audit | Framework-agnostic undo/redo and JSON Patch history |
| idb-vfs (cttricks/idb-vfs) | Apache-2.0 | Study and selectively adapt storage/content-addressing ideas; retain attribution and Apache notices if code is copied | IndexedDB virtual filesystem, immutable content versions |
| StateKeeper (ersinkoc/StateKeeper) | MIT | Compare API and strategy abstraction; avoid duplicate history engines | Pluggable snapshot/command/patch strategies |
| Spor (emprcl/spor) | MIT | Reference only for project-level checkpoints and branches; inspect implementation and dependencies before any reuse | Whole-project checkpoints, alternate histories |

Licence labels above were checked against the repositories' current LICENSE files at research time. Re-check exact source-file headers, bundled dependencies, transitive licences and current upstream revisions before copying or distributing code. Repository metadata may report NOASSERTION even where a LICENSE file is present; the checked-in licence text is the relevant starting point, not a complete legal review.

## Proposed target architecture

1. `@strata/core`: framework-independent snapshot contracts, snapshot lifecycle, compare/restore orchestration, validation hooks and history policy.
2. `@strata/storage-indexeddb`: IndexedDB adapter, atomic transactions, migrations, quota/error handling and optional content-addressed blob storage.
3. `@strata/format`: versioned `.strata` pack/unpack, schema validation, integrity manifest and compatibility policy.
4. Strata Studio adapter: maps the existing brand/workspace state into and out of the core contracts. React components remain consumers, not owners, of persistence logic.

Do not make ZIP archives the internal representation for every checkpoint. Use an efficient internal snapshot/patch store; create portable `.strata` archives at export, import and archival boundaries.

## Surgical integration sequence

### Phase 0 — Baseline and legal inventory
- Capture current main-branch tests, lint and build results.
- Record exact upstream commit SHAs for each candidate.
- Inspect package.json, dependency trees, source headers and licences.
- Create a third-party notices file for any source actually incorporated.
- Keep source imports and copied code out until the exact files and provenance are documented.

### Phase 1 — Stabilise Strata's own implementation
- Add tests for pack/unpack round-trip across every persisted workspace field.
- Test corrupted ZIP, missing manifest, malformed JSON, unsupported format versions and oversized entries.
- Make restore-point persistence awaitable; report success only after IndexedDB transaction completion.
- Make writes atomic and handle quota, blocked upgrades, version changes and storage denial.
- Add schema validation before imported state can replace the current workspace.
- Verify rollback behaviour if import or restore fails partway through.

### Phase 2 — Extract framework-independent core
- Define generic snapshot, snapshot metadata, storage adapter and serializer interfaces.
- Move domain-specific Strata types behind an adapter.
- Add deterministic snapshot identity and SHA-256 integrity verification.
- Keep storage and format concerns separate.
- Add adapter contract tests.

### Phase 3 — Evaluate selective upstream reuse
- Prototype Travels for optional patch-based undo/redo, not as the canonical archive.
- Compare idb-vfs content-addressing and transaction approach against a small native adapter implementation.
- Use Yjs only if collaborative concurrent editing becomes a requirement.
- Compare StateKeeper's strategy API before deciding whether Strata needs a history strategy abstraction.
- Use Spor as a UX/product reference for branching, not as a dependency unless its code proves a clear advantage.

### Phase 4 — Publish and integrate
- Publish SDK packages only after API stability, tests, licence notices and documentation are complete.
- Keep Strata Studio as the first reference consumer.
- Document storage guarantees, snapshot consistency, compatibility and threat model.

## Acceptance criteria

- Core package imports without React, Vite or browser globals.
- Storage adapter can be replaced without changing snapshot lifecycle code.
- A complete workspace can be saved, restored and round-tripped through `.strata` without data loss.
- Invalid or unsupported archives are rejected before mutating live workspace state.
- Hash verification detects modified content.
- Failed writes/restores leave the last known-good state intact.
- Tests cover migrations, quota errors, blocked IndexedDB upgrades and localStorage fallback.
- All reused source has preserved copyright and licence notices.
- Benchmarks compare full snapshots, patches and content-addressed storage on representative Strata workspaces.

## Explicit non-goals

- Do not replace the `.strata` format with Yjs updates, JSON Patch or a vendor-specific archive.
- Do not add CRDT complexity for the existing single-user workflow.
- Do not copy entire repositories into Strata.
- Do not claim conformance, production readiness or benchmark wins until tests are run and results are recorded.
