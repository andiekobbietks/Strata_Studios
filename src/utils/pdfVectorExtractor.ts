import type { PlateTag } from './svgLayerEngine';

export interface ExtractedPdfPath {
  d: string;
  fill: string;
  fillRule: 'evenodd' | 'nonzero';
  bbox: {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
  };
}

export interface LayerBucketMeta {
  id: string;
  label: string;
  plateTag: PlateTag;
  order: number;
}

// pdfjs-dist v6 DrawOPS numeric opcodes
const DRAW_MOVE_TO = 0;
const DRAW_LINE_TO = 1;
const DRAW_CURVE_TO = 2;
const DRAW_QUAD_TO = 3;
const DRAW_CLOSE_PATH = 4;

function fmt(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
}

/**
 * Converts a pdfjs-dist v6 packed DrawOPS Float32Array into an SVG path `d` string,
 * flipping Y from PDF bottom-up coordinates to SVG top-down coordinates.
 */
export function drawOpsToSvgPathData(
  ops: ArrayLike<number>,
  pageHeight: number
): string {
  const parts: string[] = [];
  let i = 0;
  const len = ops.length;

  while (i < len) {
    const op = ops[i++];
    if (op === DRAW_MOVE_TO && i + 1 < len) {
      const x = ops[i++];
      const y = pageHeight - ops[i++];
      parts.push(`M${fmt(x)} ${fmt(y)}`);
    } else if (op === DRAW_LINE_TO && i + 1 < len) {
      const x = ops[i++];
      const y = pageHeight - ops[i++];
      parts.push(`L${fmt(x)} ${fmt(y)}`);
    } else if (op === DRAW_CURVE_TO && i + 5 < len) {
      const x1 = ops[i++];
      const y1 = pageHeight - ops[i++];
      const x2 = ops[i++];
      const y2 = pageHeight - ops[i++];
      const x3 = ops[i++];
      const y3 = pageHeight - ops[i++];
      parts.push(
        `C${fmt(x1)} ${fmt(y1)} ${fmt(x2)} ${fmt(y2)} ${fmt(x3)} ${fmt(y3)}`
      );
    } else if (op === DRAW_QUAD_TO && i + 3 < len) {
      const x1 = ops[i++];
      const y1 = pageHeight - ops[i++];
      const x2 = ops[i++];
      const y2 = pageHeight - ops[i++];
      parts.push(`Q${fmt(x1)} ${fmt(y1)} ${fmt(x2)} ${fmt(y2)}`);
    } else if (op === DRAW_CLOSE_PATH) {
      parts.push('Z');
    } else {
      break;
    }
  }

  return parts.join('');
}

export function convertPdfBboxToSvg(
  pdfBbox: ArrayLike<number>,
  pageHeight: number
): { minX: number; minY: number; maxX: number; maxY: number } {
  const minX = Number(pdfBbox[0]) || 0;
  const pdfMinY = Number(pdfBbox[1]) || 0;
  const maxX = Number(pdfBbox[2]) || 0;
  const pdfMaxY = Number(pdfBbox[3]) || 0;
  return {
    minX,
    minY: pageHeight - pdfMaxY,
    maxX,
    maxY: pageHeight - pdfMinY,
  };
}

/**
 * Classifies an extracted Nostalgia D'Italia PDF Bezier path into a clean semantic
 * layer bucket while keeping every layer 100% pure to its official screenprint spot plate.
 */
