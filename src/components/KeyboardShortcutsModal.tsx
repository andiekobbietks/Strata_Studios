import { Command, X } from 'lucide-react';
import { StudioTooltip } from './StudioTooltip';

interface KeyboardShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

export function KeyboardShortcutsModal({ open, onClose }: KeyboardShortcutsModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="keyboard-shortcuts-title"
      data-testid="keyboard-shortcuts-modal"
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3 sm:p-4"
    >
      <div className="bg-white border border-[#D8DCE0] rounded-lg max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E4E6E8] bg-[#FAF9F6] flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#18181B] text-white text-[10px] font-mono uppercase tracking-wider">
                Studio Cheat Sheet
              </span>
              <span className="text-[11px] font-mono text-[#1C381D] bg-[#E8F5EC] border border-[#B7E1C4] px-2 py-0.5 rounded">
                Instant Actions
              </span>
            </div>
            <h2
              id="keyboard-shortcuts-title"
              className="font-display text-base sm:text-lg font-bold text-[#11181C] mt-1 flex items-center gap-2"
            >
              <Command className="w-5 h-5 text-[#1D4ED8]" aria-hidden="true" />
              Keyboard Shortcuts &amp; Quick Presets
            </h2>
            <p className="text-xs text-[#5A6570] mt-0.5">
              Speed up your editorial workflow with lightning-fast keyboard bindings across Strata Studio.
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

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* Section 1: History Stack */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-[#11181C] uppercase tracking-wider font-mono">
              History &amp; State Stack
            </h3>
            <div className="border border-[#E4E6E8] rounded-md divide-y divide-[#EFEFEF] bg-[#FAFBFC] text-xs">
              <div className="p-3 flex items-center justify-between gap-3">
                <span className="text-[#11181C] font-medium">Undo last change</span>
                <div className="flex items-center gap-1 font-mono text-[11px]">
                  <kbd className="px-2 py-1 bg-white border border-[#D8DCE0] rounded shadow-2xs">Ctrl</kbd>
                  <span>+</span>
                  <kbd className="px-2 py-1 bg-white border border-[#D8DCE0] rounded shadow-2xs">Z</kbd>
                  <span className="text-[#68737D] ml-1">(or Cmd+Z)</span>
                </div>
              </div>
              <div className="p-3 flex items-center justify-between gap-3">
                <span className="text-[#11181C] font-medium">Redo previous change</span>
                <div className="flex items-center gap-1 font-mono text-[11px]">
                  <kbd className="px-2 py-1 bg-white border border-[#D8DCE0] rounded shadow-2xs">Ctrl</kbd>
                  <span>+</span>
                  <kbd className="px-2 py-1 bg-white border border-[#D8DCE0] rounded shadow-2xs">Shift</kbd>
                  <span>+</span>
                  <kbd className="px-2 py-1 bg-white border border-[#D8DCE0] rounded shadow-2xs">Z</kbd>
                  <span className="text-[#68737D] ml-1">(or Ctrl+Y)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Quick Cropping & Output Ratios */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-[#11181C] uppercase tracking-wider font-mono">
              Quick Cropping &amp; Output Aspect Ratios (1–6)
            </h3>
            <div className="border border-[#E4E6E8] rounded-md divide-y divide-[#EFEFEF] bg-[#FAFBFC] text-xs">
              <div className="p-3 flex items-center justify-between gap-3">
                <span className="text-[#11181C] font-medium">1:1 Square Feed / Post</span>
                <kbd className="px-2.5 py-1 bg-white border border-[#D8DCE0] rounded font-mono text-xs font-bold shadow-2xs">1</kbd>
              </div>
              <div className="p-3 flex items-center justify-between gap-3">
                <span className="text-[#11181C] font-medium">9:16 Story / Reels / TikTok</span>
                <kbd className="px-2.5 py-1 bg-white border border-[#D8DCE0] rounded font-mono text-xs font-bold shadow-2xs">2</kbd>
              </div>
              <div className="p-3 flex items-center justify-between gap-3">
                <span className="text-[#11181C] font-medium">16:9 Landscape / Video / OOH</span>
                <kbd className="px-2.5 py-1 bg-white border border-[#D8DCE0] rounded font-mono text-xs font-bold shadow-2xs">3</kbd>
              </div>
              <div className="p-3 flex items-center justify-between gap-3">
                <span className="text-[#11181C] font-medium">4:5 Portrait Feed</span>
                <kbd className="px-2.5 py-1 bg-white border border-[#D8DCE0] rounded font-mono text-xs font-bold shadow-2xs">4</kbd>
              </div>
              <div className="p-3 flex items-center justify-between gap-3">
                <span className="text-[#11181C] font-medium">3:4 Standard Print</span>
                <kbd className="px-2.5 py-1 bg-white border border-[#D8DCE0] rounded font-mono text-xs font-bold shadow-2xs">5</kbd>
              </div>
              <div className="p-3 flex items-center justify-between gap-3">
                <span className="text-[#11181C] font-medium">4:3 Classic Presentation</span>
                <kbd className="px-2.5 py-1 bg-white border border-[#D8DCE0] rounded font-mono text-xs font-bold shadow-2xs">6</kbd>
              </div>
            </div>
          </div>

          {/* Section 3: Navigation & Modals */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-[#11181C] uppercase tracking-wider font-mono">
              Studio Navigation &amp; Dialogs
            </h3>
            <div className="border border-[#E4E6E8] rounded-md divide-y divide-[#EFEFEF] bg-[#FAFBFC] text-xs">
              <div className="p-3 flex items-center justify-between gap-3">
                <span className="text-[#11181C] font-medium">Open / Close Keyboard Shortcuts</span>
                <div className="flex items-center gap-1 font-mono text-[11px]">
                  <kbd className="px-2 py-1 bg-white border border-[#D8DCE0] rounded shadow-2xs">Shift</kbd>
                  <span>+</span>
                  <kbd className="px-2 py-1 bg-white border border-[#D8DCE0] rounded shadow-2xs">?</kbd>
                </div>
              </div>
              <div className="p-3 flex items-center justify-between gap-3">
                <span className="text-[#11181C] font-medium">Close Active Modal / Drawer</span>
                <kbd className="px-2.5 py-1 bg-white border border-[#D8DCE0] rounded font-mono text-xs font-bold shadow-2xs">Esc</kbd>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-[#E4E6E8] bg-[#FAF9F6] flex items-center justify-between text-xs text-[#5A6570] shrink-0">
          <span>Shortcuts are automatically disabled when typing in text fields.</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 bg-[#18181B] hover:bg-[#27272A] text-white font-medium rounded transition-colors"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
