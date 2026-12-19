import { useEffect, useMemo, useState } from 'react';
import sourceManifest from '../../docs/ukipo/source-manifest.json';
import { loadPdfDocument, renderPdfPageToDataUrl } from '../utils/pdfRenderer';

type SourceItem = {
  id: string;
  title: string;
  authority: string;
  kind: 'pdf' | 'html';
  url: string;
  landingPageUrl?: string;
  expectedRevision?: string;
  category: string;
};
type ArchivePointer = {
  sourceId: string;
  sha256: string;
  versionPath: string;
  metadataPath: string;
  reviewStatus: string;
};

const sources = sourceManifest.sources as SourceItem[];

export function UkipoSourceLibrary() {
  const [selectedId, setSelectedId] = useState(sources[0]?.id ?? '');
  const [archive, setArchive] = useState<ArchivePointer | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageImage, setPageImage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const selected = useMemo(
    () => sources.find((source) => source.id === selectedId) ?? sources[0],
    [selectedId],
  );

  useEffect(() => {
    let cancelled = false;
    setArchive(null);
    setPageCount(0);
    setPageNumber(1);
    setPageImage('');
    setError('');

    if (!selected || selected.kind !== 'pdf') return () => { cancelled = true; };

    setLoading(true);
    fetch(`/ukipo-sources/${selected.id}/current.json`)
      .then(async (response) => {
        if (!response.ok) throw new Error('This source has not been archived in this build yet.');
        return response.json() as Promise<ArchivePointer>;
      })
      .then(async (pointer) => {
        if (cancelled) return;
        setArchive(pointer);
        const document = await loadPdfDocument(pointer.versionPath);
        if (cancelled) return;
        setPageCount(document.numPages);
        const rendered = await renderPdfPageToDataUrl(document, 1, 1.15);
        if (!cancelled) setPageImage(rendered.dataUrl);
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : 'Could not load archived source.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [selected]);

  async function changePage(nextPage: number) {
    if (!archive || !selected || nextPage < 1 || nextPage > pageCount) return;
    setLoading(true);
    setError('');
    try {
      const document = await loadPdfDocument(archive.versionPath);
      const rendered = await renderPdfPageToDataUrl(document, nextPage, 1.15);
      setPageNumber(nextPage);
      setPageImage(rendered.dataUrl);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not render this page.');
    } finally {
      setLoading(false);
    }
  }

  if (!selected) return null;

  return (
    <section className="mt-8 rounded-2xl border border-[#D8DCE0] bg-white overflow-hidden">
      <div className="px-5 py-4 border-b border-[#E4E6E8] bg-[#F6F7F8]">
        <p className="text-[10px] uppercase tracking-[0.18em] font-semibold text-[#1C381D]">Strata source control</p>
        <h2 className="mt-1 text-xl font-semibold text-[#11181C]">UKIPO & IP source library</h2>
        <p className="mt-1 text-sm text-[#5A6570]">
          Official guidance, forms, legislation and classification references. Archived versions are checksum-addressed and never overwritten.
        </p>
      </div>
      <div className="grid lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="border-b lg:border-b-0 lg:border-r border-[#E4E6E8] p-3 max-h-[420px] overflow-y-auto">
          {sources.map((source) => (
            <button
              key={source.id}
              type="button"
              onClick={() => setSelectedId(source.id)}
              className={`w-full text-left rounded-xl px-3 py-3 mb-1 border transition-colors ${selectedId === source.id ? 'border-[#1C381D] bg-[#F1F5F1]' : 'border-transparent hover:bg-[#F6F7F8]'}`}
            >
              <span className="block text-[10px] uppercase tracking-wide text-[#68737D]">{source.category.replaceAll('-', ' ')}</span>
              <span className="mt-1 block text-sm font-medium text-[#11181C]">{source.title}</span>
              <span className="mt-1 block text-xs text-[#68737D]">{source.authority}</span>
            </button>
          ))}
        </aside>
        <div className="min-w-0 p-4 lg:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-[#11181C]">{selected.title}</h3>
              <p className="mt-1 text-xs text-[#68737D]">{selected.authority} · {selected.expectedRevision ?? 'Check current source revision'}</p>
            </div>
            <a
              href={selected.landingPageUrl ?? selected.url}
              target="_blank"
              rel="noreferrer"
              className="text-sm font-medium text-[#1C381D] underline underline-offset-4"
            >
              Official source page
            </a>
          </div>

          {selected.kind === 'pdf' ? (
            <div className="mt-4">
              {archive ? (
                <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-[#E9F2E9] px-2.5 py-1 text-[#1C381D]">Archived original</span>
                  <span className="text-[#68737D]">SHA-256: {archive.sha256}</span>
                  <a className="underline text-[#1C381D]" href={archive.versionPath} target="_blank" rel="noreferrer">Open original PDF</a>
                </div>
              ) : (
                <div className="mb-3 rounded-lg bg-[#FFF7E8] p-3 text-sm text-[#7A4A00]">
                  {error || 'This PDF has not yet been synced into the versioned archive. The official source link remains available above.'}
                </div>
              )}
              {loading && <p className="py-4 text-sm text-[#68737D]">Loading document…</p>}
              {pageImage && (
                <div className="rounded-xl border border-[#D8DCE0] bg-[#F6F7F8] p-3">
                  <img src={pageImage} alt={`Page ${pageNumber} of ${selected.title}`} className="mx-auto max-h-[720px] w-auto max-w-full shadow-sm" />
                </div>
              )}
              {pageCount > 0 && (
                <div className="mt-3 flex items-center justify-between">
                  <button type="button" disabled={pageNumber <= 1 || loading} onClick={() => void changePage(pageNumber - 1)} className="rounded-lg border border-[#D8DCE0] px-3 py-2 text-sm disabled:opacity-40">Previous</button>
                  <span className="text-xs tabular-nums text-[#68737D]">Page {pageNumber} of {pageCount}</span>
                  <button type="button" disabled={pageNumber >= pageCount || loading} onClick={() => void changePage(pageNumber + 1)} className="rounded-lg border border-[#D8DCE0] px-3 py-2 text-sm disabled:opacity-40">Next</button>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-4 rounded-lg border border-[#D8DCE0] bg-[#F6F7F8] p-4 text-sm text-[#5A6570]">
              This is an official HTML guidance page. Its archived response snapshot becomes available here after the source synchronisation job has run.
              <p className="mt-2"><a href={selected.url} target="_blank" rel="noreferrer" className="font-medium text-[#1C381D] underline">Open live official page</a></p>
            </div>
          )}
          <p className="mt-4 text-[11px] leading-relaxed text-[#68737D]">
            Reader engine: the repository's pinned PDF.js worker renderer. PDF.js is JavaScript-based with optional WASM decoding modules; this is not represented as a fully WASM PDF engine. Archived files are read-only originals.
          </p>
        </div>
      </div>
    </section>
  );
}
