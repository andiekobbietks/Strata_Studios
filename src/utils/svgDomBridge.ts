import DOMPurify from 'dompurify';
import {
  formatSvgTransform,
  humanizeLayerId,
  type CanvasRenderSettings,
  type PlateTag,
  type SvgLayerItem,
  type SvgTextItem,
} from './svgLayerEngine';

export interface ParsedSvgDocument {
  sanitizedSvg: string;
  layers: SvgLayerItem[];
  textItems: SvgTextItem[];
  viewBox: string;
}

const VALID_PLATE_TAGS = new Set<PlateTag>([
  'green',
  'burgundy',
  'ink',
  'gold',
  'shadow',
  'backing',
  'custom',
]);

/**
 * Sanitizes any incoming SVG string (including Nano Banana 3 image/svg+xml output
 * and exact PDF Bezier extractions) with DOMPurify using the SVG profile before mounting.
 */
export function sanitizeSvgMarkup(rawSvg: string): string {
  const trimmed = rawSvg.trim();
  const clean = DOMPurify.sanitize(trimmed, {
    USE_PROFILES: { svg: true, svgFilters: true },
    ADD_ATTR: [
      'data-plate',
      'data-layer-label',
      'data-text-id',
      'data-strata-selected',
      'fill-rule',
      'vector-effect',
      'href',
      'xlink:href',
    ],
  });
  return clean;
}

function inferPlateTag(el: Element): PlateTag {
  const explicit = el.getAttribute('data-plate') as PlateTag | null;
  if (explicit && VALID_PLATE_TAGS.has(explicit)) {
    return explicit;
  }
  const html = el.outerHTML.toLowerCase();
  if (html.includes('#dfd2bf')) return 'shadow';
  if (html.includes('#faf6ee')) return 'backing';
  if (html.includes('#7d1416')) return 'burgundy';
  if (html.includes('#1c381d')) return 'green';
  if (html.includes('#c7b9a5') || html.includes('#d4b475')) return 'gold';
  if (html.includes('#0d1306')) return 'ink';
  return 'custom';
}

/**
 * Parses a raw SVG string, sanitizes it via DOMPurify, guarantees stable IDs on
 * top-level <g> layers and <text> nodes, and extracts the editable workspace model.
 */
