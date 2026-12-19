# Image Provenance Audit — ClickOps Runbook

This runbook repeats the repository-side image provenance review using graphical interfaces. It is intended for an owner/reviewer who prefers GitHub's website and desktop file viewers over terminal commands.

**Repository:** [andiekobbietks/Strata_Studios](https://github.com/andiekobbietks/Strata_Studios)  
**Companion report:** [Image Provenance Audit](./IMAGE_PROVENANCE_AUDIT.md)

## What you need

- Access to the private Strata Studio repository.
- A desktop browser for GitHub's file/history views.
- An image viewer that can show file properties/metadata. For a deeper metadata view, use a trusted local metadata inspector such as ExifTool's GUI or an OS file-properties panel.
- Optional: a local copy of the repository if you want to compare binary files or inspect every image in a desktop file manager.

Do not upload private/source artwork to an untrusted online metadata site. Preserve originals; inspect copies where possible.

## A. Review every commit in GitHub

1. Open the repository link above and sign in.
2. Select **Code** and confirm the branch selector is on the default branch.
3. Select **Commits** (above the file list) or open the repository's commit history.
4. Review the complete history, not only the latest commit.
5. Open each commit and inspect **Files changed**. Note which commit introduced each image, whether a file was replaced, and whether a commit contains prompts/source/licence records.
6. For the audit snapshot, the four reviewed commits were: README-only initialisation; bulk project initialisation; interiors/restoration; and keyboard-shortcut work. The last commit did not change image assets.
7. Record the commit URL, abbreviated SHA, date, changed paths and any provenance evidence in your audit worksheet.

**Interpretation:** a commit timestamp proves when Git recorded a change, not when a photo was captured or an image generated. A bulk import commit does not prove that its assets were created on that date.

## B. Inventory all image files

1. In GitHub's **Code** view, browse `src/assets/images/`, `public/assets/`, and their nested folders.
2. Use the repository file tree to identify raster files with extensions such as `.jpg`, `.jpeg`, `.png`, and `.webp`.
3. Also note PDFs that contain source artwork or embedded images; do not silently count them as ordinary raster files.
4. Make a worksheet with one row per unique image and columns for path, file type, dimensions, size, commit introduced, duplicate path, metadata, scene role and provisional classification.
5. If the same file appears in multiple directories, compare its Git blob identity (or download both and compare SHA-256) before counting it as a separate original.

**Useful source-code screens:** open `src/data/mockupScenes.ts` and `src/data/interiorScenes.ts`. Match each `imageSrc` / `imageUrl` to the actual asset path and note the scene's placement geometry and description.

## C. Inspect image metadata in a graphical workflow

For each downloaded asset:

1. In GitHub, open the image file and use **Download raw file** (or the download control) to save a local copy.
2. In your operating system's file manager, open **Properties** (Windows) or **Get Info** (macOS). Record dimensions, file size, type and available dates. These basic panels may omit EXIF.
3. Open the file in a trusted metadata viewer. Inspect EXIF camera make/model, capture timestamp, lens/exposure fields, GPS, software, XMP history, ICC profile and any embedded comments.
4. Record the exact field names and values. Distinguish file-system modified time from embedded capture time.
5. If a field is absent, write **not present in this file**. Do not conclude AI generation from missing metadata.
6. For WebP files, check the actual container format rather than trusting the filename extension.
7. For PDFs, inspect document Properties for Creator, Producer and CreationDate, then describe these as export metadata rather than proof of the original camera.

### Metadata decision guide

- Camera make/model + plausible capture time + coherent exposure/lens data: supports a camera-origin hypothesis; still not conclusive proof of an untouched original.
- Editing software in metadata: evidence of processing, not evidence that the image is AI-generated.
- Screenshot metadata: classify as a screenshot/source attachment, not a camera original.
- No EXIF/XMP: classify provenance as unknown unless other reliable source records exist.
- PDF Creator/Producer: records the PDF-writing/export application, not necessarily the upstream image source.

## D. Visually review the image's role

1. Open each image at native size.
2. Compare it with its usage in Strata's scene definitions and UI.
3. Look for blank products, controlled lighting, staged placements, perspective plates, empty advertising apertures, or compositing zones. These support a **mock-up/composite role**.
4. Look for inconsistent text, logos, geometry or object details in concept imagery. Record the observations, but do not use visual artefacts alone as proof of AI generation.
5. Separate two questions in your worksheet:
   - **What is the image used for?** (mock-up, documentary, source artwork, screenshot, etc.)
   - **Where did the image originate?** (camera, AI generation, stock, unknown, etc.)

A photograph can be used as a mock-up backplate; a generated image can depict a documentary-looking scene. Role and origin are not interchangeable.

## E. Compare duplicates and derivatives

1. Compare duplicate paths in GitHub or download both copies.
2. If using a desktop file manager, compare exact file hashes with a trusted local checksum utility.
3. Identical SHA-256 values mean the byte content is identical; they do not mean two independent captures occurred.
4. For a restored/retouched image, locate its likely parent and compare composition, dimensions and visible changes.
5. Record `parent_asset_id`, edit tool and edit date only when supported by evidence. Otherwise mark the tool/process unknown.

## F. Assign an honest classification

Choose a primary `origin_type`:

- `camera-original-verified`
- `source-document-export`
- `ai-generated`
- `ai-edited-derivative`
- `edited-derivative`
- `stock-or-licensed-photo`
- `mockup-or-composite`
- `unknown`

Separately assign `assessment_status`: `verified`, `inferred`, or `unverified`.

Examples:
- Scene definition explicitly uses an image as a blank branding surface: role = mock-up; origin may still be unknown.
- File visually resembles a gallery photograph but lacks source and capture metadata: origin = unknown (or inferred photographic), status = unverified.
- PDF Creator/Producer identifies Apple Photos: origin = source-document-export; do not upgrade to camera-original-verified without the upstream original.
- AI generation can be classified as verified only when a generation record, provider/model information, or reliable creator confirmation supports it.

## G. Record and preserve the evidence

1. Create or update the provenance register in the repository (recommended format: `docs/asset-provenance.csv` or a versioned JSON manifest).
2. Include stable asset ID, all paths, SHA-256, origin label, confidence/status, evidence notes, source, creator, licence, parent asset and review date.
3. Keep source files immutable. Put edited outputs in separate paths and link them to their parent.
4. Add generation prompt/model/provider and licence records at the time new AI assets are created.
5. Keep source/permission documents alongside the asset or in a controlled evidence store; do not commit secrets or private personal data.
6. Commit the manifest and supporting documentation with a descriptive message. The commit is an audit trail for the register update, not proof of historical image creation.

## H. Recheck after future asset imports

For every new image import, repeat the inventory, metadata and visual-role steps before publishing it. Do not rely on the previous audit to cover newly added files. Recompute SHA-256 after any edit/export because the bytes have changed.

## Quick worksheet template

| Field | Value |
|---|---|
| Asset path(s) | |
| Git commit introduced | |
| SHA-256 | |
| Actual file/container type | |
| Dimensions | |
| EXIF/XMP present | |
| Camera make/model/date | |
| Software/Creator/Producer | |
| Visual role | |
| Origin type | |
| Assessment status | |
| Parent asset / edit tool | |
| Source / creator / licence | |
| Evidence notes and gaps | |
| Reviewer / review date | |

## Current audit snapshot — conclusions to preserve

The current reviewed set contains 47 raster assets. The main mock-up scenes are not verified camera originals. The AKTOps code calls its blanks “Generated 8K”, while the stored JPEGs are 1200×896. The five room scenes have no source/camera/licence record. Sharon's documentary-looking gallery/studio images are plausible photographs but not authenticated. The WhatsApp PNG is a screenshot. The hand-drawing PDF records an Apple Photos export, not a complete camera chain of custody. The restored drawing is a derivative, but the exact restoration mechanism is not proven by a generation log.

For the full group-by-group evidence and limitations, use the companion audit report. If new primary evidence appears, update the classifications and explain what changed.
