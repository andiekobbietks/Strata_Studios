import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SHARON_HOUSE_OF_US_LAYER_IDS,
  SHARON_HOUSE_OF_US_SVG,
} from '../data/sharonHouseOfUsSvg';
import {
  HOUSE_OF_US_CHOREOGRAPHY,
  SHARON_KS_CHOREOGRAPHY,
  applyMotionPresetToChoreography,
  applyTimingAndEasingToChoreography,
  buildDynamicChoreographyForLayerIds,
  calculateTonninaFrameStyles,
  evaluateEasing,
  explodeIt,
  generateControllerCodeSnippet,
  generateStandaloneScrollyHtml,
  getFrameBracket,
} from './tonninaScrollEngine';

test('SHARON_HOUSE_OF_US_SVG includes all 8 semantic <g id> groups with evenodd holes and 3 spot hexes', () => {
  assert.equal(SHARON_HOUSE_OF_US_LAYER_IDS.length, 8);
  for (const id of SHARON_HOUSE_OF_US_LAYER_IDS) {
    assert.ok(
      SHARON_HOUSE_OF_US_SVG.includes(`id="${id}"`),
      `Missing expected group id="${id}" in SHARON_HOUSE_OF_US_SVG`
    );
  }
  assert.ok(SHARON_HOUSE_OF_US_SVG.includes('fill-rule="evenodd"'));
  assert.ok(SHARON_HOUSE_OF_US_SVG.includes('#070606'));
  assert.ok(SHARON_HOUSE_OF_US_SVG.includes('#752C2D'));
  assert.ok(SHARON_HOUSE_OF_US_SVG.includes('#BCB1B2'));
});

test('getFrameBracket clamps before first keyframe, interpolates inside, and clamps after last', () => {
  const frames = explodeIt({ tx: -100, ty: 50, scale: 0.8, rotate: -10 }, 400, 1200, 0.2);

  const before = getFrameBracket(0, frames);
  assert.equal(before.clampedBefore, true);
  assert.equal(before.progress, 0);

  const mid = getFrameBracket(800, frames);
  assert.equal(mid.activeKeyframe, 400);
  assert.equal(mid.nextKeyframe, 1200);
  assert.equal(mid.clampedBefore, false);
  assert.equal(mid.clampedAfter, false);
  assert.ok(mid.progress > 0.45 && mid.progress < 0.55);

  const after = getFrameBracket(4200, frames);
  assert.equal(after.clampedAfter, true);
  assert.equal(after.activeKeyframe, 1200);
});

test('calculateTonninaFrameStyles interpolates HOUSE_OF_US from exploded frame 0 to assembled frame 4200', () => {
  const f0 = calculateTonninaFrameStyles(0, HOUSE_OF_US_CHOREOGRAPHY);
  const fMid = calculateTonninaFrameStyles(2100, HOUSE_OF_US_CHOREOGRAPHY);
  const fEnd = calculateTonninaFrameStyles(4200, HOUSE_OF_US_CHOREOGRAPHY);

  assert.equal(f0.progressPct, 0);
  assert.equal(f0.activeChapter.index, '01.');
  assert.ok(f0.styles['#layer-house-roofline'].transform.includes('-148px'));
  assert.ok(f0.styles['#layer-wordmark-house-of-us'].opacity < 0.7);

  // Mid-scroll should have roofline already assembled and rhythm still pending
  assert.equal(fMid.styles['#layer-house-roofline'].transform, 'translate(0px, 0px) scale(1) rotate(0deg)');
  assert.equal(fMid.styles['#layer-house-roofline'].opacity, 1);
  assert.ok(fMid.styles['#layer-wordmark-rhythm-colour'].opacity < 0.9);
  assert.ok(fMid.activeSelectors.includes('#layer-treble-clef'));

  // Final assembled frame locks every single group to identity transform + opacity 1
  assert.equal(fEnd.progressPct, 100);
  assert.equal(fEnd.activeChapter.index, '06.');
  for (const id of SHARON_HOUSE_OF_US_LAYER_IDS) {
    const entry = fEnd.styles[`#${id}`];
    assert.ok(entry, `Missing style for #${id}`);
    assert.equal(entry.transform, 'translate(0px, 0px) scale(1) rotate(0deg)');
    assert.equal(entry.opacity, 1);
    assert.equal(entry.display, 'inline');
  }
});

