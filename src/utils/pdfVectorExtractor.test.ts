import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assembleLayeredSvgFromPaths,
  classifyNostalgiaPath,
  convertPdfBboxToSvg,
  drawOpsToSvgPathData,
  type ExtractedPdfPath,
} from './pdfVectorExtractor';

test('drawOpsToSvgPathData converts DrawOPS move/line/curve/close and flips Y', () => {
  // moveTo(10, 100), lineTo(50, 100), curveTo(60, 100, 70, 90, 70, 80), closePath
  const ops = [0, 10, 100, 1, 50, 100, 2, 60, 100, 70, 90, 70, 80, 4];
  const d = drawOpsToSvgPathData(ops, 1000);
  assert.equal(d, 'M10 900L50 900C60 900 70 910 70 920Z');
});

test('convertPdfBboxToSvg flips PDF bottom-up Y coordinates to SVG top-down', () => {
  const bbox = convertPdfBboxToSvg([68, 285, 781, 888], 1190);
  assert.deepEqual(bbox, {
    minX: 68,
    minY: 302,
    maxX: 781,
    maxY: 905,
  });
});

test('classifyNostalgiaPath routes each spot colour and spatial band to its exact plate layer', () => {
  const crestBounds = { minX: 100, minY: 100, maxX: 800, maxY: 700 };

  const backing = classifyNostalgiaPath('#faf6ee', crestBounds, crestBounds);
  assert.equal(backing.id, 'layer-crest-backing');
  assert.equal(backing.plateTag, 'backing');

  const shadow = classifyNostalgiaPath('#dfd2bf', { minX: 200, minY: 350, maxX: 600, maxY: 420 }, crestBounds);
  assert.equal(shadow.id, 'layer-drop-shadow');
  assert.equal(shadow.plateTag, 'shadow');

  const outerFrame = classifyNostalgiaPath('#1c381d', { minX: 105, minY: 105, maxX: 795, maxY: 695 }, crestBounds);
  assert.equal(outerFrame.id, 'layer-outer-frame');
  assert.equal(outerFrame.plateTag, 'green');

  const nostalgia = classifyNostalgiaPath('#1c381d', { minX: 220, minY: 360, maxX: 660, maxY: 460 }, crestBounds);
  assert.equal(nostalgia.id, 'layer-wordmark-nostalgia');
  assert.equal(nostalgia.plateTag, 'green');

  const ditalia = classifyNostalgiaPath('#7d1416', { minX: 280, minY: 440, maxX: 590, maxY: 510 }, crestBounds);
  assert.equal(ditalia.id, 'layer-wordmark-ditalia');
  assert.equal(ditalia.plateTag, 'burgundy');

  const ribbon = classifyNostalgiaPath('#1c381d', { minX: 260, minY: 560, maxX: 540, maxY: 630 }, crestBounds);
  assert.equal(ribbon.id, 'layer-ribbon-tagline');
  assert.equal(ribbon.plateTag, 'green');

  const village = classifyNostalgiaPath('#0d1306', { minX: 310, minY: 200, maxX: 490, maxY: 290 }, crestBounds);
  assert.equal(village.id, 'layer-tuscan-village-ink');
  assert.equal(village.plateTag, 'ink');
});

test('assembleLayeredSvgFromPaths creates ordered <g> layers and tight viewBox', () => {
  const samplePaths: ExtractedPdfPath[] = [
    {
      d: 'M100 100L800 100L800 700L100 700Z',
      fill: '#FAF6EE',
      fillRule: 'evenodd',
      bbox: { minX: 100, minY: 100, maxX: 800, maxY: 700 },
    },
    {
      d: 'M300 350L500 350L500 420L300 420Z',
      fill: '#1C381D',
      fillRule: 'evenodd',
      bbox: { minX: 300, minY: 350, maxX: 500, maxY: 420 },
    },
    {
      d: 'M320 460L520 460L520 510L320 510Z',
      fill: '#7D1416',
      fillRule: 'evenodd',
      bbox: { minX: 320, minY: 460, maxX: 520, maxY: 510 },
    },
  ];

  const result = assembleLayeredSvgFromPaths(samplePaths, {
    useNostalgiaClassifier: true,
    padding: 20,
  });

  assert.equal(result.pathCount, 3);
  assert.equal(result.layerCount, 3);
  assert.equal(result.viewBox, '80 80 740 640');
  assert.ok(result.svg.includes('id="layer-crest-backing"'));
  assert.ok(result.svg.includes('id="layer-wordmark-nostalgia"'));
  assert.ok(result.svg.includes('id="layer-wordmark-ditalia"'));
  assert.ok(
    result.svg.indexOf('layer-crest-backing') <
      result.svg.indexOf('layer-wordmark-nostalgia')
  );
});
