/**
 * Portable Open-Container `.strata` Archive Format & Local Restore Points.
 *
 * Designed on the Open Packaging Convention model (like `.docx` / `.odt`):
 * A `.strata` file is a standard compressed ZIP archive with a self-describing
 * `manifest.json`, human-readable `README-OPEN-FORMAT.txt`, portable guest
 * preferences, custom onboarded brands, live SVG masters, UKIPO TM3 filings,
 * client approvals, and CMS citations — 100% offline-capable and universally
 * inspectable by Collabora, standard ZIP tools, or future Strata Studio releases.
 */

import JSZip from 'jszip';
import type { BrandProfile } from '../data/brandProfiles';
import type {
  CitationEntry,
  ClientApprovalRecord,
  UkipoTm3FilingMeta,
} from '../data/ukipoKnowledgeHub';
import type { MockupSceneId, TshirtShadeId } from '../data/mockupScenes';
import type { CanvasRenderSettings, SvgLayerItem, SvgTextItem } from './svgLayerEngine';

export const STRATA_FORMAT_VERSION = '1.0.0';
export const STRATA_MIME_TYPE = 'application/vnd.strata-studio+zip';
export const STRATA_STORAGE_KEY = 'strata_studio_guest_workspace_v1';
export const STRATA_RESTORE_POINTS_KEY = 'strata_studio_restore_points_v1';

export interface PersistedSlotState {
  baseSvg: string;
  layers: SvgLayerItem[];
  textItems: SvgTextItem[];
  sourceLabel: string;
  selectedLayerId: string | null;
  pathCount: number | null;
}

export interface PersistedBrandBundle {
  artworkMode: 'exact-pdf' | 'editable-text';
  editableDoc: PersistedSlotState;
  exactDoc: PersistedSlotState | null;
  settings: CanvasRenderSettings;
  mockupScene: MockupSceneId;
  tshirtShade: TshirtShadeId;
  mockupInkMode: 'auto' | 'live' | 'gold' | 'cream' | 'ukipo';
}

export interface GuestPreferences {
  activeBrandId: string;
  completedChecklistIds: string[];
  preferredExportScale: number;
  lastSavedAt: string;
}

export interface StrataWorkspaceSnapshot {
  formatVersion: string;
  savedAt: string;
  preferences: GuestPreferences;
  customBrands: BrandProfile[];
  bundles: Record<string, PersistedBrandBundle>;
  tm3ByBrand: Record<string, UkipoTm3FilingMeta>;
  approvalsByBrand: Record<string, ClientApprovalRecord>;
  citations: CitationEntry[];
}

export interface LocalRestorePoint {
  id: string;
  label: string;
  note: string;
  createdAt: string;
  brandCount: number;
  activeBrandName: string;
  snapshot: StrataWorkspaceSnapshot;
}

export interface StrataManifest {
  format: 'strata-open-container';
  formatVersion: string;
  mimeType: string;
  schemaUri: string;
  createdAt: string;
  restorePointLabel: string;
  brandIds: string[];
  customBrandCount: number;
  citationCount: number;
  compatibility: string[];
}

const OPEN_FORMAT_README = `STRATA STUDIO OPEN CONTAINER FORMAT (.strata v${STRATA_FORMAT_VERSION})
========================================================================
This .strata file is a standard ZIP-compressed Open Packaging Container
(following the same universal archive philosophy as .docx and .odt) so your
brand kits, cubic Bezier vector masters, UKIPO TM3 filings, client approvals,
and studio preferences remain 100% offline, portable, and future-proof.

Archive Structure:
  manifest.json                       - Container version, inventory & metadata
  preferences.json                    - Guest studio preferences & checklist state
  knowledge-hub/citations.json        - Pluggable CMS UKIPO & preflight citations
  brands/<brand-id>/state.json        - Layer stack, overrides, TM3 & approval data
  brands/<brand-id>/profile.json      - Custom onboarded brand profile (if custom)
  brands/<brand-id>/artwork/master.svg - Portable pure-vector SVG master

You can open this file directly in Strata Studio (Import .strata Restore Point)
or inspect/extract any vector or JSON file offline with standard ZIP tools.
`;

