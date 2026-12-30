import { useCallback, useMemo, useRef, useState } from 'react';
import {
  RotateCcw,
  SplitSquareHorizontal,
  X,
} from 'lucide-react';
import { countSvgPathPrimitives } from '../utils/dualLayerExporter';

interface VectorCleanupComparatorProps {
  label: string;
  beforeSvg: string;
  afterSvg: string;
  stageBgStyle: React.CSSProperties;
  checkerboard: boolean;
  onRevert: () => void;
  onClose: () => void;
}

export function VectorCleanupComparator({
  label,
  beforeSvg,
  afterSvg,
  stageBgStyle,
  checkerboard,
  onRevert,
  onClose,
}: VectorCleanupComparatorProps) {
  const [splitPct, setSplitPct] = useState(50);
  const stageRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const beforeUrl = useMemo(
    () => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(beforeSvg)}`,
    [beforeSvg]
  );
  const afterUrl = useMemo(
    () => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(afterSvg)}`,
    [afterSvg]
  );

  const beforePaths = useMemo(() => countSvgPathPrimitives(beforeSvg), [beforeSvg]);
  const afterPaths = useMemo(() => countSvgPathPrimitives(afterSvg), [afterSvg]);
  const pathDelta = afterPaths - beforePaths;

  const updateFromClientX = useCallback((clientX: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const next = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(Math.max(2, Math.min(98, Math.round(next))));
  }, []);

  return (
    <div
      data-testid="cleanup-compare-stage"
      className="w-full max-w-[840px] space-y-2.5"
    >
      {/* Top Comparison Header */}
      <div className="bg-white border border-[#D8DCE0] rounded-md px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <SplitSquareHorizontal className="w-4 h-4 text-[#752C2D] shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#11181C] truncate">
              Cleanup Before / After · {label}
            </p>
            <p
              data-testid="cleanup-compare-metrics"
              className="text-[10.5px] font-mono text-[#5A6570] tabular-nums"
            >
              Before: {beforePaths} shapes · After: {afterPaths} shapes
              {pathDelta !== 0
                ? ` (${pathDelta > 0 ? '+' : ''}${pathDelta})`
                : ' (live text / geometry updated)'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="cleanup-compare-revert-btn"
            onClick={onRevert}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#752C2D] bg-[#FDF2F2] hover:bg-[#F9E3E3] border border-[#E5B8B9] rounded transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>Revert Before</span>
          </button>
          <button
            type="button"
            data-testid="cleanup-compare-close-btn"
            onClick={onClose}
            aria-label="Exit cleanup comparison"
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#5A6570] hover:text-[#11181C] bg-[#FAF9F6] border border-[#D8DCE0] rounded transition-colors"
          >
            <X className="w-3 h-3" aria-hidden="true" />
            <span>Done</span>
          </button>
        </div>
      </div>

      {/* Interactive Split Curtain Artboard */}
      <div
        ref={stageRef}
        onPointerDown={(e) => {
          draggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          updateFromClientX(e.clientX);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
        style={stageBgStyle}
        className={`relative aspect-[5/4] w-full rounded-md border border-[#D8DCE0] overflow-hidden select-none cursor-ew-resize ${
          checkerboard ? 'artboard-checkerboard' : ''
        }`}
      >
        {/* Right / Full Underneath: AFTER (Live cleaned SVG) */}
        <img
          src={afterUrl}
          alt="After vector cleanup"
          data-testid="cleanup-after-layer"
          draggable={false}
          className="absolute inset-0 w-full h-full object-contain p-4 sm:p-6 pointer-events-none"
        />

        {/* Left Clipped Overlay: BEFORE (Pre-cleanup snapshot SVG) */}
        <div
          data-testid="cleanup-before-layer"
          style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
          className="absolute inset-0 pointer-events-none"
        >
          <img
            src={beforeUrl}
            alt="Before vector cleanup"
            draggable={false}
            className="w-full h-full object-contain p-4 sm:p-6"
          />
        </div>

        {/* Crisp Vertical Divider Line + Handle */}
        <div
          aria-hidden="true"
          style={{ left: `${splitPct}%` }}
          className="absolute inset-y-0 w-0.5 bg-[#752C2D] -translate-x-1/2 pointer-events-none z-10"
        >
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#752C2D] border-2 border-white shadow-md flex items-center justify-center text-white">
            <SplitSquareHorizontal className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* Corner Labels */}
        <span className="pointer-events-none absolute top-2.5 left-2.5 z-20 px-2 py-0.5 rounded bg-[#11181C]/90 text-white text-[10px] font-mono font-semibold">
          BEFORE
        </span>
        <span className="pointer-events-none absolute top-2.5 right-2.5 z-20 px-2 py-0.5 rounded bg-[#1C381D]/90 text-white text-[10px] font-mono font-semibold">
          AFTER
        </span>
      </div>

      {/* Accessible Keyboard Slider Bar */}
      <div className="bg-white border border-[#D8DCE0] rounded-md px-3.5 py-2 flex items-center gap-3">
        <span className="text-[11px] font-mono text-[#5A6570] whitespace-nowrap">
          Before
        </span>
        <input
          type="range"
          data-testid="cleanup-compare-slider"
          aria-label="Drag before and after vector cleanup divider"
          min={2}
          max={98}
          step={1}
          value={splitPct}
          onChange={(e) => setSplitPct(Number(e.target.value))}
          className="flex-1 accent-[#752C2D]"
        />
        <span className="text-[11px] font-mono text-[#1C381D] whitespace-nowrap tabular-nums">
          After · {splitPct}%
        </span>
      </div>
    </div>
  );
}
