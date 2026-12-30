import {
  EDITION_PRESETS,
  type EditionPreset,
  type EditionPresetId,
  type SpotPlateId,
} from '../data/nostalgiaCrest';

export type PlateTag =
  | 'green'
  | 'burgundy'
  | 'ink'
  | 'gold'
  | 'shadow'
  | 'backing'
  | 'custom';

export interface LayerTransform {
  tx: number; // translate X in SVG viewBox units
  ty: number; // translate Y in SVG viewBox units
  scaleX: number; // 0.2..3.0
  scaleY: number; // 0.2..3.0
}

export const DEFAULT_LAYER_TRANSFORM: LayerTransform = {
  tx: 0,
  ty: 0,
  scaleX: 1,
  scaleY: 1,
};

export interface LayerBounds {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export type LayerAlignMode =
  | 'left'
  | 'center-x'
  | 'right'
  | 'top'
  | 'center-y'
  | 'bottom';

export interface AlignmentGuide {
  axis: 'x' | 'y';
  position: number;
  label: string;
}

export type LayerBlendMode = 'normal' | 'multiply' | 'overlay' | 'screen';

export interface LayerBlendModeMeta {
  id: LayerBlendMode;
  label: string;
  outcomeHint: string;
  bestForHint: string;
}

export const LAYER_BLEND_MODES: LayerBlendModeMeta[] = [
  {
    id: 'normal',
    label: 'Normal',
    outcomeHint: 'Standard opaque Ink — top pixels cover everything underneath.',
    bestForHint: 'Clean flat ink plates & crisp logos',
  },
  {
    id: 'multiply',
    label: 'Multiply',
    outcomeHint: 'Drops out white paper backgrounds and deepens/tints inks underneath.',
    bestForHint: 'White-background ChatGPT prints, textures & halftone overlays',
  },
  {
    id: 'overlay',
    label: 'Overlay',
    outcomeHint: 'Boosts midtone contrast while preserving highlights and deep shadows.',
    bestForHint: 'Foil shimmer, fabric weave & dramatic poster lighting',
  },
  {
    id: 'screen',
    label: 'Screen',
    outcomeHint: 'Drops out black backgrounds and radiates luminous Ink/light glow.',
    bestForHint: 'Dark-background AI renders, neon highlights & gold light leaks',
  },
];

const VALID_BLEND_MODES = new Set<LayerBlendMode>([
  'normal',
  'multiply',
  'overlay',
  'screen',
]);

export function normalizeLayerBlendMode(
  input: string | null | undefined
): LayerBlendMode {
  const clean = (input || '').trim().toLowerCase() as LayerBlendMode;
  return VALID_BLEND_MODES.has(clean) ? clean : 'normal';
}

export function formatSvgBlendModeStyle(
  blendMode?: LayerBlendMode
): string | null {
  const mode = normalizeLayerBlendMode(blendMode);
  return mode === 'normal' ? null : `mix-blend-mode: ${mode};`;
}

export interface RasterCompositeLayerState {
  imageUrl: string | null;
  label: string;
  visible: boolean;
  opacity: number;
  blendMode: LayerBlendMode;
  placement: 'above' | 'below';
}

export const DEFAULT_RASTER_COMPOSITE: RasterCompositeLayerState = {
  imageUrl: null,
  label: 'Raster ChatGPT Image',
  visible: true,
  opacity: 0.9,
  blendMode: 'multiply',
  placement: 'above',
};

export interface SvgLayerItem {
  id: string;
  label: string;
  visible: boolean;
  locked: boolean;
  opacity: number; // 0..1
  blendMode?: LayerBlendMode;
  fillOverride: string | null;
  strokeOverride: string | null;
  pathCount: number;
  textCount: number;
  plateTag: PlateTag;
  transform?: LayerTransform;
}

export interface SvgTextItem {
  id: string;
  layerId: string;
  originalText: string;
  text: string;
  fontSize: number | null;
  fill: string | null;
}

export interface CanvasRenderSettings {
  presetId: EditionPresetId | 'custom';
  canvasBg: string;
  checkerboard: boolean;
  wireframe: boolean;
  monochromeInk: string | null;
  activePlate: SpotPlateId;
}

export interface LayerWorkspaceState {
  layers: SvgLayerItem[];
  textItems: SvgTextItem[];
  settings: CanvasRenderSettings;
}

export function humanizeLayerId(rawId: string, fallbackIndex: number): string {
  const cleaned = rawId
    .replace(/^layer[-_]?/i, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  if (!cleaned) {
    return `Vector Layer ${fallbackIndex + 1}`;
  }
  return cleaned
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function normalizeHexColor(input: string): string | null {
  const trimmed = input.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return null;
}

export function toggleLayerVisibility(
  layers: SvgLayerItem[],
  layerId: string
): SvgLayerItem[] {
  return layers.map((layer) =>
    layer.id === layerId ? { ...layer, visible: !layer.visible } : layer
  );
}

export function toggleLayerLock(
  layers: SvgLayerItem[],
  layerId: string
): SvgLayerItem[] {
  return layers.map((layer) =>
    layer.id === layerId ? { ...layer, locked: !layer.locked } : layer
  );
}

export function updateLayerProperties(
  layers: SvgLayerItem[],
  layerId: string,
  patch: Partial<
    Pick<
      SvgLayerItem,
      'label' | 'opacity' | 'blendMode' | 'fillOverride' | 'strokeOverride' | 'visible'
    >
  >
): SvgLayerItem[] {
  return layers.map((layer) => {
    if (layer.id !== layerId) return layer;
    const nextOpacity =
      typeof patch.opacity === 'number'
        ? Math.min(1, Math.max(0, Math.round(patch.opacity * 100) / 100))
        : layer.opacity;
    const nextBlendMode =
      patch.blendMode !== undefined
        ? normalizeLayerBlendMode(patch.blendMode)
        : layer.blendMode;
    return {
      ...layer,
      ...patch,
      opacity: nextOpacity,
      ...(nextBlendMode !== undefined ? { blendMode: nextBlendMode } : {}),
    };
  });
}

/**
 * Reorders layers in SVG paint order (index 0 = bottommost/back, last index = topmost/front).
 * 'up' moves forward toward front (+1); 'down' moves backward toward back (-1).
 */
export function reorderLayer(
  layers: SvgLayerItem[],
  layerId: string,
  direction: 'up' | 'down' | 'top' | 'bottom'
): SvgLayerItem[] {
  const idx = layers.findIndex((l) => l.id === layerId);
  if (idx === -1) return layers;

  let targetIdx = idx;
  if (direction === 'up') targetIdx = Math.min(layers.length - 1, idx + 1);
  if (direction === 'down') targetIdx = Math.max(0, idx - 1);
  if (direction === 'top') targetIdx = layers.length - 1;
  if (direction === 'bottom') targetIdx = 0;

  if (targetIdx === idx) return layers;

  const next = [...layers];
  const [moved] = next.splice(idx, 1);
  next.splice(targetIdx, 0, moved);
  return next;
}

export function moveLayerIndex(
  layers: SvgLayerItem[],
  fromIndex: number,
  toIndex: number
): SvgLayerItem[] {
  if (
    fromIndex < 0 ||
    fromIndex >= layers.length ||
    toIndex < 0 ||
    toIndex >= layers.length ||
    fromIndex === toIndex
  ) {
    return layers;
  }
  const next = [...layers];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function updateTextCopy(
  textItems: SvgTextItem[],
  textId: string,
  nextText: string
): SvgTextItem[] {
  return textItems.map((item) =>
    item.id === textId ? { ...item, text: nextText } : item
  );
}

export function updateTextStyle(
  textItems: SvgTextItem[],
  textId: string,
  patch: Partial<Pick<SvgTextItem, 'fontSize' | 'fill'>>
): SvgTextItem[] {
  return textItems.map((item) =>
    item.id === textId ? { ...item, ...patch } : item
  );
}

export function getPresetById(
  presetId: EditionPresetId,
  presets: EditionPreset[] = EDITION_PRESETS
): EditionPreset {
  return presets.find((p) => p.id === presetId) ?? presets[0];
}

export function isShadowLayer(layer: SvgLayerItem): boolean {
  return (
    layer.plateTag === 'shadow' ||
    layer.id === 'layer-drop-shadow' ||
    layer.id === 'layer-gold-shadow'
  );
}

export function isDropShadowVisible(layers: SvgLayerItem[]): boolean {
  return layers.some((l) => isShadowLayer(l) && l.visible);
}

export function setDropShadowVisibility(
  layers: SvgLayerItem[],
  visible: boolean
): SvgLayerItem[] {
  return layers.map((layer) =>
    isShadowLayer(layer) ? { ...layer, visible } : layer
  );
}

export function applyEditionPreset(
  layers: SvgLayerItem[],
  presetId: EditionPresetId,
  presets: EditionPreset[] = EDITION_PRESETS,
  defaultSpotPlate: SpotPlateId = 'green'
): { layers: SvgLayerItem[]; settings: CanvasRenderSettings } {
  const preset = getPresetById(presetId, presets);

  const nextLayers = layers.map((layer) => {
    if (layer.plateTag === 'backing' || layer.id === 'layer-crest-backing') {
      return {
        ...layer,
        visible: preset.backingVisible,
        fillOverride:
          preset.backingVisible && preset.backingColor !== 'none'
            ? preset.backingColor
            : null,
        strokeOverride: null,
      };
    }

    if (isShadowLayer(layer)) {
      return {
        ...layer,
        visible: preset.dropShadowVisible,
        fillOverride: null,
        strokeOverride: null,
      };
    }

    return {
      ...layer,
      visible: true,
      fillOverride: null,
      strokeOverride: null,
    };
  });

  return {
    layers: nextLayers,
    settings: {
      presetId: preset.id,
      canvasBg: preset.canvasBg,
      checkerboard: preset.checkerboard,
      wireframe: preset.wireframe,
      monochromeInk: preset.monochromeInk,
      activePlate: preset.id === 'spot-plates' ? defaultSpotPlate : 'all',
    },
  };
}

export function applySpotPlateIsolation(
  layers: SvgLayerItem[],
  plate: SpotPlateId
): SvgLayerItem[] {
  if (plate === 'all') {
    return layers.map((layer) => ({
      ...layer,
      visible: layer.plateTag === 'backing' ? false : true,
    }));
  }

  return layers.map((layer) => ({
    ...layer,
    visible: layer.plateTag === plate,
  }));
}

export function countVisibleLayers(layers: SvgLayerItem[]): number {
  return layers.filter((l) => l.visible).length;
}

/**
 * Returns true only when the live DOM <g> order differs from the desired layer paint order.
 * Avoiding redundant appendChild calls preserves active CSS enter/exit transitions on <g> nodes.
 */
export function shouldReorderLayerIds(
  currentDomIds: string[],
  desiredLayers: SvgLayerItem[]
): boolean {
  const desiredIds = desiredLayers
    .map((l) => l.id)
    .filter((id) => currentDomIds.includes(id));
  if (currentDomIds.length !== desiredIds.length) return true;
  for (let i = 0; i < desiredIds.length; i++) {
    if (currentDomIds[i] !== desiredIds[i]) return true;
  }
  return false;
}

export function getLayerTransform(layer: SvgLayerItem): LayerTransform {
  const t = layer.transform;
  if (!t) return { ...DEFAULT_LAYER_TRANSFORM };
  return clampLayerTransform(t);
}

export function isIdentityTransform(t?: LayerTransform): boolean {
  if (!t) return true;
  return (
    Math.abs(t.tx) < 0.01 &&
    Math.abs(t.ty) < 0.01 &&
    Math.abs(t.scaleX - 1) < 0.001 &&
    Math.abs(t.scaleY - 1) < 0.001
  );
}

export function clampLayerTransform(
  t: Partial<LayerTransform>,
  bounds = { minTranslate: -600, maxTranslate: 600, minScale: 0.2, maxScale: 3 }
): LayerTransform {
  const safeNum = (v: unknown, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  const round2 = (n: number) => Math.round(n * 100) / 100;
  const round3 = (n: number) => Math.round(n * 1000) / 1000;

  return {
    tx: round2(
      Math.min(bounds.maxTranslate, Math.max(bounds.minTranslate, safeNum(t.tx, 0)))
    ),
    ty: round2(
      Math.min(bounds.maxTranslate, Math.max(bounds.minTranslate, safeNum(t.ty, 0)))
    ),
    scaleX: round3(
      Math.min(bounds.maxScale, Math.max(bounds.minScale, safeNum(t.scaleX, 1)))
    ),
    scaleY: round3(
      Math.min(bounds.maxScale, Math.max(bounds.minScale, safeNum(t.scaleY, 1)))
    ),
  };
}

export function formatSvgTransform(
  t?: LayerTransform,
  centerX = 400,
  centerY = 320
): string | null {
  if (!t || isIdentityTransform(t)) return null;
  const safe = clampLayerTransform(t);
  return `translate(${safe.tx} ${safe.ty}) translate(${centerX} ${centerY}) scale(${safe.scaleX} ${safe.scaleY}) translate(${-centerX} ${-centerY})`;
}

export function updateLayerTransform(
  layers: SvgLayerItem[],
  layerIds: string[],
  updater: (current: LayerTransform, layer: SvgLayerItem) => Partial<LayerTransform>,
  respectLock = true
): { layers: SvgLayerItem[]; blockedLockedIds: string[] } {
  const idSet = new Set(layerIds);
  const blockedLockedIds: string[] = [];

  const next = layers.map((layer) => {
    if (!idSet.has(layer.id)) return layer;
    if (respectLock && layer.locked) {
      blockedLockedIds.push(layer.id);
      return layer;
    }
    const current = getLayerTransform(layer);
    const patch = updater(current, layer);
    return {
      ...layer,
      transform: clampLayerTransform({ ...current, ...patch }),
    };
  });

  return { layers: next, blockedLockedIds };
}

export function resetLayersTransform(
  layers: SvgLayerItem[],
  layerIds: string[]
): SvgLayerItem[] {
  const idSet = new Set(layerIds);
  return layers.map((layer) =>
    idSet.has(layer.id)
      ? { ...layer, transform: { ...DEFAULT_LAYER_TRANSFORM } }
      : layer
  );
}

export function toggleLayerMultiSelect(
  currentSelectedIds: string[],
  clickedId: string,
  additive: boolean
): string[] {
  if (!clickedId) return [];
  if (!additive) {
    return [clickedId];
  }
  if (currentSelectedIds.includes(clickedId)) {
    return currentSelectedIds.filter((id) => id !== clickedId);
  }
  return [...currentSelectedIds, clickedId];
}

export function selectAllVisibleLayers(layers: SvgLayerItem[]): string[] {
  return layers.filter((l) => l.visible).map((l) => l.id);
}

export function alignLayersByBounds(
  layers: SvgLayerItem[],
  selectedIds: string[],
  boundsById: Record<string, LayerBounds>,
  mode: LayerAlignMode,
  artboard: { width: number; height: number }
): { layers: SvgLayerItem[]; blockedLockedIds: string[]; alignedCount: number } {
  const targetBoxes = selectedIds
    .map((id) => boundsById[id])
    .filter((b): b is LayerBounds => Boolean(b && b.width >= 0 && b.height >= 0));

  if (targetBoxes.length === 0) {
    return { layers, blockedLockedIds: [], alignedCount: 0 };
  }

  // Single layer aligns against the artboard; multi-select aligns against union bounds
  const refLeft =
    targetBoxes.length === 1 ? 0 : Math.min(...targetBoxes.map((b) => b.x));
  const refRight =
    targetBoxes.length === 1
      ? artboard.width
      : Math.max(...targetBoxes.map((b) => b.x + b.width));
  const refTop =
    targetBoxes.length === 1 ? 0 : Math.min(...targetBoxes.map((b) => b.y));
  const refBottom =
    targetBoxes.length === 1
      ? artboard.height
      : Math.max(...targetBoxes.map((b) => b.y + b.height));
  const refCenterX = (refLeft + refRight) / 2;
  const refCenterY = (refTop + refBottom) / 2;

  const deltas = new Map<string, { dx: number; dy: number }>();
  for (const box of targetBoxes) {
    let dx = 0;
    let dy = 0;
    if (mode === 'left') dx = refLeft - box.x;
    if (mode === 'center-x') dx = refCenterX - (box.x + box.width / 2);
    if (mode === 'right') dx = refRight - (box.x + box.width);
    if (mode === 'top') dy = refTop - box.y;
    if (mode === 'center-y') dy = refCenterY - (box.y + box.height / 2);
    if (mode === 'bottom') dy = refBottom - (box.y + box.height);
    deltas.set(box.id, { dx, dy });
  }

  const res = updateLayerTransform(
    layers,
    Array.from(deltas.keys()),
    (curr, layer) => {
      const d = deltas.get(layer.id) ?? { dx: 0, dy: 0 };
      return {
        tx: curr.tx + d.dx,
        ty: curr.ty + d.dy,
      };
    },
    true
  );

  return {
    layers: res.layers,
    blockedLockedIds: res.blockedLockedIds,
    alignedCount: deltas.size - res.blockedLockedIds.length,
  };
}

export function computeAlignmentGuides(
  activeBox: { x: number; y: number; width: number; height: number },
  siblingBoxes: LayerBounds[],
  artboard: { width: number; height: number },
  threshold = 8
): { snapDx: number; snapDy: number; guides: AlignmentGuide[] } {
  const activeCx = activeBox.x + activeBox.width / 2;
  const activeRight = activeBox.x + activeBox.width;
  const activeCy = activeBox.y + activeBox.height / 2;
  const activeBottom = activeBox.y + activeBox.height;

  const xTargets: Array<{ value: number; label: string }> = [
    { value: artboard.width / 2, label: 'Artboard Center' },
    { value: 0, label: 'Artboard Left' },
    { value: artboard.width, label: 'Artboard Right' },
  ];
  const yTargets: Array<{ value: number; label: string }> = [
    { value: artboard.height / 2, label: 'Artboard Middle' },
    { value: 0, label: 'Artboard Top' },
    { value: artboard.height, label: 'Artboard Bottom' },
  ];

  for (const s of siblingBoxes) {
    xTargets.push(
      { value: s.x, label: 'Edge Snap' },
      { value: s.x + s.width / 2, label: 'Center Snap' },
      { value: s.x + s.width, label: 'Edge Snap' }
    );
    yTargets.push(
      { value: s.y, label: 'Edge Snap' },
      { value: s.y + s.height / 2, label: 'Middle Snap' },
      { value: s.y + s.height, label: 'Edge Snap' }
    );
  }

  let bestDx = threshold + 1;
  let bestXGuide: AlignmentGuide | null = null;
  for (const anchor of [activeBox.x, activeCx, activeRight]) {
    for (const target of xTargets) {
      const diff = target.value - anchor;
      if (Math.abs(diff) <= threshold && Math.abs(diff) < Math.abs(bestDx)) {
        bestDx = diff;
        bestXGuide = { axis: 'x', position: target.value, label: target.label };
      }
    }
  }

  let bestDy = threshold + 1;
  let bestYGuide: AlignmentGuide | null = null;
  for (const anchor of [activeBox.y, activeCy, activeBottom]) {
    for (const target of yTargets) {
      const diff = target.value - anchor;
      if (Math.abs(diff) <= threshold && Math.abs(diff) < Math.abs(bestDy)) {
        bestDy = diff;
        bestYGuide = { axis: 'y', position: target.value, label: target.label };
      }
    }
  }

  const guides: AlignmentGuide[] = [];
  if (bestXGuide) guides.push(bestXGuide);
  if (bestYGuide) guides.push(bestYGuide);

  return {
    snapDx: bestXGuide ? Math.round(bestDx * 10) / 10 : 0,
    snapDy: bestYGuide ? Math.round(bestDy * 10) / 10 : 0,
    guides,
  };
}

export function batchSetLayerVisibility(
  layers: SvgLayerItem[],
  layerIds: string[],
  visible: boolean
): SvgLayerItem[] {
  if (layerIds.length === 0) return layers;
  const targetSet = new Set(layerIds);
  return layers.map((layer) =>
    targetSet.has(layer.id) ? { ...layer, visible } : layer
  );
}

export function batchSetLayerLock(
  layers: SvgLayerItem[],
  layerIds: string[],
  locked: boolean
): SvgLayerItem[] {
  if (layerIds.length === 0) return layers;
  const targetSet = new Set(layerIds);
  return layers.map((layer) =>
    targetSet.has(layer.id) ? { ...layer, locked } : layer
  );
}

export function removeLayersByIds(
  layers: SvgLayerItem[],
  layerIds: string[]
): SvgLayerItem[] {
  if (layerIds.length === 0) return layers;
  const targetSet = new Set(layerIds);
  return layers.filter((layer) => !targetSet.has(layer.id));
}

function slugifySegment(raw: string, fallback: string): string {
  const slug = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return slug || fallback;
}

/**
 * Generates a deterministic, filesystem-safe `.svg` filename for a standalone exported vector layer,
 * appending a numeric suffix if multiple selected layers share the same label.
 */
export function buildStandaloneLayerFilename(
  brandSlug: string,
  layerLabel: string,
  layerId: string,
  usedFilenames?: Set<string>
): string {
  const safeBrand = slugifySegment(brandSlug, 'artwork');
  const safeLayer = slugifySegment(layerLabel, slugifySegment(layerId, 'layer'));
  const baseName = `${safeBrand}-${safeLayer}`;

  let candidate = `${baseName}.svg`;
  if (usedFilenames) {
    let bump = 2;
    while (usedFilenames.has(candidate)) {
      candidate = `${baseName}-${bump}.svg`;
      bump++;
    }
    usedFilenames.add(candidate);
  }
  return candidate;
}

/**
 * Resolves the active selection into ordered `SvgLayerItem` objects for standalone SVG export.
 * Preserves layer stack order so multi-file downloads follow natural z-index progression.
 */
export function resolveExportableSelectedLayers(
  layers: SvgLayerItem[],
  selectedLayerIds: string[],
  fallbackSelectedId: string | null = null
): SvgLayerItem[] {
  const activeIds =
    selectedLayerIds.length > 0
      ? selectedLayerIds
      : fallbackSelectedId
        ? [fallbackSelectedId]
        : [];
  if (activeIds.length === 0) return [];
  const selectedSet = new Set(activeIds);
  return layers.filter((layer) => selectedSet.has(layer.id));
}


