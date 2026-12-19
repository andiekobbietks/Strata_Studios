# Strata Studio — Agent Instructions

These instructions apply to every coding agent working in this repository, including OpenCode CLI, OpenCode-compatible agents, and human-assisted coding workflows.

## First actions in every session

1. Run `git status --short --branch` and preserve all pre-existing user changes. Never reset, clean, force-push, or overwrite uncommitted work.
2. Read this file completely.
3. Read `README.md`, especially project maturity/release gates and testing instructions.
4. Read `docs/ukipo/COMPLIANCE_IMPLEMENTATION_STATUS.md` before changing compliance code.
5. Read `docs/ukipo/UKIPO_COMPLIANCE_UPGRADE_SPEC.md` and the relevant subsystem policy before changing UKIPO/WIPO logic.
6. Load the `strata-maintenance` skill when the task concerns GitHub issues/PRs, ClickOps, CI, release/versioning, handoff, or continuing unfinished repository work.
7. Inspect the current branch, latest commit, open PRs/issues and CI results. Do not rely on stale handoff notes when live repository state is available.

## Current verified project position

- Project maturity: **Pre-alpha**. Do not promote it to Alpha/Beta/Stable based on a successful commit, merge, or isolated test.
- The UKIPO compliance work is not complete. The WIPO NCL 13-2026 generated term dataset was last verified as an empty placeholder with `completeTerms=false` and `reconciled=false`.
- WIPO Nice indications are not equivalent to UKIPO pre-approved/accepted goods and services terms.
- Fee/rule data remains subject to source verification and human approval.
- TM3/DF2A secure persistence, full export packs, source archive population and PDFium browser verification have outstanding work.
- PR #7 is the broad integration PR. Do not merge it without explicit user approval and passing required checks.
- Issues #8–#14 track follow-up work. Verify their current state before acting.
- The issue-label taxonomy is documented in `docs/agents/OPENCODE_CLICKOPS.md`; repository labels may not yet exist. Never claim a label was created or applied unless GitHub confirms it.

These are a starting snapshot, not immutable facts. Re-check the live repository and update the documentation when verified evidence changes.

## Engineering and evidence rules

- Prefer small, coherent, independently testable changes. One issue should describe one problem; one PR should deliver one reviewable outcome. Do not create empty PRs or split history mechanically.
- Link each implementation PR to its issue and include problem, approach, tests, evidence, limitations and remaining work.
- Never silence failing checks, weaken tests, mark a workflow green by skipping work, or describe an unknown CI failure as diagnosed.
- Run the narrowest relevant tests, then the repository's full lint/test/build gates where feasible. Record exact commands and results. If a command cannot run, state why.
- Keep source provenance, retrieval date, edition, checksums, effective dates and review state for legal/compliance source data.
- Candidate rules must not become active until the required human source review and approval is recorded.
- A validation pass is not legal advice and does not guarantee acceptance, registrability, ownership, authorship, novelty or filing success.
- Strata Studio does not submit applications to UKIPO. Do not imply that it does.
- A SHA-256 hash establishes byte integrity only; it does not prove authorship, identity, ownership or creation date.
- Never invent source data, term counts, test results, approvals, workflow diagnoses, issue labels, tags, commits, PRs or releases.

## Git and GitHub safety

- OpenCode can use the repository's Git executable through its terminal tools. Confirm `git --version`, `git status`, current branch and remotes before operating. Git availability does not grant GitHub permissions or bypass authentication.
- Use the GitHub CLI (`gh`) only if installed and authenticated; check with `gh auth status`. Never print, copy into chat, commit, or log credentials/tokens.
- Before committing, inspect `git diff --check`, `git diff`, and `git status`. Stage explicit paths rather than `git add .` when unrelated changes may exist.
- Use conventional commit messages where practical: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `build:`, `ci:`, `chore:`.
- Never force-push, rewrite shared history, delete branches, merge PRs, publish releases, or create version tags without explicit user authorisation.
- Never merge PR #7 without explicit approval from the user, even if it becomes mergeable.
- Preserve existing user work and stop to ask if the target branch has unexpected changes or a non-fast-forward conflict.

## Issue labels

Use the label taxonomy documented in `docs/agents/OPENCODE_CLICKOPS.md`. Retain GitHub's issue-type labels such as `bug` and `enhancement`; add one area, one priority and one status label where the labels exist. Do not create a competing vocabulary or label every issue with multiple values from the same group.

## Semantic versioning

- Keep project maturity (Pre-alpha/Alpha/Beta) separate from package SemVer.
- Follow SemVer 2.0.0: MAJOR for incompatible public API changes, MINOR for backward-compatible functionality, PATCH for backward-compatible fixes. Before 1.0.0, the public API is unstable; document breaking changes and avoid implying stability.
- Do not bump versions or create tags automatically as part of routine commits. Propose the bump, explain why, update changelog/release notes and obtain approval before tagging/releasing.
- Every release note should explain user-visible changes, migration/breaking changes, fixes, known limitations and relevant issue/PR links.

## Completion report

At the end of work, report:
1. Files changed and commit/PR links (if any).
2. Exact checks run and pass/fail/not-run status.
3. What is actually verified versus inferred or still unknown.
4. Issues/PRs updated and any permissions that blocked work.
5. Remaining blockers and the next smallest useful action.

Do not say "finished", "fixed", "merged", "released" or "verified" beyond the evidence available.