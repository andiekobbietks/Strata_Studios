# OpenCode CLI setup and GitHub ClickOps runbook

This document is the human-readable companion to the repository's root `AGENTS.md` and the project-local OpenCode skill at `.opencode/skills/strata-maintenance/SKILL.md`.

## 1. What OpenCode will discover

OpenCode supports repository-level agent instructions and project-local Agent Skills. This repository uses:

- `AGENTS.md` — always-on repository guidance, read when OpenCode starts work in this project.
- `.opencode/skills/strata-maintenance/SKILL.md` — on-demand workflow for Git/GitHub, issues/PRs, CI, UKIPO/WIPO backlog, ClickOps and SemVer.
- `docs/agents/OPENCODE_CLICKOPS.md` — detailed human/agent operating runbook.

The skill uses the required YAML frontmatter (`name` and `description`) and its directory name matches the skill ID. OpenCode discovers project skills under `.opencode/skills/<skill-name>/SKILL.md`; the agent can load it with `@strata-maintenance` or its built-in skill selector.

No custom `opencode.json` is required for this basic setup. Keep the skill in the project directory so it travels with Git and is available to every collaborator who clones the repository.

### Start a session

From the repository root:

```sh
opencode
```

Then ask the agent to read `AGENTS.md` and load `@strata-maintenance` before continuing GitHub maintenance. To check the available skills, use the OpenCode skill listing/debug command supported by the installed CLI version; current versions document `opencode debug skill`.

## 2. Does OpenCode have Git built in?

OpenCode provides a coding-agent environment with terminal/tool access and Git-aware workflows. The agent can run the normal Git CLI commands in the project terminal, for example:

```sh
git status
git diff
git log
git switch
git add
git commit
git push
```

The important distinction is:

- Git is the version-control system and local executable.
- OpenCode is the agent interface that can use terminal tools and repository instructions.
- GitHub is the hosted remote service for pull requests, issues, labels, Actions and permissions.
- The `gh` CLI is an optional GitHub command-line client; it is not the same thing as Git.

OpenCode does not bypass GitHub authentication, repository permissions, branch protection or required checks. Confirm tools and permissions before attempting remote actions:

```sh
git --version
git status --short --branch
git remote -v
gh --version
gh auth status
```

If `gh` is unavailable, the agent may still make local Git commits and push through an authenticated Git remote, or use a connected GitHub integration. If neither route is authenticated, it must prepare the changes and document the required human ClickOps rather than claim remote work succeeded.

## 3. Repository label taxonomy

Retain GitHub's existing type labels (for example `bug` and `enhancement`). Add these dimensions only once the repository labels have been created:

| Dimension | Exact label | Meaning |
|---|---|---|
| Area | `area:ukipo` | UKIPO application workflows, rules and guidance |
| Area | `area:wipo` | WIPO Nice Classification sources and data |
| Area | `area:ci` | CI, tests, builds and automation |
| Area | `area:documents` | PDFium, source archive, files and export packs |
| Priority | `priority:high` | Blocks a milestone or important dependent work |
| Priority | `priority:medium` | Planned work with a manageable dependency |
| Priority | `priority:low` | Useful improvement not currently blocking delivery |
| Status | `status:blocked` | Cannot proceed until a named dependency is resolved |
| Status | `status:ready` | Defined and ready to start |
| Status | `status:in-progress` | Actively being implemented |

Apply one label from each dimension to each active issue. Keep type labels in addition; do not replace `bug` or `enhancement` with area labels. Change status when work changes state. A blocked issue should name the blocking issue or external evidence in its body.

### Suggested colour palette

Colours are optional; consistency matters more than exact hex values.

| Group | Suggested colour | Example |
|---|---|---|
| Area | Distinct muted hues per area | `area:ci` slate, `area:wipo` blue, `area:ukipo` purple, `area:documents` teal |
| Priority | High red, medium amber, low grey | `priority:high` |
| Status | Blocked red, ready green, in-progress blue | `status:blocked` |

## 4. GitHub web ClickOps: create labels

A user with repository **Admin** permission should:

1. Open https://github.com/andiekobbietks/Strata_Studios
2. Select **Issues**.
3. Open **Labels**.
4. Select **New label**.
5. Enter the exact label name, description and optional colour from the tables above.
6. Save the label.
7. Repeat for all ten labels.
8. Return to the issue list and open each issue.
9. In the issue's right-hand sidebar, use **Labels** to select the matching area, priority and status.
10. Reopen the issue or refresh it to confirm the labels persisted.

If the Labels tab is not visible, check repository permissions and GitHub's current UI layout. Do not delete or rename existing default labels as part of this task.

### Suggested issue assignments

These are the initial planning assignments from the handoff. Re-check dependencies and current state before applying them.

