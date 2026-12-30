import assert from 'node:assert/strict';
import test from 'node:test';
import JSZip from 'jszip';
import {
  buildDualLayerEntriesMetadata,
  countSvgPathPrimitives,
  packageDualLayerZip,
} from './dualLayerExporter';

test('buildDualLayerEntriesMetadata produces numbered svg/ and png/ archive paths', () => {
  const entries = buildDualLayerEntriesMetadata(
    [
      {
        layerId: 'layer-roof',
        label: 'Roofline',
        filename: 'sharon-roofline.svg',
        svg: '<svg viewBox="0 0 100 100"><path d="M0 0L10 10Z"/></svg>',
      },
      {
        layerId: 'layer-word',
        label: 'Wordmark',
        filename: 'sharon-wordmark.svg',
        svg: '<svg viewBox="0 0 100 100"><text x="10" y="20">US</text></svg>',
      },
    ],
    2
  );

  assert.equal(entries.length, 2);
  assert.equal(entries[0].svgPath, 'svg/01-sharon-roofline.svg');
  assert.equal(entries[0].pngPath, 'png/01-sharon-roofline@2x.png');
  assert.equal(entries[1].svgPath, 'svg/02-sharon-wordmark.svg');
  assert.equal(entries[1].pngPath, 'png/02-sharon-wordmark@2x.png');
});

test('packageDualLayerZip writes master SVG, individual SVGs, PNGs, manifest.json, and README.txt', async () => {
  const fakePng = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const entries = buildDualLayerEntriesMetadata(
    [
      {
        layerId: 'layer-1',
        label: 'Crest',
        filename: 'crest.svg',
        svg: '<svg viewBox="0 0 100 100"><path d="M0 0H50V50Z"/></svg>',
      },
    ],
    2
  );
  entries[0].pngBytes = fakePng;

  const built = await packageDualLayerZip(
    'Sharon Kostini',
    'Sharon Kostini',
    '<svg viewBox="0 0 100 100"><g id="layer-1"><path d="M0 0H50V50Z"/></g></svg>',
    entries,
    2
  );

  assert.equal(built.filename, 'sharon-kostini-layers-svg-png-pack.zip');
  assert.equal(built.layerCount, 1);
  assert.equal(built.pngCount, 1);

  const zip = await JSZip.loadAsync(built.bytes);
  assert.ok(zip.file('README.txt'));
  assert.ok(zip.file('manifest.json'));
  assert.ok(zip.file('master/sharon-kostini-layered-master.svg'));
  assert.ok(zip.file('svg/01-crest.svg'));
  assert.ok(zip.file('png/01-crest@2x.png'));

  const manifest = JSON.parse(await zip.file('manifest.json')!.async('string'));
  assert.equal(manifest.layerCount, 1);
  assert.equal(manifest.pngScale, 2);
  assert.equal(manifest.layers[0].hasPng, true);
});

test('countSvgPathPrimitives counts vector shape elements reliably', () => {
  assert.equal(countSvgPathPrimitives(''), 0);
  assert.equal(
    countSvgPathPrimitives('<svg><path d="M0 0"/><circle r="2"/><rect width="3" height="3"/></svg>'),
    3
  );
});
