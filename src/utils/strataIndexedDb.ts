import {
  loadLocalRestorePoints,
  loadWorkspaceFromLocalStorage,
  saveLocalRestorePoints,
  saveWorkspaceToLocalStorage,
  type LocalRestorePoint,
  type StrataWorkspaceSnapshot,
} from './strataPackageFormat';

export const STRATA_IDB_NAME = 'strata_studio_db_v1';
export const STRATA_IDB_VERSION = 1;
export const STRATA_IDB_STORE = 'records';
export const STRATA_IDB_WORKSPACE_KEY = 'workspace_v1';
export const STRATA_IDB_RESTORE_POINTS_KEY = 'restore_points_v1';
export const MAX_LOCAL_RESTORE_POINTS = 24;

export type LocalStorageEngine = 'indexeddb' | 'localstorage';

export interface StorageUsageStats {
  engine: LocalStorageEngine;
  workspaceBytes: number;
  restorePointsBytes: number;
  totalBytes: number;
  quotaBytes: number | null;
  usageRatio: number | null;
  restorePointCount: number;
  customBrandCount: number;
  migratedFromLegacy: boolean;
}

function measureUtf8Bytes(input: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(input).length;
  }
  // Accurate enough fallback for environments without TextEncoder
  return input.length * 2;
}

export function formatStorageBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb >= 100 ? Math.round(kb) : kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb >= 100 ? Math.round(mb) : mb.toFixed(2)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

export function computeSnapshotSizeStats(
  workspace: StrataWorkspaceSnapshot | null,
  restorePoints: LocalRestorePoint[],
  options?: {
    engine?: LocalStorageEngine;
    quotaBytes?: number | null;
    migratedFromLegacy?: boolean;
  }
): StorageUsageStats {
  let workspaceBytes = 0;
  let restorePointsBytes = 0;
  try {
    if (workspace) {
      workspaceBytes = measureUtf8Bytes(JSON.stringify(workspace));
    }
  } catch {
    workspaceBytes = 0;
  }
  try {
    if (restorePoints.length > 0) {
      restorePointsBytes = measureUtf8Bytes(JSON.stringify(restorePoints));
    }
  } catch {
    restorePointsBytes = 0;
  }

  const totalBytes = workspaceBytes + restorePointsBytes;
  const quotaBytes =
    typeof options?.quotaBytes === 'number' && options.quotaBytes > 0
      ? options.quotaBytes
      : null;

  return {
    engine: options?.engine ?? 'indexeddb',
    workspaceBytes,
    restorePointsBytes,
    totalBytes,
    quotaBytes,
    usageRatio: quotaBytes ? Math.min(1, totalBytes / quotaBytes) : null,
    restorePointCount: restorePoints.length,
    customBrandCount: workspace?.customBrands?.length ?? 0,
    migratedFromLegacy: Boolean(options?.migratedFromLegacy),
  };
}

export function isIndexedDbAvailable(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
  } catch {
    return false;
  }
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openStrataDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!isIndexedDbAvailable()) {
      reject(new Error('IndexedDB is unavailable in this browser context.'));
      return;
    }
    const request = window.indexedDB.open(STRATA_IDB_NAME, STRATA_IDB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STRATA_IDB_STORE)) {
        db.createObjectStore(STRATA_IDB_STORE);
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };
    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Failed to open IndexedDB database.'));
    };
    request.onblocked = () => {
      dbPromise = null;
      reject(new Error('IndexedDB upgrade was blocked by another tab.'));
    };
  });
  return dbPromise;
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openStrataDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STRATA_IDB_STORE, 'readonly');
    const store = tx.objectStore(STRATA_IDB_STORE);
    const req = store.get(key);
    req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
    req.onerror = () => reject(req.error ?? new Error(`Failed reading IndexedDB key: ${key}`));
  });
}

async function idbPut<T>(key: string, value: T): Promise<void> {
  const db = await openStrataDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STRATA_IDB_STORE, 'readwrite');
    const store = tx.objectStore(STRATA_IDB_STORE);
    store.put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(`Failed writing IndexedDB key: ${key}`));
    tx.onabort = () => reject(tx.error ?? new Error(`IndexedDB write aborted for key: ${key}`));
  });
}