| Issue | Area | Priority | Status | Type label to retain |
|---|---|---|---|---|
| #8 Restore CI | `area:ci` | `priority:high` | `status:ready` | `bug` |
| #9 Import NCL data | `area:wipo` | `priority:high` | `status:blocked` until CI/import diagnostics allow verified execution | `bug`, `enhancement` as appropriate |
| #10 Class headings/notes | `area:wipo` | `priority:medium` | `status:blocked` on #9 for final data reconciliation | `enhancement` |
| #11 UKIPO accepted terms | `area:ukipo` | `priority:high` | `status:ready` | `enhancement` |
| #12 Fees/rules | `area:ukipo` | `priority:high` | `status:blocked` pending official source verification | `enhancement` |
| #13 TM3/DF2A persistence and exports | `area:documents` | `priority:high` | `status:blocked` pending CI/security/source design | `enhancement` |
| #14 PDFium/source library | `area:documents` | `priority:medium` | `status:blocked` pending CI/source archive verification | `bug`, `enhancement` |

Do not label #9 blocked forever merely because #8 exists: once CI is diagnosable, update #9 to `status:ready` or `status:in-progress` if it can proceed independently.

## 5. GitHub CLI alternative

If GitHub CLI is installed and authenticated with sufficient repository permissions, labels can be created and issues labelled from a terminal. First check authentication:

```sh
gh auth status
```

Create labels (re-running an existing label may report that it already exists; inspect before treating that as a failure):

```sh
gh label create "area:ukipo" --description "UKIPO application workflows, rules and guidance" --color "7057FF" --force
gh label create "area:wipo" --description "WIPO Nice Classification sources and data" --color "1D76DB" --force
gh label create "area:ci" --description "CI, tests, builds and automation" --color "57606A" --force
gh label create "area:documents" --description "PDFium, source archive, files and export packs" --color "0E8A7D" --force
gh label create "priority:high" --description "Blocks a milestone or important dependent work" --color "D73A4A" --force
gh label create "priority:medium" --description "Planned work with a manageable dependency" --color "FBCA04" --force
gh label create "priority:low" --description "Useful improvement not currently blocking delivery" --color "C5DEF5" --force
gh label create "status:blocked" --description "Cannot proceed until a named dependency is resolved" --color "B60205" --force
gh label create "status:ready" --description "Defined and ready to start" --color "0E8A16" --force
gh label create "status:in-progress" --description "Actively being implemented" --color "1D76DB" --force
```

Apply labels (GitHub CLI's `--add-label` appends labels and preserves existing type labels):

```sh
gh issue edit 8 --add-label "area:ci,priority:high,status:ready"
gh issue edit 9 --add-label "area:wipo,priority:high,status:blocked"
gh issue edit 10 --add-label "area:wipo,priority:medium,status:blocked"
gh issue edit 11 --add-label "area:ukipo,priority:high,status:ready"
gh issue edit 12 --add-label "area:ukipo,priority:high,status:blocked"
gh issue edit 13 --add-label "area:documents,priority:high,status:blocked"
gh issue edit 14 --add-label "area:documents,priority:medium,status:blocked"
```

Verify:

```sh
gh label list
gh issue view 8
gh issue view 9
gh issue view 10
gh issue view 11
gh issue view 12
gh issue view 13
gh issue view 14
```

If a label already exists, inspect its description and colour rather than silently overwriting a repository convention.

## 6. PR and issue workflow

- One issue describes one independently understandable problem.
- One PR should deliver one coherent outcome and link to its issue.
- Use `Closes #N` only when the PR meets all acceptance criteria; otherwise use `Refs #N`.
- A PR description should state problem, scope/non-goals, implementation, tests with exact results, evidence, risks, limitations and follow-up issues.
- Keep the existing broad PR #7 intact; do not split its commit history mechanically.
- Do not merge PR #7 or any other PR without explicit user approval.
- Do not create empty PRs.

## 7. SemVer policy for this repository

Keep software version and maturity label separate.

- MAJOR: incompatible public API changes.
- MINOR: backward-compatible functionality.
- PATCH: backward-compatible fixes.
- Before 1.0.0, public APIs are unstable; describe breaking changes clearly.
- Do not bump `package.json`, create tags or publish releases without an approved release proposal.
- A release proposal must inspect the previous tag, merged changes, package metadata and changelog; explain the recommended bump and provide enriched notes for features, fixes, breaking/migration notes, known limitations and linked issues/PRs.
- Pre-alpha is the current maturity state in the handoff; do not infer Alpha from a SemVer value.

## 8. Current project handoff

Read `AGENTS.md` and `docs/ukipo/COMPLIANCE_IMPLEMENTATION_STATUS.md` for the current snapshot. At the time this runbook was created:
- PR #7 was open and not approved for merge.
- Issues #8–#14 existed.
- The WIPO generated term JSON was an empty placeholder and must not be represented as complete.
- CI workflow failures had not been diagnosed because job logs could not be retrieved.
- The project maturity was Pre-alpha.

A future agent must query GitHub for current facts before changing these statuses. Update the status report and this runbook only when new evidence is available.

## 9. Official OpenCode documentation

- Skills discovery and format: https://opencode.ai/docs/skills
- OpenCode GitHub repository: https://github.com/anomalyco/opencode