test('buildDynamicChoreographyForLayerIds generates exploded-to-assembled keyframes for Break Apart IDs', () => {
  const customLayers = [
    { id: 'layer-house-roofline-piece-1', label: 'Roofline Piece 1' },
    { id: 'layer-house-roofline-piece-2', label: 'Roofline Piece 2' },
    { id: 'layer-house-roofline-piece-3', label: 'Roofline Piece 3' },
  ];
  const dynamic = buildDynamicChoreographyForLayerIds(customLayers, 'Break Apart Test');
  assert.equal(dynamic.transitions.length, 3);

  const start = calculateTonninaFrameStyles(0, dynamic);
  const end = calculateTonninaFrameStyles(4200, dynamic);

  for (const layer of customLayers) {
    assert.notEqual(
      start.styles[`#${layer.id}`].transform,
      'translate(0px, 0px) scale(1) rotate(0deg)'
    );
    assert.equal(
      end.styles[`#${layer.id}`].transform,
      'translate(0px, 0px) scale(1) rotate(0deg)'
    );
    assert.equal(end.styles[`#${layer.id}`].opacity, 1);
  }
});

test('generateControllerCodeSnippet targets exact <g id> selectors across all 3 engines', () => {
  const d3Code = generateControllerCodeSnippet('d3-interpolate', HOUSE_OF_US_CHOREOGRAPHY);
  const gsapCode = generateControllerCodeSnippet('gsap-scrolltrigger', HOUSE_OF_US_CHOREOGRAPHY);
  const cssCode = generateControllerCodeSnippet('css-scroll-timeline', SHARON_KS_CHOREOGRAPHY);

  assert.ok(d3Code.includes('interpolateObject'));
  assert.ok(d3Code.includes('#layer-wordmark-house-of-us'));
  assert.ok(d3Code.includes('#layer-treble-clef'));

  assert.ok(gsapCode.includes('gsap.registerPlugin(ScrollTrigger)'));
  assert.ok(gsapCode.includes('#layer-house-roofline'));

  assert.ok(cssCode.includes('animation-timeline: scroll(root block)'));
  assert.ok(cssCode.includes('#layer-monogram-ks'));
  assert.ok(cssCode.includes('@keyframes assemble-layer-monogram-ks'));
});

test('applyMotionPresetToChoreography supports stroke-draw and parallax presets cleanly', () => {
  const explodeRef = applyMotionPresetToChoreography(HOUSE_OF_US_CHOREOGRAPHY, 'explode');
  assert.equal(explodeRef, HOUSE_OF_US_CHOREOGRAPHY);

  const strokeDraw = applyMotionPresetToChoreography(HOUSE_OF_US_CHOREOGRAPHY, 'stroke-draw');
  const sdStart = calculateTonninaFrameStyles(0, strokeDraw);
  const sdEnd = calculateTonninaFrameStyles(4200, strokeDraw);
  assert.ok(sdStart.styles['#layer-house-roofline'].style.includes('stroke-dasharray'));
  assert.ok(sdStart.styles['#layer-house-roofline'].style.includes('stroke-width'));
  assert.ok(sdStart.styles['#layer-house-roofline'].style.includes('fill-opacity: 0.02'));
  assert.ok(sdEnd.styles['#layer-wordmark-rhythm-colour'].style.includes('fill-opacity: 1'));
  assert.ok(!sdEnd.styles['#layer-wordmark-rhythm-colour'].style.includes('stroke-width'));

  const parallax = applyMotionPresetToChoreography(SHARON_KS_CHOREOGRAPHY, 'parallax');
  const pStart = calculateTonninaFrameStyles(0, parallax);
  const pEnd = calculateTonninaFrameStyles(4200, parallax);
  assert.ok(pStart.styles['#layer-accent-frame'].transform.includes('rotate(0deg)'));
  assert.notEqual(
    pStart.styles['#layer-accent-frame'].transform,
    'translate(0px, 0px) scale(1) rotate(0deg)'
  );
  assert.equal(
    pEnd.styles['#layer-accent-frame'].transform,
    'translate(0px, 0px) scale(1) rotate(0deg)'
  );
});

