import { readFile } from 'node:fs/promises';

const manifest = JSON.parse(await readFile('package.json', 'utf8'));
const changelog = await readFile('CHANGELOG.md', 'utf8');
const version = manifest.version;
const strictSemver = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;

if (typeof version !== 'string' || !strictSemver.test(version)) {
  console.error('Invalid SemVer 2.0.0 package version:', version);
  process.exit(1);
}
if (!/^## \[Unreleased\]$/m.test(changelog)) {
  console.error('CHANGELOG.md must contain an [Unreleased] section.');
  process.exit(1);
}
if (version !== '0.0.0' && !changelog.split(/\r?\n/).includes('## [' + version + ']')) {
  console.error('CHANGELOG.md needs a version section for package.json version ' + version);
  process.exit(1);
}
console.log('SemVer and changelog alignment passed for ' + version + (version === '0.0.0' ? ' (unreleased placeholder)' : ''));
