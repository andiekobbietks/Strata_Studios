import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  PERSONAL_TOOLTIP_LIBRARY,
  SOCIETAL_USER_LEVELS,
  TOOLTIP_LIBRARY_CATEGORIES,
  type SocietalUserLevel,
} from '../data/societalTooltipLibrary';
import {
  ONBOARDING_CHECKLIST_ITEMS,
  buildSocietalStudioTourSteps,
} from './driverTourEngine';

test('Personal Tooltip Library defines 12 ordered modules with distinct Everyday, Brand Builder & Pro Specialist copy', () => {
  assert.equal(PERSONAL_TOOLTIP_LIBRARY.length, 12);
  assert.equal(SOCIETAL_USER_LEVELS.length, 3);
  assert.ok(TOOLTIP_LIBRARY_CATEGORIES.length >= 5);

  const seenIds = new Set<string>();
  const levels: SocietalUserLevel[] = ['everyday', 'builder', 'specialist'];

  PERSONAL_TOOLTIP_LIBRARY.forEach((entry, idx) => {
    assert.equal(entry.order, idx + 1, `Expected sequential order ${idx + 1} for ${entry.id}`);
    assert.ok(!seenIds.has(entry.id), `Duplicate module id: ${entry.id}`);
    seenIds.add(entry.id);

    assert.ok(entry.targetSelector.length > 3);
    assert.ok(entry.expandLabel.length > 5);
    assert.ok(entry.useCases.length >= 2, `${entry.id} should list >= 2 use cases`);
    assert.ok(entry.sequenceTip.length > 10);

    for (const lvl of levels) {
      const copy = entry.byLevel[lvl];
      assert.ok(copy.headline.length > 8, `${entry.id}.${lvl}.headline missing`);
      assert.ok(copy.explanation.length > 25, `${entry.id}.${lvl}.explanation too short`);
      assert.ok(copy.realWorldTip.length > 10, `${entry.id}.${lvl}.realWorldTip missing`);
    }

    // Ensure societal levels provide genuinely adapted copy rather than identical boilerplate
    assert.notEqual(
      entry.byLevel.everyday.explanation,
      entry.byLevel.specialist.explanation,
      `${entry.id} should adapt copy between everyday and specialist`
    );
    assert.notEqual(
      entry.byLevel.everyday.headline,
      entry.byLevel.builder.headline,
      `${entry.id} should adapt headline between everyday and builder`
    );
  });
});

test('Universal Societal Studio Driver.js tour builds 8 expandable steps adapted for all 3 societal levels', () => {
  const everydaySteps = buildSocietalStudioTourSteps('everyday');
  const builderSteps = buildSocietalStudioTourSteps('builder');
  const specialistSteps = buildSocietalStudioTourSteps('specialist');

  assert.equal(everydaySteps.length, 8);
  assert.equal(builderSteps.length, 8);
  assert.equal(specialistSteps.length, 8);

  assert.notEqual(everydaySteps[0].description, specialistSteps[0].description);
  assert.notEqual(everydaySteps[2].description, builderSteps[2].description);
  assert.ok(ONBOARDING_CHECKLIST_ITEMS.some((i) => i.id === 'interiors-wallpaper'));
  assert.ok(ONBOARDING_CHECKLIST_ITEMS.some((i) => i.id === 'forensic-exif-audit'));

  for (const step of [...everydaySteps, ...builderSteps, ...specialistSteps]) {
    assert.ok(step.expandLabel.length > 4);
    assert.ok(step.useCases.length >= 2);
    assert.ok(step.sequenceTip.length > 10);
  }
});

test('README.md is properly ordered and every documented static artifact path exists on disk', () => {
  const rootDir = process.cwd();
  const readmePath = path.join(rootDir, 'README.md');
  assert.ok(fs.existsSync(readmePath), 'README.md must exist at repository root');

  const readme = fs.readFileSync(readmePath, 'utf-8');

  // Verify canonical repository ordering
  const sectionOrder = [
    '## Table of Contents',
    '## 1. Quick Start',
    '## 2. Environment Variables',
    '## 3. Design Constitution',
    '## 4. Core Studio Modalities',
    '## 5. Universal 3-Level Societal Tooltip',
    '## 6. Complete Artifacts & Personal Library Inventory',
    '## 7. Backend API Reference',
    '## 8. Repository Structure',
    '## 9. Testing, Portability & Security',
  ];

  let prevIdx = -1;
  for (const heading of sectionOrder) {
    const idx = readme.indexOf(heading);
    assert.ok(idx > prevIdx, `Expected "${heading}" in canonical order inside README.md`);
    prevIdx = idx;
  }

  // Verify every documented public/assets/... artifact path actually exists on disk
  const assetMatches = readme.match(/public\/assets\/[A-Za-z0-9_./-]+/g) ?? [];
  assert.ok(assetMatches.length >= 15, 'README should document all public/assets artifacts');
  for (const relPath of new Set(assetMatches)) {
    const cleaned = relPath.replace(/\/$/, '');
    assert.ok(
      fs.existsSync(path.join(rootDir, cleaned)),
      `Documented README artifact missing on disk: ${cleaned}`
    );
  }
});