test('generateStandaloneScrollyHtml creates self-contained zero-gradient HTML with embedded SVG and script', () => {
  const strokeDraw = applyMotionPresetToChoreography(HOUSE_OF_US_CHOREOGRAPHY, 'stroke-draw');
  const html = generateStandaloneScrollyHtml(
    strokeDraw,
    SHARON_HOUSE_OF_US_SVG,
    'stroke-draw'
  );

  assert.ok(html.startsWith('<!doctype html>'));
  assert.ok(html.includes('id="layer-house-roofline"'));
  assert.ok(html.includes('Stroke Draw Ink'));
  assert.ok(html.includes('prefers-reduced-motion'));
  assert.ok(html.includes('function interpolateFrames'));
  assert.ok(!html.includes('linear-gradient'));
  assert.ok(!html.includes('radial-gradient'));
  assert.ok(!html.includes('https://unpkg.com'));
  assert.ok(!html.includes('https://cdn.'));
});

test('evaluateEasing and applyTimingAndEasingToChoreography rescale frames, stagger, and export easing metadata', () => {
  assert.equal(evaluateEasing(0, 'linear'), 0);
  assert.equal(evaluateEasing(0.5, 'linear'), 0.5);
  assert.equal(evaluateEasing(1, 'linear'), 1);
  assert.ok(evaluateEasing(0.5, 'ease-out') > 0.8);
  assert.ok(evaluateEasing(0.5, 'ease-in') < 0.2);
  assert.ok(evaluateEasing(0.75, 'spring') > 1.0);

  const custom = applyTimingAndEasingToChoreography(HOUSE_OF_US_CHOREOGRAPHY, {
    easing: 'spring',
    scrollDistancePx: 2800,
    stagger: 1.3,
    speedMultiplier: 1.8,
  });

  assert.equal(custom.totalFrames, 2800);
  assert.equal(custom.easing, 'spring');
  assert.equal(custom.speedMultiplier, 1.8);
  assert.equal(custom.chapters[custom.chapters.length - 1].endFrame, 2800);

  const finalSnap = calculateTonninaFrameStyles(2800, custom);
  assert.equal(finalSnap.progressPct, 100);
  assert.equal(
    finalSnap.styles['#layer-wordmark-rhythm-colour'].transform,
    'translate(0px, 0px) scale(1) rotate(0deg)'
  );

  const gsapCode = generateControllerCodeSnippet('gsap-scrolltrigger', custom, {
    easing: 'spring',
    stagger: 1.3,
  });
  assert.ok(gsapCode.includes('back.out(1.25)'));
  assert.ok(gsapCode.includes('+=2800'));

  const cssCode = generateControllerCodeSnippet('css-scroll-timeline', custom, {
    easing: 'spring',
    stagger: 1.3,
  });
  assert.ok(cssCode.includes('cubic-bezier(0.34, 1.38, 0.64, 1)'));

  const html = generateStandaloneScrollyHtml(custom, SHARON_HOUSE_OF_US_SVG, 'explode');
  assert.ok(html.includes('"easing":"spring"'));
  assert.ok(html.includes('"speedMultiplier":1.8'));
});
