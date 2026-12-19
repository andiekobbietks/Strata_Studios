/**
 * Converts the currently edited live SVG DOM (including layer visibility,
 * custom colour overrides, uploaded/traced client brands, and UKIPO TM3 metadata)
 * into a standards-compliant 9-sheet pure-vector PDF 1.4 directly in the browser.
 */

import type { BrandProfile } from '../data/brandProfiles';
import type { SvgLayerItem } from './svgLayerEngine';
import {
  buildUkipoVectorPdf,
  type UkipoSheetConfig,
  type UkipoTm3PdfMeta,
  type VectorLayerSpec,
} from './ukipoPdfBuilder';

function rectToPath(el: Element): string | null {
  const x = parseFloat(el.getAttribute('x') || '0');
  const y = parseFloat(el.getAttribute('y') || '0');
  const w = parseFloat(el.getAttribute('width') || '0');
  const h = parseFloat(el.getAttribute('height') || '0');
  if (!w || !h) return null;
  return `M ${x} ${y} L ${x + w} ${y} L ${x + w} ${y + h} L ${x} ${y + h} Z`;
}

function lineToPath(el: Element): string | null {
  const x1 = parseFloat(el.getAttribute('x1') || '0');
  const y1 = parseFloat(el.getAttribute('y1') || '0');
  const x2 = parseFloat(el.getAttribute('x2') || '0');
  const y2 = parseFloat(el.getAttribute('y2') || '0');
  return `M ${x1} ${y1} L ${x2} ${y2}`;
}

function polyToPath(el: Element, close: boolean): string | null {
  const pts = (el.getAttribute('points') || '')
    .trim()
    .split(/[\s,]+/)
    .map(parseFloat)
    .filter(Number.isFinite);
  if (pts.length < 4) return null;
  const segs: string[] = [`M ${pts[0]} ${pts[1]}`];
  for (let i = 2; i + 1 < pts.length; i += 2) {
    segs.push(`L ${pts[i]} ${pts[i + 1]}`);
  }
  if (close) segs.push('Z');
  return segs.join(' ');
}

function ellipseToPath(cx: number, cy: number, rx: number, ry: number): string {
  const kx = rx * 0.55228475;
  const ky = ry * 0.55228475;
  return [
    `M ${cx - rx} ${cy}`,
    `C ${cx - rx} ${cy - ky} ${cx - kx} ${cy - ry} ${cx} ${cy - ry}`,
    `C ${cx + kx} ${cy - ry} ${cx + rx} ${cy - ky} ${cx + rx} ${cy}`,
    `C ${cx + rx} ${cy + ky} ${cx + kx} ${cy + ry} ${cx} ${cy + ry}`,
    `C ${cx - kx} ${cy + ry} ${cx - rx} ${cy + ky} ${cx - rx} ${cy}`,
    'Z',
  ].join(' ');
}

function shapeToPath(el: Element): string | null {
  const tag = el.tagName.toLowerCase();
  if (tag === 'path') return el.getAttribute('d');
  if (tag === 'rect') return rectToPath(el);
  if (tag === 'line') return lineToPath(el);
  if (tag === 'polygon') return polyToPath(el, true);
  if (tag === 'polyline') return polyToPath(el, false);
  if (tag === 'circle') {
    const cx = parseFloat(el.getAttribute('cx') || '0');
    const cy = parseFloat(el.getAttribute('cy') || '0');
    const r = parseFloat(el.getAttribute('r') || '0');
    return r > 0 ? ellipseToPath(cx, cy, r, r) : null;
  }
  if (tag === 'ellipse') {
    const cx = parseFloat(el.getAttribute('cx') || '0');
    const cy = parseFloat(el.getAttribute('cy') || '0');
    const rx = parseFloat(el.getAttribute('rx') || '0');
    const ry = parseFloat(el.getAttribute('ry') || '0');
    return rx > 0 && ry > 0 ? ellipseToPath(cx, cy, rx, ry) : null;
  }
  return null;
}

function resolveColorAttr(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'none' || trimmed === 'transparent' || trimmed.startsWith('url(')) {
    return null;
  }
  if (trimmed.startsWith('#')) return trimmed;
  return null;
}

