# Image Provenance Audit — Strata Studio

**Audit scope:** repository history and image assets available on the default branch at the time of review.  
**Purpose:** distinguish verified camera captures from mock-up backplates, generated/concept artwork, edited derivatives, and assets whose origin cannot be established from repository evidence.

> **Important:** This is a provenance assessment, not an AI-image detector. Visual appearance and missing metadata cannot prove that an image was AI-generated. JPEG/PNG/WebP are file formats, not capture credentials.

## Executive finding

The main Strata Studio mock-up library is **not a collection of verified camera photographs**. Most of the assets are used as mock-up backplates, staged scene images, or concept/reference visuals. A smaller group of Sharon gallery/studio images looks like documentary photography, but the repository does not preserve enough source information to authenticate the photographer, camera, capture date, licence, or original file.

Use the labels **likely generated/mock-up**, **likely photographic but unverified**, or **unknown** where evidence is incomplete. Do not promote a visual impression to a verified origin claim.

## Audit procedure performed

1. Reviewed all four repository commits and their changed-file history, not just the current working tree.
2. Enumerated raster image assets in the repository (47 JPEG/PNG/WebP assets in the reviewed inventory).
3. Read image references and usage context in `src/data/mockupScenes.ts` and `src/data/interiorScenes.ts`.
4. Inspected available image metadata, including EXIF, XMP, ICC/container metadata and dimensions; inspected the PDF metadata for the source artwork.
5. Compared duplicated assets using Git blob identity where copies were present.
6. Visually reviewed representative scene and reference images.
7. Cross-checked the claims in the existing forensic utility and its tests against what the evidence can actually establish.

## Asset-group assessment

| Asset group | Repository evidence | Assessment | Confidence |
|---|---|---|---|
| AKTOps techwear/hardware (`hd_*`) | `mockupScenes.ts` explicitly calls these “Generated 8K blanks”; stored JPEGs are 1200×896 | Treat as generated mock-up backplates, not camera-verified product photography. “8K” in the code comment does not match the stored dimensions. | High for mock-up role; no independent generator record |
| Nostalgia retail (T-shirt, storefront, grocery bag, pantry box) | Blank scenes with print-placement geometry; 1200×896; no useful camera EXIF/XMP | Mock-up backplates; not evidence of real retail/product installations. | High for mock-up role |
| Sharon editorial mockups (gallery wall, tote, lookbook, crewneck) | Scene definitions use fixed placement zones; no source provenance | Mock-up backplates; actual photographed origin is unverified. | High for mock-up role |
| UK OOH / transport | Billboard, 96-sheet, bus shelter, London bus, Overground and Tube scene assets; 1200×896; no camera provenance | Illustrative OOH/transit mock-ups, not proof of live advertising placements or TfL installations. | High for mock-up role |
| Interior environments (five room scenes) | 1376×768; staged, clean scene composition; no source/photographer/licence metadata | Could be generated, staged, or stock; origin remains unverified. | Low–medium |
| Sharon documentary-style gallery/studio images | Dancer, gallery entrance/talk/wall and studio-shoot imagery; visually resembles documentary photography; no EXIF/photographer/date/GPS | Likely photographic material, but not authenticated camera originals. | Medium visual assessment; low provenance |
| AI Studio reference PNGs | Two collages show AI/concept-like composition and inconsistent text/logos; no source record | Concept/reference imagery; treat as unverified, likely generated or composited, not documentary evidence. | Medium visual assessment |
| `IMG_9940_b654c2c1.png` | XMP indicates screenshot; date metadata present | Screenshot of a WhatsApp brief, not an original camera photograph. | High |
| `creative-plug-badge.png` | Actual file container is WebP despite `.png` extension; metadata references ExifTool 12.16; no camera provenance | Format/extension mismatch; source/capture origin unknown. | High for format mismatch |
| Hand-drawing source PDF | PDF Producer: iOS Version 27.2 Quartz PDFContext; Creator: Photos; creation date 18 Dec 2026 UTC | Strong evidence of export through Apple Photos on iOS; not proof of untouched camera original. README describes it as an iPhone video-frame capture. | High for export software; medium/low for capture provenance |
| Restored drawing JPEG | Restored/straightened derivative of the source drawing; duplicate restored master shares Git blob identity | Edited derivative. The repository does not prove which exact restoration process generated this file. | High for derivative relationship; unknown tool provenance |

### Metadata observations

- Only two raster assets in the reviewed set had notable embedded metadata: the WhatsApp screenshot PNG and the WebP badge file. Neither establishes a camera capture.
- The other 45 raster assets had no useful camera EXIF/XMP provenance in the reviewed files.
- Missing EXIF/XMP does **not** mean AI-generated. Editing, export, optimisation, messaging and web publishing routinely strip metadata.
- A JPEG extension, dimensions, compression artefacts, or a photographic appearance do not establish a camera origin.
- The PDF's iOS Photos Producer/Creator fields identify an export path, not the full upstream capture chain.

