---
name: strata-maintenance
description: Continue and maintain the Strata Studio repository safely across OpenCode sessions. Use for Git/GitHub workflow, issues and PRs, ClickOps labels, CI diagnosis, UKIPO/WIPO compliance backlog, SemVer and agent handoffs.
compatibility: OpenCode CLI with Git available; GitHub CLI or an authenticated GitHub integration is optional.
metadata:
  project: Strata_Studios
  maturity: pre-alpha
---

# Strata Studio Maintenance Skill

Use this skill when asked to continue unfinished work, prepare GitHub issues/PRs, apply repository labels, diagnose CI, work on UKIPO/WIPO compliance, prepare commits, or manage versions/releases.

## 1. Establish ground truth before acting

From the repository root:

```sh
git status --short --branch
git branch --show-current
git log -5 --oneline --decorate
git remote -v
git --version
```

Do not discard or overwrite uncommitted changes. If GitHub CLI is available:

```sh
gh --version
gh auth status
```

Do not expose tokens or credential material. If GitHub CLI is unavailable, use the connected GitHub integration if available; otherwise prepare a precise ClickOps runbook and report the limitation.

Read `AGENTS.md`, `README.md`, `docs/ukipo/COMPLIANCE_IMPLEMENTATION_STATUS.md`, and relevant subsystem documentation. Verify live branch, PR, issue, label and workflow state rather than assuming the handoff snapshot remains current.

## 2. Current Strata handoff snapshot

Repository: `andiekobbietks/Strata_Studios`

Integration branch: `feat/ukipo-compliance-v2`

Existing integration PR: #7  
https://github.com/andiekobbietks/Strata_Studios/pull/7

Follow-up issues:
- #8 — Diagnose and restore failing CI workflows.
- #9 — Import and reconcile official WIPO NCL 13-2026 master data.
- #10 — Normalize NCL class headings and explanatory notes.
- #11 — Integrate UKIPO-specific accepted goods/services terms separately from WIPO data.
- #12 — Verify and approve effective-dated fees and rules.
- #13 — Complete TM3/DF2A persistence, secure files and export packs.
- #14 — Verify PDFium source-library rendering and archive workflow.

Historical integration head at time this handoff was written: `f89cae532a26cccaa7237a20047cc0c7e9b037e8`. This is a snapshot only; inspect the current branch head before any write.

Known blockers at handoff:
- WIPO normalized JSON was still an empty placeholder (`completeTerms=false`, `reconciled=false`, `terms=[]`).
- Import workflow runs failed; previous log retrieval returned 404, so the failure cause was unknown.
- WIPO class headings/explanatory notes had not been normalized.
- UKIPO-specific accepted/pre-approved terms were not integrated.
- Fee/rule candidates still needed official source verification and human approval.
- Secure persistence and complete TM3/DF2A export packs were outstanding.
- PDFium browser rendering and full source archive population were unverified.
- Project maturity remained Pre-alpha.
- PR #7 must not be merged without explicit user approval.

Always re-check all these facts. Update this skill or its references when the repository state changes materially.

## 3. Git workflow and commit discipline

1. Inspect status and diff before editing.
2. Keep one coherent objective per branch/PR.
3. Use issue-linked branch names such as `fix/8-ci-diagnostics`, `feat/9-wipo-ncl-import`, or `docs/14-pdfium-browser-qa`.
4. Stage explicit file paths; avoid staging unrelated or sensitive files.
5. Run `git diff --check`, relevant tests, then broader project checks where feasible.
6. Commit with a conventional message, e.g. `fix(ci): diagnose workflow runner failure (#8)`.
7. Push only to the intended branch and only after confirming remote/authentication.
8. Open a PR linking the issue (e.g. `Closes #8` only when the PR genuinely completes it). If partial, use `Refs #8`.
9. Include exact commands and actual results in the PR body.
10. Never force-push, merge, release, or tag without explicit user approval.

Do not split the 99-commit/43-file integration PR's history mechanically. Use focused follow-up PRs for genuinely separable remaining work.

## 4. GitHub issue and PR taxonomy

Use these dimensions if labels exist:

**Area (choose one):**
- `area:ukipo`
- `area:wipo`
- `area:ci`
- `area:documents`

**Priority (choose one):**
- `priority:high`
- `priority:medium`
- `priority:low`

**Status (choose one):**
- `status:blocked`
- `status:ready`
- `status:in-progress`

Retain issue-type labels such as `bug` and `enhancement`. Avoid assigning two values from the same dimension. Do not assume these custom labels exist. Verify with GitHub's label list first.

### Label ClickOps runbook

If an authenticated agent cannot create labels:
1. Open the repository: https://github.com/andiekobbietks/Strata_Studios
2. Select **Issues**.
3. Open **Labels** (the label-management view).
4. Select **New label**.
5. Create each label using the exact spelling above, a clear contrasting colour and a concise description.
6. Save each label.
7. Return to each issue and use the Labels control in the right sidebar to apply the matching area, priority and status.
8. Confirm labels are visible after saving.
9. Do not delete or rename existing GitHub defaults without explicit approval.

