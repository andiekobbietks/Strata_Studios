# Strata Studio UI System & Component Catalogue

This is Strata's lightweight, repository-native component catalogue (a Storybook-style reference without introducing a separate build tool or runtime dependency).

## Design foundations

Tokens are defined in `src/data/designTokens.ts` and derive from the Strata Studio self-identity PDF and current application surfaces.

- Forest green `#1C381D`: primary actions and selected states.
- Ink `#11181C`: primary text.
- Canvas `#F6F7F8`, paper `#FFFFFF`: flat architectural surfaces.
- Structural line `#D8DCE0`: 1px boundaries.
- Status colours are semantic only: verified (green), unverified (amber), missing (red), disputed (neutral slate).
- Display: Playfair Display; interface: Plus Jakarta Sans; technical metadata: JetBrains Mono.
- Minimum interactive target: 44px where practical.
- No decorative gradients or neon effects. Respect reduced-motion preferences.

## Primitive catalogue

Source: `src/components/ui/StrataPrimitives.tsx`

| Primitive | Purpose | States / API |
|---|---|---|
| `StatusPill` | Semantic evidence state | verified, unverified, missing, disputed |
| `StrataPanel` | Flat bordered content surface | children, optional className |
| `StrataProgress` | Accessible progress meter | value (0–100), optional label |
| `SectionEyebrow` | Compact editorial section label | children |

## Human Contribution Map patterns

Source: `src/components/HumanContributionMap.tsx`

- Summary metrics and evidence coverage.
- Filterable status counters.
- Expandable evidence checklist cards.
- Evidence notes stored locally by project/brand.
- Explicit human-review and dispute flags.
- Distinction between repository artefact detection and proof of human authorship.

## Status contract

- **Verified:** every listed evidence item is checked, the creator marks it reviewed, and it is not disputed.
- **Unverified:** some evidence is recorded, or a project artefact exists, but the checklist is not fully reviewed.
- **Missing:** no evidence has been recorded for the section.
- **Disputed:** the creator has flagged a conflict or issue requiring human review.

A status is a workflow state, not a legal opinion or authorship determination.

## Adding a component

1. Add or reuse a token in `src/data/designTokens.ts`.
2. Build a small, typed primitive in `src/components/ui/`.
3. Use semantic HTML, visible focus, accessible labels and reduced-motion-safe transitions.
4. Document its props, states and usage here.
5. Add or update tests for any domain logic.