export function parseEditableSvgDocument(rawSvg: string): ParsedSvgDocument {
  const sanitized = sanitizeSvgMarkup(rawSvg);
  const parser = new DOMParser();
  const doc = parser.parseFromString(sanitized, 'image/svg+xml');
  const svg = doc.querySelector('svg');

  if (!svg || doc.querySelector('parsererror')) {
    throw new Error('Could not parse SVG markup. Ensure the file is valid SVG XML.');
  }

  if (!svg.getAttribute('viewBox')) {
    const w = parseFloat(svg.getAttribute('width') || '800') || 800;
    const h = parseFloat(svg.getAttribute('height') || '640') || 640;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  }

  const directChildren = Array.from(svg.children).filter(
    (el) => el.tagName.toLowerCase() !== 'defs' && el.tagName.toLowerCase() !== 'style' && el.tagName.toLowerCase() !== 'title' && el.tagName.toLowerCase() !== 'desc'
  );

  // If the incoming SVG has bare shapes without <g> wrappers, wrap non-<g> elements into a group so they remain toggleable
  const hasGroup = directChildren.some((el) => el.tagName.toLowerCase() === 'g');
  if (!hasGroup && directChildren.length > 0) {
    const wrapper = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
    wrapper.setAttribute('id', 'layer-artwork-root');
    wrapper.setAttribute('data-layer-label', 'Vector Artwork');
    directChildren.forEach((child) => wrapper.appendChild(child));
    svg.appendChild(wrapper);
  }

  const groupElements = Array.from(svg.children).filter(
    (el) => el.tagName.toLowerCase() === 'g'
  );

  const layers: SvgLayerItem[] = [];
  const textItems: SvgTextItem[] = [];
  const usedIds = new Set<string>();

  groupElements.forEach((g, idx) => {
    let id = g.getAttribute('id')?.trim() || `layer-group-${idx + 1}`;
    while (usedIds.has(id)) {
      id = `${id}-${idx + 1}`;
    }
    usedIds.add(id);
    g.setAttribute('id', id);

    const explicitLabel = g.getAttribute('data-layer-label')?.trim();
    const label = explicitLabel || humanizeLayerId(id, idx);

    const texts = Array.from(g.querySelectorAll('text'));
    texts.forEach((t, tIdx) => {
      const existingTextId = t.getAttribute('data-text-id')?.trim();
      const textId = existingTextId || `${id}-text-${tIdx + 1}`;
      t.setAttribute('data-text-id', textId);

      const textPath = t.querySelector('textPath');
      const content = (textPath ? textPath.textContent : t.textContent) ?? '';
      const rawSize = t.getAttribute('font-size');
      const parsedSize = rawSize ? parseFloat(rawSize) : null;
      const fill = t.getAttribute('fill');

      textItems.push({
        id: textId,
        layerId: id,
        originalText: content.trim(),
        text: content.trim(),
        fontSize: Number.isFinite(parsedSize) ? parsedSize : null,
        fill: fill && fill !== 'none' ? fill : null,
      });
    });

    const shapeCount = g.querySelectorAll(
      'path, circle, rect, ellipse, polygon, polyline, line'
    ).length;

    const rawOpacity = g.getAttribute('opacity');
    const parsedOpacity = rawOpacity ? parseFloat(rawOpacity) : 1;

    layers.push({
      id,
      label,
      visible: g.getAttribute('display') !== 'none',
      locked: false,
      opacity: Number.isFinite(parsedOpacity) ? Math.min(1, Math.max(0, parsedOpacity)) : 1,
      fillOverride: null,
      strokeOverride: null,
      pathCount: shapeCount,
      textCount: texts.length,
      plateTag: inferPlateTag(g),
    });
  });

  const serializer = new XMLSerializer();
  const normalizedSvg = sanitizeSvgMarkup(serializer.serializeToString(svg));

  return {
    sanitizedSvg: normalizedSvg,
    layers,
    textItems,
    viewBox: svg.getAttribute('viewBox') || '0 0 800 640',
  };
}

function applyColorOverridesToSubtree(
  group: Element,
  fillOverride: string | null,
  strokeOverride: string | null,
  wireframe: boolean,
  monochromeInk: string | null,
  canvasBg: string
) {
  const nodes = group.querySelectorAll(
    'path, circle, rect, ellipse, polygon, polyline, line, text'
  );

  nodes.forEach((node) => {
    const tag = node.tagName.toLowerCase();
    const origFill = node.getAttribute('fill');
    const origStroke = node.getAttribute('stroke');
    const hasFill = origFill !== 'none' && origFill !== 'transparent';
    const hasStroke = Boolean(origStroke && origStroke !== 'none' && origStroke !== 'transparent');
    const isEvenOddBezier = node.getAttribute('fill-rule') === 'evenodd';

    if (wireframe) {
      node.setAttribute('fill', 'none');
      node.setAttribute('stroke', '#11181C');
      node.setAttribute('vector-effect', 'non-scaling-stroke');
      if (isEvenOddBezier) {
        node.setAttribute('stroke-width', '0.9');
      } else {
        const existingWidth = parseFloat(node.getAttribute('stroke-width') || '1');
        node.setAttribute(
          'stroke-width',
          tag === 'text' ? '0.95' : String(Math.min(1.4, Math.max(0.85, existingWidth * 0.55)))
        );
      }
      return;
    }

    if (monochromeInk) {
      if (isEvenOddBezier) {
        node.setAttribute('fill', monochromeInk);
        node.removeAttribute('stroke');
        return;
      }

      const isInvertedText =
        tag === 'text' &&
        (origFill?.toUpperCase() === '#FAF6EE' || origFill?.toUpperCase() === '#FFFFFF');
      const isWhiteFill =
        origFill?.toUpperCase() === '#FAF6EE' || origFill?.toUpperCase() === '#FFFFFF';

      if (isInvertedText) {
        node.setAttribute('fill', canvasBg === '#FFFFFF' ? '#FFFFFF' : canvasBg);
      } else if (isWhiteFill && tag !== 'text') {
        node.setAttribute('fill', canvasBg);
        if (hasStroke) {
          node.setAttribute('stroke', monochromeInk);
        }
      } else {
        if (hasFill) {
          node.setAttribute('fill', monochromeInk);
        }
        if (hasStroke) {
          node.setAttribute('stroke', monochromeInk);
        }
      }
      return;
    }

    if (fillOverride) {
      const isLightCutout =
        !isEvenOddBezier &&
        (origFill?.toUpperCase() === '#FAF6EE' || origFill?.toUpperCase() === '#FFFFFF');
      if (hasFill && (!isLightCutout || group.id === 'layer-crest-backing')) {
        node.setAttribute('fill', fillOverride);
      }
    }

    if (strokeOverride && hasStroke) {
      node.setAttribute('stroke', strokeOverride);
    }
  });
}