export function classifyNostalgiaPath(
  fillHex: string,
  bbox: { minX: number; minY: number; maxX: number; maxY: number },
  crestBounds: { minX: number; minY: number; maxX: number; maxY: number }
): LayerBucketMeta {
  const hex = fillHex.trim().toUpperCase();
  const crestW = Math.max(1, crestBounds.maxX - crestBounds.minX);
  const crestH = Math.max(1, crestBounds.maxY - crestBounds.minY);
  const pathW = bbox.maxX - bbox.minX;
  const pathH = bbox.maxY - bbox.minY;
  const centerYNorm = ((bbox.minY + bbox.maxY) / 2 - crestBounds.minY) / crestH;
  const isFullCrestFrame = pathW > crestW * 0.8 && pathH > crestH * 0.8;

  if (hex === '#FAF6EE') {
    return {
      id: 'layer-crest-backing',
      label: 'Crest Backing',
      plateTag: 'backing',
      order: 0,
    };
  }

  if (hex === '#DFD2BF') {
    return {
      id: 'layer-drop-shadow',
      label: 'Drop Shadow Slivers',
      plateTag: 'shadow',
      order: 1,
    };
  }

  if (hex === '#C7B9A5') {
    return {
      id: 'layer-gold-accents',
      label: 'Gold Accents (Plate 4)',
      plateTag: 'gold',
      order: 2,
    };
  }

  if (hex === '#0D1306') {
    return {
      id: 'layer-tuscan-village-ink',
      label: 'Tuscan Village Ink (Plate 3)',
      plateTag: 'ink',
      order: 5,
    };
  }

  if (hex === '#1C381D') {
    if (isFullCrestFrame) {
      return {
        id: 'layer-outer-frame',
        label: 'Outer Forest Frame',
        plateTag: 'green',
        order: 3,
      };
    }
    if (centerYNorm < 0.34) {
      return {
        id: 'layer-top-arc-cypresses',
        label: 'Top Arc & Cypresses',
        plateTag: 'green',
        order: 6,
      };
    }
    if (centerYNorm < 0.72) {
      return {
        id: 'layer-wordmark-nostalgia',
        label: 'Wordmark: Nostalgia',
        plateTag: 'green',
        order: 8,
      };
    }
    return {
      id: 'layer-ribbon-tagline',
      label: 'Tagline, Ribbon & Tricolore Green',
      plateTag: 'green',
      order: 10,
    };
  }

  if (hex === '#7D1416') {
    if (isFullCrestFrame) {
      return {
        id: 'layer-inner-trim',
        label: 'Inner Burgundy Trim',
        plateTag: 'burgundy',
        order: 4,
      };
    }
    if (centerYNorm < 0.36) {
      return {
        id: 'layer-village-roofs',
        label: 'Village Terracotta Roofs',
        plateTag: 'burgundy',
        order: 7,
      };
    }
    if (centerYNorm < 0.75) {
      return {
        id: 'layer-wordmark-ditalia',
        label: "Wordmark: D'Italia",
        plateTag: 'burgundy',
        order: 9,
      };
    }
    return {
      id: 'layer-heart-tricolore-red',
      label: 'Heart, Dots & Tricolore Red',
      plateTag: 'burgundy',
      order: 11,
    };
  }

  return {
    id: `layer-color-${hex.replace('#', '').toLowerCase()}`,
    label: `Spot Colour ${hex}`,
    plateTag: 'custom',
    order: 20,
  };
}

/**
 * Builds a clean, tightly-cropped layered SVG string from extracted PDF Bezier paths.
 */
export function assembleLayeredSvgFromPaths(
  paths: ExtractedPdfPath[],
  options: {
    ariaLabel?: string;
    padding?: number;
    useNostalgiaClassifier?: boolean;
  } = {}
): { svg: string; pathCount: number; layerCount: number; viewBox: string } {
  if (paths.length === 0) {
    throw new Error('No vector paths were found in this PDF page.');
  }

  const padding = options.padding ?? 22;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const p of paths) {
    if (p.bbox.minX < minX) minX = p.bbox.minX;
    if (p.bbox.minY < minY) minY = p.bbox.minY;
    if (p.bbox.maxX > maxX) maxX = p.bbox.maxX;
    if (p.bbox.maxY > maxY) maxY = p.bbox.maxY;
  }

  const crestBounds = { minX, minY, maxX, maxY };
  const vx = Math.floor(minX - padding);
  const vy = Math.floor(minY - padding);
  const vw = Math.ceil(maxX - minX + padding * 2);
  const vh = Math.ceil(maxY - minY + padding * 2);
  const viewBox = `${vx} ${vy} ${vw} ${vh}`;

  const groups = new Map<
    string,
    { meta: LayerBucketMeta; items: ExtractedPdfPath[] }
  >();

  for (const p of paths) {
    const meta = options.useNostalgiaClassifier
      ? classifyNostalgiaPath(p.fill, p.bbox, crestBounds)
      : {
          id: `layer-color-${p.fill.replace('#', '').toLowerCase()}`,
          label: `Colour Layer ${p.fill.toUpperCase()}`,
          plateTag: 'custom' as PlateTag,
          order: 10,
        };

    const existing = groups.get(meta.id);
    if (existing) {
      existing.items.push(p);
    } else {
      groups.set(meta.id, { meta, items: [p] });
    }
  }

  const orderedGroups = Array.from(groups.values()).sort(
    (a, b) => a.meta.order - b.meta.order
  );

  const groupMarkup = orderedGroups
    .map(({ meta, items }) => {
      const pathNodes = items
        .map(
          (item) =>
            `<path d="${item.d}" fill="${item.fill}" fill-rule="${item.fillRule}" />`
        )
        .join('');
      const escapedLabel = meta.label
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;');
      return `  <g id="${meta.id}" data-layer-label="${escapedLabel}" data-plate="${meta.plateTag}">${pathNodes}</g>`;
    })
    .join('\n');

  const ariaLabel = (
    options.ariaLabel || "Nostalgia D'Italia Exact PDF Vector Crest"
  )
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${vw}" height="${vh}" role="img" aria-label="${ariaLabel}">\n${groupMarkup}\n</svg>`;

  return {
    svg,
    pathCount: paths.length,
    layerCount: orderedGroups.length,
    viewBox,
  };
}
