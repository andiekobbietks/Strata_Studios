# Changelog

All notable changes to Strata Studio are documented here. The format follows Keep a Changelog and version numbers follow Semantic Versioning 2.0.0, interpreted through the TKS policy in [docs/VERSIONING.md](docs/VERSIONING.md).

## [Unreleased]

### Added
- TKS release discipline: explicit SemVer classification, complete release-note requirements, compatibility and migration guidance, and verified-tag release gates.

### Changed
- Release readiness is distinguished from a package-manifest version or an unverified Git tag.

### Known limitations
- The UKIPO compliance upgrade is not yet release-complete: the NCL 13-2026 normalized terms dataset remains empty/unreconciled in the committed branch, and the latest quality and source-archive workflows failed. Do not describe the UKIPO work as complete or create a release tag for it until the source import, reconciliation, tests, and production build pass.