export async function measureBrowserStorageQuota(): Promise<number | null> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      const estimate = await navigator.storage.estimate();
      if (typeof estimate.quota === 'number' && estimate.quota > 0) {
        return estimate.quota;
      }
    }
  } catch {
    // Ignore storage estimate permission errors
  }
  return null;
}

export async function saveWorkspaceToIndexedDb(
  snapshot: StrataWorkspaceSnapshot
): Promise<LocalStorageEngine> {
  if (!isIndexedDbAvailable()) {
    saveWorkspaceToLocalStorage(snapshot);
    return 'localstorage';
  }
  try {
    await idbPut(STRATA_IDB_WORKSPACE_KEY, snapshot);
    return 'indexeddb';
  } catch {
    saveWorkspaceToLocalStorage(snapshot);
    return 'localstorage';
  }
}

export async function saveRestorePointsToIndexedDb(
  points: LocalRestorePoint[]
): Promise<LocalStorageEngine> {
  const bounded = points.slice(0, MAX_LOCAL_RESTORE_POINTS);
  if (!isIndexedDbAvailable()) {
    saveLocalRestorePoints(bounded);
    return 'localstorage';
  }
  try {
    await idbPut(STRATA_IDB_RESTORE_POINTS_KEY, bounded);
    return 'indexeddb';
  } catch {
    saveLocalRestorePoints(bounded);
    return 'localstorage';
  }
}

export interface HydratedLocalStorageState {
  engine: LocalStorageEngine;
  workspace: StrataWorkspaceSnapshot | null;
  restorePoints: LocalRestorePoint[];
  migratedFromLegacy: boolean;
  quotaBytes: number | null;
}

/**
 * Loads the full workspace and restore points from IndexedDB.
 * If IndexedDB is empty on first run, automatically migrates any existing
 * legacy `localStorage` workspace and restore points into IndexedDB.
 */
export async function hydrateFromIndexedDbWithMigration(): Promise<HydratedLocalStorageState> {
  const quotaBytes = await measureBrowserStorageQuota();

  if (!isIndexedDbAvailable()) {
    return {
      engine: 'localstorage',
      workspace: loadWorkspaceFromLocalStorage(),
      restorePoints: loadLocalRestorePoints(),
      migratedFromLegacy: false,
      quotaBytes,
    };
  }

  try {
    const [idbWorkspace, idbPoints] = await Promise.all([
      idbGet<StrataWorkspaceSnapshot>(STRATA_IDB_WORKSPACE_KEY),
      idbGet<LocalRestorePoint[]>(STRATA_IDB_RESTORE_POINTS_KEY),
    ]);

    let workspace =
      idbWorkspace && typeof idbWorkspace === 'object' && idbWorkspace.bundles
        ? idbWorkspace
        : null;
    let restorePoints = Array.isArray(idbPoints) ? idbPoints : null;
    let migratedFromLegacy = false;

    if (!workspace) {
      const legacyWorkspace = loadWorkspaceFromLocalStorage();
      if (legacyWorkspace) {
        workspace = legacyWorkspace;
        await idbPut(STRATA_IDB_WORKSPACE_KEY, legacyWorkspace);
        migratedFromLegacy = true;
      }
    }

    if (!restorePoints) {
      const legacyPoints = loadLocalRestorePoints();
      restorePoints = legacyPoints;
      if (legacyPoints.length > 0) {
        await idbPut(STRATA_IDB_RESTORE_POINTS_KEY, legacyPoints.slice(0, MAX_LOCAL_RESTORE_POINTS));
        migratedFromLegacy = true;
      }
    }

    return {
      engine: 'indexeddb',
      workspace,
      restorePoints,
      migratedFromLegacy,
      quotaBytes,
    };
  } catch {
    return {
      engine: 'localstorage',
      workspace: loadWorkspaceFromLocalStorage(),
      restorePoints: loadLocalRestorePoints(),
      migratedFromLegacy: false,
      quotaBytes,
    };
  }
}

export async function clearOlderRestorePointsInIndexedDb(
  points: LocalRestorePoint[],
  keepCount = 3
): Promise<{ kept: LocalRestorePoint[]; engine: LocalStorageEngine }> {
  const kept = points.slice(0, Math.max(0, keepCount));
  const engine = await saveRestorePointsToIndexedDb(kept);
  return { kept, engine };
}