/**
 * Serializes a complete Strata workspace snapshot into a compressed `.strata`
 * ZIP Uint8Array ready for offline archival, transfer, or restore.
 */
export async function packStrataArchive(
  snapshot: StrataWorkspaceSnapshot,
  restorePointLabel = 'Manual Studio Restore Point'
): Promise<Uint8Array> {
  const zip = new JSZip();
  const brandIds = Object.keys(snapshot.bundles);
  const customById = new Map(snapshot.customBrands.map((b) => [b.id, b]));

  const manifest: StrataManifest = {
    format: 'strata-open-container',
    formatVersion: STRATA_FORMAT_VERSION,
    mimeType: STRATA_MIME_TYPE,
    schemaUri: 'https://stratastudio.org/schemas/strata-container/v1',
    createdAt: new Date().toISOString(),
    restorePointLabel,
    brandIds,
    customBrandCount: snapshot.customBrands.length,
    citationCount: snapshot.citations.length,
    compatibility: ['Strata Studio v1+', 'Standard ZIP / OPC Readers', 'Offline SVG 1.1'],
  };

  zip.file('manifest.json', JSON.stringify(manifest, null, 2));
  zip.file('README-OPEN-FORMAT.txt', OPEN_FORMAT_README);
  zip.file('preferences.json', JSON.stringify(snapshot.preferences, null, 2));
  zip.file(
    'knowledge-hub/citations.json',
    JSON.stringify({ citations: snapshot.citations }, null, 2)
  );

  for (const brandId of brandIds) {
    const bundle = snapshot.bundles[brandId];
    if (!bundle) continue;
    const folder = `brands/${brandId}`;

    const customProfile = customById.get(brandId);
    if (customProfile) {
      zip.file(`${folder}/profile.json`, JSON.stringify(customProfile, null, 2));
    }

    const activeSlot =
      bundle.artworkMode === 'exact-pdf' && bundle.exactDoc
        ? bundle.exactDoc
        : bundle.editableDoc;
    if (activeSlot?.baseSvg) {
      zip.file(`${folder}/artwork/master.svg`, activeSlot.baseSvg);
    }

    zip.file(
      `${folder}/state.json`,
      JSON.stringify(
        {
          brandId,
          bundle,
          tm3: snapshot.tm3ByBrand[brandId] ?? null,
          approval: snapshot.approvalsByBrand[brandId] ?? null,
        },
        null,
        2
      )
    );
  }

  return zip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}

/**
 * Unpacks and validates a `.strata` archive back into a full workspace snapshot.
 */
