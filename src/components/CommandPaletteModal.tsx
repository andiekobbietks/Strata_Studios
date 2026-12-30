import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Command,
  Search,
  X,
} from 'lucide-react';
import {
  filterCommandItems,
  groupCommandsByCategory,
  wrapSelectedIndex,
  type CommandPaletteItem,
} from '../utils/commandPaletteEngine';

interface CommandPaletteModalProps {
  open: boolean;
  items: CommandPaletteItem[];
  onClose: () => void;
}

export function CommandPaletteModal({
  open,
  items,
  onClose,
}: CommandPaletteModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const filteredItems = useMemo(
    () => filterCommandItems(items, query),
    [items, query]
  );

  const grouped = useMemo(
    () => groupCommandsByCategory(filteredItems),
    [filteredItems]
  );

  // Flatten back in exact display order so keyboard arrows match visible rows
  const displayOrder = useMemo(
    () => grouped.flatMap((g) => g.items),
    [grouped]
  );

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const id = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(id);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => wrapSelectedIndex(prev, 1, displayOrder.length));
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => wrapSelectedIndex(prev, -1, displayOrder.length));
        return;
      }
      if (e.key === 'Enter' && displayOrder.length > 0) {
        e.preventDefault();
        const chosen = displayOrder[Math.min(activeIndex, displayOrder.length - 1)];
        if (chosen) {
          onClose();
          chosen.run();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, displayOrder, activeIndex, onClose]);

  if (!open) return null;

  let runningIndex = -1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      data-testid="command-palette-modal"
      className="fixed inset-0 z-[70] bg-black/45 backdrop-blur-[2px] flex items-start justify-center pt-[10vh] px-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-xl border border-[#D8DCE0] bg-white shadow-2xl overflow-hidden flex flex-col max-h-[72vh]">
        {/* Search Header */}
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#E4E6E8]">
          <Search className="w-4 h-4 text-[#5A6570] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            data-testid="command-palette-input"
            aria-label="Search tabs, brands, and studio actions"
            placeholder="Jump to a tab, brand, or action…"
            className="flex-1 min-w-0 text-sm text-[#11181C] placeholder:text-[#8C96A0] bg-transparent focus:outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-[#5A6570] bg-[#F2F4F6] border border-[#D8DCE0] rounded">
            Esc
          </kbd>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="p-1 text-[#5A6570] hover:text-[#11181C] rounded"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Grouped Command List */}
        <div className="flex-1 overflow-y-auto py-2">
          {displayOrder.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs text-[#68737D]">
              No matching tabs, brands, or actions for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            grouped.map((group) => (
              <div key={group.category} className="mb-1 last:mb-0">
                <p className="px-4 pt-2 pb-1 text-[10px] font-mono font-bold uppercase tracking-wider text-[#68737D]">
                  {group.category}
                </p>
                {group.items.map((item) => {
                  runningIndex += 1;
                  const itemIndex = runningIndex;
                  const isActive = itemIndex === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`command-item-${item.id}`}
                      onMouseEnter={() => setActiveIndex(itemIndex)}
                      onClick={() => {
                        onClose();
                        item.run();
                      }}
                      className={`w-full text-left px-4 py-2 flex items-center justify-between gap-3 transition-colors ${
                        isActive
                          ? 'bg-[#EEF3EE] text-[#11181C]'
                          : 'text-[#11181C] hover:bg-[#FAF9F6]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {item.accentHex ? (
                          <span
                            aria-hidden="true"
                            className="w-2.5 h-2.5 rounded-xs shrink-0"
                            style={{ backgroundColor: item.accentHex }}
                          />
                        ) : (
                          <Command
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isActive ? 'text-[#1C381D]' : 'text-[#8C96A0]'
                            }`}
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0">
                          <span className="block text-xs font-semibold truncate">
                            {item.label}
                          </span>
                          <span className="block text-[11px] text-[#5A6570] truncate">
                            {item.description}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {item.shortcut && (
                          <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-[#5A6570] bg-white border border-[#D8DCE0] rounded">
                            {item.shortcut}
                          </kbd>
                        )}
                        <ArrowRight
                          className={`w-3.5 h-3.5 transition-opacity ${
                            isActive ? 'opacity-100 text-[#1C381D]' : 'opacity-0'
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer Hints */}
        <div className="px-4 py-2 border-t border-[#E4E6E8] bg-[#FAF9F6] flex items-center justify-between text-[10.5px] text-[#68737D]">
          <span>Use ↑↓ arrows to navigate · Enter to run</span>
          <span className="font-mono">
            {displayOrder.length} {displayOrder.length === 1 ? 'command' : 'commands'}
          </span>
        </div>
      </div>
    </div>
  );
}
