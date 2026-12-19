import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, CircleHelp, FileText, Fingerprint, Layers3, Palette, PencilRuler, ShieldAlert, Sparkles, Type, WandSparkles } from 'lucide-react';
import { STATUS_META, type StrataStatus } from '../data/designTokens';
import { SectionEyebrow, StatusPill, StrataPanel, StrataProgress } from './ui/StrataPrimitives';
import { DesignSystemCatalogue } from './DesignSystemCatalogue';

type ContributionSection = {
  id: string;
  title: string;
  summary: string;
  icon: typeof Sparkles;
  evidence: string[];
  starterEvidence?: string[];
};

type SectionRecord = { checked: string[]; note: string; reviewed: boolean; disputed: boolean };
type ProjectRecord = Record<string, SectionRecord>;

const SECTIONS: ContributionSection[] = [
  { id: 'direction', title: 'Creative direction', summary: 'The brief, concept and intentional visual direction behind the work.', icon: Sparkles, evidence: ['Original creative brief or concept note', 'Creator’s design decisions and rationale'], starterEvidence: ['Project-specific concept and visual direction are represented in the project files.'] },
  { id: 'palette', title: 'Colour & visual identity', summary: 'Human choices about palette, contrast, hierarchy and visual character.', icon: Palette, evidence: ['Selected palette with creator rationale', 'Rejected or alternative palette decisions'], starterEvidence: ['Named brand swatches and colour values are recorded.'] },
  { id: 'decomposition', title: 'Component decomposition', summary: 'How the artwork was separated into meaningful editable parts.', icon: Layers3, evidence: ['Layer or component structure', 'Notes explaining manual grouping or restructuring'], starterEvidence: ['Editable multi-layer SVG structure is present.'] },
  { id: 'vector', title: 'Vector reconstruction & refinement', summary: 'Path edits, tracing, cleanup and other changes made after generation.', icon: PencilRuler, evidence: ['Original source compared with edited vector', 'Change history or annotated refinement record'], starterEvidence: ['Vector extraction and editable path output are present.'] },
  { id: 'typography', title: 'Typography & wording', summary: 'Human-selected text, type treatment, wording and composition.', icon: Type, evidence: ['Final wording and typography decisions', 'Evidence of text edits or layout changes'], starterEvidence: ['Editable brand wording and text layers are present.'] },
  { id: 'production', title: 'Production adaptations', summary: 'Human-directed versions for print, apparel, signage or other contexts.', icon: WandSparkles, evidence: ['Production variants or spot-colour plates', 'Adaptation notes or approval record'], starterEvidence: ['Nine production-sheet configurations and colour treatments are defined.'] },
  { id: 'commercial', title: 'Commercial applications', summary: 'Where and how the work was adapted for real-world use.', icon: Fingerprint, evidence: ['Mockups or application proofs', 'Creator or client sign-off for intended use'] },
  { id: 'ip-record', title: 'IP & provenance record', summary: 'Source files, dates, creator declarations and supporting documentation.', icon: FileText, evidence: ['Original source and generation history', 'Creator identity and dated contribution declaration', 'Rights, licence and third-party material checks'] },
];

const STORAGE_KEY = 'strata-human-contribution-map-v1';

function blankRecord(): SectionRecord {
  return { checked: [], note: '', reviewed: false, disputed: false };
}

function starterRecord(section: ContributionSection): SectionRecord {
  return { checked: section.starterEvidence ? ['__starter__'] : [], note: '', reviewed: false, disputed: false };
}

function getStatus(record: SectionRecord, section: ContributionSection): StrataStatus {
  if (record.disputed) return 'disputed';
  const requiredCount = section.evidence.length;
  if (record.checked.length >= requiredCount && record.reviewed) return 'verified';
  if (record.checked.length > 0 || record.checked.includes('__starter__')) return 'unverified';
  return 'missing';
}

function loadRecords(brandId: string): ProjectRecord {
  if (typeof window === 'undefined') return {};
  try {
    const all = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}') as Record<string, ProjectRecord>;
    return all[brandId] || {};
  } catch { return {}; }
}

