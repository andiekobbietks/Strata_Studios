import test from 'node:test';
import assert from 'node:assert/strict';
import {
  UK_OOH_FORMAT_SPECS,
  UK_OOH_MOCKUP_SCENES,
  evaluateBrandForUkOoh,
  findUkOohSpecBySceneId,
  isUkOohSceneId,
} from '../data/ukOohGuide';
import { buildUkOohTourSteps } from './driverTourEngine';

test('BDD: UK OOH & Transit Format Catalog Integrity', async (t) => {
  await t.test(
    'Happy Path: Given all 6 UK standard billboard and transit locations, Then each defines valid mm specs, frameBounds, and both Teen & Pro ICP copy',
    () => {
      assert.equal(UK_OOH_FORMAT_SPECS.length, 6);
      assert.equal(UK_OOH_MOCKUP_SCENES.length, 6);

      const expectedIds = [
        'uk-tube-16sheet',
        'uk-overground-6sheet',
        'uk-roadside-48sheet',
        'uk-bus-shelter-6sheet',
        'uk-london-bus-tside',
        'uk-landmark-96sheet',
      ];
      for (const id of expectedIds) {
        assert.equal(isUkOohSceneId(id as never), true);
        const spec = findUkOohSpecBySceneId(id as never);
        assert.ok(spec, `Missing spec for ${id}`);
        assert.ok(spec.physicalMm.width > 0 && spec.physicalMm.height > 0);
        assert.ok(spec.visibleMm.width < spec.physicalMm.width);
        assert.ok(spec.safeZoneMm >= 75);
        assert.ok(spec.teenSummary.length > 40);
        assert.ok(spec.teenSizeAnalogy.length > 15);
        assert.ok(spec.proSummary.length > 40);
        assert.ok(spec.proPrintChecklist.length >= 3);
        assert.ok(spec.scene.frameBounds);
        assert.ok(spec.scene.frameBounds.leftPct >= 0 && spec.scene.frameBounds.widthPct > 10);
        assert.ok(spec.scene.imageSrc.startsWith('/src/assets/images/uk_ooh_'));
      }
    }
  );
});

test('BDD: UK OOH Readiness Auditor (Happy & Unhappy Paths)', async (t) => {
  await t.test(
    'Happy Path: Given Strata Studio pure vectors on London Underground 16-Sheet, Then report is ready with >=4.5:1 contrast',
    () => {
      const report = evaluateBrandForUkOoh({
        formatId: 'uk-tube-16sheet',
        brandName: 'Strata Studio',
        primaryHexes: ['#0D1114', '#1C381D', '#B38B4D'],
        isPureVector: true,
        pathCount: 24,
        maxLayerCount: 10,
      });

      assert.equal(report.overallStatus, 'ready');
      assert.ok(report.contrastRatioOnWhite >= 12);
      assert.equal(report.checks.length, 4);
      assert.ok(report.checks.every((c) => c.status === 'pass'));
    }
  );

  await t.test(
    'Happy Path Advisory: Given Nostalgia D’Italia intricate 1186-path crest on fast Roadside 48-Sheet, Then emits cognitive-load warning with both Teen and Pro advice',
    () => {
      const report = evaluateBrandForUkOoh({
        formatId: 'uk-roadside-48sheet',
        brandName: "Nostalgia D'Italia",
        primaryHexes: ['#1C381D', '#7D1416', '#D4B475'],
        isPureVector: true,
        pathCount: 1186,
        maxLayerCount: 12,
      });

      assert.equal(report.overallStatus, 'review');
      const loadCheck = report.checks.find((c) => c.id === 'cognitive-load');
      assert.equal(loadCheck?.status, 'warn');
      assert.ok(loadCheck?.teenMessage.includes('1186'));
      assert.ok(loadCheck?.proMessage.includes('180 mm'));
    }
  );

  await t.test(
    'Unhappy Path: Given low-contrast pastel ink and raster artwork on UK 96-Sheet Landmark, Then returns action-needed with fail flags',
    () => {
      const report = evaluateBrandForUkOoh({
        formatId: 'uk-landmark-96sheet',
        brandName: 'Faint Raster Brand',
        primaryHexes: ['#F2F2F2'],
        isPureVector: false,
        pathCount: 10,
        maxLayerCount: 1,
      });

      assert.equal(report.overallStatus, 'action-needed');
      assert.equal(report.checks.find((c) => c.id === 'vector-scale')?.status, 'fail');
      assert.equal(report.checks.find((c) => c.id === 'contrast')?.status, 'fail');
    }
  );

  await t.test(
    'Unhappy Path: Given an unknown UK OOH format ID, Then throws descriptive validation error',
    () => {
      assert.throws(
        () =>
          evaluateBrandForUkOoh({
            formatId: 'mars-billboard' as never,
            brandName: 'Test',
            primaryHexes: ['#000000'],
            isPureVector: true,
            pathCount: 10,
            maxLayerCount: 2,
          }),
        /Unknown UK OOH format ID/
      );
    }
  );
});

test('BDD: Driver.js Dual-Mode UK OOH Tour Steps (Simple/Teen vs Advanced ICP)', () => {
  const teenSteps = buildUkOohTourSteps('teen');
  const proSteps = buildUkOohTourSteps('pro');

  assert.ok(teenSteps.length >= 5);
  assert.equal(teenSteps.length, proSteps.length);
  // Teen mode uses plain-English analogies; Pro mode cites UK mm / FOGRA39 / TfL specs
  const teenAllText = teenSteps.map((s) => `${s.popover?.title} ${s.popover?.description}`).join(' ');
  const proAllText = proSteps.map((s) => `${s.popover?.title} ${s.popover?.description}`).join(' ');
  assert.ok(/3 seconds|taxi|fridge|simple|bus/i.test(teenAllText));
  assert.ok(/FOGRA39|1:10|3048|6096|TfL|Route UK/i.test(proAllText));
  assert.notEqual(teenAllText, proAllText);
});
