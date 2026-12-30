import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Command,
  Download,
  Edit2,
  HelpCircle,
  RotateCcw,
  Search,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  DEFAULT_STUDIO_SHORTCUTS,
  SHORTCUT_ACTION_DEFINITIONS,
  checkShortcutConflict,
  formatShortcut,
  getShortcutBadgeParts,
  normalizeKey,
  parseAndValidateShortcutsJson,
  resetCustomShortcuts,
  saveCustomShortcuts,
  triggerShortcutsJsonDownload,
  type ShortcutActionMeta,
  type ShortcutBinding,
  type StudioShortcutAction,
} from '../utils/keyboardShortcuts';
import { StudioTooltip } from './StudioTooltip';

interface KeyboardShortcutsModalProps {
  open: boolean;
  shortcuts: Record<StudioShortcutAction, ShortcutBinding>;
  onClose: () => void;
  onUpdateShortcuts: (updated: Record<StudioShortcutAction, ShortcutBinding>) => void;
}

export function KeyboardShortcutsModal({
  open,
  shortcuts,
  onClose,
  onUpdateShortcuts,
}: KeyboardShortcutsModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [recordingAction, setRecordingAction] = useState<StudioShortcutAction | null>(null);
  const [conflictWarning, setConflictWarning] = useState<{
    action: StudioShortcutAction;
    conflictWith: StudioShortcutAction;
    binding: ShortcutBinding;
  } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  // Clear states when opening or closing
  useEffect(() => {
    if (!open) {
      setRecordingAction(null);
      setConflictWarning(null);
      setSearchQuery('');
    }
  }, [open]);

  // Toast auto-dismiss
  useEffect(() => {
    if (!feedbackToast) return;
    const timer = window.setTimeout(() => setFeedbackToast(null), 3000);
    return () => window.clearTimeout(timer);
  }, [feedbackToast]);

  // Key recording listener
  useEffect(() => {
    if (!open || !recordingAction) return;

    const handleRecordKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      // If Escape pressed without modifier, cancel recording
      if (e.key === 'Escape' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        setRecordingAction(null);
        setConflictWarning(null);
        return;
      }

      // Ignore pure modifier presses
      if (['Control', 'Meta', 'Shift', 'Alt'].includes(e.key)) {
        return;
      }

      const newBinding: ShortcutBinding = {
        key: normalizeKey(e.key),
        ctrlOrCmd: Boolean(e.ctrlKey || e.metaKey),
        shift: Boolean(e.shiftKey),
        alt: Boolean(e.altKey),
      };

      // Check conflict
      const conflict = checkShortcutConflict(recordingAction, newBinding, shortcuts);
      if (conflict) {
        setConflictWarning({
          action: recordingAction,
          conflictWith: conflict,
          binding: newBinding,
        });
        return;
      }

      // Apply binding
      const updated = {
        ...shortcuts,
        [recordingAction]: newBinding,
      };
      saveCustomShortcuts(updated);
      onUpdateShortcuts(updated);

      const meta = SHORTCUT_ACTION_DEFINITIONS.find((d) => d.id === recordingAction);
      setFeedbackToast(
        `Updated shortcut for "${meta?.label || recordingAction}" to ${formatShortcut(newBinding)}`
      );
      setRecordingAction(null);
      setConflictWarning(null);
    };

    window.addEventListener('keydown', handleRecordKey, { capture: true });
    return () => window.removeEventListener('keydown', handleRecordKey, { capture: true });
  }, [open, recordingAction, shortcuts, onUpdateShortcuts]);

  const handleConfirmReassign = () => {
    if (!conflictWarning) return;
    const { action, conflictWith, binding } = conflictWarning;

    // Swap or clear conflict
    const updated = {
      ...shortcuts,
      [action]: binding,
      [conflictWith]: DEFAULT_STUDIO_SHORTCUTS[conflictWith], // Reset conflicting one to default
    };
    saveCustomShortcuts(updated);
    onUpdateShortcuts(updated);

    const actionMeta = SHORTCUT_ACTION_DEFINITIONS.find((d) => d.id === action);
    const conflictMeta = SHORTCUT_ACTION_DEFINITIONS.find((d) => d.id === conflictWith);
    setFeedbackToast(
      `Reassigned ${formatShortcut(binding)} to "${actionMeta?.label}". "${conflictMeta?.label}" reset to default.`
    );
    setRecordingAction(null);
    setConflictWarning(null);
  };

  const handleResetSingle = (actionId: StudioShortcutAction) => {
    const defaultBinding = DEFAULT_STUDIO_SHORTCUTS[actionId];
    const updated = {
      ...shortcuts,
      [actionId]: defaultBinding,
    };
    saveCustomShortcuts(updated);
    onUpdateShortcuts(updated);

    const meta = SHORTCUT_ACTION_DEFINITIONS.find((d) => d.id === actionId);
    setFeedbackToast(`Reset "${meta?.label}" to factory default (${formatShortcut(defaultBinding)})`);
  };

  const handleResetAll = () => {
    const reset = resetCustomShortcuts();
    onUpdateShortcuts(reset);
    setRecordingAction(null);
    setConflictWarning(null);
    setFeedbackToast('All keyboard shortcuts reset to factory defaults.');
  };

  const handleExportJson = () => {
    triggerShortcutsJsonDownload(shortcuts);
    setFeedbackToast('Exported custom shortcuts to strata-shortcuts-config.json');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      const res = parseAndValidateShortcutsJson(text);
      if (!res.ok || !res.shortcuts) {
        setImportError(res.error || 'Failed to import shortcuts from file.');
        return;
      }
      saveCustomShortcuts(res.shortcuts);
      onUpdateShortcuts(res.shortcuts);
      if (res.conflicts && res.conflicts.length > 0) {
        setFeedbackToast(
          `Imported shortcuts with ${res.conflicts.length} duplicate binding conflict(s) flagged below.`
        );
      } else {
        setFeedbackToast(`Successfully imported shortcuts configuration from ${file.name}`);
      }
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to read file.');
    } finally {
      e.target.value = '';
    }
  };

  const activeDuplicateConflicts = useMemo(() => {
    const map = new Map<StudioShortcutAction, StudioShortcutAction>();
    const recognizedKeys = Object.keys(shortcuts) as StudioShortcutAction[];
    for (let i = 0; i < recognizedKeys.length; i++) {
      for (let j = i + 1; j < recognizedKeys.length; j++) {
        const actionA = recognizedKeys[i];
        const actionB = recognizedKeys[j];
        const bindingA = shortcuts[actionA];
        const bindingB = shortcuts[actionB];
        if (
          normalizeKey(bindingA.key) === normalizeKey(bindingB.key) &&
          Boolean(bindingA.ctrlOrCmd) === Boolean(bindingB.ctrlOrCmd) &&
          Boolean(bindingA.shift) === Boolean(bindingB.shift) &&
          Boolean(bindingA.alt) === Boolean(bindingB.alt)
        ) {
          map.set(actionA, actionB);
          map.set(actionB, actionA);
        }
      }
    }
    return map;
  }, [shortcuts]);

  const customizedCount = useMemo(() => {
    let count = 0;
    for (const [key, val] of Object.entries(shortcuts) as [StudioShortcutAction, ShortcutBinding][]) {
      const def = DEFAULT_STUDIO_SHORTCUTS[key];
      if (
        def &&
        (def.key !== val.key ||
          Boolean(def.ctrlOrCmd) !== Boolean(val.ctrlOrCmd) ||
          Boolean(def.shift) !== Boolean(val.shift) ||
          Boolean(def.alt) !== Boolean(val.alt))
      ) {
        count++;
      }
    }
    return count;
  }, [shortcuts]);

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SHORTCUT_ACTION_DEFINITIONS.filter(
      (d) => d.category === 'history' && (!q || d.label.toLowerCase().includes(q) || d.id.includes(q))
    );
  }, [searchQuery]);

  const filteredCrops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SHORTCUT_ACTION_DEFINITIONS.filter(
      (d) =>
        d.category === 'crop' &&
        (!q ||
          d.label.toLowerCase().includes(q) ||
          d.id.includes(q) ||
          d.aspectRatio?.includes(q) ||
          shortcuts[d.id]?.key.toLowerCase().includes(q))
    );
  }, [searchQuery, shortcuts]);

  const filteredNavigation = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SHORTCUT_ACTION_DEFINITIONS.filter(
      (d) =>
        d.category === 'navigation' &&
        (!q ||
          d.label.toLowerCase().includes(q) ||
          d.id.includes(q) ||
          d.tabId?.includes(q) ||
          shortcuts[d.id]?.key.toLowerCase().includes(q))
    );
  }, [searchQuery, shortcuts]);

  const filteredNudge = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SHORTCUT_ACTION_DEFINITIONS.filter(
      (d) =>
        d.category === 'nudge' &&
        (!q ||
          d.label.toLowerCase().includes(q) ||
          d.id.includes(q) ||
          d.description.toLowerCase().includes(q) ||
          shortcuts[d.id]?.key.toLowerCase().includes(q))
    );
  }, [searchQuery, shortcuts]);

  const renderShortcutRow = (def: ShortcutActionMeta) => {
    const binding = shortcuts[def.id] ?? DEFAULT_STUDIO_SHORTCUTS[def.id];
    const isDefault =
      binding.key === DEFAULT_STUDIO_SHORTCUTS[def.id].key &&
      Boolean(binding.ctrlOrCmd) === Boolean(DEFAULT_STUDIO_SHORTCUTS[def.id].ctrlOrCmd) &&
      Boolean(binding.shift) === Boolean(DEFAULT_STUDIO_SHORTCUTS[def.id].shift) &&
      Boolean(binding.alt) === Boolean(DEFAULT_STUDIO_SHORTCUTS[def.id].alt);
    const isRecording = recordingAction === def.id;
    const badgeParts = getShortcutBadgeParts(binding);

    return (
      <div
        key={def.id}
        data-testid={`shortcut-row-${def.id}`}
        className={`p-3 transition-colors ${
          isRecording ? 'bg-[#EFF6FF] border-l-4 border-l-[#1D4ED8]' : 'hover:bg-white'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#11181C]">
                {def.label}
              </span>
              {def.aspectRatio && (
                <span className="px-1.5 py-0.5 text-[10px] font-mono bg-[#F2F4F6] text-[#5A6570] rounded border border-[#D8DCE0]">
                  {def.aspectRatio}
                </span>
              )}
              {!isDefault && (
                <span className="px-1.5 py-0.5 text-[10px] font-mono bg-[#FFEDD5] text-[#9A3412] rounded border border-[#FED7AA]">
                  Custom
                </span>
              )}
              {activeDuplicateConflicts.has(def.id) && (
                <span
                  data-testid={`conflict-badge-${def.id}`}
                  className="px-1.5 py-0.5 text-[10px] font-mono bg-[#FEF2F2] text-[#991B1B] rounded border border-[#FECACA] inline-flex items-center gap-1 font-semibold"
                >
                  <AlertCircle className="w-3 h-3 text-[#DC2626]" aria-hidden="true" />
                  Duplicate key ({SHORTCUT_ACTION_DEFINITIONS.find((d) => d.id === activeDuplicateConflicts.get(def.id))?.label})
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#5A6570] mt-0.5">
              {def.description}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isRecording ? (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#1D4ED8] text-white text-xs font-mono animate-pulse">
                  <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                  Press key combo...
                </span>
                <button
                  type="button"
                  onClick={() => setRecordingAction(null)}
                  className="px-2 py-1 text-xs text-[#5A6570] hover:text-[#11181C] bg-white border border-[#D8DCE0] rounded"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRecordingAction(def.id);
                    setConflictWarning(null);
                  }}
                  title="Click to customize this key binding"
                  className="inline-flex items-center gap-1 font-mono text-xs cursor-pointer hover:opacity-80 transition-opacity"
                >
                  {badgeParts.modifiers.map((mod) => (
                    <kbd
                      key={mod}
                      className="px-2 py-1 bg-white border border-[#D8DCE0] rounded font-semibold shadow-2xs text-[#11181C]"
                    >
                      {mod}
                    </kbd>
                  ))}
                  {badgeParts.modifiers.length > 0 && (
                    <span className="text-[#68737D]">+</span>
                  )}
                  <kbd className="px-2.5 py-1 bg-white border border-[#11181C] rounded font-bold shadow-2xs text-[#11181C]">
                    {badgeParts.key}
                  </kbd>
                </button>

                <button
                  type="button"
                  data-testid={`edit-shortcut-${def.id}`}
                  onClick={() => {
                    setRecordingAction(def.id);
                    setConflictWarning(null);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#1D4ED8] hover:bg-[#EFF6FF] border border-[#BFDBFE] rounded transition-colors"
                >
                  <Edit2 className="w-3 h-3" aria-hidden="true" />
                  Change
                </button>

                {!isDefault && (
                  <StudioTooltip label="Reset to default binding">
                    <button
                      type="button"
                      onClick={() => handleResetSingle(def.id)}
                      className="p-1 text-[#5A6570] hover:text-[#11181C] hover:bg-[#ECEAE4] rounded"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </StudioTooltip>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="keyboard-shortcuts-title"
      data-testid="keyboard-shortcuts-modal"
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3 sm:p-4"
    >
      <div className="bg-white border border-[#D8DCE0] rounded-lg max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E4E6E8] bg-[#FAF9F6] flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#18181B] text-white text-[10px] font-mono uppercase tracking-wider">
                Studio Cheat Sheet &amp; Customizer
              </span>
              {customizedCount > 0 ? (
                <span className="text-[11px] font-mono text-[#9A3412] bg-[#FFEDD5] border border-[#FED7AA] px-2 py-0.5 rounded font-medium">
                  {customizedCount} Customized {customizedCount === 1 ? 'Binding' : 'Bindings'}
                </span>
              ) : (
                <span className="text-[11px] font-mono text-[#1C381D] bg-[#E8F5EC] border border-[#B7E1C4] px-2 py-0.5 rounded font-medium">
                  Factory Defaults Active
                </span>
              )}
            </div>
            <h2
              id="keyboard-shortcuts-title"
              className="font-display text-base sm:text-lg font-bold text-[#11181C] mt-1 flex items-center gap-2"
            >
              <Command className="w-5 h-5 text-[#1D4ED8]" aria-hidden="true" />
              Keyboard Shortcuts &amp; Custom Key Bindings
            </h2>
            <p className="text-xs text-[#5A6570] mt-0.5">
              Click &quot;Change&quot; or any key badge to record keys for Undo, Redo, Crop Frames, Tab Switching, and Layer Nudging.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts modal"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center text-[#5A6570] hover:text-[#11181C] hover:bg-[#ECEAE4] rounded-md shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Search & Actions Bar */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-[#E4E6E8] bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="relative flex-1 min-w-[200px]">
            <Search
              className="w-3.5 h-3.5 text-[#68737D] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search actions or keys (e.g. Undo, 16:9, Z)..."
              aria-label="Filter keyboard shortcuts"
              className="w-full min-h-[34px] pl-8 pr-3 py-1 text-xs bg-[#F8F9FA] border border-[#D8DCE0] rounded-md text-[#11181C] focus:outline-2 focus:outline-[#1D4ED8]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="export-shortcuts-json-btn"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#11181C] bg-[#F2F4F6] hover:bg-[#E4E6E8] border border-[#D8DCE0] rounded-md transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#11181C]" aria-hidden="true" />
              Export JSON
            </button>

            <button
              type="button"
              data-testid="import-shortcuts-json-btn"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#11181C] bg-[#F2F4F6] hover:bg-[#E4E6E8] border border-[#D8DCE0] rounded-md transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 text-[#11181C]" aria-hidden="true" />
              Import JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
              aria-label="Upload shortcut configuration JSON"
            />

            {customizedCount > 0 && (
              <button
                type="button"
                data-testid="reset-all-shortcuts-btn"
                onClick={handleResetAll}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#7D1416] bg-[#FDF2F2] hover:bg-[#FBE8E8] border border-[#F5C6C7] rounded-md transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset Defaults
              </button>
            )}
          </div>
        </div>

        {/* Feedback Toast */}
        {feedbackToast && (
          <div
            data-testid="shortcut-feedback-toast"
            className="bg-[#1C381D] text-white px-4 py-2 text-xs flex items-center justify-between gap-2 shrink-0 animate-fade-in"
          >
            <span className="flex items-center gap-1.5">
              <Check className="w-4 h-4 text-[#86EFAC]" aria-hidden="true" />
              {feedbackToast}
            </span>
            <button
              type="button"
              onClick={() => setFeedbackToast(null)}
              className="text-white/80 hover:text-white"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Import Error Banner */}
        {importError && (
          <div
            data-testid="shortcut-import-error"
            className="bg-[#FEF2F2] border-b border-[#FECACA] p-3 text-xs text-[#991B1B] flex items-center justify-between gap-3 shrink-0"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0" aria-hidden="true" />
              <span>
                <strong>Import Error:</strong> {importError}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setImportError(null)}
              className="text-[#991B1B] hover:text-[#7F1D1D] p-1"
              aria-label="Dismiss import error"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Conflict Warning Dialog Bar */}
        {conflictWarning && (
          <div
            data-testid="shortcut-conflict-warning"
            className="bg-[#FFFBEB] border-b border-[#FDE68A] p-3 text-xs text-[#92400E] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <strong>Shortcut Conflict:</strong> Combination{' '}
                <kbd className="px-1.5 py-0.5 bg-white border border-[#FCD34D] rounded font-mono font-bold">
                  {formatShortcut(conflictWarning.binding)}
                </kbd>{' '}
                is already assigned to{' '}
                <strong>
                  {SHORTCUT_ACTION_DEFINITIONS.find((d) => d.id === conflictWarning.conflictWith)?.label ||
                    conflictWarning.conflictWith}
                </strong>
                .
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
              <button
                type="button"
                onClick={() => setConflictWarning(null)}
                className="px-2.5 py-1 text-xs text-[#5A6570] hover:text-[#11181C]"
              >
                Choose Another Key
              </button>
              <button
                type="button"
                data-testid="confirm-reassign-shortcut-btn"
                onClick={handleConfirmReassign}
                className="px-3 py-1 bg-[#D97706] hover:bg-[#B45309] text-white font-medium rounded transition-colors"
              >
                Reassign &amp; Swap
              </button>
            </div>
          </div>
        )}

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-6">
          {/* Section 1: History Stack */}
          {filteredHistory.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[#11181C] uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                  History &amp; State Actions
                </h3>
                <span className="text-[11px] text-[#5A6570]">
                  Supports Undo &amp; Redo stacks
                </span>
              </div>

              <div className="border border-[#E4E6E8] rounded-md divide-y divide-[#EFEFEF] bg-[#FAFBFC] overflow-hidden">
                {filteredHistory.map((def) => {
                  const binding = shortcuts[def.id] ?? DEFAULT_STUDIO_SHORTCUTS[def.id];
                  const isDefault =
                    binding.key === DEFAULT_STUDIO_SHORTCUTS[def.id].key &&
                    Boolean(binding.ctrlOrCmd) === Boolean(DEFAULT_STUDIO_SHORTCUTS[def.id].ctrlOrCmd) &&
                    Boolean(binding.shift) === Boolean(DEFAULT_STUDIO_SHORTCUTS[def.id].shift) &&
                    Boolean(binding.alt) === Boolean(DEFAULT_STUDIO_SHORTCUTS[def.id].alt);
                  const isRecording = recordingAction === def.id;
                  const badgeParts = getShortcutBadgeParts(binding);

                  return (
                    <div
                      key={def.id}
                      data-testid={`shortcut-row-${def.id}`}
                      className={`p-3 transition-colors ${
                        isRecording ? 'bg-[#EFF6FF] border-l-4 border-l-[#1D4ED8]' : 'hover:bg-white'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-[#11181C]">
                              {def.label}
                            </span>
                            {!isDefault && (
                              <span className="px-1.5 py-0.5 text-[10px] font-mono bg-[#FFEDD5] text-[#9A3412] rounded border border-[#FED7AA]">
                                Custom
                              </span>
                            )}
                            {activeDuplicateConflicts.has(def.id) && (
                              <span
                                data-testid={`conflict-badge-${def.id}`}
                                className="px-1.5 py-0.5 text-[10px] font-mono bg-[#FEF2F2] text-[#991B1B] rounded border border-[#FECACA] inline-flex items-center gap-1 font-semibold"
                              >
                                <AlertCircle className="w-3 h-3 text-[#DC2626]" aria-hidden="true" />
                                Duplicate key ({SHORTCUT_ACTION_DEFINITIONS.find((d) => d.id === activeDuplicateConflicts.get(def.id))?.label})
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#5A6570] mt-0.5">
                            {def.description}
                          </p>
                        </div>

                        {/* Interactive Key Badges / Recording State */}
                        <div className="flex items-center gap-2 shrink-0">
                          {isRecording ? (
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#1D4ED8] text-white text-xs font-mono animate-pulse">
                                <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                                Press key combo...
                              </span>
                              <button
                                type="button"
                                onClick={() => setRecordingAction(null)}
                                className="px-2 py-1 text-xs text-[#5A6570] hover:text-[#11181C] bg-white border border-[#D8DCE0] rounded"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setRecordingAction(def.id);
                                  setConflictWarning(null);
                                }}
                                title="Click to customize this key binding"
                                className="inline-flex items-center gap-1 font-mono text-xs cursor-pointer hover:opacity-80 transition-opacity"
                              >
                                {badgeParts.modifiers.map((mod) => (
                                  <kbd
                                    key={mod}
                                    className="px-2 py-1 bg-white border border-[#D8DCE0] rounded font-semibold shadow-2xs text-[#11181C]"
                                  >
                                    {mod}
                                  </kbd>
                                ))}
                                {badgeParts.modifiers.length > 0 && (
                                  <span className="text-[#68737D]">+</span>
                                )}
                                <kbd className="px-2 py-1 bg-white border border-[#11181C] rounded font-bold shadow-2xs text-[#11181C]">
                                  {badgeParts.key}
                                </kbd>
                              </button>

                              <button
                                type="button"
                                data-testid={`edit-shortcut-${def.id}`}
                                onClick={() => {
                                  setRecordingAction(def.id);
                                  setConflictWarning(null);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#1D4ED8] hover:bg-[#EFF6FF] border border-[#BFDBFE] rounded transition-colors"
                              >
                                <Edit2 className="w-3 h-3" aria-hidden="true" />
                                Change
                              </button>

                              {!isDefault && (
                                <StudioTooltip label="Reset to default binding">
                                  <button
                                    type="button"
                                    onClick={() => handleResetSingle(def.id)}
                                    className="p-1 text-[#5A6570] hover:text-[#11181C] hover:bg-[#ECEAE4] rounded"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                </StudioTooltip>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Section 2: Quick Cropping & Output Ratios */}
          {filteredCrops.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[#11181C] uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <Command className="w-3.5 h-3.5 text-[#1C381D]" aria-hidden="true" />
                  Quick Cropping &amp; Output Aspect Ratios
                </h3>
                <span className="text-[11px] text-[#5A6570]">
                  Press key directly when not in text fields
                </span>
              </div>

              <div className="border border-[#E4E6E8] rounded-md divide-y divide-[#EFEFEF] bg-[#FAFBFC] overflow-hidden">
                {filteredCrops.map((def) => {
                  const binding = shortcuts[def.id] ?? DEFAULT_STUDIO_SHORTCUTS[def.id];
                  const isDefault =
                    binding.key === DEFAULT_STUDIO_SHORTCUTS[def.id].key &&
                    Boolean(binding.ctrlOrCmd) === Boolean(DEFAULT_STUDIO_SHORTCUTS[def.id].ctrlOrCmd) &&
                    Boolean(binding.shift) === Boolean(DEFAULT_STUDIO_SHORTCUTS[def.id].shift) &&
                    Boolean(binding.alt) === Boolean(DEFAULT_STUDIO_SHORTCUTS[def.id].alt);
                  const isRecording = recordingAction === def.id;
                  const badgeParts = getShortcutBadgeParts(binding);

                  return (
                    <div
                      key={def.id}
                      data-testid={`shortcut-row-${def.id}`}
                      className={`p-3 transition-colors ${
                        isRecording ? 'bg-[#EFF6FF] border-l-4 border-l-[#1D4ED8]' : 'hover:bg-white'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-[#11181C]">
                              {def.label}
                            </span>
                            <span className="px-1.5 py-0.5 text-[10px] font-mono bg-[#F2F4F6] text-[#5A6570] rounded border border-[#D8DCE0]">
                              {def.aspectRatio}
                            </span>
                            {!isDefault && (
                              <span className="px-1.5 py-0.5 text-[10px] font-mono bg-[#FFEDD5] text-[#9A3412] rounded border border-[#FED7AA]">
                                Custom
                              </span>
                            )}
                            {activeDuplicateConflicts.has(def.id) && (
                              <span
                                data-testid={`conflict-badge-${def.id}`}
                                className="px-1.5 py-0.5 text-[10px] font-mono bg-[#FEF2F2] text-[#991B1B] rounded border border-[#FECACA] inline-flex items-center gap-1 font-semibold"
                              >
                                <AlertCircle className="w-3 h-3 text-[#DC2626]" aria-hidden="true" />
                                Duplicate key ({SHORTCUT_ACTION_DEFINITIONS.find((d) => d.id === activeDuplicateConflicts.get(def.id))?.label})
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#5A6570] mt-0.5">
                            {def.description}
                          </p>
                        </div>

                        {/* Interactive Key Badges / Recording State */}
                        <div className="flex items-center gap-2 shrink-0">
                          {isRecording ? (
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#1D4ED8] text-white text-xs font-mono animate-pulse">
                                <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                                Press key combo...
                              </span>
                              <button
                                type="button"
                                onClick={() => setRecordingAction(null)}
                                className="px-2 py-1 text-xs text-[#5A6570] hover:text-[#11181C] bg-white border border-[#D8DCE0] rounded"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setRecordingAction(def.id);
                                  setConflictWarning(null);
                                }}
                                title="Click to customize this key binding"
                                className="inline-flex items-center gap-1 font-mono text-xs cursor-pointer hover:opacity-80 transition-opacity"
                              >
                                {badgeParts.modifiers.map((mod) => (
                                  <kbd
                                    key={mod}
                                    className="px-2 py-1 bg-white border border-[#D8DCE0] rounded font-semibold shadow-2xs text-[#11181C]"
                                  >
                                    {mod}
                                  </kbd>
                                ))}
                                {badgeParts.modifiers.length > 0 && (
                                  <span className="text-[#68737D]">+</span>
                                )}
                                <kbd className="px-2.5 py-1 bg-white border border-[#11181C] rounded font-bold shadow-2xs text-[#11181C]">
                                  {badgeParts.key}
                                </kbd>
                              </button>

                              <button
                                type="button"
                                data-testid={`edit-shortcut-${def.id}`}
                                onClick={() => {
                                  setRecordingAction(def.id);
                                  setConflictWarning(null);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#1D4ED8] hover:bg-[#EFF6FF] border border-[#BFDBFE] rounded transition-colors"
                              >
                                <Edit2 className="w-3 h-3" aria-hidden="true" />
                                Change
                              </button>

                              {!isDefault && (
                                <StudioTooltip label="Reset to default binding">
                                  <button
                                    type="button"
                                    onClick={() => handleResetSingle(def.id)}
                                    className="p-1 text-[#5A6570] hover:text-[#11181C] hover:bg-[#ECEAE4] rounded"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                </StudioTooltip>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Section 3: Tab Switching */}
          {filteredNavigation.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[#11181C] uppercase tracking-wider font-mono">
                  Workspace Tab Switching
                </h3>
                <span className="text-[11px] text-[#5A6570]">
                  Jump across Studio workspaces
                </span>
              </div>
              <div className="border border-[#E4E6E8] rounded-md divide-y divide-[#EFEFEF] bg-[#FAFBFC] overflow-hidden">
                {filteredNavigation.map(renderShortcutRow)}
              </div>
            </div>
          )}

          {/* Section 4: Layer Nudging */}
          {filteredNudge.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[#11181C] uppercase tracking-wider font-mono">
                  Layer Nudging
                </h3>
                <span className="text-[11px] text-[#5A6570]">
                  1px step · hold Shift for 10px
                </span>
              </div>
              <div className="border border-[#E4E6E8] rounded-md divide-y divide-[#EFEFEF] bg-[#FAFBFC] overflow-hidden">
                {filteredNudge.map(renderShortcutRow)}
              </div>
            </div>
          )}

          {/* Section 5: Fixed Navigation & Modals */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-[#11181C] uppercase tracking-wider font-mono">
              Fixed Navigation &amp; Dialog Shortcuts
            </h3>
            <div className="border border-[#E4E6E8] rounded-md divide-y divide-[#EFEFEF] bg-[#FAFBFC] text-xs">
              <div className="p-3 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[#11181C] font-semibold">Open / Close Keyboard Cheat Sheet</span>
                  <p className="text-[11px] text-[#5A6570] mt-0.5">Toggle this shortcut dialog anytime</p>
                </div>
                <div className="flex items-center gap-1 font-mono text-[11px]">
                  <kbd className="px-2 py-1 bg-white border border-[#D8DCE0] rounded shadow-2xs">Shift</kbd>
                  <span>+</span>
                  <kbd className="px-2 py-1 bg-white border border-[#D8DCE0] rounded shadow-2xs">?</kbd>
                </div>
              </div>
              <div className="p-3 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[#11181C] font-semibold">Close Active Modal or Bottom Sheet</span>
                  <p className="text-[11px] text-[#5A6570] mt-0.5">Dismiss current overlay or recording prompt</p>
                </div>
                <kbd className="px-2.5 py-1 bg-white border border-[#D8DCE0] rounded font-mono text-xs font-bold shadow-2xs">
                  Esc
                </kbd>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-[#E4E6E8] bg-[#FAF9F6] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A6570] shrink-0">
          <span className="flex items-center gap-1">
            <HelpCircle className="w-3.5 h-3.5 text-[#68737D]" aria-hidden="true" />
            Shortcuts pause automatically while typing in text inputs or code panels.
          </span>
          <button
            type="button"
            data-testid="close-shortcuts-modal-btn"
            onClick={onClose}
            className="px-4 py-1.5 bg-[#18181B] hover:bg-[#27272A] text-white font-medium rounded transition-colors whitespace-nowrap"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
