export type StudioShortcutAction =
  | 'undo'
  | 'redo'
  | 'crop1_1'
  | 'crop9_16'
  | 'crop16_9'
  | 'crop4_5'
  | 'crop3_4'
  | 'crop4_3';

export interface ShortcutBinding {
  key: string; // e.g. 'Z', 'Y', '1', '2'
  ctrlOrCmd?: boolean;
  shift?: boolean;
  alt?: boolean;
}

export interface ShortcutActionMeta {
  id: StudioShortcutAction;
  category: 'history' | 'crop';
  label: string;
  description: string;
  aspectRatio?: string;
}

export interface ShortcutsConfigFile {
  format: 'strata-shortcuts-v1';
  exportedAt: string;
  shortcuts: Record<StudioShortcutAction, ShortcutBinding>;
  metadata: {
    appName: string;
    version: string;
    description: string;
  };
}

export const SHORTCUT_ACTION_DEFINITIONS: ShortcutActionMeta[] = [
  {
    id: 'undo',
    category: 'history',
    label: 'Undo last change',
    description: 'Revert the most recent artboard transform, layer edit, or style change',
  },
  {
    id: 'redo',
    category: 'history',
    label: 'Redo previous change',
    description: 'Restore the previously undone state from the history stack',
  },
  {
    id: 'crop1_1',
    category: 'crop',
    label: '1:1 Square Feed / Post',
    description: 'Set artboard output ratio to 1:1 for Instagram and square marketing feeds',
    aspectRatio: '1:1',
  },
  {
    id: 'crop9_16',
    category: 'crop',
    label: '9:16 Story / Reels / TikTok',
    description: 'Set artboard output ratio to 9:16 vertical full-bleed mobile format',
    aspectRatio: '9:16',
  },
  {
    id: 'crop16_9',
    category: 'crop',
    label: '16:9 Landscape / Video / OOH',
    description: 'Set artboard output ratio to 16:9 widescreen display or billboard spec',
    aspectRatio: '16:9',
  },
  {
    id: 'crop4_5',
    category: 'crop',
    label: '4:5 Portrait Feed',
    description: 'Set artboard output ratio to 4:5 vertical feed portrait specification',
    aspectRatio: '4:5',
  },
  {
    id: 'crop3_4',
    category: 'crop',
    label: '3:4 Standard Print',
    description: 'Set artboard output ratio to 3:4 standard editorial catalog or fine-art print',
    aspectRatio: '3:4',
  },
  {
    id: 'crop4_3',
    category: 'crop',
    label: '4:3 Classic Presentation',
    description: 'Set artboard output ratio to 4:3 classic presentation slide geometry',
    aspectRatio: '4:3',
  },
];

export const DEFAULT_STUDIO_SHORTCUTS: Record<StudioShortcutAction, ShortcutBinding> = {
  undo: { key: 'Z', ctrlOrCmd: true, shift: false, alt: false },
  redo: { key: 'Z', ctrlOrCmd: true, shift: true, alt: false },
  crop1_1: { key: '1', ctrlOrCmd: false, shift: false, alt: false },
  crop9_16: { key: '2', ctrlOrCmd: false, shift: false, alt: false },
  crop16_9: { key: '3', ctrlOrCmd: false, shift: false, alt: false },
  crop4_5: { key: '4', ctrlOrCmd: false, shift: false, alt: false },
  crop3_4: { key: '5', ctrlOrCmd: false, shift: false, alt: false },
  crop4_3: { key: '6', ctrlOrCmd: false, shift: false, alt: false },
};

export const SHORTCUTS_STORAGE_KEY = 'strata_studio_custom_shortcuts_v1';

export function normalizeKey(rawKey: string): string {
  const trimmed = rawKey.trim();
  if (trimmed.length === 1) {
    return trimmed.toUpperCase();
  }
  // Named keys like Escape, Enter, Backspace, ArrowUp
  return trimmed;
}

