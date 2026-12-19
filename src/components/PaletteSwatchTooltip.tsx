import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';
import { Check, Copy, Layers, Printer } from 'lucide-react';
import { getPalettePrintSpec } from '../utils/pantoneMatcher';

interface PaletteSwatchTooltipProps {
  swatchId: string;
  swatchName: string;
  hex: string;
  plateNumber?: number;
  side?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
  /** When true, clicking/tapping the trigger pins the tooltip open for touch & click inspection. */
  pinOnClick?: boolean;
  children: ReactNode;
}

/**
 * Interactive print-production tooltip for Brand Kit color palette chips.
 * Displays exact CMYK channel values, FOGRA39 Total Ink Coverage (TAC),
 * side-by-side Pantone PMS Coated visual match with CIE76 ΔE confidence,
 * and one-click Copy buttons for PMS Coated and CMYK specs.
 *
 * Strictly flat architectural surfaces (zero gradients).
 */
export function PaletteSwatchTooltip({
  swatchId,
  swatchName,
  hex,
  plateNumber,
  side = 'top',
  align = 'center',
  pinOnClick = false,
  children,
}: PaletteSwatchTooltipProps) {
  const [hoverOpen, setHoverOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [copiedField, setCopiedField] = useState<'pms' | 'cmyk' | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const triggerWrapRef = useRef<HTMLSpanElement>(null);

  const spec = useMemo(() => getPalettePrintSpec(hex), [hex]);
  const isOpen = pinned || hoverOpen;

  useEffect(() => {
    if (!pinned) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (
        contentRef.current?.contains(target) ||
        triggerWrapRef.current?.contains(target)
      ) {
        return;
      }
      setPinned(false);
      setHoverOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPinned(false);
        setHoverOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [pinned]);

  const handleCopySpec = async (field: 'pms' | 'cmyk', value: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      }
    } catch {
      // Clipboard API may be blocked in restricted iframes; still confirm UI state cleanly
    }
    setCopiedField(field);
    window.setTimeout(() => {
      setCopiedField((prev) => (prev === field ? null : prev));
    }, 1500);
  };

  const confidenceColor =
    spec.pantone.confidence === 'Exact'
      ? 'text-[#51EC86] border-[#1F5A34] bg-[#0F2A1A]'
      : spec.pantone.confidence === 'Close'
        ? 'text-[#E8C56C] border-[#5A471A] bg-[#2A220D]'
        : 'text-[#CBD2D9] border-[#38444F] bg-[#1C242B]';

  const channels: Array<{
    code: 'C' | 'M' | 'Y' | 'K';
    value: number;
    barHex: string;
  }> = [
    { code: 'C', value: spec.cmyk.c, barHex: '#00AEEF' },
    { code: 'M', value: spec.cmyk.m, barHex: '#EC008C' },
    { code: 'Y', value: spec.cmyk.y, barHex: '#F5D000' },
    { code: 'K', value: spec.cmyk.k, barHex: '#9AA3AC' },
  ];

  return (
    <Tooltip.Root
      open={isOpen}
      onOpenChange={(next) => {
        setHoverOpen(next);
        if (!next && !pinned) {
          setCopiedField(null);
        }
      }}
      delayDuration={140}
    >
      <Tooltip.Trigger asChild>
        <span
          ref={triggerWrapRef}
          className="block w-full"
          onClick={
            pinOnClick
              ? (e) => {
                  e.preventDefault();
                  setPinned((prev) => !prev);
                }
              : undefined
          }
        >
          {children}
        </span>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          ref={contentRef}
          side={side}
          align={align}
          sideOffset={8}
          collisionPadding={12}
          data-testid={`palette-tooltip-${swatchId}`}
          onEscapeKeyDown={() => {
            setPinned(false);
            setHoverOpen(false);
          }}
          className="z-50 w-[288px] max-w-[calc(100vw-24px)] rounded-md bg-[#11181C] border border-[#2C363F] text-white shadow-lg p-3 text-left will-change-[transform,opacity]"
        >
          {/* Header: Swatch Identity */}
          <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#253039]">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">
                {swatchName}
              </div>
              <div className="text-[10px] font-mono text-[#9AA3AC] mt-0.5">
                {spec.hex}
                {plateNumber ? ` · Spot Plate ${plateNumber}` : ' · Brand Swatch'}
              </div>
            </div>
            <span
              className={`px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded border whitespace-nowrap shrink-0 ${confidenceColor}`}
            >
              {spec.pantone.confidence} · ΔE {spec.pantone.deltaE}
            </span>
          </div>

          {/* Side-by-Side Swatch Match Split (Dual Coding: Brand HEX vs Pantone Coated) */}
          <div className="mt-2.5 grid grid-cols-2 rounded overflow-hidden border border-[#2C363F]">
            <div
              className="px-2 py-1.5 text-[10px] font-mono"
              style={{
                backgroundColor: spec.hex,
                color: spec.preferDarkInkOnChip ? '#11181C' : '#FFFFFF',
              }}
            >
              <div className="opacity-75 text-[9px] uppercase">Brand HEX</div>
              <div className="font-semibold">{spec.hex}</div>
            </div>
            <div
              className="px-2 py-1.5 text-[10px] font-mono border-l border-black/25"
              style={{
                backgroundColor: spec.pantone.hex,
                color: getPalettePrintSpec(spec.pantone.hex).preferDarkInkOnChip
                  ? '#11181C'
                  : '#FFFFFF',
              }}
            >
              <div className="opacity-75 text-[9px] uppercase">PMS Coated</div>
              <div className="font-semibold truncate">{spec.pantone.code}</div>
            </div>
          </div>

          {/* Pantone PMS Coated Match Section */}
          <div className="mt-2.5 p-2 rounded bg-[#182127] border border-[#253039]">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#9AA3AC]">
                <Layers className="w-3 h-3 text-[#609EFB]" aria-hidden="true" />
                {spec.pantone.finishLabel}
              </span>
              <button
                type="button"
                data-testid={`tooltip-copy-pms-${swatchId}`}
                onClick={(e) => {
                  e.stopPropagation();
                  handleCopySpec('pms', `${spec.pantone.code} (${spec.pantone.name})`);
                }}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#253039] hover:bg-[#32404C] text-[10px] font-mono text-white transition-colors"
              >
                {copiedField === 'pms' ? (
                  <>
                    <Check className="w-2.5 h-2.5 text-[#51EC86]" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-2.5 h-2.5 text-[#CBD2D9]" aria-hidden="true" />
                    Copy PMS
                  </>
                )}
              </button>
            </div>
            <div
              data-testid={`tooltip-pms-code-${swatchId}`}
              className="mt-1 text-xs font-mono font-bold text-white"
            >
              {spec.pantone.code}
            </div>
            <div className="text-[11px] text-[#CBD2D9] truncate">
              {spec.pantone.name} · Coated stock ({spec.pantone.hex})
            </div>
          </div>

          {/* Exact CMYK Channel Breakdown + Total Ink Coverage */}
          <div className="mt-2 p-2 rounded bg-[#182127] border border-[#253039]">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#9AA3AC]">
                <Printer className="w-3 h-3 text-[#CBD2D9]" aria-hidden="true" />
                Process CMYK (ISO Coated)
              </span>
              <button
                type="button"
                data-testid={`tooltip-copy-cmyk-${swatchId}`}
                onClick={(e) => {
                  e.stopPropagation();
                  handleCopySpec('cmyk', spec.cmyk.formatted);
                }}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#253039] hover:bg-[#32404C] text-[10px] font-mono text-white transition-colors"
              >
                {copiedField === 'cmyk' ? (
                  <>
                    <Check className="w-2.5 h-2.5 text-[#51EC86]" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-2.5 h-2.5 text-[#CBD2D9]" aria-hidden="true" />
                    Copy CMYK
                  </>
                )}
              </button>
            </div>

            <div
              data-testid={`tooltip-cmyk-channels-${swatchId}`}
              className="grid grid-cols-4 gap-1.5"
            >
              {channels.map((ch) => (
                <div
                  key={ch.code}
                  className="rounded bg-[#11181C] border border-[#253039] overflow-hidden text-center"
                >
                  <div className="h-0.5 w-full" style={{ backgroundColor: ch.barHex }} />
                  <div className="py-1 px-1">
                    <div className="text-[9px] font-mono text-[#9AA3AC]">{ch.code}</div>
                    <div className="text-[11px] font-mono font-semibold tabular-nums text-white">
                      {ch.value}%
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums text-[#9AA3AC]">
              <span>{spec.cmyk.formatted}</span>
              <span
                className={
                  spec.cmyk.tacStatus === 'pass' ? 'text-[#51EC86]' : 'text-[#E8C56C]'
                }
              >
                TAC {spec.cmyk.tacPct}% {spec.cmyk.tacStatus === 'pass' ? '· OK' : '· >300%'}
              </span>
            </div>
          </div>

          <Tooltip.Arrow className="fill-[#11181C]" width={10} height={5} />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