export async function unpackStrataArchive(
  data: Uint8Array | ArrayBuffer
): Promise<{ manifest: StrataManifest; snapshot: StrataWorkspaceSnapshot }> {
  const zip = await JSZip.loadAsync(data);
  const manifestFile = zip.file('manifest.json');
  if (!manifestFile) {
    throw new Error('Invalid .strata archive: missing manifest.json.');
  }

  const manifest = JSON.parse(await manifestFile.async('string')) as StrataManifest;
  if (manifest.format !== 'strata-open-container') {
    throw new Error('Unrecognized archive format. Expected a Strata Studio .strata container.');
  }

  const prefFile = zip.file('preferences.json');
  const preferences: GuestPreferences = prefFile
    ? JSON.parse(await prefFile.async('string'))
    : {
        activeBrandId: 'nostalgia',
        completedChecklistIds: [],
        preferredExportScale: 2,
        lastSavedAt: manifest.createdAt,
      };

  const citFile = zip.file('knowledge-hub/citations.json');
  let citations: CitationEntry[] = [];
  if (citFile) {
    const parsed = JSON.parse(await citFile.async('string'));
    citations = Array.isArray(parsed?.citations) ? parsed.citations : [];
  }

  const customBrands: BrandProfile[] = [];
  const bundles: Record<string, PersistedBrandBundle> = {};
  const tm3ByBrand: Record<string, UkipoTm3FilingMeta> = {};
  const approvalsByBrand: Record<string, ClientApprovalRecord> = {};

  for (const brandId of manifest.brandIds || []) {
    const profileFile = zip.file(`brands/${brandId}/profile.json`);
    if (profileFile) {
      customBrands.push(JSON.parse(await profileFile.async('string')) as BrandProfile);
    }
    const stateFile = zip.file(`brands/${brandId}/state.json`);
    if (stateFile) {
      const stateObj = JSON.parse(await stateFile.async('string'));
      if (stateObj.bundle) bundles[brandId] = stateObj.bundle;
      if (stateObj.tm3) tm3ByBrand[brandId] = stateObj.tm3;
      if (stateObj.approval) approvalsByBrand[brandId] = stateObj.approval;
    }
  }

  return {
    manifest,
    snapshot: {
      formatVersion: manifest.formatVersion,
      savedAt: manifest.createdAt,
      preferences,
      customBrands,
      bundles,
      tm3ByBrand,
      approvalsByBrand,
      citations,
    },
  };
}

export async function downloadStrataArchive(
  snapshot: StrataWorkspaceSnapshot,
  label: string
): Promise<void> {
  const bytes = await packStrataArchive(snapshot, label);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: STRATA_MIME_TYPE });
  const url = URL.createObjectURL(blob);
  const slug = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'restore-point';
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `strata-${slug}-${new Date().toISOString().slice(0, 10)}.strata`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Strips heavy exact-PDF SVG strings from built-in Nostalgia/Sharon slots before saving
 * to localStorage (they reload cleanly from server/bundle) so guest browser storage stays fast & compact.
 */
export function compactSnapshotForLocalStorage(
  snapshot: StrataWorkspaceSnapshot
): StrataWorkspaceSnapshot {
  const compactBundles: Record<string, PersistedBrandBundle> = {};
  for (const [brandId, b] of Object.entries(snapshot.bundles)) {
    const isBuiltIn = brandId === 'nostalgia' || brandId === 'sharon';
    compactBundles[brandId] = {
      ...b,
      editableDoc: {
        ...b.editableDoc,
        baseSvg: isBuiltIn ? '' : b.editableDoc.baseSvg,
      },
      exactDoc: b.exactDoc
        ? {
            ...b.exactDoc,
            baseSvg: isBuiltIn ? '' : b.exactDoc.baseSvg,
          }
        : null,
    };
  }
  return {
    ...snapshot,
    bundles: compactBundles,
  };
}

export function saveWorkspaceToLocalStorage(snapshot: StrataWorkspaceSnapshot): boolean {
  try {
    const compact = compactSnapshotForLocalStorage(snapshot);
    localStorage.setItem(STRATA_STORAGE_KEY, JSON.stringify(compact));
    return true;
  } catch {
    return false;
  }
}

export function loadWorkspaceFromLocalStorage(): StrataWorkspaceSnapshot | null {
  try {
    const raw = localStorage.getItem(STRATA_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StrataWorkspaceSnapshot;
    if (!parsed || typeof parsed !== 'object' || !parsed.bundles) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function loadLocalRestorePoints(): LocalRestorePoint[] {
  try {
    const raw = localStorage.getItem(STRATA_RESTORE_POINTS_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveLocalRestorePoints(points: LocalRestorePoint[]): boolean {
  try {
    const compactPoints = points.slice(0, 12).map((p) => ({
      ...p,
      snapshot: compactSnapshotForLocalStorage(p.snapshot),
    }));
    localStorage.setItem(STRATA_RESTORE_POINTS_KEY, JSON.stringify(compactPoints));
    return true;
  } catch {
    return false;
  }
}
