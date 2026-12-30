import { useMemo, useRef, useState } from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  FileDown,
  FolderArchive,
  GripVertical,
  Lock,
  Unlock,
  Layers,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { BrandProfile } from '../data/brandProfiles';
import type { EditionPresetId, SpotPlateId } from '../data/nostalgiaCrest';
import type {
  CanvasRenderSettings,
  LayerAlignMode,
  SvgLayerItem,
} from '../utils/svgLayerEngine';
import { StudioTooltip } from './StudioTooltip';

interface LayerStackPanelProps {
  brand: BrandProfile;
  layers: SvgLayerItem[];
  selectedLayerId: string | null;
  selectedLayerIds?: string[];
  settings: CanvasRenderSettings;
  sourceLabel: string;
  dropShadowVisible: boolean;
  onSelectLayer: (layerId: string, additive?: boolean) => void;
  onSelectAllVisible?: () => void;
  onClearSelection?: () => void;
  onAlignSelected?: (mode: LayerAlignMode) => void;
  onResetSelectedTransforms?: () => void;
  onToggleVisibility: (layerId: string) => void;
  onToggleLock: (layerId: string) => void;
  onBatchSetVisibility?: (layerIds: string[], visible: boolean) => void;
  onBatchSetLock?: (layerIds: string[], locked: boolean) => void;
  onMoveLayer: (layerId: string, direction: 'up' | 'down') => void;
  onReorderLayerIndex?: (fromPaintIdx: number, toPaintIdx: number) => void;
  onRemoveLayer?: (layerId: string) => void;
  onApplyPreset: (presetId: EditionPresetId) => void;
  onSelectSpotPlate: (plate: SpotPlateId) => void;
  onToggleDropShadow: () => void;
  onExportSelectedLayerSvgs?: () => void;
  onExportDualLayerPack?: () => void;
  dualPackBusy?: boolean;
}

