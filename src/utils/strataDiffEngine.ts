/**
 * Pure side-by-side .strata workspace version diff engine.
 * Compares live studio state against any local Restore Point or imported .strata snapshot.
 */

export interface DiffChangeItem {
  category: 'brand' | 'layer' | 'transform' | 'tm3' | 'approval' | 'citations';
  brandId: string;
  label: string;
  before: string;
  after: string;
  kind: 'added' | 'removed' | 'modified';
}

export interface StrataDiffSummary {
  isIdentical: boolean;
  totalChanges: number;
  addedBrands: string[];
  removedBrands: string[];
  modifiedBrands: string[];
  changes: DiffChangeItem[];
  error?: string;
}

interface LooseSnapshot {
  brands?: Record<string, Record<string, unknown>>;
  bundles?: Record<string, Record<string, unknown>>;
  customBrands?: Array<Record<string, unknown>>;
  tm3ByBrand?: Record<string, Record<string, unknown>>;
  approvals?: Record<string, Record<string, unknown>>;
  approvalsByBrand?: Record<string, Record<string, unknown>>;
  citations?: unknown[];
  citationNotes?: unknown[];
}

function asSnapshot(input: unknown): LooseSnapshot | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  return input as LooseSnapshot;
}

function extractNormalizedBrands(snap: LooseSnapshot): Record<string, Record<string, unknown>> {
  const result: Record<string, Record<string, unknown>> = {};

  if (snap.brands && typeof snap.brands === 'object' && !Array.isArray(snap.brands)) {
    for (const [id, data] of Object.entries(snap.brands)) {
      if (data && typeof data === 'object') result[id] = data;
    }
  }

  if (snap.bundles && typeof snap.bundles === 'object' && !Array.isArray(snap.bundles)) {
    for (const [id, bundle] of Object.entries(snap.bundles)) {
      if (!bundle || typeof bundle !== 'object') continue;
      const artworkMode = String(bundle.artworkMode ?? 'editable-text');
      const exactDoc = bundle.exactDoc as Record<string, unknown> | null | undefined;
      const editableDoc = bundle.editableDoc as Record<string, unknown> | null | undefined;
      const activeDoc = artworkMode === 'exact-pdf' && exactDoc ? exactDoc : (editableDoc ?? exactDoc);
      const layers = Array.isArray(activeDoc?.layers) ? activeDoc.layers : [];
      const tm3 = snap.tm3ByBrand && typeof snap.tm3ByBrand === 'object'
        ? snap.tm3ByBrand[id]
        : undefined;
      result[id] = {
        ...(result[id] ?? {}),
        layers,
        tm3: tm3 ?? result[id]?.tm3,
      };
    }
  }

  if (Array.isArray(snap.customBrands)) {
    for (const cb of snap.customBrands) {
      const id = String(cb?.id ?? '');
      if (id && !result[id]) {
        result[id] = { layers: [], tm3: snap.tm3ByBrand?.[id] };
      }
    }
  }

  return result;
}

