#!/usr/bin/env node
/**
 * Archive official UKIPO/WIPO/legal source material as immutable, checksum-addressed versions.
 * Usage: node scripts/sync-ukipo-sources.mjs [--check]
 *
 * --check downloads to memory and reports changes without writing files.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifestPath = path.join(root, 'docs/ukipo/source-manifest.json');
const outputRoot = path.join(root, 'public/ukipo-sources');
const checkOnly = process.argv.includes('--check');
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
const results = [];
let chromium = null;

for (const source of manifest.sources) {
  try {
    const response = await fetch(source.url, {
      redirect: 'follow',
      headers: { 'user-agent': 'Strata-UKIPO-Source-Archive/1.0 (source preservation; contact repository maintainer)' },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status} ${response.statusText}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    const contentType = response.headers.get('content-type') ?? 'application/octet-stream';
    const versionDir = path.join(outputRoot, source.id, 'versions', sha256);
    const filePath = path.join(versionDir, source.archiveFilename);
    let derivedPdf = null;
    if (source.kind === 'html' && !checkOnly) {
      const { chromium: chromiumLauncher } = await import('playwright');
      chromium ??= await chromiumLauncher.launch({ headless: true });
      const page = await chromium.newPage({ javaScriptEnabled: false });
      try {
        const html = bytes.toString('utf8');
        const baseTag = `<base href="${response.url}">`;
        const printableHtml = /<head[^>]*>/i.test(html)
          ? html.replace(/<head([^>]*)>/i, (match) => `${match}${baseTag}`)
          : `${baseTag}${html}`;
        await page.setContent(printableHtml, { waitUntil: 'networkidle', timeout: 45000 });
        const pdfBytes = Buffer.from(await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true }));
        derivedPdf = {
          sha256: createHash('sha256').update(pdfBytes).digest('hex'),
          bytes: pdfBytes.length,
          generatedAt: new Date().toISOString(),
          generator: 'Playwright Chromium PDF print',
          derivedFromSourceSha256: sha256,
          filename: null,
          classification: 'STRATA_DERIVED_RENDERING_NOT_OFFICIAL_PDF',
        };
        derivedPdf.filename = `derived-pdf/${derivedPdf.sha256}.pdf`;
        const derivedPdfPath = path.join(versionDir, derivedPdf.filename);
        await mkdir(path.dirname(derivedPdfPath), { recursive: true });
        try { await access(derivedPdfPath); } catch { await writeFile(derivedPdfPath, pdfBytes); }
      } finally {
        await page.close();
      }
    }
    const metadata = {
      sourceId: source.id,
      title: source.title,
      authority: source.authority,
      requestedUrl: source.url,
      finalUrl: response.url,
      landingPageUrl: source.landingPageUrl ?? null,
      kind: source.kind,
      contentType,
      sha256,
      bytes: bytes.length,
      retrievedAt: new Date().toISOString(),
      etag: response.headers.get('etag'),
      lastModified: response.headers.get('last-modified'),
      manifestVersion: manifest.schemaVersion,
      reviewStatus: 'candidate-review-required',
      derivedPdf,
    };
    let existing = false;
    try { await access(filePath); existing = true; } catch {}
    results.push({ id: source.id, sha256, bytes: bytes.length, existing, finalUrl: response.url });
    if (!checkOnly) {
      await mkdir(versionDir, { recursive: true });
      if (!existing) await writeFile(filePath, bytes);
      const metadataPath = path.join(versionDir, 'metadata.json');
      let firstRetrievedAt = metadata.retrievedAt;
      try {
        const previousMetadata = JSON.parse(await readFile(metadataPath, 'utf8'));
        firstRetrievedAt = previousMetadata.retrievedAt ?? firstRetrievedAt;
      } catch {}
      metadata.retrievedAt = firstRetrievedAt;
      await writeFile(metadataPath, JSON.stringify(metadata, null, 2) + '\n');
    }
    if (!checkOnly) {
      const currentDir = path.join(outputRoot, source.id);
      await mkdir(currentDir, { recursive: true });
      await writeFile(path.join(currentDir, 'current.json'), JSON.stringify({
        sourceId: source.id, sha256, versionPath: '/' + path.relative(outputRoot, filePath).replaceAll(path.sep, '/'),
        derivedPdfPath: derivedPdf ? '/' + path.relative(outputRoot, path.join(versionDir, derivedPdf.filename)).replaceAll(path.sep, '/') : null,
        metadataPath: '/' + path.relative(outputRoot, path.join(versionDir, 'metadata.json')).replaceAll(path.sep, '/'),
        reviewStatus: 'candidate-review-required',
      }, null, 2) + '\n');
    }
    console.log(`${existing ? 'UNCHANGED' : checkOnly ? 'WOULD ARCHIVE' : 'ARCHIVED'} ${source.id} ${sha256}`);
  } catch (error) {
    results.push({ id: source.id, error: String(error) });
    console.error(`FAILED ${source.id}: ${String(error)}`);
  }
}

const failed = results.filter((item) => item.error);
if (!checkOnly) {
  await mkdir(outputRoot, { recursive: true });
  await writeFile(path.join(outputRoot, 'sync-report.json'), JSON.stringify({
    runAt: new Date().toISOString(),
    manifestVersion: manifest.schemaVersion,
    totalSources: results.length,
    successfulSources: results.length - failed.length,
    failedSources: failed,
    reviewStatus: 'candidate-review-required',
  }, null, 2) + '\\n');
}
console.log(`\n${results.length - failed.length}/${results.length} sources fetched successfully.`);
if (failed.length) process.exitCode = 1;
if (checkOnly) console.log('Check-only mode: no archive files were written.');
if (chromium) await chromium.close();
