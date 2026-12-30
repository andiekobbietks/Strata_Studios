import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_STUDIO_SHORTCUTS,
  SHORTCUT_ACTION_DEFINITIONS,
  checkShortcutConflict,
  exportShortcutsToJson,
  formatShortcut,
  getShortcutBadgeParts,
  matchesShortcut,
  normalizeKey,
  parseAndValidateShortcutsJson,
  type ShortcutBinding,
} from './keyboardShortcuts';

describe('BDD: Keyboard Shortcuts Customizer Engine', () => {
  it('Happy Path: normalizes keys correctly', () => {
    assert.equal(normalizeKey('z'), 'Z');
    assert.equal(normalizeKey('1'), '1');
    assert.equal(normalizeKey('Escape'), 'Escape');
  });

  it('Happy Path: formats shortcut bindings into human readable strings', () => {
    const undoStr = formatShortcut(DEFAULT_STUDIO_SHORTCUTS.undo);
    assert.equal(undoStr, 'Ctrl/Cmd + Z');

    const redoStr = formatShortcut(DEFAULT_STUDIO_SHORTCUTS.redo);
    assert.equal(redoStr, 'Ctrl/Cmd + Shift + Z');

    const crop1Str = formatShortcut(DEFAULT_STUDIO_SHORTCUTS.crop1_1);
    assert.equal(crop1Str, '1');
  });

  it('Happy Path: splits shortcut badges into modifiers and key', () => {
    const badge = getShortcutBadgeParts(DEFAULT_STUDIO_SHORTCUTS.redo);
    assert.deepEqual(badge.modifiers, ['Ctrl', 'Shift']);
    assert.equal(badge.key, 'Z');

    const singleBadge = getShortcutBadgeParts(DEFAULT_STUDIO_SHORTCUTS.crop1_1);
    assert.deepEqual(singleBadge.modifiers, []);
    assert.equal(singleBadge.key, '1');
  });

  it('Happy Path: accurately matches simulated keyboard events for undo/redo and crops', () => {
    // Simulated Ctrl+Z event
    const undoEvent = {
      key: 'z',
      ctrlKey: true,
      metaKey: false,
      shiftKey: false,
      altKey: false,
    } as KeyboardEvent;
    assert.equal(matchesShortcut(undoEvent, DEFAULT_STUDIO_SHORTCUTS.undo), true);
    assert.equal(matchesShortcut(undoEvent, DEFAULT_STUDIO_SHORTCUTS.redo), false);

    // Simulated Cmd+Shift+Z (Mac)
    const redoMacEvent = {
      key: 'Z',
      ctrlKey: false,
      metaKey: true,
      shiftKey: true,
      altKey: false,
    } as KeyboardEvent;
    assert.equal(matchesShortcut(redoMacEvent, DEFAULT_STUDIO_SHORTCUTS.redo), true);

    // Simulated single key "1" for 1:1 crop
    const crop1Event = {
      key: '1',
      ctrlKey: false,
      metaKey: false,
      shiftKey: false,
      altKey: false,
    } as KeyboardEvent;
    assert.equal(matchesShortcut(crop1Event, DEFAULT_STUDIO_SHORTCUTS.crop1_1), true);

    // If Ctrl is pressed with "1", it should NOT trigger crop1
    const ctrl1Event = {
      key: '1',
      ctrlKey: true,
      metaKey: false,
      shiftKey: false,
      altKey: false,
    } as KeyboardEvent;
    assert.equal(matchesShortcut(ctrl1Event, DEFAULT_STUDIO_SHORTCUTS.crop1_1), false);
  });

  it('Happy Path: detects shortcut conflicts between actions', () => {
    const customShortcuts = { ...DEFAULT_STUDIO_SHORTCUTS };

    // Trying to assign '1' to crop9_16 should detect conflict with crop1_1
    const conflict = checkShortcutConflict(
      'crop9_16',
      { key: '1', ctrlOrCmd: false, shift: false, alt: false },
      customShortcuts
    );
    assert.equal(conflict, 'crop1_1');

    // Trying to assign an unused key '9' should produce no conflict
    const noConflict = checkShortcutConflict(
      'crop9_16',
      { key: '9', ctrlOrCmd: false, shift: false, alt: false },
      customShortcuts
    );
    assert.equal(noConflict, null);
  });

  it('Happy Path: exports shortcut configuration into valid JSON', () => {
    const jsonStr = exportShortcutsToJson(DEFAULT_STUDIO_SHORTCUTS);
    const parsed = JSON.parse(jsonStr);
    assert.equal(parsed.format, 'strata-shortcuts-v1');
    assert.ok(parsed.exportedAt);
    assert.equal(parsed.shortcuts.undo.key, 'Z');
    assert.equal(parsed.shortcuts.crop1_1.key, '1');
  });

  it('Happy Path: imports and validates JSON shortcut configuration', () => {
    const custom: Record<string, ShortcutBinding> = {
      ...DEFAULT_STUDIO_SHORTCUTS,
      crop1_1: { key: 'Q', ctrlOrCmd: false, shift: false, alt: false },
      crop9_16: { key: 'W', ctrlOrCmd: false, shift: false, alt: false },
    };
    const jsonStr = exportShortcutsToJson(custom as any);
    const result = parseAndValidateShortcutsJson(jsonStr);
    assert.equal(result.ok, true);
    assert.ok(result.shortcuts);
    assert.equal(result.shortcuts.crop1_1.key, 'Q');
    assert.equal(result.shortcuts.crop9_16.key, 'W');
    assert.equal(result.conflicts, undefined);
  });

  it('Happy Path: detects duplicate key combination conflicts in imported JSON', () => {
    const conflictingJson = JSON.stringify({
      format: 'strata-shortcuts-v1',
      shortcuts: {
        ...DEFAULT_STUDIO_SHORTCUTS,
        crop9_16: { key: '1', ctrlOrCmd: false, shift: false, alt: false }, // conflicts with crop1_1 ('1')
      },
    });
    const result = parseAndValidateShortcutsJson(conflictingJson);
    assert.equal(result.ok, true);
    assert.ok(result.conflicts);
    assert.equal(result.conflicts.length, 1);
    assert.equal(result.conflicts[0].action, 'crop1_1');
    assert.equal(result.conflicts[0].conflictsWith, 'crop9_16');
  });

  it('Unhappy Path: returns error on malformed or empty JSON', () => {
    const badSyntax = parseAndValidateShortcutsJson('{ not json }');
    assert.equal(badSyntax.ok, false);
    assert.ok(badSyntax.error?.includes('Invalid JSON'));

    const emptyObj = parseAndValidateShortcutsJson('{}');
    assert.equal(emptyObj.ok, false);
    assert.ok(emptyObj.error?.includes('No recognized keyboard shortcut'));
  });

  it('Boundary: all 18 predefined actions have metadata and definitions', () => {
    assert.equal(SHORTCUT_ACTION_DEFINITIONS.length, 18);
    const ids = SHORTCUT_ACTION_DEFINITIONS.map((d) => d.id);
    assert.ok(ids.includes('undo'));
    assert.ok(ids.includes('redo'));
    assert.ok(ids.includes('crop1_1'));
    assert.ok(ids.includes('crop9_16'));
    assert.ok(ids.includes('crop16_9'));
    assert.ok(ids.includes('crop4_5'));
    assert.ok(ids.includes('crop3_4'));
    assert.ok(ids.includes('crop4_3'));
    assert.ok(ids.includes('tabHub'));
    assert.ok(ids.includes('tabInteriors'));
    assert.ok(ids.includes('tabLayers'));
    assert.ok(ids.includes('tabMockups'));
    assert.ok(ids.includes('tabBrandKit'));
    assert.ok(ids.includes('tabSheets'));
    assert.ok(ids.includes('nudgeUp'));
    assert.ok(ids.includes('nudgeDown'));
    assert.ok(ids.includes('nudgeLeft'));
    assert.ok(ids.includes('nudgeRight'));
  });

  it('Happy Path: matches tab switching (Alt+1..6) and arrow nudge shortcuts with readable arrow symbols', () => {
    const alt3 = {
      key: '3',
      ctrlKey: false,
      metaKey: false,
      shiftKey: false,
      altKey: true,
    } as KeyboardEvent;
    assert.equal(matchesShortcut(alt3, DEFAULT_STUDIO_SHORTCUTS.tabLayers), true);
    assert.equal(matchesShortcut(alt3, DEFAULT_STUDIO_SHORTCUTS.crop16_9), false);

    const arrowUp = {
      key: 'ArrowUp',
      ctrlKey: false,
      metaKey: false,
      shiftKey: false,
      altKey: false,
    } as KeyboardEvent;
    assert.equal(matchesShortcut(arrowUp, DEFAULT_STUDIO_SHORTCUTS.nudgeUp), true);
    assert.equal(formatShortcut(DEFAULT_STUDIO_SHORTCUTS.nudgeUp), '↑');
    assert.deepEqual(getShortcutBadgeParts(DEFAULT_STUDIO_SHORTCUTS.nudgeLeft), {
      modifiers: [],
      key: '←',
    });
  });
});