export function HumanContributionMap({ brandId, brandName, accentHex = '#1C381D' }: { brandId: string; brandName: string; accentHex?: string }) {
  const [records, setRecords] = useState<ProjectRecord>(() => loadRecords(brandId));
  const [expandedId, setExpandedId] = useState<string | null>('direction');
  const [filter, setFilter] = useState<'all' | StrataStatus>('all');
  const [showCatalogue, setShowCatalogue] = useState(false);

  useEffect(() => { setRecords(loadRecords(brandId)); setExpandedId('direction'); }, [brandId]);
  useEffect(() => {
    try {
      const all = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}') as Record<string, ProjectRecord>;
      all[brandId] = records;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    } catch { /* Local demo mode: storage may be unavailable or full. */ }
  }, [brandId, records]);

  const rows = useMemo(() => SECTIONS.map(section => {
    const record = records[section.id] || starterRecord(section);
    return { section, record, status: getStatus(record, section) };
  }), [records]);
  const counts = useMemo(() => rows.reduce((acc, row) => { acc[row.status] += 1; return acc; }, { verified: 0, unverified: 0, missing: 0, disputed: 0 }), [rows]);
  const progress = Math.round((counts.verified / SECTIONS.length) * 100);
  const visibleRows = filter === 'all' ? rows : rows.filter(row => row.status === filter);

  const updateRecord = (id: string, patch: Partial<SectionRecord>) => {
    setRecords(prev => ({ ...prev, [id]: { ...(prev[id] || starterRecord(SECTIONS.find(s => s.id === id)!)), ...patch } }));
  };

  return (
    <main className="min-h-full w-full overflow-y-auto bg-[#F6F7F8] px-4 py-6 pb-24 md:px-7 lg:px-9">
      <div className="mx-auto max-w-[1180px] space-y-6">
        <header className="flex flex-col gap-4 border-b border-[#D8DCE0] pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl space-y-2">
            <SectionEyebrow>Strata / Evidence workspace</SectionEyebrow>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-[#11181C] md:text-4xl">Human Contribution Map</h1>
            <p className="text-sm leading-6 text-[#5A6570]">A live evidence map for human decisions, AI-assisted material, later edits and the records still needed for <strong className="font-semibold text-[#11181C]">{brandName}</strong>.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setShowCatalogue(true)} className="min-h-10 rounded-md border border-[#D8DCE0] bg-white px-3 py-2 text-xs font-semibold text-[#11181C] hover:bg-[#F7F6F2]">Component catalogue</button>
            <div className="flex items-center gap-2 rounded-md border border-[#D8DCE0] bg-white px-3 py-2 text-xs text-[#5A6570]">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: accentHex }} />
            Project record · saved on this device
            </div>
          </div>
        </header>

        <StrataPanel className="p-4 md:p-5">
          <div className="grid gap-5 md:grid-cols-[1.1fr_2fr] md:items-center">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3"><SectionEyebrow>Verified evidence coverage</SectionEyebrow><span className="font-mono text-xs text-[#5A6570]">{counts.verified}/{SECTIONS.length} areas</span></div>
              <div className="font-display text-4xl text-[#11181C]">{progress}<span className="ml-1 text-lg text-[#68737D]">%</span></div>
              <StrataProgress value={progress} label="Sections fully checked" />
              <p className="text-[11px] leading-5 text-[#68737D]">This is a record-completeness indicator, not a copyright, ownership or authorship score.</p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(['verified', 'unverified', 'missing', 'disputed'] as StrataStatus[]).map(status => (
                <button key={status} type="button" onClick={() => setFilter(filter === status ? 'all' : status)} aria-pressed={filter === status} className="rounded-md border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C381D]" style={{ borderColor: filter === status ? STATUS_META[status].color : '#D8DCE0', backgroundColor: filter === status ? STATUS_META[status].background : '#FFFFFF' }}>
                  <div className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: STATUS_META[status].color }}>{STATUS_META[status].label}</div>
                  <div className="mt-1 font-mono text-2xl text-[#11181C]">{counts[status]}</div>
                </button>
              ))}
            </div>
          </div>
        </StrataPanel>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><SectionEyebrow>Contribution areas</SectionEyebrow><h2 className="mt-1 font-display text-xl text-[#11181C]">Evidence checklist</h2></div>
          <div className="flex items-center gap-2">
            <label htmlFor="contribution-filter" className="text-xs text-[#5A6570]">Show</label>
            <select id="contribution-filter" value={filter} onChange={e => setFilter(e.target.value as 'all' | StrataStatus)} className="min-h-10 rounded-md border border-[#D8DCE0] bg-white px-3 text-xs text-[#11181C] focus:outline-2 focus:outline-[#1C381D]">
              <option value="all">All areas</option><option value="verified">Verified</option><option value="unverified">Unverified</option><option value="missing">Missing</option><option value="disputed">Disputed</option>
            </select>
          </div>
        </div>

        <div className="space-y-3">
          {visibleRows.map(({ section, record, status }) => {
            const Icon = section.icon;
            const expanded = expandedId === section.id;
            const starterChecked = record.checked.includes('__starter__');
            return (
              <StrataPanel key={section.id} className="overflow-hidden">
                <button type="button" onClick={() => setExpandedId(expanded ? null : section.id)} aria-expanded={expanded} className="flex w-full items-center gap-3 p-4 text-left hover:bg-[#FAFBFB] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#1C381D]">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#F3F5F3] text-[#1C381D]"><Icon size={18} aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-[#11181C]">{section.title}</span><span className="mt-0.5 block text-xs leading-5 text-[#68737D]">{section.summary}</span></span>
                  <StatusPill status={status} />
                  <ChevronDown size={16} className={`shrink-0 text-[#68737D] transition-transform ${expanded ? 'rotate-180' : ''}`} aria-hidden="true" />
                </button>
                {expanded && (
                  <div className="space-y-4 border-t border-[#E4E6E8] bg-[#FCFCFB] p-4 md:p-5">
                    {section.starterEvidence && starterChecked && (
                      <div className="rounded-md border border-[#D8DCE0] bg-white p-3 text-xs leading-5 text-[#5A6570]"><strong className="text-[#11181C]">Existing project artefact detected:</strong> {section.starterEvidence[0]} This indicates a file or implementation exists; it does not establish who created it.</div>
                    )}
                    <div className="space-y-3">
                      <p className="text-xs font-semibold text-[#11181C]">Evidence to attach or confirm</p>
                      {section.evidence.map((item, index) => {
                        const checked = record.checked.includes(String(index));
                        return <label key={item} className="flex cursor-pointer items-start gap-3 text-xs leading-5 text-[#344054]"><input type="checkbox" checked={checked} onChange={e => updateRecord(section.id, { checked: e.target.checked ? [...record.checked.filter(v => v !== '__starter__'), String(index)] : record.checked.filter(v => v !== String(index)) })} className="mt-0.5 h-4 w-4 accent-[#1C381D]" /><span>{item}</span></label>;
                      })}
                    </div>
                    <label className="block space-y-1.5"><span className="text-xs font-semibold text-[#11181C]">Evidence note / file reference</span><textarea value={record.note} onChange={e => updateRecord(section.id, { note: e.target.value })} rows={2} placeholder="Describe the evidence, its source and date. Do not paste confidential material into this local demo." className="w-full rounded-md border border-[#D8DCE0] bg-white p-3 text-xs leading-5 text-[#11181C] placeholder:text-[#98A2B3] focus:outline-2 focus:outline-[#1C381D]" /></label>
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E6E8] pt-3">
                      <label className="flex items-center gap-2 text-xs text-[#344054]"><input type="checkbox" checked={record.disputed} onChange={e => updateRecord(section.id, { disputed: e.target.checked, reviewed: false })} className="h-4 w-4 accent-[#7D1416]" />Flag for human review / dispute</label>
                      <label className="flex items-center gap-2 text-xs text-[#344054]"><input type="checkbox" checked={record.reviewed} disabled={record.checked.filter(v => v !== '__starter__').length < section.evidence.length || record.disputed} onChange={e => updateRecord(section.id, { reviewed: e.target.checked })} className="h-4 w-4 accent-[#1C381D]" />I have reviewed this evidence</label>
                    </div>
                    {record.disputed && <p className="flex items-center gap-2 text-xs text-[#667085]"><ShieldAlert size={14} /> This section is flagged and excluded from verified coverage until reviewed.</p>}
                  </div>
                )}
              </StrataPanel>
            );
          })}
          {visibleRows.length === 0 && <StrataPanel className="p-8 text-center text-sm text-[#68737D]">No sections match this filter.</StrataPanel>}
        </div>

        <div className="flex items-start gap-3 rounded-md border border-[#D8DCE0] bg-white p-4 text-xs leading-5 text-[#5A6570]">
          <CircleHelp size={17} className="mt-0.5 shrink-0 text-[#1C381D]" />
          <p><strong className="text-[#11181C]">Important distinction.</strong> Strata records what a creator says they did and what supporting material is attached. It cannot independently prove identity, originality, legal authorship or copyright ownership. A green status means the checklist is complete and marked reviewed—not that a legal claim has been validated.</p>
        </div>
      </div>
      {showCatalogue && <DesignSystemCatalogue onClose={() => setShowCatalogue(false)} />}
    </main>
  );
}
