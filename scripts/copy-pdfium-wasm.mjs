#!/usr/bin/env node
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packageJson = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const version = packageJson.dependencies?.['@embedpdf/pdfium'];

if (!version || !/^\\d+\\.\\d+\\.\\d+$/.test(version)) {
  throw new Error('Pin @embedpdf/pdfium to an exact semver version before copying its WASM asset.');
}

const source = path.join(root, 'node_modules', '@embedpdf', 'pdfium', 'dist', 'pdfium.wasm');
const relativePath = `vendor/pdfium/${version}/pdfium.wasm`;
const destination = path.join(root, 'public', relativePath);
const manifestPath = path.join(root, 'public', 'vendor', 'pdfium', 'current.json');

await mkdir(path.dirname(destination), { recursive: true });
await copyFile(source, destination);
await mkdir(path.dirname(manifestPath), { recursive: true });
await writeFile(manifestPath, JSON.stringify({
  package: '@embedpdf/pdfium',
  version,
  url: `/${relativePath}`,
  copiedAtBuild: true,
}, null, 2) + '\\n');

console.log(`Self-hosted PDFium ${version} at /${relativePath}`);
