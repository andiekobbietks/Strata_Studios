# TKS semantic versioning policy

This policy adapts the release discipline already used in the TKS repositories. It applies to Strata Studio and is intended to be reusable across TKS-owned software repositories.

## Version format

Use Semantic Versioning 2.0.0: `MAJOR.MINOR.PATCH[-PRERELEASE][+BUILD]`.

- **MAJOR**: incompatible public API, data format, plugin, CLI, export, or persisted-project contract change after the project reaches 1.0.0.
- **MINOR**: backward-compatible functionality, capability, workflow, supported format, or public interface addition.
- **PATCH**: backward-compatible defect correction, security fix, performance correction, or documentation-only correction.
- **Pre-release**: use identifiers such as `0.4.0-alpha.1`, `0.4.0-beta.2`, or `1.0.0-rc.1` for builds not yet generally available. Pre-releases sort below the corresponding final version.
- **Build metadata**: may identify a build, but must not be used to communicate release precedence.

### The 0.x rule

Before 1.0.0, the public contract is not yet guaranteed stable. To keep decisions predictable:

- MINOR increments for new functionality and for breaking changes.
- PATCH increments only for fixes and documentation changes.
- Do not use a PATCH increment to disguise a breaking change.
- 1.0.0 requires an explicit stability gate: documented public contracts, compatibility tests, migration guidance, and maintainer approval.

For example, from 0.3.4: a feature becomes 0.4.0; a breaking contract change also becomes 0.4.0 with a prominent BREAKING CHANGE note; a bug fix becomes 0.3.5.

## TKS release record

Every release must have a matching changelog section and annotated Git tag named `vX.Y.Z`. A GitHub Release must point to that tag. Never create a tag for an untested or unreconciled build.

Every version's notes must explain:

1. **Release summary** — what this version is for and its user-visible outcome.
2. **Change classification** — major, minor, or patch, with the reason.
3. **Added** — new user-visible capabilities and relevant paths/interfaces.
4. **Changed** — behaviour, defaults, dependencies, workflows, or contracts that changed.
5. **Fixed** — defects and the impact of each fix.
6. **Deprecated / Removed** — affected surface, replacement, and removal timeline.
7. **Security** — security-relevant changes and required operator action.
8. **Compatibility** — supported runtimes, APIs, file formats, data migrations, and backward/forward compatibility.
9. **Migration** — ordered steps, commands, backups, rollback route, and any manual action.
10. **Verification** — exact test/build/security checks and their actual pass/fail state.
11. **Known limitations** — unresolved issues that materially affect use.
12. **Attribution** — contributors and source/data attribution where required.

Do not invent details to fill a section. Use "None" or "Not applicable" where appropriate and explicitly label unverified checks.

## Release decision procedure

1. Inspect commits and merged pull requests since the previous release tag.
2. Identify the highest-impact change; breaking changes take precedence over features, which take precedence over fixes.
3. Select exactly one SemVer increment using the rules above. Explain why lower increments are incorrect.
4. Update the package/application version and all lockstep version files.
5. Add the complete version section to `CHANGELOG.md`; do not leave the release notes until after tagging.
6. Run tests, type checks, production build, dependency/security checks, and format-specific validation.
7. Confirm clean working tree, no unresolved conflicts, and no secrets or generated credentials.
8. Create an annotated `vX.Y.Z` tag on the exact verified release commit; publish a GitHub Release with the matching notes.
9. Verify the tag target, release URL, checksums/artifacts, and that no unintended commits sit between the release commit and tag.

A version bump in a manifest is not itself a release. A tag without matching notes and a GitHub Release is not a completed release.

## Repository-specific safeguards

- Applications with persisted project files must version the file format independently from the application version where appropriate.
- Monorepos must state whether packages share one version or have independent versions. Never silently desynchronise lockstep packages.
- Public APIs and generated OpenAPI/schema files must be updated with compatibility tests and migration notes.
- Compliance/legal datasets must record source edition, effective date, checksum, retrieval date, reconciliation state, and attribution. A version must not claim complete compliance while required source data or tests are missing.
- Forks and vendored upstream projects must retain upstream versioning and licensing conventions unless the repository is intentionally maintained as a separately versioned product.

## Changelog format

Use Keep a Changelog headings: Added, Changed, Deprecated, Removed, Fixed, Security. Each bullet should state the user impact, not merely the file changed. Include a `BREAKING CHANGE:` paragraph for every incompatible change.

## TKS release checklist

- [ ] Change scope and compatibility reviewed
- [ ] Correct MAJOR/MINOR/PATCH decision documented
- [ ] Version manifests and lockfiles aligned
- [ ] Complete release notes written and reviewed
- [ ] Migration and rollback guidance included where needed
- [ ] Automated checks actually passed
- [ ] No unresolved conflicts or unreviewed generated data
- [ ] Annotated `vX.Y.Z` tag targets the verified commit
- [ ] GitHub Release matches the tag and changelog
- [ ] Post-release tag, artifact, and documentation links verified
