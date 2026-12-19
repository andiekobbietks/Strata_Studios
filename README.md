# Strata Studio

**Editable Vector Layer, Hand-Drawing Restoration, Interiors & Wallpaper Staging, Forensic EXIF Auditing, and UKIPO Intellectual Property Production Workbench.**

Strata Studio is a mobile-first Progressive Web App (PWA) and desktop creative production suite built with React 19, TypeScript, Vite, Tailwind CSS, Express, Three.js, `pdfjs-dist`, `driver.js`, and `@radix-ui/react-tooltip`. It turns raw phone photos of hand-drawn artwork, ChatGPT/AI logos, and multi-sheet vector PDFs into editable cubic Bezier layers, calibrated UK interior wallpaper & framed fine-art mockups, London transit & UK billboard proofs, forensic camera/campaign audits, and filing-ready UKIPO IP PDF dossiers—entirely client-side and offline-first, with optional server-side AI cleanup.

**Project status:** Pre-alpha, pre-release software. Strata Studio is under active development; core UKIPO compliance workflows and their source data are not yet fully implemented and verified. Capabilities, validation coverage and release readiness may change. Check the implementation status, automated tests and current CI results before relying on any compliance-related output.

> **Pre-alpha notice:** This is not production-ready and is not a UKIPO filing service or a substitute for professional legal advice. The current build must not be treated as confirming registrability, legal ownership, filing eligibility or successful submission. TM3 and DF2A outputs are preparation aids only. Do not rely on them for a filing until the relevant workflow, source data, validation rules and exported documents have been independently checked.

### Project maturity and release gates

Strata Studio is currently classified as **Pre-alpha**. The application has substantial creative-production functionality and an emerging UKIPO compliance workbench, but the compliance upgrade has not yet met the evidence required for an Alpha milestone.

| Stage | Exit evidence | Current position |
| :--- | :--- | :--- |
| **Pre-alpha** | Core architecture and major features are being built; important integrations, data and validation remain incomplete. | **Current stage.** |
| **Alpha** | Essential workflows are implemented end-to-end; source datasets are populated and reconciled; repeatable internal tests pass; critical CI checks are green; known limitations are documented. | Not yet achieved. |
| **Beta** | Feature scope is substantially complete; broader user testing has exercised realistic workflows; high-priority defects and usability issues are addressed. | Not yet achieved. |
| **Release candidate** | Release-specific verification, security review, documentation and release gates pass with no unresolved release-blocking defects. | Not yet achieved. |
| **Stable 1.0** | A supported, versioned release is approved and its compatibility, limitations and maintenance commitments are documented. | Not yet achieved. |

**Alpha is the next maturity milestone, not a calendar-date promise.** It should be declared only after the essential TM3 and DF2A preparation journeys work end-to-end, the WIPO Nice Classification data is genuinely imported and reconciled with its provenance and licensing recorded, UKIPO-specific terms and guidance remain distinct, PDF viewing/export and tutorial journeys are tested, and the relevant automated tests and CI workflows pass. Beta requires feature-complete scope and meaningful external testing after Alpha.

The maturity label is separate from the package version. A placeholder such as `0.0.0` is not itself a maturity assessment or a release. No release or version tag should be treated as approved until the release checks pass.

**Current evidence and limitations:** [UKIPO compliance implementation status](docs/ukipo/COMPLIANCE_IMPLEMENTATION_STATUS.md), [compliance upgrade specification](docs/ukipo/UKIPO_COMPLIANCE_UPGRADE_SPEC.md), and the repository's current test and CI results. A mergeable pull request or a committed versioning policy does not, by itself, satisfy these maturity gates.

---

## OpenCode CLI and agent handoff

This repository includes native OpenCode project instructions and a reusable maintenance skill:

- [`AGENTS.md`](AGENTS.md) — repository-wide operating rules loaded as project instructions by compatible coding agents.
- [`strata-maintenance` skill](.opencode/skills/strata-maintenance/SKILL.md) — Git/GitHub workflow, issue and PR discipline, ClickOps label setup, CI diagnosis, UKIPO/WIPO handoff and SemVer procedures.
- [OpenCode setup and ClickOps runbook](docs/agents/OPENCODE_CLICKOPS.md) — human and agent instructions for starting OpenCode, creating/applying GitHub labels, verifying permissions and continuing the backlog.

Start OpenCode from the repository root and ask it to read `AGENTS.md` and load `@strata-maintenance` before continuing repository maintenance. OpenCode can run the local Git executable through its terminal tools; GitHub remote actions still require valid authentication and repository permissions. These files do not grant permissions or imply that pending ClickOps has been performed.

