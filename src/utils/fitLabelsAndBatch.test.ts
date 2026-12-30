import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeVisualSemantics,
  estimateContrastRatio,
  getFitTier,
} from './visualSemanticsEngine';
import {
  batchSetLayerLock,
  batchSetLayerVisibility,
  type SvgLayerItem,
} from './svgLayerEngine';

function makeLayer(id: string, visible = true, locked = false): SvgLayerItem {
  return {
    id,
    label: id,
    visible,
    locked,
    opacity: 1,
    fillOverride: null,
    strokeOverride: null,
    pathCount: 2,
    textCount: 0,
    plateTag: 'custom',
    transform: { tx: 0, ty: 0, scaleX: 1, scaleY: 1 },
  };
}

describe('Hub Fit Labels & Contrast Transparency', () => {
  it('maps scores and ink modes to clear plain-English fit tiers', () => {
    assert.equal(getFitTier(97, 'auto').label, 'Best Match');
    assert.equal(getFitTier(95, 'live').label, 'Best Match');
    assert.equal(getFitTier(90, 'auto').label, 'Strong Match');
    assert.equal(getFitTier(84, 'gold').label, 'Auto-Adjusted');
    assert.equal(getFitTier(72, 'ukipo').label, 'Auto-Adjusted');
    assert.equal(getFitTier(82, 'auto').label, 'Good Match');
  });

  it('computes realistic WCAG contrast ratios', () => {
    assert.equal(estimateContrastRatio('#000000', '#FFFFFF'), 21);
    assert.equal(estimateContrastRatio('#FFFFFF', '#FFFFFF'), 1);
    assert.ok(estimateContrastRatio('#F4EDE0', '#111318') > 12);
  });

  it('attaches fitTier, contrastRatio, and isHeuristic to every semantic match', () => {
    const report = analyzeVisualSemantics({
      plates: [
        { hex: '#0B0B0B', pixelSharePct: 60 },
        { hex: '#39FF14', pixelSharePct: 40 },
      ],
      totalPathCount: 24,
      brandName: 'Test Techwear',
    });
    assert.ok(report.topMockupMatches.length > 0);
    for (const match of report.topMockupMatches) {
      assert.equal(match.isHeuristic, true);
      assert.ok(['Best Match', 'Strong Match', 'Auto-Adjusted', 'Good Match'].includes(match.fitTier.label));
      assert.ok(match.contrastRatio >= 1 && match.contrastRatio <= 21);
    }
  });
});

describe('Layer Stack Batch Visibility & Lock Helpers', () => {
  it('shows or hides only the targeted filtered layers', () => {
    const initial = [
      makeLayer('plate-1', true, false),
      makeLayer('plate-2', false, false),
      makeLayer('plate-3', true, false),
    ];

    const hidden = batchSetLayerVisibility(initial, ['plate-1', 'plate-3'], false);
    assert.equal(hidden[0].visible, false);
    assert.equal(hidden[1].visible, false);
    assert.equal(hidden[2].visible, false);

    const restored = batchSetLayerVisibility(hidden, ['plate-2'], true);
    assert.equal(restored[0].visible, false);
    assert.equal(restored[1].visible, true);
    assert.equal(restored[2].visible, false);
  });

  it('locks or unlocks only the targeted filtered layers', () => {
    const initial = [
      makeLayer('plate-1', true, false),
      makeLayer('plate-2', true, true),
      makeLayer('plate-3', false, false),
    ];

    const locked = batchSetLayerLock(initial, ['plate-1'], true);
    assert.equal(locked[0].locked, true);
    assert.equal(locked[1].locked, true);
    assert.equal(locked[2].locked, false);

    const unlocked = batchSetLayerLock(locked, ['plate-1', 'plate-2'], false);
    assert.equal(unlocked[0].locked, false);
    assert.equal(unlocked[1].locked, false);
    assert.equal(unlocked[2].locked, false);
  });
});
