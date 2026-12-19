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
    };
    let existing = false;
    try { await access(filePath); existing = true; } catch {}
    results.push({ id: source.id, sha256, bytes: bytes.length, existing, finalUrl: response.url });
    if (!checkOnly && !existing) {
      await mkdir(versionDir, { recursive: true });
      await writeFile(filePath, bytes);
      await writeFile(path.join(versionDir, 'metadata.json'), JSON.stringify(metadata, null, 2) + '\n');
    }
    if (!checkOnly) {
      const currentDir = path.join(outputRoot, source.id);
      await mkdir(currentDir, { recursive: true });
      await writeFile(path.join(currentDir, 'current.json'), JSON.stringify({
        sourceId: source.id, sha256, versionPath: '/' + path.relative(outputRoot, filePath).replaceAll(path.sep, '/'),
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
console.log(`\n${results.length - failed.length}/${results.length} sources fetched successfully.`);
if (failed.length) process.exitCode = 1;
if (checkOnly) console.log('Check-only mode: no archive files were written.');
