# Restore Engine Programme

## Purpose

Build an independently implemented, framework-independent Strata restore engine and SDK. Existing upstream repositories are read-only research references. Strata will implement the required behaviours using its existing TypeScript/Vite/IndexedDB/ZIP stack, without adding runtime dependencies from the reference projects.

## Planning references

The primary project-structure reference is [AgentSON](https://github.com/andiekobbietks/AgentSON), inspected on its default `master` branch. It demonstrates a mature spec-led repository pattern: a project charter, versioned schemas, architecture decision records, contributor/security/governance documents, a roadmap, changelog, status vocabulary, CI, examples, tests and citation metadata. Strata should adopt the relevant documentation and traceability practices without copying AgentSON's domain model or Python implementation.

The governance reference is [AKTOps Repository Template](https://github.com/andiekobbietks/aktops-repo-template): SOP-style governance, branch rulesets, PR checklists, security review, dependency hygiene and auditable acceptance criteria. AKTOps is a compact governance template, not the most comprehensive application repository. The two references serve different purposes: AgentSON informs spec-led project structure; AKTOps informs repository governance.

## Current Strata baseline

Existing implementation to preserve and stabilise:
- `src/utils/strataPackageFormat.ts`: portable ZIP-based `.strata` package serialization.
- `src/utils/strataIndexedDb.ts`: browser persistence and restore-point storage.
- `src/utils/strataDiffEngine.ts`: snapshot comparison.
- `src/components/RestorePointModal.tsx`: restore-point UI.

Before refactoring, establish a passing baseline and ensure restore/package tests actually run in CI. Existing source presence is not proof of production readiness.

## Read-only upstream research and fork work

| Project | Upstream | Research purpose | Fork status |
|---|---|---|---|
| Yjs | https://github.com/yjs/yjs | Snapshot semantics, history and future collaboration considerations | Not created; tracked by issue #57 |
| Travels | https://github.com/mutativejs/travels | Patch-based history and undo/redo concepts | Not created; tracked by issue #58 |
| idb-vfs | https://github.com/cttricks/idb-vfs | IndexedDB, immutable versions and content addressing | Not created; tracked by issue #59 |
| StateKeeper | https://github.com/ersinkoc/StateKeeper | Pluggable history strategies | Not created; tracked by issue #60 |
| Spor | https://github.com/emprcl/spor | Project checkpoints and branching | Not created; tracked by issue #61 |

Forks are for read-only inspection and provenance tracking. They are not a source-code import strategy. The GitHub connector currently available for this programme does not expose a fork operation, so these five forks still require creation through GitHub's normal Fork UI or an authorised GitHub API workflow. Pin exact upstream commit SHAs and verify each repository's current LICENSE, NOTICE and file-level headers before relying on any licence statement.

## Architecture target

- `@strata/core`: pure TypeScript contracts and snapshot/history orchestration. No React or browser globals.
- `@strata/storage-indexeddb`: native IndexedDB adapter, atomic writes, migrations, quota/error handling and content-addressed blobs.
- `@strata/format`: versioned .strata manifest, schema validation, safe ZIP import/export, integrity and compatibility.
- Strata Studio adapter: maps existing workspace domain state to and from the generic engine.

Internal history should not require ZIP creation for every checkpoint. The .strata archive remains the portable interchange and archival boundary.

## Epics and issue register

### Research and architecture
- #33 Audit Yjs snapshot/history.
- #54 Audit Travels patch history.
- #55 Audit idb-vfs storage.
- #56 Audit StateKeeper and Spor.

### Read-only upstream forks
- #57 Yjs.
- #58 Travels.
- #59 idb-vfs.
- #60 StateKeeper.
- #61 Spor.

### Core engine
- #62 Snapshot contracts.
- #63 Snapshot creation and identity.
- #64 Native patch history and undo/redo.
- #65 Checkpoint branching and navigation.
- #66 Diff, restore orchestration and integrity interfaces.

### Storage
- #67 IndexedDB adapter.
- #68 Atomic persistence.
- #69 Migrations, quota and storage failure handling.
- #70 Content-addressed storage.

### Format and compatibility
- #71 Manifest/schema validation.
- #72 Safe .strata import/export.
- #73 Format compatibility and migrations.
- #74 Archive integrity and malformed-input rejection.

### Studio integration
- #75 Workspace adapter.
- #76 Restore/checkpoint UI.
- #77 Import/export/recovery integration.

### Quality and SDK release
- #78 Snapshot/storage contract tests.
- #79 Corruption/failure/recovery tests.
- #80 Benchmarks.
- #81 SDK documentation and release preparation.

The canonical issue list is the above set. Any earlier duplicate tickets created during initial issue seeding should be closed as duplicates; do not use duplicate issues for planning.

## Dependency order

1. Complete research and baseline audit.
2. Define core contracts and test strategy.
3. Implement snapshot identity and history.
4. Implement IndexedDB adapter and durable transaction semantics.
5. Harden .strata format boundaries and compatibility.
6. Integrate Studio adapter and UI.
7. Complete contract/failure tests and benchmarks.
8. Publish SDK only after API, security and compatibility review.

Forking is parallel research setup, not a blocker for implementing independent Strata contracts.

## Engineering and governance requirements

Every ticket must have:
- Problem statement and bounded scope.
- Explicit acceptance criteria.
- Test plan covering normal and failure paths.
- Dependency and security impact assessment.
- A focused PR linked to the issue.
- CI evidence before closure.

Rules:
- No upstream source copied without a separate file-level provenance and licence decision.
- No new third-party runtime dependency without an explicit architecture decision.
- Preserve third-party notices where any code or dependency is actually incorporated.
- Never label an untested implementation production-ready.
- Imports must be validated before mutating live workspace state.
- Restore must be atomic or recoverable to the last known-good state.
- Hashes verify integrity, not authorship or legal ownership.

## Project board status

All canonical tickets are created as GitHub issues and currently enter the Backlog status. The available GitHub integration does not expose GitHub Projects v2 create/update operations, so it cannot create or configure a native project board, views, fields or automation. Use the issues as the authoritative backlog until a native Project is created and linked to this repository.

## Release gates

- Core is importable without React, Vite or browser globals.
- Storage adapter is replaceable without changing core lifecycle APIs.
- Workspace save/restore and .strata round-trip preserve all supported fields.
- Invalid archives are rejected before live state mutation.
- Integrity verification detects modified assets.
- Failed writes/restores preserve the last known-good state.
- Tests cover migrations, quota errors, blocked IndexedDB upgrades and storage denial.
- Benchmarks are reproducible and include representative workspaces.
- SDK API and compatibility policy are documented before publication.
