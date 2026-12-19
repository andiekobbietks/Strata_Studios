import { STRATA_TOKENS, STATUS_META, type StrataStatus } from '../data/designTokens';
import { SectionEyebrow, StatusPill, StrataPanel, StrataProgress } from './ui/StrataPrimitives';

export function DesignSystemCatalogue({ onClose }: { onClose: () => void }) {
  return (
    <section className="fixed inset-0 z-[70] overflow-y-auto bg-[#F6F7F8] p-4 md:p-8" role="dialog" aria-modal="true" aria-labelledby="strata-catalogue-title">
      <div className="mx-auto max-w-5xl space-y-6 pb-10">
        <header className="flex items-start justify-between gap-4 border-b border-[#D8DCE0] pb-5">
          <div><SectionEyebrow>Strata / UI foundations</SectionEyebrow><h2 id="strata-catalogue-title" className="mt-1 font-display text-3xl text-[#11181C]">Component catalogue</h2><p className="mt-2 text-sm text-[#5A6570]">Live examples of the reusable primitives powering the evidence workspace.</p></div>
          <button type="button" onClick={onClose} className="min-h-11 rounded-md border border-[#D8DCE0] bg-white px-4 text-xs font-semibold text-[#11181C]">Close catalogue</button>
        </header>

        <StrataPanel className="space-y-4 p-5">
          <div><SectionEyebrow>01 / Semantic status</SectionEyebrow><h3 className="mt-1 text-base font-semibold text-[#11181C]">StatusPill</h3><p className="mt-1 text-xs text-[#68737D]">Four workflow states. Colour is always paired with a text label.</p></div>
          <div className="flex flex-wrap gap-2">{(['verified', 'unverified', 'missing', 'disputed'] as StrataStatus[]).map(status => <StatusPill key={status} status={status} />)}</div>
          <div className="grid gap-2 sm:grid-cols-2">{Object.entries(STATUS_META).map(([key, meta]) => <div key={key} className="rounded-md border p-3 text-xs" style={{ borderColor: meta.border, background: meta.background }}><strong style={{ color: meta.color }}>{meta.label}</strong><p className="mt-1 text-[#5A6570]">{meta.description}</p></div>)}</div>
        </StrataPanel>

        <StrataPanel className="space-y-4 p-5">
          <div><SectionEyebrow>02 / Progress</SectionEyebrow><h3 className="mt-1 text-base font-semibold text-[#11181C]">StrataProgress</h3></div>
          <div className="space-y-4"><StrataProgress value={0} label="No evidence reviewed" /><StrataProgress value={50} label="Half of sections reviewed" /><StrataProgress value={100} label="All sections reviewed" /></div>
        </StrataPanel>

        <StrataPanel className="space-y-4 p-5">
          <div><SectionEyebrow>03 / Surface</SectionEyebrow><h3 className="mt-1 text-base font-semibold text-[#11181C]">StrataPanel</h3></div>
          <div className="rounded-md border border-[#D8DCE0] bg-[#FCFCFB] p-4"><p className="text-sm font-semibold text-[#11181C]">Evidence card example</p><p className="mt-1 text-xs leading-5 text-[#5A6570]">Flat white surface, 1px structural boundary, compact editorial typography and no decorative gradient.</p></div>
        </StrataPanel>

        <StrataPanel className="space-y-4 p-5">
          <div><SectionEyebrow>04 / Design tokens</SectionEyebrow><h3 className="mt-1 text-base font-semibold text-[#11181C]">Identity palette</h3></div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{Object.entries(STRATA_TOKENS.color).map(([name, value]) => <div key={name} className="overflow-hidden rounded-md border border-[#D8DCE0]"><div className="h-12" style={{ background: value }} /><div className="p-2"><p className="text-[11px] font-semibold capitalize text-[#11181C]">{name}</p><p className="font-mono text-[10px] text-[#68737D]">{value}</p></div></div>)}</div>
          <p className="text-[11px] leading-5 text-[#68737D]">Typography: Playfair Display / Plus Jakarta Sans / JetBrains Mono. Interactive target baseline: {STRATA_TOKENS.spacing.touchTarget}px.</p>
        </StrataPanel>
      </div>
    </section>
  );
}