export function formatShortcut(binding: ShortcutBinding): string {
  const parts: string[] = [];
  if (binding.ctrlOrCmd) {
    parts.push('Ctrl/Cmd');
  }
  if (binding.alt) {
    parts.push('Alt');
  }
  if (binding.shift) {
    parts.push('Shift');
  }
  parts.push(binding.key.toUpperCase());
  return parts.join(' + ');
}

export function getShortcutBadgeParts(binding: ShortcutBinding): {
  modifiers: string[];
  key: string;
} {
  const modifiers: string[] = [];
  if (binding.ctrlOrCmd) modifiers.push('Ctrl');
  if (binding.alt) modifiers.push('Alt');
  if (binding.shift) modifiers.push('Shift');
  return {
    modifiers,
    key: binding.key.toUpperCase(),
  };
}

export function matchesShortcut(event: KeyboardEvent, binding: ShortcutBinding): boolean {
  const eventKey = normalizeKey(event.key);
  const bindingKey = normalizeKey(binding.key);

  if (eventKey !== bindingKey) {
    return false;
  }

  const ctrlCmdPressed = Boolean(event.ctrlKey || event.metaKey);
  const requiredCtrlCmd = Boolean(binding.ctrlOrCmd);
  if (ctrlCmdPressed !== requiredCtrlCmd) {
    return false;
  }

  const shiftPressed = Boolean(event.shiftKey);
  const requiredShift = Boolean(binding.shift);
  if (shiftPressed !== requiredShift) {
    return false;
  }

  const altPressed = Boolean(event.altKey);
  const requiredAlt = Boolean(binding.alt);
  if (altPressed !== requiredAlt) {
    return false;
  }

  return true;
}

export function loadCustomShortcuts(): Record<StudioShortcutAction, ShortcutBinding> {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_STUDIO_SHORTCUTS };
  }
  try {
    const raw = window.localStorage.getItem(SHORTCUTS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STUDIO_SHORTCUTS };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_STUDIO_SHORTCUTS };
    }

    const result = { ...DEFAULT_STUDIO_SHORTCUTS };
    for (const key of Object.keys(DEFAULT_STUDIO_SHORTCUTS) as StudioShortcutAction[]) {
      if (parsed[key] && typeof parsed[key].key === 'string' && parsed[key].key.length > 0) {
        result[key] = {
          key: normalizeKey(parsed[key].key),
          ctrlOrCmd: Boolean(parsed[key].ctrlOrCmd),
          shift: Boolean(parsed[key].shift),
          alt: Boolean(parsed[key].alt),
        };
      }
    }
    return result;
  } catch {
    return { ...DEFAULT_STUDIO_SHORTCUTS };
  }
}

export function saveCustomShortcuts(
  shortcuts: Record<StudioShortcutAction, ShortcutBinding>
): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(SHORTCUTS_STORAGE_KEY, JSON.stringify(shortcuts));
    return true;
  } catch {
    return false;
  }
}

