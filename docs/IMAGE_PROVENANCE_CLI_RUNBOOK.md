# Image Provenance Audit — Command-Line & AI-Assisted Runbook

This is the terminal counterpart to the [ClickOps runbook](./IMAGE_PROVENANCE_CLICKOPS.md). It provides repeatable commands for inventory, metadata extraction, hashing, duplicate detection, Git history review and evidence reporting.

**Repository:** [andiekobbietks/Strata_Studios](https://github.com/andiekobbietks/Strata_Studios)  
**Audit report:** [Image Provenance Audit](./IMAGE_PROVENANCE_AUDIT.md)

> **Evidence rule:** command output describes the file as it exists now. It does not automatically prove who created it, whether it came from a camera, or whether it was AI-generated. Missing metadata is not proof of AI generation. Keep origin classification separate from confidence.

## 1. Tools and safe setup

Recommended tools: Git, ExifTool, SHA-256 utilities, ImageMagick (optional), Python 3 (optional), and a local image/PDF viewer.

Do not send private artwork, client images, unreleased campaigns, GPS metadata or credentials to public AI tools or online metadata services. Keep API keys out of shell history and Git. Inspect copies where possible and preserve original files unchanged.

### Clone or update

~~~bash
git clone https://github.com/andiekobbietks/Strata_Studios.git
cd Strata_Studios
git switch main
git pull --ff-only
~~~

For an existing clone:

~~~bash
git status --short --branch
git switch main
git pull --ff-only
git rev-parse HEAD
~~~

Record the exact commit SHA in the audit report.

## 2. Review all commits and image changes

~~~bash
git log --all --date=iso-strict --format="%H %ad %an %s"
git log --all --date=short --name-status --format="COMMIT %H %ad %s" -- "*.jpg" "*.jpeg" "*.png" "*.webp" "*.tif" "*.tiff" "*.pdf"
git show --stat --summary <COMMIT_SHA>
git show --name-status --format=fuller <COMMIT_SHA>
git log --all --follow --format="%H %ad %an %s" --date=iso-strict -- path/to/image.jpg
~~~

PowerShell uses the same Git commands.

**Interpretation:** Git commit time is when Git recorded a change, not when an image was captured or generated. A bulk import commit does not prove all imported assets were created on that date.

## 3. Inventory image assets

### macOS / Linux (Bash or Zsh)

~~~bash
find public src -type f \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' -o -iname '*.webp' -o -iname '*.tif' -o -iname '*.tiff' -o -iname '*.pdf' \) -print | sort
find public src -type f \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' -o -iname '*.webp' -o -iname '*.tif' -o -iname '*.tiff' \) | wc -l
~~~

### Windows PowerShell

~~~powershell
$extensions = @('.jpg', '.jpeg', '.png', '.webp', '.tif', '.tiff', '.pdf')
Get-ChildItem public, src -Recurse -File |
  Where-Object { $extensions -contains $_.Extension.ToLowerInvariant() } |
  Sort-Object FullName |
  Select-Object FullName, Length, Extension

$rasters = Get-ChildItem public, src -Recurse -File |
  Where-Object { @('.jpg', '.jpeg', '.png', '.webp', '.tif', '.tiff') -contains $_.Extension.ToLowerInvariant() }
$rasters.Count
~~~

Do not assume the extension accurately identifies the file container. Check the actual format.

## 4. Extract metadata with ExifTool

Install ExifTool from its official distribution for your operating system.

### One file

~~~bash
exiftool -a -u -g1 -s path/to/image.jpg
exiftool -json -a -u -g1 path/to/image.jpg
~~~

### Recursively inspect the repository

~~~bash
exiftool -r -a -u -g1 -csv public src > image-metadata.csv
exiftool -r -a -u -g1 -json public src > image-metadata.json
~~~

### Focus on provenance-relevant fields

~~~bash
exiftool -r -a -u -g1 -Make -Model -DateTimeOriginal -CreateDate -ModifyDate -OffsetTimeOriginal -LensModel -ExposureTime -FNumber -ISO -GPSLatitude -GPSLongitude -Software -Creator -Producer -DocumentID -InstanceID -History public src
~~~

### Windows PowerShell

~~~powershell
exiftool.exe -r -a -u -g1 -csv public src | Out-File -Encoding utf8 image-metadata.csv
exiftool.exe -r -a -u -g1 -json public src | Out-File -Encoding utf8 image-metadata.json
~~~

**Interpretation:**
- Make, Model, DateTimeOriginal, lens and exposure values can support a camera-origin hypothesis, but metadata can be copied or edited.
- Software identifies software recorded in the file; it does not prove AI generation.
- Creator and Producer in a PDF describe the document-writing/export application, not necessarily the upstream camera.
- Screenshot metadata supports a screenshot classification, not camera-original status.
- Empty metadata means only that the information is not present in that file.
- GPS coordinates are sensitive. Keep raw metadata exports private and redact coordinates before sharing reports.

## 5. Verify actual format and dimensions

### macOS / Linux

~~~bash
file public/assets/sharon/creative-plug-badge.png
magick identify -format "%f,%m,%wx%h,%b\n" public/assets/sharon/creative-plug-badge.png
~~~

For bulk identification:

~~~bash
find public src -type f \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' -o -iname '*.webp' \) -print0 |
  xargs -0 -r magick identify -format "%f,%m,%wx%h,%b\n"
~~~

### Windows PowerShell

~~~powershell
Get-ChildItem public, src -Recurse -File |
  Where-Object { @('.jpg', '.jpeg', '.png', '.webp') -contains $_.Extension.ToLowerInvariant() } |
  ForEach-Object { & magick identify -format "%f,%m,%wx%h,%b`n" $_.FullName }
~~~

Dimensions can test claims such as “8K”, but dimensions do not reveal whether an image is AI-generated or camera-captured.

## 6. SHA-256 fingerprints and duplicate detection

A hash identifies exact file bytes. Identical hashes are strong evidence that two paths contain the same bytes; they are not evidence of two independent captures.

### macOS

~~~bash
shasum -a 256 path/to/image.jpg
find public src -type f \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' -o -iname '*.webp' \) -print0 |
  xargs -0 shasum -a 256 > image-sha256.txt
~~~

### Linux

~~~bash
sha256sum path/to/image.jpg
find public src -type f \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' -o -iname '*.webp' \) -print0 |
  xargs -0 sha256sum > image-sha256.txt
~~~

### Windows PowerShell

~~~powershell
Get-FileHash -Algorithm SHA256 -LiteralPath "path\to\image.jpg"
Get-ChildItem public, src -Recurse -File |
  Where-Object { @('.jpg', '.jpeg', '.png', '.webp') -contains $_.Extension.ToLowerInvariant() } |
  Get-FileHash -Algorithm SHA256 |
  Export-Csv -NoTypeInformation -Encoding utf8 image-sha256.csv

Import-Csv image-sha256.csv | Group-Object Hash | Where-Object Count -gt 1 |
  ForEach-Object { $_.Group | Select-Object Hash, Path }
~~~

Sort image-sha256.txt on macOS/Linux to spot repeated digests.

## 7. Inspect PDFs and source artwork

~~~bash
exiftool -a -u -g1 source-artwork.pdf
pdfinfo source-artwork.pdf
~~~

If pdfinfo is unavailable, use the PDF viewer's Document Properties panel. Record Creator, Producer, creation date, modification date, page count and dimensions. Treat these as document metadata, not proof of the original camera capture.

Keep the original PDF unchanged. For corrected derivatives, record the parent file hash and tool used.

## 8. Compare image roles, source code and derivatives

Search for image references and scene definitions:

~~~bash
grep -RniE "imageSrc|imageUrl|mockup|Generated 8K|interior" src/data src/components
~~~

PowerShell equivalent:

~~~powershell
Get-ChildItem src/data, src/components -Recurse -File |
  Select-String -Pattern 'imageSrc|imageUrl|mockup|Generated 8K|interior'
~~~

Compare each image's use with source-code placement zones. A blank apparel surface or empty billboard scene may be a mock-up backplate even if originally photographed. Record **role** and **origin** separately.

For a suspected derivative:
1. Hash both candidate original and derivative.
2. Compare dimensions and visual composition.
3. Record the parent-child relationship only when supported by evidence.
4. Record edit tool/model/prompt only when a generation log, project file, provider history or reliable creator statement exists.

## 9. Optional Python inventory

Save as tools/image_inventory.py. It inventories paths, file sizes, extensions and SHA-256 values. It deliberately does not infer AI versus camera origin.

~~~python
from pathlib import Path
import csv
import hashlib

ROOTS = [Path("public"), Path("src")]
EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff"}

def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()

rows = []
for root in ROOTS:
    if not root.exists():
        continue
    for path in sorted(root.rglob("*")):
        if path.is_file() and path.suffix.lower() in EXTENSIONS:
            rows.append({
                "path": path.as_posix(),
                "extension": path.suffix.lower(),
                "bytes": path.stat().st_size,
                "sha256": sha256(path),
            })

with Path("image-inventory.csv").open("w", newline="", encoding="utf-8") as output:
    writer = csv.DictWriter(output, fieldnames=["path", "extension", "bytes", "sha256"])
    writer.writeheader()
    writer.writerows(rows)

print(f"Wrote image-inventory.csv ({len(rows)} raster files)")
~~~

Run with:

~~~bash
python tools/image_inventory.py
~~~

On Windows, use:

~~~powershell
py tools/image_inventory.py
~~~

## 10. AI-assisted review workflow (human-in-the-loop)

AI can help organise evidence and flag inconsistencies, but cannot authenticate an image from appearance alone.

1. Run the local inventory, ExifTool and hash commands first.
2. Remove GPS, personal names, private client details, API keys and confidential source material from any report you intend to share.
3. Give an AI assistant sanitised metadata rows and source-code context, not private originals unless your organisation has explicitly approved that data flow.
4. Ask it to group assets by format, dimensions, scene role, metadata presence and duplicate hash.
5. Require each conclusion to cite a specific field, source path, commit or visual observation.
6. Separate observed fact, supported inference, unknown/missing evidence and next verification action.
7. Do not ask an image model to decide conclusively whether a JPEG is real or AI. Treat visual AI-detection scores as non-authoritative.
8. Have a human reviewer approve classifications and licences before publication.

Suggested prompt for a sanitised CSV:

> Review this image inventory as a provenance analyst. Do not infer camera capture or AI generation from file extension, dimensions, visual style, or missing metadata. Separate observed facts from inferences. Identify duplicate SHA-256 hashes, likely mock-up roles supported by the listed source-code references, suspicious extension/container mismatches, and missing evidence. Return one row per asset with origin_type, assessment_status, evidence, uncertainty, and next verification step. Use unknown where evidence is insufficient. Do not invent creators, prompts, dates, models, sources or licences.

## 11. Classification and evidence policy

Choose one primary origin_type:

- camera-original-verified
- source-document-export
- ai-generated
- ai-edited-derivative
- edited-derivative
- stock-or-licensed-photo
- mockup-or-composite
- unknown

Separately choose assessment_status: verified, inferred, or unverified.

Do not classify a file as ai-generated merely because it looks synthetic or has no EXIF. Do not classify it as camera-original-verified merely because it has camera metadata. Preserve source URLs, licences, generation logs, parent relationships and reviewer/date where available.

## 12. Save and commit audit evidence

Before committing:
- Review CSV/JSON outputs for personal data, GPS coordinates, client secrets and unnecessary metadata.
- Prefer committing a redacted inventory and provenance manifest; keep raw metadata exports in a secure local evidence folder if they contain sensitive fields.
- Do not commit API keys, private access tokens, or unlicensed source files.
- Verify that the manifest uses unknown for unsupported claims.

Example Git workflow:

~~~bash
git status --short
git diff --check
git add docs/ tools/ image-inventory.csv
git diff --cached --stat
git diff --cached
git commit -m "docs: add image provenance command-line runbook"
git push origin <your-branch>
~~~

Only add files you have reviewed. Include the audit date and commit SHA against which the register was checked.

## 13. Current Strata audit snapshot

The companion audit report documents the reviewed repository snapshot: four commits, 47 raster assets, mock-up backplates, documentary-looking but unauthenticated Sharon imagery, the screenshot PNG, Apple Photos PDF export metadata, duplicate assets, and limitations of the existing forensic engine. Re-run these commands against the current branch before relying on the inventory: subsequent changes may add, replace or remove files.

**The terminal workflow and ClickOps workflow should reach the same evidentiary standard.** The terminal offers repeatability and bulk extraction; ClickOps offers a visual review path. Neither can turn missing provenance into proof.