export function diffStrataSnapshots(
  currentRaw: unknown,
  targetRaw: unknown
): StrataDiffSummary {
  const current = asSnapshot(currentRaw);
  const target = asSnapshot(targetRaw);

  if (!current || !target) {
    return {
      isIdentical: false,
      totalChanges: 0,
      addedBrands: [],
      removedBrands: [],
      modifiedBrands: [],
      changes: [],
      error: 'Cannot compare snapshots: one or both .strata payloads are malformed.',
    };
  }

  const curBrands = extractNormalizedBrands(current);
  const tgtBrands = extractNormalizedBrands(target);
  const curIds = Object.keys(curBrands);
  const tgtIds = Object.keys(tgtBrands);
  const allIds = Array.from(new Set([...curIds, ...tgtIds]));

  const addedBrands: string[] = [];
  const removedBrands: string[] = [];
  const modifiedSet = new Set<string>();
  const changes: DiffChangeItem[] = [];

  for (const id of allIds) {
    const c = curBrands[id];
    const t = tgtBrands[id];
    if (c && !t) {
      removedBrands.push(id);
      changes.push({
        category: 'brand',
        brandId: id,
        label: `Brand "${id}"`,
        before: 'Present in live workspace',
        after: 'Will be removed',
        kind: 'removed',
      });
      continue;
    }
    if (!c && t) {
      addedBrands.push(id);
      changes.push({
        category: 'brand',
        brandId: id,
        label: `Brand "${id}"`,
        before: 'Not in live workspace',
        after: 'Will be restored',
        kind: 'added',
      });
      continue;
    }
    if (!c || !t) continue;

    // Layer diffs (visibility, opacity, fillOverride, transform)
    const cLayers = Array.isArray(c.layers) ? (c.layers as Array<Record<string, unknown>>) : [];
    const tLayers = Array.isArray(t.layers) ? (t.layers as Array<Record<string, unknown>>) : [];
    const cLayerMap = new Map(cLayers.map((l) => [String(l.id ?? ''), l]));
    const tLayerMap = new Map(tLayers.map((l) => [String(l.id ?? ''), l]));
    const layerIds = Array.from(new Set([...cLayerMap.keys(), ...tLayerMap.keys()])).filter(Boolean);

    for (const lid of layerIds) {
      const cl = cLayerMap.get(lid);
      const tl = tLayerMap.get(lid);
      const label = String(cl?.label ?? tl?.label ?? lid);
      if (cl && !tl) {
        modifiedSet.add(id);
        changes.push({
          category: 'layer',
          brandId: id,
          label: `${id} · ${label}`,
          before: 'Layer present',
          after: 'Removed',
          kind: 'removed',
        });
        continue;
      }
      if (!cl && tl) {
        modifiedSet.add(id);
        changes.push({
          category: 'layer',
          brandId: id,
          label: `${id} · ${label}`,
          before: 'Not present',
          after: 'Added',
          kind: 'added',
        });
        continue;
      }
      if (!cl || !tl) continue;

      if (Boolean(cl.visible) !== Boolean(tl.visible)) {
        modifiedSet.add(id);
        changes.push({
          category: 'layer',
          brandId: id,
          label: `${id} · ${label} (Visibility)`,
          before: cl.visible ? 'Visible' : 'Hidden',
          after: tl.visible ? 'Visible' : 'Hidden',
          kind: 'modified',
        });
      }
      if (Math.round(Number(cl.opacity ?? 1) * 100) !== Math.round(Number(tl.opacity ?? 1) * 100)) {
        modifiedSet.add(id);
        changes.push({
          category: 'layer',
          brandId: id,
          label: `${id} · ${label} (Opacity)`,
          before: `${Math.round(Number(cl.opacity ?? 1) * 100)}%`,
          after: `${Math.round(Number(tl.opacity ?? 1) * 100)}%`,
          kind: 'modified',
        });
      }
      if (String(cl.fillOverride ?? '') !== String(tl.fillOverride ?? '')) {
        modifiedSet.add(id);
        changes.push({
          category: 'layer',
          brandId: id,
          label: `${id} · ${label} (Fill Ink)`,
          before: String(cl.fillOverride ?? 'Original'),
          after: String(tl.fillOverride ?? 'Original'),
          kind: 'modified',
        });
      }
      const cTrans = JSON.stringify(cl.transform ?? { tx: 0, ty: 0, scaleX: 1, scaleY: 1 });
      const tTrans = JSON.stringify(tl.transform ?? { tx: 0, ty: 0, scaleX: 1, scaleY: 1 });
      if (cTrans !== tTrans) {
        modifiedSet.add(id);
        changes.push({
          category: 'transform',
          brandId: id,
          label: `${id} · ${label} (Position/Scale)`,
          before: cTrans,
          after: tTrans,
          kind: 'modified',
        });
      }
    }

    // TM3 Nice classes diff
    const cTm3 = (c.tm3 as Record<string, unknown> | undefined) ?? {};
    const tTm3 = (t.tm3 as Record<string, unknown> | undefined) ?? {};
    const cClasses = Array.isArray(cTm3.niceClasses) ? [...cTm3.niceClasses].sort().join(', ') : '';
    const tClasses = Array.isArray(tTm3.niceClasses) ? [...tTm3.niceClasses].sort().join(', ') : '';
    if (cClasses !== tClasses) {
      modifiedSet.add(id);
      changes.push({
        category: 'tm3',
        brandId: id,
        label: `${id} · UKIPO Nice Classes`,
        before: cClasses || 'None',
        after: tClasses || 'None',
        kind: 'modified',
      });
    }
  }

  // Approvals diff
  const curApp = (current.approvalsByBrand ?? current.approvals) && typeof (current.approvalsByBrand ?? current.approvals) === 'object'
    ? (current.approvalsByBrand ?? current.approvals)!
    : {};
  const tgtApp = (target.approvalsByBrand ?? target.approvals) && typeof (target.approvalsByBrand ?? target.approvals) === 'object'
    ? (target.approvalsByBrand ?? target.approvals)!
    : {};
  const appIds = Array.from(new Set([...Object.keys(curApp), ...Object.keys(tgtApp)]));
  for (const id of appIds) {
    const cs = String(curApp[id]?.status ?? 'pending');
    const ts = String(tgtApp[id]?.status ?? 'pending');
    if (cs !== ts) {
      modifiedSet.add(id);
      changes.push({
        category: 'approval',
        brandId: id,
        label: `${id} · Client Approval`,
        before: cs,
        after: ts,
        kind: 'modified',
      });
    }
  }

  // Citations count diff
  const cCit = Array.isArray(current.citations)
    ? current.citations.length
    : Array.isArray(current.citationNotes)
      ? current.citationNotes.length
      : 0;
  const tCit = Array.isArray(target.citations)
    ? target.citations.length
    : Array.isArray(target.citationNotes)
      ? target.citationNotes.length
      : 0;
  if (cCit !== tCit) {
    changes.push({
      category: 'citations',
      brandId: 'workspace',
      label: 'Trademark Citation Notes',
      before: `${cCit} notes`,
      after: `${tCit} notes`,
      kind: 'modified',
    });
  }

  return {
    isIdentical: changes.length === 0,
    totalChanges: changes.length,
    addedBrands,
    removedBrands,
    modifiedBrands: Array.from(modifiedSet),
    changes,
  };
}
