import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeSnapshotSizeStats,
  formatStorageBytes,
} from './strataIndexedDb';
import {
  buildWorkspaceUrlSearch,
  isValidWorkspaceTab,
  parseWorkspaceUrl,
} from './urlWorkspaceSync';
import type { LocalRestorePoint, StrataWorkspaceSnapshot } from './strataPackageFormat';

test('formatStorageBytes renders human-readable B, KB, MB, and GB labels', () => {
  assert.equal(formatStorageBytes(0), '0 B');
  assert.equal(formatStorageBytes(512), '512 B');
  assert.equal(formatStorageBytes(1536), '1.5 KB');
  assert.equal(formatStorageBytes(140 * 1024), '140 KB');
  assert.equal(formatStorageBytes(2.5 * 1024 * 1024), '2.50 MB');
  assert.equal(formatStorageBytes(1.25 * 1024 * 1024 * 1024), '1.25 GB');
});

test('computeSnapshotSizeStats measures workspace and restore point bytes accurately', () => {
  const mockSnap: StrataWorkspaceSnapshot = {
    formatVersion: '1.0.0',
    savedAt: '2026-12-27T12:00:00.000Z',
    preferences: {
      activeBrandId: 'sharon',
      completedChecklistIds: ['switch-brand'],
      preferredExportScale: 2,
      lastSavedAt: '2026-12-27T12:00:00.000Z',
    },
    customBrands: [],
    bundles: {},
    tm3ByBrand: {},
    approvalsByBrand: {},
    citations: [],
  };
  const mockPoints: LocalRestorePoint[] = [
    {
      id: 'rp-1',
      label: 'Checkpoint 1',
      note: 'Before cleanup',
      createdAt: '2026-12-27T12:00:00.000Z',
      brandCount: 4,
      activeBrandName: 'Sharon',
      snapshot: mockSnap,
    },
  ];

  const stats = computeSnapshotSizeStats(mockSnap, mockPoints, {
    engine: 'indexeddb',
    quotaBytes: 100 * 1024 * 1024,
    migratedFromLegacy: true,
  });

  assert.equal(stats.engine, 'indexeddb');
  assert.equal(stats.restorePointCount, 1);
  assert.equal(stats.customBrandCount, 0);
  assert.equal(stats.migratedFromLegacy, true);
  assert.ok(stats.workspaceBytes > 100);
  assert.ok(stats.restorePointsBytes > stats.workspaceBytes);
  assert.equal(stats.totalBytes, stats.workspaceBytes + stats.restorePointsBytes);
  assert.ok(stats.usageRatio !== null && stats.usageRatio > 0 && stats.usageRatio < 0.01);
});

test('urlWorkspaceSync validates tabs, parses queries, and preserves unrelated params', () => {
  assert.equal(isValidWorkspaceTab('scrollytelling'), true);
  assert.equal(isValidWorkspaceTab('layers'), true);
  assert.equal(isValidWorkspaceTab('unknown-tab'), false);

  const parsed = parseWorkspaceUrl('?tab=scrollytelling&brand=sharon&autostart=1');
  assert.equal(parsed.tab, 'scrollytelling');
  assert.equal(parsed.brandId, 'sharon');

  const invalid = parseWorkspaceUrl('?tab=invalid&brand=');
  assert.equal(invalid.tab, null);
  assert.equal(invalid.brandId, null);

  const updated = buildWorkspaceUrlSearch('?autostart=1&tab=hub&brand=nostalgia', {
    tab: 'layers',
    brandId: 'aktops',
  });
  const roundTrip = parseWorkspaceUrl(updated);
  assert.equal(roundTrip.tab, 'layers');
  assert.equal(roundTrip.brandId, 'aktops');
  assert.ok(updated.includes('autostart=1'));
});