export function extractVectorLayersFromSvg(
  svgString: string,
  layerState: SvgLayerItem[]
): { viewBoxWidth: number; viewBoxHeight: number; vectorLayers: VectorLayerSpec[] } {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgString, 'image/svg+xml');
  const svgEl = doc.querySelector('svg');
  if (!svgEl) {
    return { viewBoxWidth: 800, viewBoxHeight: 640, vectorLayers: [] };
  }

  let vbW = 800;
  let vbH = 640;
  const vbAttr = svgEl.getAttribute('viewBox');
  if (vbAttr) {
    const nums = vbAttr.trim().split(/[\s,]+/).map(parseFloat);
    if (nums.length === 4 && nums[2] > 0 && nums[3] > 0) {
      vbW = nums[2];
      vbH = nums[3];
    }
  }

  const stateById = new Map(layerState.map((l) => [l.id, l]));
  const orderedGroups = layerState
    .map((l) => svgEl.querySelector(`g#${CSS.escape(l.id)}`))
    .filter((g): g is Element => Boolean(g));

  const groupsToScan =
    orderedGroups.length > 0
      ? orderedGroups
      : Array.from(svgEl.children).filter((el) => el.tagName.toLowerCase() === 'g');

  const vectorLayers: VectorLayerSpec[] = [];

  for (const g of groupsToScan) {
    const id = g.getAttribute('id') || `group-${vectorLayers.length}`;
    const state = stateById.get(id);
    const plateAttr = (state?.plateTag || g.getAttribute('data-plate') || 'ink') as VectorLayerSpec['plate'];
    const plate: VectorLayerSpec['plate'] = ['ink', 'green', 'burgundy', 'gold', 'backing', 'shadow'].includes(
      plateAttr
    )
      ? plateAttr
      : 'ink';

    // Respect user hiding non-backing / non-shadow layers in live edits
    if (state && !state.visible && plate !== 'backing' && plate !== 'shadow') {
      continue;
    }

    const shapes = Array.from(
      g.querySelectorAll('path, rect, circle, ellipse, polygon, polyline, line')
    );

    for (const shape of shapes) {
      const d = shapeToPath(shape);
      if (!d) continue;

      const rawFill = resolveColorAttr(shape.getAttribute('fill') ?? g.getAttribute('fill'));
      const rawStroke = resolveColorAttr(shape.getAttribute('stroke') ?? g.getAttribute('stroke'));
      const fill = state?.fillOverride && rawFill ? state.fillOverride : rawFill;
      const stroke = state?.strokeOverride && rawStroke ? state.strokeOverride : rawStroke;

      if (!fill && !stroke) continue;

      const sw = parseFloat(shape.getAttribute('stroke-width') || g.getAttribute('stroke-width') || '1.5');
      const fillRuleAttr = shape.getAttribute('fill-rule') || g.getAttribute('fill-rule');

      vectorLayers.push({
        id: `${id}-${vectorLayers.length}`,
        plate,
        paths: [d],
        fill,
        stroke,
        strokeWidth: Number.isFinite(sw) ? sw : 1.5,
        fillRule: fillRuleAttr === 'evenodd' ? 'evenodd' : 'nonzero',
      });
    }
  }

  return { viewBoxWidth: vbW, viewBoxHeight: vbH, vectorLayers };
}

