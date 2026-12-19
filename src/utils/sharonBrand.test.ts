import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  buildUkipoVectorPdf,
  hexToPdfRgb,
  svgPathToPdfOps,
} from './ukipoPdfBuilder.ts';
import { applyEditionPreset, type SvgLayerItem } from './svgLayerEngine.ts';
import { buildBrandSpecsText } from './productionPackExporter.ts';
import { BRAND_PROFILES } from '../data/brandProfiles.ts';
import {
  SHARON_EDITION_PRESETS,
  SHARON_EXACT_VECTOR_SVG,
  SHARON_EDITABLE_TEXT_SVG,
  SHARON_MOCKUP_SCENES,
} from '../data/sharonBrand.ts';

describe('Sharon Kostini UKIPO PDF builder & brand profile', () => {
  it('converts hex colours accurately to PDF RGB tuples', () => {
    const [r, g, b] = hexToPdfRgb('#9E5A27');
    assert.ok(Math.abs(r - 158 / 255) < 0.001);
    assert.ok(Math.abs(g - 90 / 255) < 0.001);
    assert.ok(Math.abs(b - 39 / 255) < 0.001);
  });

  it('transforms cubic Bezier SVG path commands into PDF path operators', () => {
    const ops = svgPathToPdfOps(
      'M 10 20 L 30 40 C 35 45 45 55 50 60 Z',
      (x) => x,
      (y) => 100 - y
    );
    assert.match(ops, /10 80 m/);
    assert.match(ops, /30 60 l/);
    assert.match(ops, /35 55 45 45 50 40 c/);
    assert.match(ops, /h$/);
  });

  it('builds a valid multi-page PDF 1.4 buffer with xref and EOF markers', () => {
    const bytes = buildUkipoVectorPdf({
      brandTitle: 'Test Brand Pack',
      author: 'Strata Studio',
      viewBoxWidth: 800,
      viewBoxHeight: 640,
      layers: [
        {
          id: 'mark',
          plate: 'ink',
          paths: ['M 100 100 L 200 100 L 200 200 Z'],
          fill: '#0B0B0B',
          stroke: null,
          fillRule: 'evenodd',
        },
      ],
      sheets: [
        {
          pageNumber: 1,
          totalPages: 2,
          title: '1. Master',
          subtitle: 'Master mark',
          footerLeft: 'Test',
          pageBg: '#FFFFFF',
          headerDark: false,
          mode: 'full-color',
        },
        {
          pageNumber: 2,
          totalPages: 2,
          title: '2. UKIPO B&W',
          subtitle: 'Solid black',
          footerLeft: 'Test',
          pageBg: '#FFFFFF',
          headerDark: false,
          mode: 'ukipo-bw',
        },
      ],
    });
    const text = Buffer.from(bytes).toString('latin1');
    assert.ok(text.startsWith('%PDF-1.4'));
    assert.ok(text.includes('/Count 2'));
    assert.ok(text.includes('%%EOF'));
  });

  it('ships the generated 9-page Sharon Kostini UKIPO PDF on disk', () => {
    const pdfPath = 'public/assets/sharon/Sharon_Kostini_Design_Rights_and_UKIPO_Pack.pdf';
    assert.ok(fs.existsSync(pdfPath));
    const buf = fs.readFileSync(pdfPath);
    const content = buf.toString('latin1');
    assert.ok(content.startsWith('%PDF-1.4'));
    assert.ok(content.includes('/Count 9'));
    assert.ok(content.includes('UKIPO MONOCHROME REPRESENTATION'));
  });

  it('applies Sharon Kostini edition presets cleanly including Gallery Badge and UKIPO B&W', () => {
    const sharonLayers: SvgLayerItem[] = [
      { id: 'layer-crest-backing', label: 'Gallery Linen Backing', visible: false, locked: false, opacity: 1, fillOverride: null, strokeOverride: null, pathCount: 1, textCount: 0, plateTag: 'backing' },
      { id: 'layer-drop-shadow', label: 'Soft Stone Relief Shadow', visible: false, locked: false, opacity: 1, fillOverride: null, strokeOverride: null, pathCount: 1, textCount: 0, plateTag: 'shadow' },
      { id: 'layer-monogram-ks', label: 'Interlocking KS Monogram', visible: true, locked: false, opacity: 1, fillOverride: null, strokeOverride: null, pathCount: 1, textCount: 0, plateTag: 'ink' },
    ];

    const badge = applyEditionPreset(sharonLayers, 'storefront-green', SHARON_EDITION_PRESETS, 'ink');
    assert.equal(badge.settings.canvasBg, '#9E5A27');
    assert.equal(badge.layers[0].visible, true);
    assert.equal(badge.layers[0].fillOverride, '#FAF7F2');

    const ukipo = applyEditionPreset(sharonLayers, 'ukipo-bw', SHARON_EDITION_PRESETS, 'ink');
    assert.equal(ukipo.settings.monochromeInk, '#0B0B0B');
    assert.equal(ukipo.layers[0].visible, false);
    assert.equal(ukipo.layers[1].visible, false);
  });

  it('contains exact vector SVG, editable text SVG, 5 mockup scenes (with Creative Plug replica), and brand specs', () => {
    assert.ok(SHARON_EXACT_VECTOR_SVG.includes('id="layer-monogram-ks"'));
    assert.ok(SHARON_EXACT_VECTOR_SVG.includes('fill-rule="evenodd"'));
    assert.ok(SHARON_EDITABLE_TEXT_SVG.includes('SHARON KOSTINI'));
    assert.equal(SHARON_MOCKUP_SCENES.length, 5);
    assert.equal(SHARON_MOCKUP_SCENES[0].id, 'creative-plug-web');

    const sharon = BRAND_PROFILES.sharon;
    const specs = buildBrandSpecsText('Exact Bezier Vectors', 7, {
      brandName: sharon.name,
      slug: sharon.slug,
      paletteSpecs: sharon.paletteSpecs,
      editionPresets: sharon.editionPresets,
      separationFilms: sharon.separationFilms,
      ipoPdfFilename: sharon.ipoPdfFilename,
      ipoClassesSummary: sharon.ipoClassesSummary,
      defaultSpotPlate: 'ink',
    });
    assert.ok(specs.includes('SHARON KOSTINI'));
    assert.ok(specs.includes('#9E5A27'));
    assert.ok(specs.includes('Sharon_Kostini_Design_Rights_and_UKIPO_Pack.pdf'));
  });
});