Suggested descriptions:
- `area:ukipo`: UKIPO trade mark/design workflows, rules and guidance.
- `area:wipo`: WIPO Nice Classification data, XML imports and reconciliation.
- `area:ci`: CI, test, build and automation reliability.
- `area:documents`: PDFium, source archives, file handling and exports.
- `priority:high`: Blocks a milestone or important dependent work.
- `priority:medium`: Planned work with a manageable dependency.
- `priority:low`: Useful improvement not currently blocking delivery.
- `status:blocked`: Cannot proceed until a named dependency is resolved.
- `status:ready`: Defined and ready to start.
- `status:in-progress`: Actively being implemented.

Suggested issue mapping (re-evaluate against live dependency state):
- #8: `area:ci`, `priority:high`, `status:ready`, retain `bug`.
- #9: `area:wipo`, `priority:high`, `status:blocked` until CI/import diagnostics allow a verified import, retain `bug`/`enhancement` as appropriate.
- #10: `area:wipo`, `priority:medium`, `status:blocked` on #9, retain `enhancement`.
- #11: `area:ukipo`, `priority:high`, `status:ready`, retain `enhancement`.
- #12: `area:ukipo`, `priority:high`, `status:blocked` until official source verification is available, retain `enhancement`.
- #13: `area:documents`, `priority:high`, `status:blocked` on CI/security/source design, retain `enhancement`.
- #14: `area:documents`, `priority:medium`, `status:blocked` pending CI/source archive verification, retain existing type labels.

Only report labels as created/applied after reading back the repository label list and issue records.

## 5. CI diagnosis

For each failed workflow:
1. Fetch the latest run associated with the current branch head.
2. Fetch jobs, step names, conclusions, annotations and artifacts.
3. Re-run only after recording the previous run ID and commit SHA.
4. Identify the first failing step from logs. A failed workflow without readable logs is an unknown failure, not a diagnosed dependency issue.
5. Fix the root cause; never use `continue-on-error`, `|| true`, skip flags or weakened assertions to manufacture green checks.
6. Verify all required checks on the resulting PR head.

If GitHub log endpoints return 404, try the GitHub Actions UI, downloadable artifacts, a fresh rerun, or local reproduction. Record the limitation and request a human to retrieve logs if no permitted route works.

## 6. WIPO and UKIPO integrity rules

- Preserve raw official WIPO archives and record source URL, retrieval date, byte size and SHA-256.
- NCL 13-2026 is the relevant edition in the handoff, but re-check current official WIPO sources before future imports.
- Reconcile class coverage, six-digit basic numbers, language-specific master indications, synonyms, duplicates and missing/extra records.
- Never set `completeTerms=true` or `reconciled=true` unless generated from actual source data and all reconciliation gates pass.
- Keep WIPO classification indications distinct from UKIPO accepted/pre-approved terms.
- Keep class headings and explanatory notes traceable to their source XML, language and edition.
- Candidate fee/rule values remain inactive until exact source versions/checksums and human approval are recorded.
- A green check means only that configured checks passed; it is not a legal conclusion.
- Do not claim that Strata submits applications.

## 7. Semantic versioning and release notes

Follow SemVer 2.0.0 and keep it separate from maturity labels:
- MAJOR: incompatible public API changes.
- MINOR: backward-compatible functionality.
- PATCH: backward-compatible fixes.
- Pre-1.0 versions (e.g. 0.y.z) signal unstable public APIs; document breaking changes clearly.

Before any version bump:
1. Inspect package metadata, existing tags and changelog conventions.
2. Summarize merged changes since the previous release.
3. Recommend a bump and explain the compatibility reasoning.
4. Draft release notes including features, fixes, breaking/migration notes, known limitations, security notes and issue/PR references.
5. Ask for approval before changing version, creating tags or publishing releases.
6. Never create a tag for unmerged work or failing release gates.

## 8. PR quality template

Every implementation PR should include:
- **Problem / issue link**
- **Scope and non-goals**
- **Implementation**
- **Tests run** (exact commands and real results)
- **Evidence** (logs, checksums, screenshots or generated reports as appropriate)
- **Risk and rollback**
- **Known limitations**
- **Follow-up issues**
- **Release/maturity impact** (do not advance maturity without all gates)

Use `Closes #N` only if the PR fully meets the issue acceptance criteria. Otherwise use `Refs #N`.

## 9. Session handoff

Before ending a session, update relevant status documentation with:
- current branch and commit SHA,
- files changed,
- checks actually run,
- issues/PRs changed,
- unresolved blockers and evidence,
- exact next action.

Never store secrets, access tokens, personal applicant data or confidential client files in the handoff.