import { useRef, useState } from 'react';
import {
  Archive,
  Check,
  Clock,
  Database,
  Download,
  FileArchive,
  GitCompare,
  History,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  STRATA_FORMAT_VERSION,
  type LocalRestorePoint,
  type StrataWorkspaceSnapshot,
} from '../utils/strataPackageFormat';
import {
  MAX_LOCAL_RESTORE_POINTS,
  formatStorageBytes,
  type StorageUsageStats,
} from '../utils/strataIndexedDb';
import { diffStrataSnapshots } from '../utils/strataDiffEngine';

interface RestorePointModalProps {
  open: boolean;
  restorePoints: LocalRestorePoint[];
  currentSnapshot?: StrataWorkspaceSnapshot | null;
  storageStats?: StorageUsageStats | null;
  lastAutoSavedAt: string | null;
  totalBrandCount: number;
  customBrandCount: number;
  onClose: () => void;
  onCreateRestorePoint: (label: string, note: string) => void;
  onRestorePoint: (point: LocalRestorePoint) => void;
  onDeleteRestorePoint: (id: string) => void;
  onTrimOlderBackups?: () => void;
  onExportStrataFile: (label: string) => Promise<void>;
  onImportStrataFile: (file: File) => Promise<void>;
}

export function RestorePointModal({
  open,
  restorePoints,
  currentSnapshot = null,
  storageStats = null,
  lastAutoSavedAt,
  totalBrandCount,
  customBrandCount,
  onClose,
  onCreateRestorePoint,
  onRestorePoint,
  onDeleteRestorePoint,
  onTrimOlderBackups,
  onExportStrataFile,
  onImportStrataFile,
}: RestorePointModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [label, setLabel] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [diffPointId, setDiffPointId] = useState<string | null>(null);

  if (!open) return null;

  const handleSaveLocal = () => {
    const cleanLabel =
      label.trim() || `Restore Point · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    onCreateRestorePoint(cleanLabel, note.trim() || 'Manual workspace snapshot');
    setLabel('');
    setNote('');
    setStatusMessage(`Saved local restore point "${cleanLabel}".`);
    setErrorMsg(null);
  };

  const handleExport = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const exportLabel = label.trim() || 'strata-workspace';
      await onExportStrataFile(exportLabel);
      setStatusMessage('Exported portable .strata open-container archive.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to export .strata file.');
    } finally {
      setBusy(false);
    }
  };

  const handleImport = async (file: File) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await onImportStrataFile(file);
      setStatusMessage(`Restored workspace cleanly from "${file.name}".`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not read .strata archive.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="restore-modal-title"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="bg-white border border-[#D8DCE0] rounded-lg max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E4E6E8] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2
              id="restore-modal-title"
              className="font-display text-lg font-bold text-[#11181C]"
            >
              Restore Points &amp; Portable .strata Archive
            </h2>
            <p className="text-xs text-[#5A6570] mt-0.5">
              Guest Mode Local Persistence · Open Packaging Format v{STRATA_FORMAT_VERSION} ({totalBrandCount} brands, {customBrandCount} custom)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close restore point manager"
            className="p-1.5 text-[#5A6570] hover:text-[#11181C] hover:bg-[#F2F4F6] rounded-md"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {statusMessage && (
            <div className="px-3.5 py-2.5 bg-[#EEF3EE] border border-[#C6DBC7] rounded-md text-xs text-[#1C381D] flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              {statusMessage}
            </div>
          )}
          {errorMsg && (
            <div className="px-3.5 py-2.5 bg-[#FDF2F2] border border-[#E5B8B9] rounded-md text-xs text-[#7D1416]">
              {errorMsg}
            </div>
          )}

          {/* Local-First IndexedDB Storage Usage Meter */}
          {storageStats && (
            <div
              data-testid="modal-storage-meter"
              className="border border-[#D8DCE0] rounded-md p-3.5 bg-[#FAF9F6] space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-[#1C381D]" aria-hidden="true" />
                  <div>
                    <h3 className="text-xs font-semibold text-[#11181C]">
                      Local Storage Usage ·{' '}
                      <span data-testid="storage-engine-label" className="font-mono text-[#1C381D]">
                        {storageStats.engine === 'indexeddb' ? 'IndexedDB' : 'localStorage fallback'}
                      </span>
                    </h3>
                    <p className="text-[11px] text-[#5A6570]">
                      Workspace {formatStorageBytes(storageStats.workspaceBytes)} · Backups{' '}
                      {formatStorageBytes(storageStats.restorePointsBytes)} ({storageStats.restorePointCount}/
                      {MAX_LOCAL_RESTORE_POINTS} saved)
                      {storageStats.migratedFromLegacy ? ' · Migrated from legacy storage' : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-mono font-semibold text-[#11181C] tabular-nums">
                    {formatStorageBytes(storageStats.totalBytes)}
                    {storageStats.quotaBytes ? ` / ${formatStorageBytes(storageStats.quotaBytes)}` : ''}
                  </span>
                  {onTrimOlderBackups && storageStats.restorePointCount > 3 && (
                    <button
                      type="button"
                      data-testid="trim-older-backups-btn"
                      onClick={() => {
                        onTrimOlderBackups();
                        setStatusMessage('Kept the 3 most recent backups to free browser space.');
                      }}
                      className="px-2 py-1 text-[10.5px] font-semibold text-[#752C2D] bg-white hover:bg-[#FDF2F2] border border-[#E5B8B9] rounded transition-colors whitespace-nowrap"
                    >
                      Keep Latest 3
                    </button>
                  )}
                </div>
              </div>

              <div className="h-2 w-full rounded-full bg-[#E4E6E8] overflow-hidden">
                <div
                  className={`h-full transition-[width] duration-300 ${
                    storageStats.usageRatio !== null && storageStats.usageRatio > 0.8
                      ? 'bg-[#752C2D]'
                      : 'bg-[#1C381D]'
                  }`}
                  style={{
                    width: `${Math.max(
                      2,
                      Math.min(100, Math.round((storageStats.usageRatio ?? 0.02) * 100))
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Create Snapshot + Portable .strata Export/Import */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-[#E4E6E8] rounded-md p-4 space-y-3 bg-[#FAFBFB]">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[#11181C] flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5" aria-hidden="true" />
                  Create Local Restore Point
                </h3>
                {lastAutoSavedAt && (
                  <span className="text-[10px] font-mono text-[#68737D]">
                    Auto-saved {new Date(lastAutoSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Restore point label (e.g. Pre-UKIPO Filing)"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  className="w-full h-8 px-2.5 text-xs bg-white border border-[#D8DCE0] rounded-md focus:outline-none focus:border-[#11181C]"
                />
                <input
                  type="text"
                  placeholder="Short note (optional)"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full h-8 px-2.5 text-xs bg-white border border-[#D8DCE0] rounded-md focus:outline-none focus:border-[#11181C]"
                />
              </div>

              <button
                type="button"
                data-testid="create-restore-point-btn"
                onClick={handleSaveLocal}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#1C381D] hover:bg-[#152B16] rounded-md transition-colors"
              >
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                Save Browser Restore Point
              </button>
            </div>

            <div className="border border-[#E4E6E8] rounded-md p-4 space-y-3 bg-white flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-semibold text-[#11181C] flex items-center gap-1.5">
                  <FileArchive className="w-3.5 h-3.5" aria-hidden="true" />
                  Portable .strata Open Container
                </h3>
                <p className="text-[11px] text-[#5A6570] mt-1 leading-relaxed">
                  ZIP-compressed Open Packaging Container (like <span className="font-mono">.docx</span> / <span className="font-mono">.odt</span>) bundling <span className="font-mono">manifest.json</span>, vector SVG masters, UKIPO TM3 metadata, client approvals, citations, and preferences offline.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  disabled={busy}
                  data-testid="export-strata-btn"
                  onClick={handleExport}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#11181C] hover:bg-[#242F36] disabled:opacity-50 rounded-md transition-colors"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Export .strata
                </button>
                <button
                  type="button"
                  disabled={busy}
                  data-testid="import-strata-btn"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#11181C] bg-[#F2F4F6] hover:bg-[#E6E9EC] disabled:opacity-50 rounded-md transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  Import .strata
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".strata,.zip,application/zip"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleImport(f);
                    e.target.value = '';
                  }}
                />
              </div>
            </div>
          </div>

          {/* Saved Restore Points Timeline */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#11181C]">
                Saved Browser Restore Points ({restorePoints.length})
              </h3>
              <span className="text-[11px] text-[#68737D]">
                Click Restore to roll back all brands, layers &amp; preferences
              </span>
            </div>

            {restorePoints.length === 0 ? (
              <div className="border border-dashed border-[#D8DCE0] rounded-md p-6 text-center text-xs text-[#68737D]">
                <Archive className="w-5 h-5 mx-auto mb-2 text-[#9AA3AC]" aria-hidden="true" />
                No manual restore points yet. Save your first snapshot above before experimenting with colours or UKIPO filings.
              </div>
            ) : (
              <div className="divide-y divide-[#EFEFEF] border border-[#E4E6E8] rounded-md overflow-hidden">
                {restorePoints.map((pt) => {
                  const isDiffOpen = diffPointId === pt.id;
                  const diff = isDiffOpen && currentSnapshot
                    ? diffStrataSnapshots(currentSnapshot, pt.snapshot)
                    : null;
                  return (
                    <div key={pt.id} className="bg-white">
                      <div className="px-3.5 py-2.5 hover:bg-[#FAFBFB] flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#11181C] truncate">
                            {pt.label}
                          </div>
                          <div className="text-[11px] text-[#68737D] font-mono tabular-nums truncate mt-0.5">
                            {new Date(pt.createdAt).toLocaleString()} · {pt.activeBrandName} · {pt.brandCount} brands
                          </div>
                          {pt.note && (
                            <div className="text-[11px] text-[#5A6570] truncate mt-0.5">{pt.note}</div>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {currentSnapshot && (
                            <button
                              type="button"
                              data-testid={`compare-diff-${pt.id}`}
                              onClick={() => setDiffPointId(isDiffOpen ? null : pt.id)}
                              className={`inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded border transition-colors ${
                                isDiffOpen
                                  ? 'border-[#11181C] bg-[#11181C] text-white'
                                  : 'border-[#D8DCE0] bg-white text-[#374151] hover:bg-[#F2F4F6]'
                              }`}
                            >
                              <GitCompare className="w-3 h-3" aria-hidden="true" />
                              Compare Diff
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              onRestorePoint(pt);
                              setStatusMessage(`Restored workspace to "${pt.label}".`);
                              setDiffPointId(null);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#11181C] bg-[#F2F4F6] hover:bg-[#E4E8EC] rounded"
                          >
                            <RotateCcw className="w-3 h-3" aria-hidden="true" />
                            Restore
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteRestorePoint(pt.id)}
                            aria-label={`Delete restore point ${pt.label}`}
                            className="p-1.5 text-[#8C96A0] hover:text-[#7D1416] hover:bg-[#FDF2F2] rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {isDiffOpen && diff && (
                        <div
                          data-testid="strata-diff-panel"
                          className="border-t border-[#E4E6E8] bg-[#F8FAFC] px-3.5 py-3 space-y-2"
                        >
                          {diff.error ? (
                            <p className="text-xs text-[#7D1416]">{diff.error}</p>
                          ) : diff.isIdentical ? (
                            <p className="text-xs text-[#1C381D] font-medium">
                              Live workspace matches this restore point exactly (0 differences).
                            </p>
                          ) : (
                            <>
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-semibold text-[#11181C]">
                                  Side-by-Side Diff · {diff.totalChanges} change{diff.totalChanges === 1 ? '' : 's'}
                                </span>
                                <span className="font-mono text-[#68737D]">
                                  +{diff.addedBrands.length} / -{diff.removedBrands.length} / ~{diff.modifiedBrands.length} brands
                                </span>
                              </div>
                              <div className="max-h-40 overflow-y-auto divide-y divide-[#E6EAEE] rounded border border-[#E2E6EA] bg-white">
                                {diff.changes.slice(0, 20).map((ch, idx) => (
                                  <div
                                    key={`${ch.category}-${ch.label}-${idx}`}
                                    className="grid grid-cols-12 gap-2 px-2.5 py-1.5 text-[10px] items-center"
                                  >
                                    <span className="col-span-5 font-medium text-[#11181C] truncate">
                                      {ch.label}
                                    </span>
                                    <span className="col-span-3 font-mono text-[#7D1416] bg-[#FDF2F2] px-1.5 py-0.5 rounded truncate">
                                      {ch.before}
                                    </span>
                                    <span className="col-span-1 text-center text-[#68737D]">→</span>
                                    <span className="col-span-3 font-mono text-[#1C381D] bg-[#EEF3EE] px-1.5 py-0.5 rounded truncate">
                                      {ch.after}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