export function resetCustomShortcuts(): Record<StudioShortcutAction, ShortcutBinding> {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(SHORTCUTS_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  return { ...DEFAULT_STUDIO_SHORTCUTS };
}

export function checkShortcutConflict(
  targetAction: StudioShortcutAction,
  newBinding: ShortcutBinding,
  currentShortcuts: Record<StudioShortcutAction, ShortcutBinding>
): StudioShortcutAction | null {
  for (const [actionId, existing] of Object.entries(currentShortcuts) as [
    StudioShortcutAction,
    ShortcutBinding,
  ][]) {
    if (actionId === targetAction) continue;
    if (
      normalizeKey(existing.key) === normalizeKey(newBinding.key) &&
      Boolean(existing.ctrlOrCmd) === Boolean(newBinding.ctrlOrCmd) &&
      Boolean(existing.shift) === Boolean(newBinding.shift) &&
      Boolean(existing.alt) === Boolean(newBinding.alt)
    ) {
      return actionId;
    }
  }
  return null;
}

/**
 * Builds a JSON configuration string for export
 */
export function exportShortcutsToJson(
  shortcuts: Record<StudioShortcutAction, ShortcutBinding>
): string {
  const file: ShortcutsConfigFile = {
    format: 'strata-shortcuts-v1',
    exportedAt: new Date().toISOString(),
    shortcuts,
    metadata: {
      appName: 'Strata Studio',
      version: '1.0.0',
      description: 'Custom keyboard shortcuts for undo, redo, and quick cropping presets',
    },
  };
  return JSON.stringify(file, null, 2);
}

/**
 * Browser download helper for exporting JSON config
 */
export function triggerShortcutsJsonDownload(
  shortcuts: Record<StudioShortcutAction, ShortcutBinding>,
  filename = 'strata-shortcuts-config.json'
): void {
  if (typeof window === 'undefined') return;
  const jsonStr = exportShortcutsToJson(shortcuts);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export interface ParseShortcutsResult {
  ok: boolean;
  shortcuts?: Record<StudioShortcutAction, ShortcutBinding>;
  conflicts?: Array<{ action: StudioShortcutAction; conflictsWith: StudioShortcutAction }>;
  error?: string;
}

/**
 * Parses and validates an uploaded JSON shortcut configuration file.
 * Returns validated shortcuts and flags any internal duplicate/conflict bindings.
 */
export function parseAndValidateShortcutsJson(jsonString: string): ParseShortcutsResult {
  try {
    const parsed = JSON.parse(jsonString);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'File content is not a valid JSON object.' };
    }

    // Accept either full export package { format, shortcuts } or flat shortcuts map
    const sourceShortcuts = parsed.shortcuts && typeof parsed.shortcuts === 'object'
      ? parsed.shortcuts
      : parsed;

    const validated: Record<StudioShortcutAction, ShortcutBinding> = { ...DEFAULT_STUDIO_SHORTCUTS };
    const recognizedKeys = Object.keys(DEFAULT_STUDIO_SHORTCUTS) as StudioShortcutAction[];
    let validCount = 0;

    for (const key of recognizedKeys) {
      const entry = sourceShortcuts[key];
      if (entry && typeof entry === 'object' && typeof entry.key === 'string' && entry.key.trim().length > 0) {
        validated[key] = {
          key: normalizeKey(entry.key),
          ctrlOrCmd: Boolean(entry.ctrlOrCmd),
          shift: Boolean(entry.shift),
          alt: Boolean(entry.alt),
        };
        validCount++;
      }
    }

    if (validCount === 0) {
      return {
        ok: false,
        error: 'No recognized keyboard shortcut actions (undo, redo, crop presets) were found in the file.',
      };
    }

    // Check for internal conflicts across the validated shortcuts
    const conflicts: Array<{ action: StudioShortcutAction; conflictsWith: StudioShortcutAction }> = [];
    for (let i = 0; i < recognizedKeys.length; i++) {
      for (let j = i + 1; j < recognizedKeys.length; j++) {
        const actionA = recognizedKeys[i];
        const actionB = recognizedKeys[j];
        const bindingA = validated[actionA];
        const bindingB = validated[actionB];
        if (
          normalizeKey(bindingA.key) === normalizeKey(bindingB.key) &&
          Boolean(bindingA.ctrlOrCmd) === Boolean(bindingB.ctrlOrCmd) &&
          Boolean(bindingA.shift) === Boolean(bindingB.shift) &&
          Boolean(bindingA.alt) === Boolean(bindingB.alt)
        ) {
          conflicts.push({ action: actionA, conflictsWith: actionB });
        }
      }
    }

    return {
      ok: true,
      shortcuts: validated,
      conflicts: conflicts.length > 0 ? conflicts : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? `Invalid JSON syntax: ${err.message}` : 'Failed to parse JSON file.',
    };
  }
}