/**
 * Applies the live React layer state (z-order, visibility, opacity, colors, text copy,
 * wireframe / monochrome / plate modes) onto the sanitized base SVG and returns
 * a sanitized SVG string ready to mount and export.
 */
export function buildCompiledSvg(
  baseSanitizedSvg: string,
  layers: SvgLayerItem[],
  textItems: SvgTextItem[],
  settings: CanvasRenderSettings,
  selectedLayerId: string | null,
  forExport = false
): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(baseSanitizedSvg, 'image/svg+xml');
  const svg = doc.querySelector('svg');
  if (!svg) return baseSanitizedSvg;

  const textMap = new Map(textItems.map((t) => [t.id, t]));
  const groupById = new Map<string, Element>();

  Array.from(svg.children).forEach((child) => {
    if (child.tagName.toLowerCase() === 'g') {
      const id = child.getAttribute('id');
      if (id) groupById.set(id, child);
    }
  });

  const viewBoxParts = (svg.getAttribute('viewBox') || '0 0 800 640')
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  const vbCenterX = (viewBoxParts[0] || 0) + (viewBoxParts[2] || 800) / 2;
  const vbCenterY = (viewBoxParts[1] || 0) + (viewBoxParts[3] || 640) / 2;

  // Re-append <g> elements in exact paint order defined by `layers`
  layers.forEach((layer) => {
    const el = groupById.get(layer.id);
    if (!el) return;

    if (!layer.visible) {
      el.setAttribute('display', 'none');
    } else {
      el.removeAttribute('display');
    }

    el.setAttribute('opacity', String(layer.opacity));

    const transformStr = formatSvgTransform(layer.transform, vbCenterX, vbCenterY);
    if (transformStr) {
      el.setAttribute('transform', transformStr);
    } else {
      el.removeAttribute('transform');
    }

    if (!forExport && selectedLayerId === layer.id) {
      el.setAttribute('data-strata-selected', 'true');
    } else {
      el.removeAttribute('data-strata-selected');
    }

    // Apply live text copy edits
    const textEls = Array.from(el.querySelectorAll('text'));
    textEls.forEach((tEl) => {
      const tId = tEl.getAttribute('data-text-id');
      if (!tId) return;
      const model = textMap.get(tId);
      if (!model) return;

      const textPath = tEl.querySelector('textPath');
      if (textPath) {
        textPath.textContent = model.text;
      } else {
        tEl.textContent = model.text;
      }

      if (model.fontSize) {
        tEl.setAttribute('font-size', String(model.fontSize));
      }
      if (model.fill && !settings.wireframe && !settings.monochromeInk) {
        tEl.setAttribute('fill', model.fill);
      }
    });

    // Apply colour / wireframe / monochrome restyling
    if (
      layer.fillOverride ||
      layer.strokeOverride ||
      settings.wireframe ||
      settings.monochromeInk
    ) {
      applyColorOverridesToSubtree(
        el,
        layer.fillOverride,
        layer.strokeOverride,
        settings.wireframe,
        settings.monochromeInk,
        settings.canvasBg
      );
    }

    svg.appendChild(el);
  });

  const serializer = new XMLSerializer();
  return sanitizeSvgMarkup(serializer.serializeToString(svg));
}