export function LayerStackPanel({
  brand,
  layers,
  selectedLayerId,
  selectedLayerIds,
  settings,
  sourceLabel,
  dropShadowVisible,
  onSelectLayer,
  onSelectAllVisible,
  onClearSelection,
  onAlignSelected,
  onResetSelectedTransforms,
  onToggleVisibility,
  onToggleLock,
  onBatchSetVisibility,
  onBatchSetLock,
  onMoveLayer,
  onReorderLayerIndex,
  onRemoveLayer,
  onApplyPreset,
  onSelectSpotPlate,
  onToggleDropShadow,
  onExportSelectedLayerSvgs,
  onExportDualLayerPack,
  dualPackBusy = false,
}: LayerStackPanelProps) {
  const effectiveSelectedIds =
    selectedLayerIds && selectedLayerIds.length > 0
      ? selectedLayerIds
      : selectedLayerId
        ? [selectedLayerId]
        : [];
  const [dragVisualIdx, setDragVisualIdx] = useState<number | null>(null);
  const [dropVisualIdx, setDropVisualIdx] = useState<number | null>(null);
  const [layerFilter, setLayerFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'visible' | 'hidden' | 'locked'>('all');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const displayLayers = [...layers].reverse();
  const visibleCount = layers.filter((l) => l.visible).length;
  const hiddenCount = layers.length - visibleCount;
  const lockedCount = layers.filter((l) => l.locked).length;
  const hasActiveFilter = layerFilter.trim().length > 0 || statusFilter !== 'all';

  const filteredLayers = useMemo(() => {
    const q = layerFilter.trim().toLowerCase();
    return displayLayers.filter((l) => {
      if (statusFilter === 'visible' && !l.visible) return false;
      if (statusFilter === 'hidden' && l.visible) return false;
      if (statusFilter === 'locked' && !l.locked) return false;
      if (!q) return true;
      return (
        l.label.toLowerCase().includes(q) ||
        l.id.toLowerCase().includes(q) ||
        Boolean(l.plateTag && l.plateTag.toLowerCase().includes(q))
      );
    });
  }, [displayLayers, layerFilter, statusFilter]);

  const filteredLayerIds = useMemo(
    () => filteredLayers.map((l) => l.id),
    [filteredLayers]
  );

  const handleClearSearch = () => {
    setLayerFilter('');
    searchInputRef.current?.focus();
  };

  const handleResetAllFilters = () => {
    setLayerFilter('');
    setStatusFilter('all');
    searchInputRef.current?.focus();
  };
  const spotPlates = brand.spotPlates;
  const activePlateObj = spotPlates.find((p) => p.id === settings.activePlate);
  const activePlateIdx = Math.max(
    0,
    spotPlates.findIndex((p) => p.id === settings.activePlate)
  );
  const shadowLabel = brand.isCustom
    ? 'Soft Relief Shadow'
    : brand.id === 'aktops'
      ? '404 Fringe (#39FF14)'
      : brand.id === 'strata'
        ? 'Datum Ticks (#C4422C)'
        : brand.id === 'sharon'
          ? 'Relief Shadow (#DFD6C8)'
          : 'Drop Shadow (#DFD2BF)';

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Edition Presets matching the 9 PDF production sheets */}
      <div className="p-4 border-b border-[#E4E6E8]">
        <div className="flex items-baseline justify-between gap-2 mb-2">
          <h2 className="text-xs font-semibold text-[#11181C]">
            Production Editions
          </h2>
          <span className="text-xs text-[#68737D] font-mono tabular-nums">
            {brand.editionPresets.length} sheets
          </span>
        </div>
        <label htmlFor="edition-preset-select" className="sr-only">
          Production edition preset
        </label>
        <select
          id="edition-preset-select"
          value={settings.presetId === 'custom' ? '' : settings.presetId}
          onChange={(e) => {
            if (e.target.value) {
              onApplyPreset(e.target.value as EditionPresetId);
            }
          }}
          className="w-full h-9 px-2.5 text-xs font-medium text-[#11181C] bg-[#F8F9FA] border border-[#D8DCE0] rounded-md focus:outline-none focus:border-[#11181C]"
        >
          {settings.presetId === 'custom' && (
            <option value="">Custom Layer Configuration</option>
          )}
          {brand.editionPresets.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {preset.sheetNumber}. {preset.label}
            </option>
          ))}
        </select>

        {/* Drop-Shadow Quick Stripper Switch */}
        <div className="mt-2.5 flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[#F8F9FA] border border-[#E4E6E8] rounded-md">
          <div className="flex items-center gap-1.5 min-w-0">
            <Sparkles className="w-3.5 h-3.5 text-[#5A6570] shrink-0" aria-hidden="true" />
            <span className="text-[11px] font-medium text-[#11181C] truncate">
              {shadowLabel}
            </span>
          </div>
          <StudioTooltip
            label={dropShadowVisible ? 'Strip drop-shadow layer' : 'Restore drop-shadow layer'}
            hint="Turn off for crisp DTF, UKIPO & 1-screen apparel prints; keep on for dimensional proofs"
            side="right"
          >
            <button
              type="button"
              role="switch"
              aria-checked={dropShadowVisible}
              aria-label="Toggle drop-shadow slivers"
              onClick={onToggleDropShadow}
              data-testid="drop-shadow-switch"
              className="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors"
              style={{
                backgroundColor: dropShadowVisible ? brand.accentHex : '#CBD2D9',
              }}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                  dropShadowVisible ? 'translate-x-4.5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </StudioTooltip>
        </div>

        {/* Spot-colour separation plate filter with smooth sliding active indicator */}
        <div className="mt-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs text-[#5A6570]">Spot-colour plate filter</span>
            <span
              key={`${brand.id}-${settings.activePlate}`}
              className="strata-label-enter text-[10px] font-mono text-[#68737D]"
            >
              {activePlateObj?.id === 'all' ? 'All' : activePlateObj?.swatch}
            </span>
          </div>
          <div className="relative grid grid-cols-5 gap-1 bg-[#F2F4F6] p-1 rounded-md">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1 bottom-1 left-1 rounded bg-white shadow-xs transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{
                width: 'calc((100% - 8px - 16px) / 5)',
                transform: `translateX(calc(${activePlateIdx} * (100% + 4px)))`,
              }}
            />
            {spotPlates.map((plate) => {
              const active = settings.activePlate === plate.id;
              return (
                <StudioTooltip key={plate.id} label={plate.label} hint={plate.hint}>
                  <button
                    type="button"
                    onClick={() => onSelectSpotPlate(plate.id)}
                    aria-label={`Isolate ${plate.label}`}
                    aria-pressed={active}
                    className={`relative z-10 flex items-center justify-center h-7 rounded text-[11px] font-medium transition-colors duration-150 ${
                      active
                        ? 'text-[#11181C]'
                        : 'text-[#5A6570] hover:text-[#11181C]'
                    }`}
                  >
                    {plate.id === 'all' ? (
                      'All'
                    ) : (
                      <span
                        className={`w-3.5 h-3.5 rounded-xs border border-black/15 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                          active ? 'scale-110' : 'scale-100'
                        }`}
                        style={{ backgroundColor: plate.swatch }}
                      />
                    )}
                  </button>
                </StudioTooltip>
              );
            })}
          </div>
        </div>
      </div>

      {/* Editable <g> Layer Stack */}
      <div className="px-4 py-2.5 border-b border-[#E4E6E8] space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-xs font-semibold text-[#11181C] truncate">
            SVG Layer Stack
          </h2>
          <span className="text-[11px] text-[#68737D] font-mono tabular-nums whitespace-nowrap shrink-0">
            {visibleCount}/{layers.length} visible
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] text-[#68737D] truncate">
            {effectiveSelectedIds.length > 1
              ? `${effectiveSelectedIds.length} layers selected · Shift+Click`
              : sourceLabel}
          </p>
          <div className="flex items-center gap-1.5 shrink-0">
            {onExportDualLayerPack && layers.length > 0 && (
              <button
                type="button"
                data-testid="stack-export-dual-pack-btn"
                disabled={dualPackBusy}
                onClick={onExportDualLayerPack}
                title="Download ZIP containing every visible layer as both standalone .svg and transparent 2x .png"
                className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold text-[#1C381D] bg-[#F2F6F2] hover:bg-[#E4EDE4] border border-[#C7D7C7] disabled:opacity-50 rounded transition-colors whitespace-nowrap"
              >
                <FolderArchive className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                {dualPackBusy ? 'Packing…' : 'SVG+PNG'}
              </button>
            )}
            {onExportSelectedLayerSvgs && effectiveSelectedIds.length > 1 && (
              <button
                type="button"
                data-testid="stack-export-selected-svg-btn"
                onClick={onExportSelectedLayerSvgs}
                title={`Download each of the ${effectiveSelectedIds.length} selected layers as a standalone .svg file`}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold text-[#11181C] bg-[#F2F4F6] hover:bg-[#E4E6E8] border border-[#D8DCE0] rounded transition-colors whitespace-nowrap tabular-nums"
              >
                <FileDown className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                Export {effectiveSelectedIds.length} SVGs
              </button>
            )}
            {onSelectAllVisible && (
              <button
                type="button"
                data-testid="select-all-layers-btn"
                onClick={onSelectAllVisible}
                className="text-[10px] font-medium text-[#5A6570] hover:text-[#11181C]"
              >
                All
              </button>
            )}
            {onClearSelection && effectiveSelectedIds.length > 1 && (
              <button
                type="button"
                onClick={onClearSelection}
                className="text-[10px] font-medium text-[#5A6570] hover:text-[#11181C]"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Quick-Search Filter for Layers + Live Match Counter Badge */}
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1 min-w-0">
            <Search
              className="w-3.5 h-3.5 text-[#68737D] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={layerFilter}
              onChange={(e) => setLayerFilter(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.stopPropagation();
                  handleClearSearch();
                }
              }}
              placeholder="Filter layers by name..."
              aria-label="Filter vector layers by name"
              data-testid="layer-search-input"
              className="w-full h-8 pl-8 pr-8 py-1 text-xs bg-[#F8F9FA] border border-[#D8DCE0] rounded-md text-[#11181C] placeholder:text-[#8C96A0] focus:outline-none focus:border-[#11181C] [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
            />
            {layerFilter.length > 0 && (
              <button
                type="button"
                data-testid="clear-layer-search-btn"
                onClick={handleClearSearch}
                aria-label="Clear layer search query"
                title="Clear search query (Esc)"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-5 h-5 rounded-full text-[#68737D] hover:text-[#11181C] hover:bg-[#E4E6E8] transition-colors"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <span
            role="status"
            aria-live="polite"
            data-testid="layer-search-count-badge"
            aria-label={`${filteredLayers.length} of ${layers.length} matching layers`}
            title={`Showing ${filteredLayers.length} matching ${filteredLayers.length === 1 ? 'layer' : 'layers'} out of ${layers.length} total`}
            style={
              hasActiveFilter && filteredLayers.length > 0
                ? {
                    backgroundColor: brand.accentSoftBg,
                    color: brand.accentHex,
                    borderColor: brand.accentHex,
                  }
                : undefined
            }
            className={`shrink-0 h-8 inline-flex items-center justify-center px-2 rounded-md border text-[10px] font-mono font-semibold tabular-nums whitespace-nowrap transition-colors ${
              !hasActiveFilter
                ? 'bg-[#F2F4F6] border-[#D8DCE0] text-[#5A6570]'
                : filteredLayers.length === 0
                  ? 'bg-[#FDF2F2] border-[#E5B8B9] text-[#7D1416]'
                  : ''
            }`}
          >
            {filteredLayers.length}/{layers.length}
          </span>
        </div>

        {/* Status Filter Chips */}
        <div
          role="group"
          aria-label="Filter layers by status"
          data-testid="layer-status-filter-chips"
          className="grid grid-cols-4 gap-1"
        >
          {(
            [
              { id: 'all', label: 'All', count: layers.length },
              { id: 'visible', label: 'Visible', count: visibleCount },
              { id: 'hidden', label: 'Hidden', count: hiddenCount },
              { id: 'locked', label: 'Locked', count: lockedCount },
            ] as const
          ).map((chip) => {
            const active = statusFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                data-testid={`layer-filter-chip-${chip.id}`}
                aria-pressed={active}
                onClick={() => setStatusFilter(chip.id)}
                className={`h-7 px-1.5 rounded border text-[10px] font-medium flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#11181C] text-white border-[#11181C]'
                    : 'bg-white text-[#5A6570] border-[#D8DCE0] hover:text-[#11181C] hover:border-[#9AA3AC]'
                }`}
              >
                <span>{chip.label}</span>
                <span className={`font-mono tabular-nums ${active ? 'text-white/80' : 'text-[#68737D]'}`}>
                  {chip.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Batch Actions for Filtered Layers */}
        {(onBatchSetVisibility || onBatchSetLock) && filteredLayers.length > 0 && (
          <div
            role="group"
            aria-label="Batch actions for filtered layers"
            data-testid="layer-batch-actions"
            className="flex items-center justify-between gap-1 px-2 py-1 bg-[#F8F9FA] border border-[#E4E6E8] rounded-md"
          >
            <span className="text-[10px] font-mono text-[#68737D] whitespace-nowrap truncate">
              {hasActiveFilter ? `${filteredLayers.length} filtered:` : 'All layers:'}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              {onBatchSetVisibility && (
                <>
                  <button
                    type="button"
                    data-testid="batch-show-layers-btn"
                    onClick={() => onBatchSetVisibility(filteredLayerIds, true)}
                    title={`Show ${filteredLayers.length} matching layer(s)`}
                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium text-[#11181C] bg-white hover:bg-[#ECEAE4] border border-[#D8DCE0] rounded transition-colors"
                  >
                    <Eye className="w-2.5 h-2.5" aria-hidden="true" />
                    Show
                  </button>
                  <button
                    type="button"
                    data-testid="batch-hide-layers-btn"
                    onClick={() => onBatchSetVisibility(filteredLayerIds, false)}
                    title={`Hide ${filteredLayers.length} matching layer(s)`}
                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium text-[#11181C] bg-white hover:bg-[#ECEAE4] border border-[#D8DCE0] rounded transition-colors"
                  >
                    <EyeOff className="w-2.5 h-2.5" aria-hidden="true" />
                    Hide
                  </button>
                </>
              )}
              {onBatchSetLock && (
                <>
                  <button
                    type="button"
                    data-testid="batch-lock-layers-btn"
                    onClick={() => onBatchSetLock(filteredLayerIds, true)}
                    title={`Lock ${filteredLayers.length} matching layer(s)`}
                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium text-[#11181C] bg-white hover:bg-[#ECEAE4] border border-[#D8DCE0] rounded transition-colors"
                  >
                    <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                    Lock
                  </button>
                  <button
                    type="button"
                    data-testid="batch-unlock-layers-btn"
                    onClick={() => onBatchSetLock(filteredLayerIds, false)}
                    title={`Unlock ${filteredLayers.length} matching layer(s)`}
                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium text-[#11181C] bg-white hover:bg-[#ECEAE4] border border-[#D8DCE0] rounded transition-colors"
                  >
                    <Unlock className="w-2.5 h-2.5" aria-hidden="true" />
                    Unlock
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Compact Alignment Toolbar (single layer -> artboard, multi-select -> selection bounds) */}
        {onAlignSelected && effectiveSelectedIds.length > 0 && (
          <div
            role="group"
            aria-label="Align selected layers"
            data-testid="layer-align-toolbar"
            className="flex items-center justify-between gap-0.5 p-1 bg-[#F2F4F6] rounded-md"
          >
            {[
              { mode: 'left' as const, label: 'Align Left', Icon: AlignStartVertical },
              { mode: 'center-x' as const, label: 'Center Horizontal', Icon: AlignCenterVertical },
              { mode: 'right' as const, label: 'Align Right', Icon: AlignEndVertical },
              { mode: 'top' as const, label: 'Align Top', Icon: AlignStartHorizontal },
              { mode: 'center-y' as const, label: 'Center Vertical', Icon: AlignCenterHorizontal },
              { mode: 'bottom' as const, label: 'Align Bottom', Icon: AlignEndHorizontal },
            ].map(({ mode, label, Icon }) => (
              <button
                key={mode}
                type="button"
                title={label}
                aria-label={label}
                data-testid={`align-${mode}-btn`}
                onClick={() => onAlignSelected(mode)}
                className="p-1 text-[#4B5563] hover:text-[#11181C] hover:bg-white rounded transition-colors"
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ))}
            {onResetSelectedTransforms && (
              <button
                type="button"
                title="Reset Layer Position & Scale"
                aria-label="Reset Layer Position and Scale"
                data-testid="reset-transform-btn"
                onClick={onResetSelectedTransforms}
                className="p-1 text-[#4B5563] hover:text-[#11181C] hover:bg-white rounded transition-colors border-l border-[#D8DCE0] ml-0.5 pl-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>

      <div
        data-tour="layer-stack"
        className="flex-1 overflow-y-auto divide-y divide-[#EFEFEF] pb-28 sm:pb-6"
        role="list"
        aria-label="Editable SVG layers"
        data-testid="svg-layer-list"
      >
        {displayLayers.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#68737D]">
            <Layers className="w-5 h-5 mx-auto mb-2 text-[#9AA3AC]" aria-hidden="true" />
            No editable &lt;g&gt; layers detected in the current SVG.
          </div>
        ) : filteredLayers.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#68737D] space-y-2">
            <Layers className="w-5 h-5 mx-auto text-[#9AA3AC]" aria-hidden="true" />
            <p>
              {layerFilter.trim()
                ? `No ${statusFilter === 'all' ? 'vector' : statusFilter} layers match "${layerFilter}"`
                : `No ${statusFilter} layers found`}
            </p>
            <button
              type="button"
              data-testid="clear-layer-filter-btn"
              onClick={handleResetAllFilters}
              className="px-2.5 py-1 text-xs font-medium text-[#1D4ED8] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded border border-[#BFDBFE] transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          filteredLayers.map((layer) => {
            const visualIndex = displayLayers.findIndex((l) => l.id === layer.id);
            const isSelected = effectiveSelectedIds.includes(layer.id);
            const isTop = visualIndex === 0;
            const isBottom = visualIndex === displayLayers.length - 1;
            const isDragging = dragVisualIdx === visualIndex;
            const isDropTarget = dropVisualIdx === visualIndex && dragVisualIdx !== null && dragVisualIdx !== visualIndex;

            return (
              <div
                key={layer.id}
                role="listitem"
                draggable={Boolean(onReorderLayerIndex)}
                onDragStart={(e) => {
                  setDragVisualIdx(visualIndex);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', String(visualIndex));
                }}
                onDragOver={(e) => {
                  if (!onReorderLayerIndex) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dropVisualIdx !== visualIndex) {
                    setDropVisualIdx(visualIndex);
                  }
                }}
                onDragLeave={() => {
                  if (dropVisualIdx === visualIndex) {
                    setDropVisualIdx(null);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (onReorderLayerIndex && dragVisualIdx !== null && dragVisualIdx !== visualIndex) {
                    const fromPaintIdx = layers.length - 1 - dragVisualIdx;
                    const toPaintIdx = layers.length - 1 - visualIndex;
                    onReorderLayerIndex(fromPaintIdx, toPaintIdx);
                  }
                  setDragVisualIdx(null);
                  setDropVisualIdx(null);
                }}
                onDragEnd={() => {
                  setDragVisualIdx(null);
                  setDropVisualIdx(null);
                }}
                data-layer-id={layer.id}
                data-layer-visible={String(layer.visible)}
                style={
                  isDropTarget
                    ? { backgroundColor: brand.accentSoftBg, outline: `2px dashed ${brand.accentHex}`, outlineOffset: '-2px' }
                    : isSelected
                      ? { backgroundColor: brand.accentSoftBg }
                      : undefined
                }
                className={`group flex items-center gap-1 px-2.5 py-2 transition-colors duration-200 ${
                  isDragging ? 'opacity-45' : ''
                } ${isSelected ? '' : 'bg-white hover:bg-[#F7F8F9]'}`}
              >
                {/* Drag Handle */}
                {onReorderLayerIndex && (
                  <span
                    title="Drag to reorder layer paint depth"
                    className="p-0.5 text-[#B2BAC2] group-hover:text-[#5A6570] cursor-grab active:cursor-grabbing shrink-0"
                    aria-hidden="true"
                  >
                    <GripVertical className="w-3.5 h-3.5" />
                  </span>
                )}

                {/* Visibility Toggle */}
                <StudioTooltip
                  label={layer.visible ? `Hide ${layer.label}` : `Show ${layer.label}`}
                  hint="Toggle layer visibility in live SVG & exports"
                  side="right"
                >
                  <button
                    type="button"
                    onClick={() => onToggleVisibility(layer.id)}
                    aria-label={
                      layer.visible
                        ? `Hide ${layer.label}`
                        : `Show ${layer.label}`
                    }
                    aria-pressed={layer.visible}
                    style={layer.visible ? { color: brand.accentHex } : undefined}
                    className={`p-1.5 rounded hover:bg-black/5 transition-all duration-150 active:scale-90 shrink-0 ${
                      layer.visible ? '' : 'text-[#9AA3AC]'
                    }`}
                  >
                    <span className="relative block w-3.5 h-3.5">
                      <Eye
                        className={`w-3.5 h-3.5 absolute inset-0 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                          layer.visible
                            ? 'opacity-100 scale-100'
                            : 'opacity-0 scale-75'
                        }`}
                        aria-hidden="true"
                      />
                      <EyeOff
                        className={`w-3.5 h-3.5 absolute inset-0 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                          layer.visible
                            ? 'opacity-0 scale-75'
                            : 'opacity-100 scale-100'
                        }`}
                        aria-hidden="true"
                      />
                    </span>
                  </button>
                </StudioTooltip>

                {/* Select Layer Button (Shift/Ctrl/Cmd for multi-select) */}
                <button
                  type="button"
                  onClick={(e) =>
                    onSelectLayer(layer.id, e.shiftKey || e.metaKey || e.ctrlKey)
                  }
                  className={`flex-1 min-w-0 text-left py-0.5 focus-visible:outline-2 focus-visible:outline-[#11181C] rounded-xs transition-opacity duration-200 ${
                    layer.visible ? 'opacity-100' : 'opacity-65'
                  }`}
                >
                  <div
                    style={
                      layer.visible && isSelected
                        ? { color: brand.accentHex }
                        : undefined
                    }
                    className={`text-xs font-medium truncate ${
                      layer.visible
                        ? isSelected
                          ? ''
                          : 'text-[#11181C]'
                        : 'text-[#8C96A0] line-through'
                    }`}
                  >
                    {layer.label}
                  </div>
                  <div className="text-[11px] text-[#68737D] font-mono tabular-nums truncate">
                    {layer.pathCount > 0 &&
                      `${layer.pathCount} ${layer.pathCount === 1 ? 'path' : 'paths'}`}
                    {layer.pathCount > 0 && layer.textCount > 0 && ' · '}
                    {layer.textCount > 0 && `${layer.textCount} text`}
                    {layer.fillOverride && ` · ${layer.fillOverride}`}
                  </div>
                </button>

                {/* Z-order & Lock Controls */}
                <div className="flex items-center gap-0.5 shrink-0">
                  <StudioTooltip label="Move layer forward" hint="Raise in SVG paint order">
                    <button
                      type="button"
                      disabled={isTop}
                      onClick={() => onMoveLayer(layer.id, 'up')}
                      aria-label={`Move ${layer.label} forward`}
                      className="p-1 rounded text-[#5A6570] hover:text-[#11181C] hover:bg-black/5 disabled:opacity-30 disabled:pointer-events-none"
                    >
                      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </StudioTooltip>
                  <StudioTooltip label="Move layer backward" hint="Lower in SVG paint order">
                    <button
                      type="button"
                      disabled={isBottom}
                      onClick={() => onMoveLayer(layer.id, 'down')}
                      aria-label={`Move ${layer.label} backward`}
                      className="p-1 rounded text-[#5A6570] hover:text-[#11181C] hover:bg-black/5 disabled:opacity-30 disabled:pointer-events-none"
                    >
                      <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </StudioTooltip>
                  <StudioTooltip
                    label={layer.locked ? 'Unlock layer' : 'Lock layer'}
                    hint={layer.locked ? 'Allow colour & opacity edits' : 'Protect layer from accidental edits'}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleLock(layer.id)}
                      aria-label={
                        layer.locked ? `Unlock ${layer.label}` : `Lock ${layer.label}`
                      }
                      aria-pressed={layer.locked}
                      className={`p-1 rounded hover:bg-black/5 ${
                        layer.locked ? 'text-[#7D1416]' : 'text-[#9AA3AC] hover:text-[#5A6570]'
                      }`}
                    >
                      {layer.locked ? (
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </StudioTooltip>
                  {onRemoveLayer && (
                    <StudioTooltip
                      label={layer.locked ? 'Unlock to remove' : `Remove ${layer.label}`}
                      hint="Delete unwanted shape or artifact (Ctrl+Z to undo)"
                    >
                      <button
                        type="button"
                        disabled={layer.locked}
                        data-testid={`remove-layer-btn-${layer.id}`}
                        onClick={() => onRemoveLayer(layer.id)}
                        aria-label={`Remove ${layer.label}`}
                        className="p-1 rounded text-[#9AA3AC] hover:text-[#7D1416] hover:bg-[#FDF2F2] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </StudioTooltip>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
