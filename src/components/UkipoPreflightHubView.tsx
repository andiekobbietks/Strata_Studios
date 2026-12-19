import { useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Download,
  ExternalLink,
  FileCheck2,
  Plus,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import type { BrandProfile } from '../data/brandProfiles';
import {
  NICE_CLASS_CATALOG,
  parseCmsCitationsJson,
  type CitationEntry,
  type UkipoTm3FilingMeta,
} from '../data/ukipoKnowledgeHub';
import type { PrintPreflightReport } from '../utils/printPreflightEngine';

interface UkipoPreflightHubViewProps {
  brand: BrandProfile;
  mode: 'tm3-preflight' | 'reference-hub';
  tm3Meta: UkipoTm3FilingMeta;
  preflightReport: PrintPreflightReport;
  citations: CitationEntry[];
  highlightedCitationId: string | null;
  onUpdateTm3: (patch: Partial<UkipoTm3FilingMeta>) => void;
  onGenerateLiveUkipoPdf: () => void;
  onJumpToCitation: (citationId: string) => void;
  onUpdateCitations: (nextCitations: CitationEntry[]) => void;
}

export function UkipoPreflightHubView({
  brand,
  mode,
  tm3Meta,
  preflightReport,
  citations,
  highlightedCitationId,
  onUpdateTm3,
  onGenerateLiveUkipoPdf,
  onJumpToCitation,
  onUpdateCitations,
}: UkipoPreflightHubViewProps) {
  const cmsInputRef = useRef<HTMLInputElement>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [cmsFeedback, setCmsFeedback] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>('');
  const [newAuthority, setNewAuthority] = useState<string>('');
  const [newQuote, setNewQuote] = useState<string>('');
  const [newTakeaway, setNewTakeaway] = useState<string>('');
  const [newDocUrl, setNewDocUrl] = useState<string>(brand.ipoPdfUrl || '#');

  const citationMap = new Map(citations.map((c) => [c.id, c]));

  const renderFootnotes = (ids: string[]) => (
    <span className="inline-flex items-center gap-0.5 ml-1">
      {ids.map((id) => {
        const entry = citationMap.get(id);
        if (!entry) return null;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onJumpToCitation(id)}
            title={`Footnote ${entry.footnoteNumber}: ${entry.title}`}
            className="text-[10px] font-mono font-bold hover:underline px-0.5 align-super leading-none"
            style={{ color: brand.accentHex }}
          >
            [{entry.footnoteNumber}]
          </button>
        );
      })}
    </span>
  );

  const toggleNiceClass = (classNum: number) => {
    const next = tm3Meta.niceClasses.includes(classNum)
      ? tm3Meta.niceClasses.filter((c) => c !== classNum)
      : [...tm3Meta.niceClasses, classNum].sort((a, b) => a - b);
    onUpdateTm3({ niceClasses: next });
  };

  const handleExportCmsJson = () => {
    const blob = new Blob(
      [JSON.stringify({ schema: 'strata-cms-citations/v1', citations }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'strata-knowledge-hub-citations.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    setCmsFeedback('Exported CMS citations JSON feed.');
  };

  const handleImportCmsJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = parseCmsCitationsJson(text);
      onUpdateCitations(parsed);
      setCmsFeedback(`Imported ${parsed.length} citations from ${file.name}.`);
    } catch (err) {
      setCmsFeedback(err instanceof Error ? err.message : 'Invalid CMS JSON feed.');
    }
  };

  const handleAddCitation = () => {
    if (!newTitle.trim() || !newQuote.trim()) return;
    const nextNum = citations.reduce((max, c) => Math.max(max, c.footnoteNumber), 0) + 1;
    const entry: CitationEntry = {
      id: `custom-citation-${Date.now().toString(36)}`,
      footnoteNumber: nextNum,
      title: newTitle.trim(),
      authority: newAuthority.trim() || 'Studio Legal / CMS Entry',
      referenceCode: `Custom Note · Ref #${nextNum}`,
      quote: newQuote.trim(),
      studioTakeaway: newTakeaway.trim() || 'Custom guidance maintained via Strata CMS Hub.',
      documentUrl: newDocUrl.trim() || brand.ipoPdfUrl || '#',
      documentLabel: 'Open Linked Reference Document',
      category: 'ukipo',
      verifiedAt: new Date().toISOString().slice(0, 10),
    };
    onUpdateCitations([...citations, entry]);
    setNewTitle('');
    setNewAuthority('');
    setNewQuote('');
    setNewTakeaway('');
    setShowAddForm(false);
    setCmsFeedback(`Added footnote [${nextNum}] to Knowledge Hub.`);
  };

  if (mode === 'reference-hub') {
    const filtered =
      categoryFilter === 'all'
        ? citations
        : citations.filter((c) => c.category === categoryFilter);

    return (
      <div className="space-y-6" data-testid="reference-hub-view">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E4E6E8]">
          <div>
            <h2 className="text-base font-semibold text-[#11181C]">
              Official UKIPO, Nice &amp; Print Reference Hub
            </h2>
            <p className="text-xs text-[#5A6570] mt-0.5">
              Verified verbatim excerpts backing every superscript footnote across Strata Studio — structured for pluggable headless CMS sync.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#11181C] bg-white border border-[#D8DCE0] hover:bg-[#F2F4F6] rounded-md"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Source
            </button>
            <button
              type="button"
              onClick={handleExportCmsJson}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#11181C] bg-white border border-[#D8DCE0] hover:bg-[#F2F4F6] rounded-md"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export CMS JSON
            </button>
            <button
              type="button"
              onClick={() => cmsInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#11181C] hover:bg-[#242F36] rounded-md"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              Import CMS JSON
            </button>
            <input
              ref={cmsInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImportCmsJson(f);
                e.target.value = '';
              }}
            />
          </div>
        </div>

        {cmsFeedback && (
          <div className="px-3.5 py-2 bg-[#EEF3EE] border border-[#C6DBC7] rounded-md text-xs text-[#1C381D]">
            {cmsFeedback}
          </div>
        )}

        {showAddForm && (
          <div className="bg-white border border-[#D8DCE0] rounded-md p-4 space-y-3">
            <h3 className="text-xs font-semibold text-[#11181C]">Add New Citation Entry</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Citation title"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="h-8 px-2.5 text-xs bg-[#F8F9FA] border border-[#D8DCE0] rounded-md"
              />
              <input
                type="text"
                placeholder="Authority (e.g. UKIPO Manual / WIPO)"
                value={newAuthority}
                onChange={(e) => setNewAuthority(e.target.value)}
                className="h-8 px-2.5 text-xs bg-[#F8F9FA] border border-[#D8DCE0] rounded-md"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Verbatim official quote..."
              value={newQuote}
              onChange={(e) => setNewQuote(e.target.value)}
              className="w-full p-2.5 text-xs bg-[#F8F9FA] border border-[#D8DCE0] rounded-md"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Studio takeaway / action note"
                value={newTakeaway}
                onChange={(e) => setNewTakeaway(e.target.value)}
                className="h-8 px-2.5 text-xs bg-[#F8F9FA] border border-[#D8DCE0] rounded-md"
              />
              <input
                type="text"
                placeholder="Direct PDF or source URL"
                value={newDocUrl}
                onChange={(e) => setNewDocUrl(e.target.value)}
                className="h-8 px-2.5 text-xs bg-[#F8F9FA] border border-[#D8DCE0] rounded-md"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-3 py-1.5 text-xs text-[#5A6570]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddCitation}
                style={{ backgroundColor: brand.accentHex }}
                className="px-3.5 py-1.5 text-xs font-semibold text-white rounded-md"
              >
                Save to Hub
              </button>
            </div>
          </div>
        )}

        {/* Category Filter Tabs */}
        <div className="inline-flex items-center gap-1 p-1 bg-[#ECEFF1] rounded-md">
          {[
            { id: 'all', label: 'All Sources' },
            { id: 'ukipo', label: 'UKIPO TM3' },
            { id: 'nice-classes', label: 'Nice Classes' },
            { id: 'print-preflight', label: 'Print Standards' },
            { id: 'accessibility', label: 'WCAG Contrast' },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-2.5 py-1 text-xs font-medium rounded-xs transition-colors ${
                categoryFilter === cat.id
                  ? 'bg-white text-[#11181C] shadow-xs'
                  : 'text-[#5A6570] hover:text-[#11181C]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Citation Cards */}
        <div className="space-y-3.5">
          {filtered.map((entry) => {
            const isHighlighted = entry.id === highlightedCitationId;
            return (
              <article
                key={entry.id}
                id={`citation-${entry.id}`}
                style={
                  isHighlighted
                    ? { borderColor: brand.accentHex, backgroundColor: brand.accentSoftBg }
                    : undefined
                }
                className={`p-4 rounded-md border transition-colors ${
                  isHighlighted ? '' : 'bg-white border-[#E4E6E8]'
                }`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#11181C]">
                    <sup
                      className="font-mono font-bold mr-1.5"
                      style={{ color: brand.accentHex }}
                    >
                      [{entry.footnoteNumber}]
                    </sup>
                    {entry.title}
                  </h3>
                  <span className="text-[11px] font-mono text-[#68737D]">
                    {entry.authority} · Verified {entry.verifiedAt}
                  </span>
                </div>

                <p className="text-[11px] text-[#68737D] mt-0.5">{entry.referenceCode}</p>

                <blockquote className="mt-3 p-3 bg-[#FAFBFB] border border-[#E4E6E8] rounded text-xs text-[#11181C] leading-relaxed italic">
                  “{entry.quote}”
                </blockquote>

                <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <p className="text-[#5A6570] leading-relaxed">
                    <strong className="font-semibold text-[#11181C]">Studio Action: </strong>
                    {entry.studioTakeaway}
                  </p>
                  {entry.documentUrl && entry.documentUrl !== '#' && (
                    <a
                      href={entry.documentUrl}
                      download
                      className="inline-flex items-center gap-1.5 font-medium hover:underline whitespace-nowrap shrink-0"
                      style={{ color: brand.accentHex }}
                    >
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      {entry.documentLabel}
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  // Mode: 'tm3-preflight'
  return (
    <div className="space-y-8" data-testid="tm3-preflight-view">
      {/* Live Print & UKIPO Preflight Engine */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#11181C]">
              Live Print &amp; UKIPO Trademark Preflight Checks
              {renderFootnotes(['ukipo-representation', 'iso-print-tac'])}
            </h2>
            <p className="text-xs text-[#5A6570] mt-0.5">
              Real-time contrast, CMYK Total Ink Coverage, separation hygiene &amp; TM3 readiness computed from your live vector layers. Click any superscript to inspect the official source quote.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#5A6570]">
            {preflightReport.passCount} pass · {preflightReport.warnCount} advisories · {preflightReport.failCount} blockers
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {preflightReport.checks.map((check) => {
            const Icon =
              check.severity === 'pass'
                ? CheckCircle2
                : check.severity === 'warn'
                  ? AlertTriangle
                  : ShieldAlert;
            const statusText =
              check.severity === 'pass'
                ? 'Pass'
                : check.severity === 'warn'
                  ? 'Advisory'
                  : 'Action Required';
            const statusColor =
              check.severity === 'pass'
                ? 'text-[#1C381D]'
                : check.severity === 'warn'
                  ? 'text-[#9A5B13]'
                  : 'text-[#B42318]';

            return (
              <div
                key={check.id}
                className="bg-white border border-[#E4E6E8] rounded-md p-3.5 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-xs font-semibold text-[#11181C]">
                    {check.label}
                    {renderFootnotes(check.citationIds)}
                  </div>
                  <span className={`inline-flex items-center gap-1 text-[11px] font-semibold shrink-0 ${statusColor}`}>
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    {statusText}
                  </span>
                </div>
                <div className="text-[11px] font-mono tabular-nums text-[#11181C]">
                  {check.metricValue}
                </div>
                <p className="text-[11px] text-[#5A6570] leading-relaxed">{check.detail}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Editable UKIPO TM3 Filing Metadata Form */}
      <section className="bg-white border border-[#E4E6E8] rounded-md p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#EFEFEF]">
          <div>
            <h2 className="text-sm font-semibold text-[#11181C]">
              Editable UKIPO TM3 Filing Specification
              {renderFootnotes(['ukipo-bw-scope', 'ukipo-series-rule', 'nice-classification'])}
            </h2>
            <p className="text-xs text-[#5A6570] mt-0.5">
              Changes stamp directly onto Sheet 9 when you compile a Live 9-Sheet UKIPO Vector PDF and persist inside <span className="font-mono">.strata</span> restore points.
            </p>
          </div>
          <button
            type="button"
            data-testid="generate-live-ukipo-pdf-btn"
            onClick={onGenerateLiveUkipoPdf}
            style={{ backgroundColor: brand.accentHex }}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 rounded-md transition-opacity whitespace-nowrap shrink-0"
          >
            <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
            Generate Live 9-Sheet UKIPO PDF
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="tm3-applicant" className="block text-[11px] font-semibold text-[#11181C] mb-1">
              Applicant / Proprietor Name
            </label>
            <input
              id="tm3-applicant"
              type="text"
              value={tm3Meta.applicantName}
              onChange={(e) => onUpdateTm3({ applicantName: e.target.value })}
              className="w-full h-9 px-3 text-xs bg-[#F8F9FA] border border-[#D8DCE0] rounded-md focus:outline-none focus:border-[#11181C]"
            />
          </div>

          <div>
            <label htmlFor="tm3-mark-title" className="block text-[11px] font-semibold text-[#11181C] mb-1">
              Trade Mark Description Title
            </label>
            <input
              id="tm3-mark-title"
              type="text"
              value={tm3Meta.markTitle}
              onChange={(e) => onUpdateTm3({ markTitle: e.target.value })}
              className="w-full h-9 px-3 text-xs bg-[#F8F9FA] border border-[#D8DCE0] rounded-md focus:outline-none focus:border-[#11181C]"
            />
          </div>

          <div>
            <label htmlFor="tm3-mark-type" className="block text-[11px] font-semibold text-[#11181C] mb-1">
              Application Type {renderFootnotes(['ukipo-series-rule'])}
            </label>
            <select
              id="tm3-mark-type"
              value={tm3Meta.markType}
              onChange={(e) =>
                onUpdateTm3({ markType: e.target.value as UkipoTm3FilingMeta['markType'] })
              }
              className="w-full h-9 px-3 text-xs bg-[#F8F9FA] border border-[#D8DCE0] rounded-md"
            >
              <option value="Series of 2">Series of 2 (Full Colour + Solid Black)</option>
              <option value="Figurative">Single Figurative Mark</option>
              <option value="Word + Figurative">Word + Figurative Composite</option>
            </select>
          </div>

          <div>
            <label htmlFor="tm3-jurisdiction" className="block text-[11px] font-semibold text-[#11181C] mb-1">
              Filing Registry / Jurisdiction
            </label>
            <select
              id="tm3-jurisdiction"
              value={tm3Meta.jurisdiction}
              onChange={(e) =>
                onUpdateTm3({
                  jurisdiction: e.target.value as UkipoTm3FilingMeta['jurisdiction'],
                })
              }
              className="w-full h-9 px-3 text-xs bg-[#F8F9FA] border border-[#D8DCE0] rounded-md"
            >
              <option value="UKIPO (United Kingdom)">UKIPO (United Kingdom)</option>
              <option value="EUIPO (European Union)">EUIPO (European Union)</option>
              <option value="WIPO Madrid Protocol">WIPO Madrid Protocol</option>
            </select>
          </div>
        </div>

        {/* Interactive Nice Class Picker */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-[#11181C]">
              Nice Classification Picker (12th Ed.) {renderFootnotes(['nice-classification'])}
            </span>
            <span className="text-[11px] font-mono text-[#68737D]">
              Selected: {tm3Meta.niceClasses.length > 0 ? tm3Meta.niceClasses.join(', ') : 'None'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {NICE_CLASS_CATALOG.map((nc) => {
              const selected = tm3Meta.niceClasses.includes(nc.classNumber);
              return (
                <button
                  key={nc.classNumber}
                  type="button"
                  onClick={() => toggleNiceClass(nc.classNumber)}
                  aria-pressed={selected}
                  style={
                    selected
                      ? {
                          backgroundColor: brand.accentSoftBg,
                          borderColor: brand.accentHex,
                        }
                      : undefined
                  }
                  className={`p-2.5 rounded-md border text-left transition-colors ${
                    selected ? '' : 'bg-[#FAFBFB] border-[#E4E6E8] hover:border-[#B8C0C8]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-[#11181C]">
                    <span>Class {nc.classNumber} · {nc.shortLabel}</span>
                    <span className="text-[10px] font-mono text-[#68737D]">{nc.category}</span>
                  </div>
                  <p className="text-[10px] text-[#5A6570] mt-1 line-clamp-2 leading-snug">
                    {nc.commonExamples}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="tm3-goods" className="block text-[11px] font-semibold text-[#11181C] mb-1">
              Goods &amp; Services Specification Summary
            </label>
            <textarea
              id="tm3-goods"
              rows={3}
              value={tm3Meta.goodsSummary}
              onChange={(e) => onUpdateTm3({ goodsSummary: e.target.value })}
              className="w-full p-2.5 text-xs bg-[#F8F9FA] border border-[#D8DCE0] rounded-md focus:outline-none focus:border-[#11181C]"
            />
          </div>
          <div>
            <label htmlFor="tm3-series-note" className="block text-[11px] font-semibold text-[#11181C] mb-1">
              Series / Representation Justification Note
            </label>
            <textarea
              id="tm3-series-note"
              rows={3}
              value={tm3Meta.seriesNote}
              onChange={(e) => onUpdateTm3({ seriesNote: e.target.value })}
              className="w-full p-2.5 text-xs bg-[#F8F9FA] border border-[#D8DCE0] rounded-md focus:outline-none focus:border-[#11181C]"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
