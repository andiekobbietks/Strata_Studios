---
name: tks-release-discipline
description: Apply TKS SemVer decisions, maintain complete version notes, and verify tags/releases. Use whenever code, APIs, data formats, dependencies, docs, or product behaviour changes.
---

# TKS Release Discipline

Read `docs/VERSIONING.md`, `CHANGELOG.md`, repository instructions, and package manifests before changing a version.

## Required workflow

1. Inventory the default branch, current release tag, package versions, lockfiles, changelog, workflows, and public contracts.
2. Classify every meaningful change. Use MAJOR for incompatible contracts after 1.0.0, MINOR for backward-compatible features, PATCH for compatible fixes. Before 1.0.0, use MINOR for features and breaking changes, PATCH for fixes/docs.
3. Record the decision and rationale in the version notes. Never guess a version from commit count or date.
4. Write complete, user-centred notes with Added, Changed, Fixed, Deprecated, Removed, Security, compatibility, migration/rollback, verification, and known limitations as applicable.
5. Align every version-bearing manifest and lockfile. For monorepos, follow the declared shared/independent package strategy.
6. Run the repository's actual tests, typecheck, production build, security/dependency checks, and relevant data-format validations. Report unavailable checks as unverified, never passed.
7. Do not tag or publish a failed, queued, incomplete, or unverified build. Do not describe a manifest bump as a release.
8. With explicit release authorisation, create an annotated `vX.Y.Z` tag on the verified commit and a matching GitHub Release. Verify both point to the same commit and include the complete notes.
9. Check the final diff, branch divergence, merge conflicts, and release artefacts.

## TKS notes quality bar

For every version, explain the release purpose, SemVer class and rationale, user impact, compatibility, migration steps, rollback, test evidence, known limitations, and attribution. Include exact commands where operators need to act. Do not claim a test passed unless its output confirms success.

## Safety

- Never force-push, rewrite published tags, or delete a release to hide a mistake.
- Never tag an unverified commit.
- Preserve upstream conventions in forks and vendored repositories.
- Treat legal/compliance datasets as incomplete until source edition, checksums, reconciliation, and tests are verified.
- Stop and document blockers rather than manufacturing release readiness.