export function triggerSvgDownload(svgString: string, filename: string) {
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename.endsWith('.svg') ? filename : `${filename}.svg`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportSvgAsPng(
  svgString: string,
  filename: string,
  backgroundColor: string | null,
  scale = 2
): Promise<void> {
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to rasterize SVG to PNG.'));
      el.src = url;
    });

    const width = (img.naturalWidth || 800) * scale;
    const height = (img.naturalHeight || 640) * scale;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');

    if (backgroundColor) {
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(img, 0, 0, width, height);

    const pngUrl = canvas.toDataURL('image/png');
    const anchor = document.createElement('a');
    anchor.href = pngUrl;
    anchor.download = filename.endsWith('.png') ? filename : `${filename}.png`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function compileBlackFilmSvg(
  baseSanitizedSvg: string,
  layers: SvgLayerItem[],
  textItems: SvgTextItem[],
  plate: 'green' | 'burgundy' | 'ink' | 'gold'
): string {
  const plateLayers = layers.map((layer) => ({
    ...layer,
    visible: layer.plateTag === plate,
    fillOverride: null,
    strokeOverride: null,
  }));

  return buildCompiledSvg(
    baseSanitizedSvg,
    plateLayers,
    textItems,
    {
      presetId: 'spot-plates',
      canvasBg: '#FFFFFF',
      checkerboard: false,
      wireframe: false,
      monochromeInk: '#000000',
      activePlate: plate,
    },
    null,
    true
  );
}

const SHAPE_SELECTOR = 'path, circle, rect, ellipse, polygon, polyline, line, text';

function snapshotOriginalAttributes(svg: SVGSVGElement) {
  const nodes = svg.querySelectorAll(SHAPE_SELECTOR);
  nodes.forEach((node) => {
    if (!node.hasAttribute('data-orig-snap')) {
      node.setAttribute('data-orig-snap', '1');
      const fill = node.getAttribute('fill');
      const stroke = node.getAttribute('stroke');
      const strokeWidth = node.getAttribute('stroke-width');
      if (fill !== null) node.setAttribute('data-orig-fill', fill);
      if (stroke !== null) node.setAttribute('data-orig-stroke', stroke);
      if (strokeWidth !== null) node.setAttribute('data-orig-stroke-width', strokeWidth);
    }
  });
}

function restoreOriginalAttributes(group: Element) {
  const nodes = group.querySelectorAll(SHAPE_SELECTOR);
  nodes.forEach((node) => {
    const origFill = node.getAttribute('data-orig-fill');
    const origStroke = node.getAttribute('data-orig-stroke');
    const origWidth = node.getAttribute('data-orig-stroke-width');

    if (origFill !== null) node.setAttribute('fill', origFill);
    else node.removeAttribute('fill');

    if (origStroke !== null) node.setAttribute('stroke', origStroke);
    else node.removeAttribute('stroke');

    if (origWidth !== null) node.setAttribute('stroke-width', origWidth);
    else node.removeAttribute('stroke-width');

    node.removeAttribute('vector-effect');
  });
}

/**
 * Mounts a DOMPurify-sanitized base SVG once into a live stage container and snapshots
 * original fill/stroke attributes so subsequent layer & plate toggles animate in place.
 */
export function mountSanitizedSvgToContainer(
  container: HTMLElement,
  baseSanitizedSvg: string
): SVGSVGElement | null {
  const clean = sanitizeSvgMarkup(baseSanitizedSvg);
  container.innerHTML = clean;
  const svg = container.querySelector('svg');
  if (!svg) return null;
  snapshotOriginalAttributes(svg);
  return svg;
}

/**
 * Reconciles live React layer/plate state onto an already-mounted SVG element without
 * destroying <g> nodes, allowing CSS transitions to animate layer enter/exit smoothly.
 */
export function syncLiveSvgElement(
  svg: SVGSVGElement,
  layers: SvgLayerItem[],
  textItems: SvgTextItem[],
  settings: CanvasRenderSettings,
  selectedLayerIds: string | string[] | null,
  needsReorder: boolean
): void {
  const selectedSet = new Set(
    Array.isArray(selectedLayerIds)
      ? selectedLayerIds
      : selectedLayerIds
        ? [selectedLayerIds]
        : []
  );
  const vbParts = (svg.getAttribute('viewBox') || '0 0 800 640')
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  const vbCenterX = (vbParts[0] || 0) + (vbParts[2] || 800) / 2;
  const vbCenterY = (vbParts[1] || 0) + (vbParts[3] || 640) / 2;

  const textMap = new Map(textItems.map((t) => [t.id, t]));
  const groupById = new Map<string, SVGGElement>();

  Array.from(svg.children).forEach((child) => {
    if (child.tagName.toLowerCase() === 'g') {
      const id = child.getAttribute('id');
      if (id) groupById.set(id, child as SVGGElement);
    }
  });

  // Count how many layers are transitioning visibility in this pass:
  // single-layer eye toggles respond at 0ms; multi-layer plate switches stagger softly
  let changingCount = 0;
  layers.forEach((layer) => {
    const el = groupById.get(layer.id);
    if (!el) return;
    const prevHidden = el.getAttribute('data-layer-hidden') === 'true';
    const nextHidden = !layer.visible;
    if (el.hasAttribute('data-layer-hidden') && prevHidden !== nextHidden) {
      changingCount++;
    }
  });

  let enteringIndex = 0;
  layers.forEach((layer) => {
    const el = groupById.get(layer.id);
    if (!el) return;

    const prevHidden = el.getAttribute('data-layer-hidden') === 'true';
    const nextHidden = !layer.visible;
    const isEntering = el.hasAttribute('data-layer-hidden') && prevHidden && !nextHidden;
    const staggerMs =
      changingCount > 1 && isEntering ? Math.min(enteringIndex++ * 14, 56) : 0;

    // Never use display="none" in the live animated preview; CSS transitions data-layer-hidden
    el.removeAttribute('display');
    el.removeAttribute('opacity');
    el.setAttribute('data-layer-hidden', nextHidden ? 'true' : 'false');
    el.setAttribute('aria-hidden', nextHidden ? 'true' : 'false');
    el.style.setProperty('--layer-opacity', String(layer.opacity));
    el.style.setProperty('--layer-stagger', `${staggerMs}ms`);

    const transformStr = formatSvgTransform(layer.transform, vbCenterX, vbCenterY);
    if (transformStr) {
      el.setAttribute('transform', transformStr);
    } else {
      el.removeAttribute('transform');
    }

    if (selectedSet.has(layer.id) && layer.visible) {
      el.setAttribute('data-strata-selected', 'true');
    } else {
      el.removeAttribute('data-strata-selected');
    }

    // Only update fill/stroke/text overrides on visible layers so exiting layers
    // fade out cleanly in their existing ink colours without flashing black mid-exit.
    if (layer.visible) {
      restoreOriginalAttributes(el);

      // Apply live text copy edits
      const textEls = Array.from(el.querySelectorAll('text'));
      textEls.forEach((tEl) => {
        const tId = tEl.getAttribute('data-text-id');
        if (!tId) return;
        const model = textMap.get(tId);
        if (!model) return;

        const textPath = tEl.querySelector('textPath');
        if (textPath) {
          if (textPath.textContent !== model.text) {
            textPath.textContent = model.text;
          }
        } else if (tEl.textContent !== model.text) {
          tEl.textContent = model.text;
        }

        if (model.fontSize) {
          tEl.setAttribute('font-size', String(model.fontSize));
        }
        if (model.fill && !settings.wireframe && !settings.monochromeInk) {
          tEl.setAttribute('fill', model.fill);
        }
      });

      if (
        layer.fillOverride ||
        layer.strokeOverride ||
        settings.wireframe ||
        settings.monochromeInk
      ) {
        applyColorOverridesToSubtree(
          el,
          layer.fillOverride,
          layer.strokeOverride,
          settings.wireframe,
          settings.monochromeInk,
          settings.canvasBg
        );
      }
    }

    if (needsReorder) {
      svg.appendChild(el);
    }
  });
}


