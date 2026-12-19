import { readFile } from 'node:fs/promises';

const manifest = JSON.parse(await readFile(new URL('../docs/ukipo/source-manifest.json', import.meta.url), 'utf8'));
const errors = [];
const ids = new Set();

if (manifest.schemaVersion !== '1.0.0') errors.push('Unexpected source manifest schemaVersion.');
if (manifest.jurisdiction !== 'GB') errors.push('Manifest jurisdiction must be GB.');
if (!Array.isArray(manifest.sources) || manifest.sources.length === 0) errors.push('Manifest must contain sources.');

for (const [index, source] of (manifest.sources ?? []).entries()) {
  const label = source.id ?? `source at index ${index}`;
  for (const field of ['id', 'title', 'authority', 'kind', 'url', 'category', 'archiveFilename']) {
    if (!source[field]) errors.push(`${label}: missing ${field}.`);
  }
  if (ids.has(source.id)) errors.push(`${label}: duplicate source ID.`);
  ids.add(source.id);
  if (!['html', 'pdf'].includes(source.kind)) errors.push(`${label}: kind must be html or pdf.`);
  try {
    const url = new URL(source.url);
    if (url.protocol !== 'https:') errors.push(`${label}: source URL must use HTTPS.`);
  } catch {
    errors.push(`${label}: invalid source URL.`);
  }
  if (source.required !== true) errors.push(`${label}: required sources must be explicitly marked required.`);
}

if (errors.length) {
  console.error(errors.map((error) => `- ${error}`).join('\n'));
  process.exit(1);
}
console.log(`Validated ${manifest.sources.length} UKIPO/IP source records (${ids.size} unique IDs).`);