### Duplicates and history

- Five interior scene images are mirrored between `public/assets/interiors/` and `src/assets/images/` with identical Git blob hashes.
- The restored drawing master is also duplicated under two paths with identical Git blob identity.
- These are duplicate copies, not independent captures.
- The four reviewed commits are:
  1. Initial README-only commit.
  2. Bulk project initialisation (126 files), including most mockups and reference images: [`9fb2bc0`](https://github.com/andiekobbietks/Strata_Studios/commit/9fb2bc07532700197dccd4f78c9718bcd27795e6).
  3. Interiors/restoration work, five room backgrounds, source/restored drawing assets and forensic tooling: [`36d52ec`](https://github.com/andiekobbietks/Strata_Studios/commit/36d52ec6d6a3a1e76bb835958a7f8249d91e8d8a).
  4. Keyboard shortcuts and layer filter search, with no image changes: [`60aa7f0`](https://github.com/andiekobbietks/Strata_Studios/commit/60aa7f08f544c5898f5c8209c38a60df1e56c9d5).

There are no per-image generation commits, prompts, model identifiers, source URLs, photographer records, or licensing manifest in the reviewed Git history.

## Existing forensic engine: what it can and cannot prove

The `src/utils/forensicExifEngine.ts` utility reads available metadata and computes a SHA-256 fingerprint. These are useful forensic aids, but they have limits:

- **SHA-256:** identifies the exact bytes reviewed and helps detect later changes. It does not identify the author, capture device, original date, or source.
- **EXIF/XMP:** reports metadata that survived into the file. Fields may be absent, edited, copied, or stripped.
- **iPhone-origin heuristics:** filename and image-width heuristics can suggest an iPhone workflow, but are not definitive evidence. A positive camera make/model plus capture data is stronger, but still not cryptographic proof of an untouched original.
- **PDF Producer/Creator:** indicates the software that wrote/exported a PDF, not necessarily the device that originally captured the embedded image.
- **Visual inspection:** can identify scene/mock-up use and suspicious compositing/text, but cannot reliably classify an image as AI-generated.

Do not describe the current engine as an AI detector or as a complete chain-of-custody verifier.

## Recommended provenance vocabulary

Use one primary origin label per asset:

- `camera-original-verified` — original camera file with credible source/capture evidence and a recorded custodian.
- `source-document-export` — exported from a named source document or app; upstream capture may remain unknown.
- `ai-generated` — generation event, model/provider and prompt/source record are retained.
- `ai-edited-derivative` — a known parent asset was altered with an AI tool; record the parent and tool.
- `edited-derivative` — non-AI edit/retouch/export with a known parent.
- `stock-or-licensed-photo` — source, creator/provider, licence and permitted use are recorded.
- `mockup-or-composite` — staged mock-up/backplate/composite used to preview placement or campaign creative.
- `unknown` — evidence is insufficient. This is a valid and preferable result to guessing.

Also store a separate **assessment status**: `verified`, `inferred`, or `unverified`. Origin type and confidence are different dimensions.

## Recommended asset provenance register

Maintain one record per unique asset (not per duplicate path) with at least:

| Field | Purpose |
|---|---|
| `asset_id` | Stable internal identifier |
| `paths` | All repository paths for the same bytes |
| `sha256` | Cryptographic hash of the exact file bytes |
| `origin_type` | One of the controlled vocabulary values above |
| `assessment_status` | Verified / inferred / unverified |
| `evidence_notes` | Why the label was assigned; distinguish fact from inference |
| `source_uri` | Original source URL or document reference, if known |
| `creator` / `photographer` | Named creator, if known |
| `capture_datetime` / `device_make` / `device_model` | Only when supported by evidence |
| `generator_provider` / `generator_model` / `generation_prompt` | For documented AI generation |
| `edit_tool` / `edit_datetime` | For documented edits/restorations |
| `parent_asset_id` | Parent for a derivative/composite |
| `licence` / `rights_holder` / `permitted_use` | Rights and commercial-use evidence |
| `reviewed_at` / `reviewer` | Audit record |

Never invent missing fields. Use null/unknown and record what would be needed to verify the claim.

## Restoration endpoint caveat

The repository contains an optional Gemini Nano Banana 3 restoration endpoint. Its existence does not prove that a particular restored drawing was generated by that endpoint. The restored JPEG is a derivative, but the exact process is not evidenced by a matching generation log, prompt, response record or commit.

## Conclusion

For external/client/legal use, do not market the mock-up library as verified camera photography. Label the scene assets as mock-ups or unverified source imagery, preserve the Sharon documentary-looking images as unverified photographic material until originals/permissions are supplied, and record the source PDF as an Apple Photos export rather than an authenticated untouched capture.

This audit is bounded by the repository state and files reviewed. New source originals, licence documents, prompt logs or creator confirmations can change individual classifications; update the register with evidence rather than rewriting history.