export function buildLiveBrandUkipoPdfBytes(params: {
  brand: BrandProfile;
  baseSvg: string;
  layers: SvgLayerItem[];
  tm3Meta?: UkipoTm3PdfMeta;
}): Uint8Array {
  const { brand, baseSvg, layers, tm3Meta } = params;
  const { viewBoxWidth, viewBoxHeight, vectorLayers } = extractVectorLayersFromSvg(baseSvg, layers);

  const footer = `${brand.name} | Live Cubic Bezier Vector Pack (Zero Embedded Rasters - Infinite Print Scale)`;
  const presets = brand.editionPresets;
  const p = (idx: number) => presets[idx] ?? presets[0];

  const isLightColor = (hex: string): boolean => {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return true;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) > 145;
  };

  const sheets: UkipoSheetConfig[] = [
    {
      pageNumber: 1,
      totalPages: 9,
      title: `1. ${p(0).label.toUpperCase()} - FULL COLOUR MASTER`,
      subtitle: p(0).subtitle,
      footerLeft: footer,
      pageBg: '#FFFFFF',
      headerDark: false,
      mode: 'full-color',
    },
    {
      pageNumber: 2,
      totalPages: 9,
      title: `2. ${p(1).label.toUpperCase()}`,
      subtitle: p(1).subtitle,
      footerLeft: footer,
      pageBg: p(1).canvasBg,
      headerDark: !isLightColor(p(1).canvasBg),
      mode: 'badge',
      showBacking: true,
      backingColor: p(1).backingColor === 'none' ? '#FAF7F2' : p(1).backingColor,
    },
    {
      pageNumber: 3,
      totalPages: 9,
      title: `3. ${p(2).label.toUpperCase()}`,
      subtitle: p(2).subtitle,
      footerLeft: footer,
      pageBg: p(2).canvasBg,
      headerDark: !isLightColor(p(2).canvasBg),
      mode: 'monochrome',
      monochromeInk: p(2).monochromeInk ?? '#FAF7F2',
    },
    {
      pageNumber: 4,
      totalPages: 9,
      title: `4. ${p(3).label.toUpperCase()}`,
      subtitle: p(3).subtitle,
      footerLeft: footer,
      pageBg: p(3).canvasBg,
      headerDark: !isLightColor(p(3).canvasBg),
      mode: 'monochrome',
      monochromeInk: p(3).monochromeInk ?? '#FFFFFF',
    },
    {
      pageNumber: 5,
      totalPages: 9,
      title: `5. ${p(4).label.toUpperCase()}`,
      subtitle: p(4).subtitle,
      footerLeft: footer,
      pageBg: p(4).canvasBg,
      headerDark: !isLightColor(p(4).canvasBg),
      mode: 'monochrome',
      monochromeInk: p(4).monochromeInk ?? '#D6B46C',
    },
    {
      pageNumber: 6,
      totalPages: 9,
      title: `6. ${p(5).label.toUpperCase()}`,
      subtitle: p(5).subtitle,
      footerLeft: footer,
      pageBg: p(5).canvasBg,
      headerDark: !isLightColor(p(5).canvasBg),
      mode: 'full-color',
    },
    {
      pageNumber: 7,
      totalPages: 9,
      title: '7. SCREENPRINT & FOIL SEPARATION PLATES (100% BLACK FILM)',
      subtitle: 'Individual exposure plates isolated to pure #000000 vector geometry.',
      footerLeft: footer,
      pageBg: '#FFFFFF',
      headerDark: false,
      mode: 'spot-plates',
      spotPlateLabels: brand.separationFilms.slice(0, 4).map((f) => ({
        plate: f.plate,
        title: `${f.title.toUpperCase()} (${f.hex})`,
      })),
    },
    {
      pageNumber: 8,
      totalPages: 9,
      title: '8. ULTRA-CLEAN WIREFRAME LINE DRAWING (DEBOSS & PLOTTER READY)',
      subtitle: 'Pure 0.45 pt stroke-only cubic Bezier contours without drop-shadow double-lines.',
      footerLeft: footer,
      pageBg: '#FFFFFF',
      headerDark: false,
      mode: 'wireframe',
    },
    {
      pageNumber: 9,
      totalPages: 9,
      title: '9. ULTRA-CLEAN UKIPO MONOCHROME REPRESENTATION (SOLID B&W)',
      subtitle: '100% solid black trademark filing vector with exact even-odd compound holes.',
      footerLeft: footer,
      pageBg: '#FFFFFF',
      headerDark: false,
      mode: 'ukipo-bw',
    },
  ];

  return buildUkipoVectorPdf({
    brandTitle: `${brand.name} - Live UKIPO Design Rights Pack`,
    author: `${brand.name} / Strata Studio`,
    viewBoxWidth,
    viewBoxHeight,
    layers: vectorLayers,
    sheets,
    tm3Meta,
  });
}

export function downloadLiveUkipoPdf(params: {
  brand: BrandProfile;
  baseSvg: string;
  layers: SvgLayerItem[];
  tm3Meta?: UkipoTm3PdfMeta;
}): void {
  const bytes = buildLiveBrandUkipoPdfBytes(params);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${params.brand.slug}-live-ukipo-9-sheet.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
