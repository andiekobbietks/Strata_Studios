import type { ReactNode } from 'react';
import { STATUS_META, type StrataStatus } from '../../data/designTokens';

export function StatusPill({ status }: { status: StrataStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold"
      style={{ color: meta.color, backgroundColor: meta.background, borderColor: meta.border }}
      title={meta.description}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
      {meta.label}
    </span>
  );
}

export function StrataPanel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-lg border border-[#D8DCE0] bg-white ${className}`}>{children}</section>;
}

export function StrataProgress({ value, label }: { value: number; label?: string }) {
  const safeValue = Math.max(0, Math.min(100, value));
  return (
    <div>
      {label && <div className="mb-1.5 flex justify-between text-xs"><span className="text-[#5A6570]">{label}</span><strong className="font-mono text-[#11181C]">{safeValue}%</strong></div>}
      <div className="h-2 overflow-hidden rounded-full bg-[#ECEEF0]" role="progressbar" aria-valuenow={safeValue} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-[#1C381D] transition-[width] duration-300" style={{ width: `${safeValue}%` }} />
      </div>
    </div>
  );
}

export function SectionEyebrow({ children }: { children: ReactNode }) {
  return <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#68737D]">{children}</p>;
}
