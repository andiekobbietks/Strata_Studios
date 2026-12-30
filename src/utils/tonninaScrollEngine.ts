import { interpolateObject } from 'd3-interpolate';
import { SHARON_HOUSE_OF_US_LAYER_IDS } from '../data/sharonHouseOfUsSvg';

/**
 * Scroll-driven SVG animation engine faithfully modeled after Albino Tonnina's
 * albinotonnina/albinotonnina.com architecture (`calculateStyles.js`,
 * `tickFunction.js`, and `transition-utilities.js`), powered by d3-interpolate.
 */

export type ScrollControllerKind =
  | 'd3-interpolate'
  | 'gsap-scrolltrigger'
  | 'css-scroll-timeline';

export type ScrollyArtworkId = 'house-of-us' | 'sharon-ks' | 'active-canvas';

export type MotionPresetId = 'explode' | 'stroke-draw' | 'parallax';

export const MOTION_PRESET_OPTIONS: Array<{
  id: MotionPresetId;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    id: 'explode',
    label: 'Explode & Assemble',
    shortLabel: 'Explode',
    description: 'Fans each <g id> piece off-axis with rotation and snaps them into registration.',
  },
  {
    id: 'stroke-draw',
    label: 'Stroke Draw Ink',
    shortLabel: 'Stroke Draw',
    description: 'Traces crisp vector contours first, then locks each spot plate fill into full ink.',
  },
  {
    id: 'parallax',
    label: 'Scroll Parallax',
    shortLabel: 'Parallax',
    description: 'Glides layers at staggered depth planes with clean horizontal and vertical drift.',
  },
];

export interface TonninaStyleObject {
  opacity?: number;
  display?: 'inline' | 'block' | 'none';
  tx?: number;
  ty?: number;
  scale?: number;
  rotate?: number;
  strokeDashoffset?: number;
  strokeDasharray?: number;
  strokeWidth?: number;
  fillOpacity?: number;
  blur?: number;
}

export type TonninaKeyframeMap = Record<number, TonninaStyleObject>;

export interface TonninaTransitionEntry {
  selector: string; // e.g. '#layer-house-roofline'
  label: string;
  role: string;
  frames: TonninaKeyframeMap;
}

export interface TonninaChapter {
  index: string; // '01.'..'06.'
  id: string;
  title: string;
  subtitle: string;
  narrative: string;
  startFrame: number;
  endFrame: number;
  focusFrame: number;
  targetIds: string[];
  techniqueLabel: string;
}

export type EasingKind =
  | 'ease-in-out'
  | 'ease-out'
  | 'ease-in'
  | 'linear'
  | 'spring';

export interface TimingControlsConfig {
  easing: EasingKind;
  scrollDistancePx: number;
  stagger: number;
  speedMultiplier: number;
}

export const DEFAULT_TIMING_CONTROLS: TimingControlsConfig = {
  easing: 'ease-in-out',
  scrollDistancePx: 4200,
  stagger: 1,
  speedMultiplier: 1,
};

export const EASING_OPTIONS: Array<{
  id: EasingKind;
  label: string;
  shortLabel: string;
  gsapEase: string;
  cssTiming: string;
}> = [
  {
    id: 'ease-in-out',
    label: 'Ease In-Out',
    shortLabel: 'In-Out',
    gsapEase: 'power2.inOut',
    cssTiming: 'cubic-bezier(0.45, 0, 0.55, 1)',
  },
  {
    id: 'ease-out',
    label: 'Ease Out',
    shortLabel: 'Out',
    gsapEase: 'power2.out',
    cssTiming: 'cubic-bezier(0.16, 1, 0.3, 1)',
  },
  {
    id: 'ease-in',
    label: 'Ease In',
    shortLabel: 'In',
    gsapEase: 'power2.in',
    cssTiming: 'cubic-bezier(0.55, 0, 1, 0.45)',
  },
  {
    id: 'linear',
    label: 'Linear',
    shortLabel: 'Linear',
    gsapEase: 'none',
    cssTiming: 'linear',
  },
  {
    id: 'spring',
    label: 'Spring Settle',
    shortLabel: 'Spring',
    gsapEase: 'back.out(1.25)',
    cssTiming: 'cubic-bezier(0.34, 1.38, 0.64, 1)',
  },
];

export function evaluateEasing(rawT: number, easing: EasingKind = 'ease-in-out'): number {
  const t = Math.max(0, Math.min(1, rawT));
  switch (easing) {
    case 'linear':
      return t;
    case 'ease-out':
      return 1 - Math.pow(1 - t, 3);
    case 'ease-in':
      return t * t * t;
    case 'spring': {
      const c1 = 1.35;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    }
    case 'ease-in-out':
    default:
      return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }
}

export interface TonninaChoreography {
  id: ScrollyArtworkId;
  title: string;
  subtitle: string;
  totalFrames: number;
  easing?: EasingKind;
  speedMultiplier?: number;
  chapters: TonninaChapter[];
  transitions: TonninaTransitionEntry[];
}

export interface ComputedLayerFrameStyle {
  selector: string;
  layerId: string;
  label: string;
  style: string;
  transform: string;
  opacity: number;
  display: 'inline' | 'block' | 'none';
  activeKeyframe: number;
  nextKeyframe: number | null;
  progress: number;
  isActive: boolean;
  isHidden: boolean;
}

export interface TonninaFrameSnapshot {
  currentFrame: number;
  totalFrames: number;
  progressPct: number;
  activeChapter: TonninaChapter;
  styles: Record<string, ComputedLayerFrameStyle>;
  activeSelectors: string[];
}

const DEFAULT_STYLE: Required<
  Pick<TonninaStyleObject, 'opacity' | 'tx' | 'ty' | 'scale' | 'rotate' | 'blur'>
> = {
  opacity: 1,
  tx: 0,
  ty: 0,
  scale: 1,
  rotate: 0,
  blur: 0,
};

// ---------------------------------------------------------------------------
// Tonnina-faithful transition-utilities helpers
// ---------------------------------------------------------------------------

export function translate(tx: number, ty: number): Partial<TonninaStyleObject> {
  return { tx, ty };
}

export function scale(factor: number): Partial<TonninaStyleObject> {
  return { scale: factor };
}

export function rotate(deg: number): Partial<TonninaStyleObject> {
  return { rotate: deg };
}

export function multiple(
  ...parts: Array<Partial<TonninaStyleObject>>
): TonninaStyleObject {
  return Object.assign({}, ...parts);
}

export function appearAt(
  frame: number,
  from: Partial<TonninaStyleObject> = {},
  duration = 420
): TonninaKeyframeMap {
  return {
    [Math.max(0, frame - 1)]: {
      opacity: 0,
      tx: 0,
      ty: 0,
      scale: 1,
      rotate: 0,
      blur: 0,
      ...from,
    },
    [frame + duration]: {
      opacity: 1,
      tx: 0,
      ty: 0,
      scale: 1,
      rotate: 0,
      blur: 0,
    },
  };
}

export function disappearAt(
  frame: number,
  to: Partial<TonninaStyleObject> = {},
  duration = 360
): TonninaKeyframeMap {
  return {
    [Math.max(0, frame)]: {
      opacity: 1,
      tx: 0,
      ty: 0,
      scale: 1,
      rotate: 0,
      blur: 0,
    },
    [frame + duration]: {
      opacity: 0,
      tx: 0,
      ty: 0,
      scale: 1,
      rotate: 0,
      blur: 0,
      ...to,
    },
  };
}

export function explodeIt(
  explodeOffset: { tx: number; ty: number; scale?: number; rotate?: number },
  assembleStartFrame: number,
  assembleEndFrame: number,
  initialOpacity = 0.22
): TonninaKeyframeMap {
  return {
    0: {
      opacity: initialOpacity,
      tx: explodeOffset.tx,
      ty: explodeOffset.ty,
      scale: explodeOffset.scale ?? 0.9,
      rotate: explodeOffset.rotate ?? 0,
      blur: 0,
    },
    [Math.max(1, assembleStartFrame)]: {
      opacity: Math.max(initialOpacity, 0.35),
      tx: explodeOffset.tx * 0.88,
      ty: explodeOffset.ty * 0.88,
      scale: explodeOffset.scale ?? 0.92,
      rotate: (explodeOffset.rotate ?? 0) * 0.78,
      blur: 0,
    },
    [assembleEndFrame]: {
      opacity: 1,
      tx: 0,
      ty: 0,
      scale: 1,
      rotate: 0,
      blur: 0,
    },
  };
}

export function drawStrokes(
  startFrame: number,
  endFrame: number,
  dashLength = 2400
): TonninaKeyframeMap {
  return {
    0: {
      opacity: 0,
      strokeDasharray: dashLength,
      strokeDashoffset: dashLength,
      tx: 0,
      ty: 0,
      scale: 1,
      rotate: 0,
    },
    [Math.max(1, startFrame)]: {
      opacity: 0.95,
      strokeDasharray: dashLength,
      strokeDashoffset: dashLength,
      tx: 0,
      ty: 0,
      scale: 1,
      rotate: 0,
    },
    [endFrame]: {
      opacity: 1,
      strokeDasharray: dashLength,
      strokeDashoffset: 0,
      tx: 0,
      ty: 0,
      scale: 1,
      rotate: 0,
    },
  };
}

/**
 * Resolves the active keyframe and next keyframe bracketing `currentFrame`.
 * Mirrors Albino Tonnina's `getFrame()` helper.
 */
export function getFrameBracket(
  currentFrame: number,
  keyframeMap: TonninaKeyframeMap,
  easing: EasingKind = 'ease-in-out'
): {
  activeKeyframe: number;
  nextKeyframe: number | null;
  progress: number;
  clampedBefore: boolean;
  clampedAfter: boolean;
} {
  const sorted = Object.keys(keyframeMap)
    .map(Number)
    .filter((n) => Number.isFinite(n))
    .sort((a, b) => a - b);

  if (sorted.length === 0) {
    return {
      activeKeyframe: 0,
      nextKeyframe: null,
      progress: 0,
      clampedBefore: true,
      clampedAfter: true,
    };
  }

  if (currentFrame <= sorted[0]) {
    return {
      activeKeyframe: sorted[0],
      nextKeyframe: sorted.length > 1 ? sorted[1] : null,
      progress: 0,
      clampedBefore: true,
      clampedAfter: false,
    };
  }

  const last = sorted[sorted.length - 1];
  if (currentFrame >= last) {
    return {
      activeKeyframe: last,
      nextKeyframe: null,
      progress: 1,
      clampedBefore: false,
      clampedAfter: true,
    };
  }

  for (let i = 0; i < sorted.length - 1; i++) {
    const start = sorted[i];
    const end = sorted[i + 1];
    if (currentFrame >= start && currentFrame <= end) {
      const span = end - start;
      const raw = span > 0 ? (currentFrame - start) / span : 1;
      const eased = evaluateEasing(raw, easing);
      return {
        activeKeyframe: start,
        nextKeyframe: end,
        progress: eased,
        clampedBefore: false,
        clampedAfter: false,
      };
    }
  }

  return {
    activeKeyframe: last,
    nextKeyframe: null,
    progress: 1,
    clampedBefore: false,
    clampedAfter: true,
  };
}

function normalizeStyleObject(
  input: TonninaStyleObject
): Required<Pick<TonninaStyleObject, 'opacity' | 'tx' | 'ty' | 'scale' | 'rotate' | 'blur'>> & {
  strokeDasharray?: number;
  strokeDashoffset?: number;
  strokeWidth?: number;
  fillOpacity?: number;
} {
  return {
    opacity: input.opacity ?? DEFAULT_STYLE.opacity,
    tx: input.tx ?? DEFAULT_STYLE.tx,
    ty: input.ty ?? DEFAULT_STYLE.ty,
    scale: input.scale ?? DEFAULT_STYLE.scale,
    rotate: input.rotate ?? DEFAULT_STYLE.rotate,
    blur: input.blur ?? DEFAULT_STYLE.blur,
    ...(input.strokeDasharray !== undefined
      ? { strokeDasharray: input.strokeDasharray }
      : {}),
    ...(input.strokeDashoffset !== undefined
      ? { strokeDashoffset: input.strokeDashoffset }
      : {}),
    ...(input.strokeWidth !== undefined
      ? { strokeWidth: input.strokeWidth }
      : {}),
    ...(input.fillOpacity !== undefined
      ? { fillOpacity: input.fillOpacity }
      : {}),
  };
}

function roundNum(value: number, precision = 2): number {
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
}

/**
 * Core Albino Tonnina `calculateStyles()` port powered by `d3-interpolate`'s
 * `interpolateObject`. Forces `display: none` when `opacity === 0` so hidden
 * layers never block hit-testing or waste compositor passes.
 */
export function calculateTonninaFrameStyles(
  currentFrame: number,
  choreography: TonninaChoreography,
  easingOverride?: EasingKind
): TonninaFrameSnapshot {
  const clampedFrame = Math.max(0, Math.min(choreography.totalFrames, currentFrame));
  const activeEasing = easingOverride ?? choreography.easing ?? 'ease-in-out';
  const styles: Record<string, ComputedLayerFrameStyle> = {};
  const activeSelectors: string[] = [];

  for (const entry of choreography.transitions) {
    const bracket = getFrameBracket(clampedFrame, entry.frames, activeEasing);
    const startObj = normalizeStyleObject(entry.frames[bracket.activeKeyframe] ?? {});
    const endObj =
      bracket.nextKeyframe !== null && !bracket.clampedBefore
        ? normalizeStyleObject(entry.frames[bracket.nextKeyframe] ?? {})
        : startObj;

    const interpolated =
      bracket.nextKeyframe !== null && !bracket.clampedBefore && !bracket.clampedAfter
        ? interpolateObject(startObj, endObj)(bracket.progress)
        : startObj;

    const opacity = Math.max(0, Math.min(1, roundNum(interpolated.opacity, 3)));
    const tx = roundNum(interpolated.tx, 2);
    const ty = roundNum(interpolated.ty, 2);
    const sc = roundNum(interpolated.scale, 3);
    const rot = roundNum(interpolated.rotate, 2);
    const blur = Math.max(0, roundNum(interpolated.blur, 2));

    const isHidden = opacity <= 0.002;
    const display: 'inline' | 'none' = isHidden ? 'none' : 'inline';
    const transform = `translate(${tx}px, ${ty}px) scale(${sc}) rotate(${rot}deg)`;

    const cssParts = [
      `opacity: ${opacity}`,
      `display: ${display}`,
      `transform: ${transform}`,
      `transform-box: fill-box`,
      `transform-origin: center center`,
    ];

    if (
      interpolated.strokeDasharray !== undefined &&
      interpolated.strokeDashoffset !== undefined
    ) {
      cssParts.push(`stroke-dasharray: ${roundNum(interpolated.strokeDasharray, 1)}px`);
      cssParts.push(`stroke-dashoffset: ${roundNum(interpolated.strokeDashoffset, 1)}px`);
    }

    if (interpolated.strokeWidth !== undefined && interpolated.strokeWidth > 0.05) {
      cssParts.push(`stroke: #070606`);
      cssParts.push(`stroke-width: ${roundNum(interpolated.strokeWidth, 2)}px`);
      cssParts.push(`stroke-linecap: round`);
      cssParts.push(`stroke-linejoin: round`);
    }

    if (interpolated.fillOpacity !== undefined) {
      cssParts.push(`fill-opacity: ${Math.max(0, Math.min(1, roundNum(interpolated.fillOpacity, 3)))}`);
    }

    if (blur > 0.05) {
      cssParts.push(`filter: blur(${blur}px)`);
    }

    const layerId = entry.selector.replace(/^#/, '');
    const isActive = !bracket.clampedBefore && !bracket.clampedAfter;
    if (isActive) {
      activeSelectors.push(entry.selector);
    }

    styles[entry.selector] = {
      selector: entry.selector,
      layerId,
      label: entry.label,
      style: cssParts.join('; ') + ';',
      transform,
      opacity,
      display,
      activeKeyframe: bracket.activeKeyframe,
      nextKeyframe: bracket.nextKeyframe,
      progress: roundNum(bracket.progress, 3),
      isActive,
      isHidden,
    };
  }

  const activeChapter =
    choreography.chapters.find(
      (ch) => clampedFrame >= ch.startFrame && clampedFrame <= ch.endFrame
    ) ?? choreography.chapters[choreography.chapters.length - 1];

  return {
    currentFrame: Math.round(clampedFrame),
    totalFrames: choreography.totalFrames,
    progressPct:
      choreography.totalFrames > 0
        ? Math.round((clampedFrame / choreography.totalFrames) * 1000) / 10
        : 100,
    activeChapter,
    styles,
    activeSelectors,
  };
}

/**
 * Mirrors Albino Tonnina's `tickFunction.js` DOM safeguard: strips inherited
 * opacity/display styles from `<stop>` descendants inside SVG gradients so
 * group transitions never break vector fills.
 */
export function applyTonninaStylesToSvgRoot(
  svgRoot: SVGElement | null,
  snapshot: TonninaFrameSnapshot
): void {
  if (!svgRoot) return;
  for (const [selector, computed] of Object.entries(snapshot.styles)) {
    const safeId = selector.replace(/^#/, '');
    const el = svgRoot.querySelector(`[id="${safeId}"]`) as SVGElement | null;
    if (!el) continue;

    el.setAttribute('style', computed.style);

    // Preserve gradient stop elements as in albinotonnina.com tickFunction.js
    const gradientStops = el.querySelectorAll('linearGradient stop, radialGradient stop');
    gradientStops.forEach((stop) => {
      stop.removeAttribute('display');
    });
  }
}

// ---------------------------------------------------------------------------
// Choreography 1: Sharon's Most Recent Logo — "THE HOUSE OF US · Rhythm x COLOUR"
// ---------------------------------------------------------------------------

export const HOUSE_OF_US_CHOREOGRAPHY: TonninaChoreography = {
  id: 'house-of-us',
  title: 'THE HOUSE OF US · Rhythm x COLOUR',
  subtitle: '8 exact cubic Bezier <g id="..."> layers from Sharon’s uploaded 9-sheet PDF',
  totalFrames: 4200,
  chapters: [
    {
      index: '01.',
      id: 'scattered-fragments',
      title: 'Exploded Single-DOM Stage',
      subtitle: 'Every separated <g id="..."> group stays targetable inside one <svg>',
      narrative:
        'Strata extracted all 140 cubic Bezier subpaths from Sheet 1 into 8 semantic groups with preserved even-odd compound holes. At frame 0, d3-interpolate fans each piece off-axis while keeping every element inside one clean SVG DOM tree.',
      startFrame: 0,
      endFrame: 699,
      focusFrame: 0,
      targetIds: [...SHARON_HOUSE_OF_US_LAYER_IDS],
      techniqueLabel: 'explodeIt() · fill-rule: evenodd',
    },
    {
      index: '02.',
      id: 'house-roofline',
      title: 'Architectural Roofline & Windows',
      subtitle: 'The structural crest locks to center first as the anchor',
      narrative:
        'The compound roofline path—containing 4 transparent windowpane holes—descends into registration using interpolated translate() and scale() values calculated strictly on each scroll tick.',
      startFrame: 700,
      endFrame: 1399,
      focusFrame: 1120,
      targetIds: ['layer-house-roofline', 'layer-wordmark-the'],
      techniqueLabel: 'translate() + scale() lock-in',
    },
    {
      index: '03.',
      id: 'display-wordmark',
      title: 'Display Serif Lockup · HOUSE OF US',
      subtitle: 'Crisp vector typography settles with zero raster blur',
      narrative:
        'HOUSE OF US and the micro THE bars glide horizontally into optical alignment beneath the roofline. Even at 4K zoom, every serif bracket and counter stays razor-sharp because it is live vector geometry.',
      startFrame: 1400,
      endFrame: 2099,
      focusFrame: 1850,
      targetIds: ['layer-wordmark-house-of-us', 'layer-wordmark-the'],
      techniqueLabel: 'd3.interpolateObject() keyframes',
    },
    {
      index: '04.',
      id: 'musical-treble',
      title: 'Treble Clef & Musical Notes',
      subtitle: 'Rotated off-axis calligraphy springs into rhythm',
      narrative:
        'The right-hand treble clef group pivots from a 18° arc into upright balance alongside the tagline flourishes, demonstrating independent per-group rotate() choreography without splitting into separate image files.',
      startFrame: 2100,
      endFrame: 2799,
      focusFrame: 2520,
      targetIds: ['layer-treble-clef', 'layer-tagline-flourishes'],
      techniqueLabel: 'rotate() + stagger delay',
    },
    {
      index: '05.',
      id: 'spot-plates',
      title: 'Crimson Brush & Warm Stone Relief',
      subtitle: 'Spot-colour ink plates register beneath the black keyline',
      narrative:
        'The two print separation plates—Deep Crimson (#752C2D) and Warm Stone (#BCB1B2)—slide into exact register behind the #070606 obsidian ink layer, recreating screenprint registration live in the browser.',
      startFrame: 2800,
      endFrame: 3549,
      focusFrame: 3250,
      targetIds: ['layer-crimson-brush', 'layer-stone-relief'],
      techniqueLabel: 'multi-plate ink registration',
    },
    {
      index: '06.',
      id: 'final-master',
      title: 'Rhythm x COLOUR · Assembled Master',
      subtitle: 'All 8 groups locked at translate(0, 0) scale(1) rotate(0deg)',
      narrative:
        'The lower script and spaced serif tagline rise into place to complete the exact uploaded logo lockup. Open this SVG in Strata Layers to Break Apart any individual glyph, delete stray flecks, and re-export.',
      startFrame: 3550,
      endFrame: 4200,
      focusFrame: 4200,
      targetIds: ['layer-wordmark-rhythm-colour'],
      techniqueLabel: 'assembled · Break Apart ready',
    },
  ],
  transitions: [
    {
      selector: '#layer-stone-relief',
      label: 'Warm Stone Relief (#BCB1B2)',
      role: 'Spot Plate 3',
      frames: explodeIt({ tx: 165, ty: -92, scale: 0.86, rotate: 9 }, 2680, 3460, 0.24),
    },
    {
      selector: '#layer-crimson-brush',
      label: 'Deep Crimson Brush (#752C2D)',
      role: 'Spot Plate 2',
      frames: explodeIt({ tx: -145, ty: 88, scale: 0.9, rotate: -7 }, 2420, 3260, 0.3),
    },
    {
      selector: '#layer-house-roofline',
      label: 'House Roofline & Windows',
      role: 'Architectural Crest',
      frames: explodeIt({ tx: 22, ty: -148, scale: 0.82, rotate: -5 }, 220, 1080, 0.48),
    },
    {
      selector: '#layer-wordmark-the',
      label: 'Wordmark: THE',
      role: 'Micro Upper Bars',
      frames: explodeIt({ tx: -115, ty: -120, scale: 0.84, rotate: 11 }, 560, 1340, 0.32),
    },
    {
      selector: '#layer-wordmark-house-of-us',
      label: 'Wordmark: HOUSE OF US',
      role: 'Primary Display Ink',
      frames: explodeIt({ tx: -158, ty: 16, scale: 0.92, rotate: -2 }, 980, 1920, 0.56),
    },
    {
      selector: '#layer-treble-clef',
      label: 'Treble Clef & Musical Notes',
      role: 'Musical Emblem',
      frames: explodeIt({ tx: 162, ty: -48, scale: 0.84, rotate: 18 }, 1680, 2600, 0.45),
    },
    {
      selector: '#layer-tagline-flourishes',
      label: 'Tagline Flourishes',
      role: 'Accent Marks',
      frames: explodeIt({ tx: -42, ty: 118, scale: 0.88, rotate: -10 }, 1960, 2780, 0.25),
    },
    {
      selector: '#layer-wordmark-rhythm-colour',
      label: 'Wordmark: Rhythm x COLOUR',
      role: 'Signature Script',
      frames: explodeIt({ tx: 0, ty: 146, scale: 0.9, rotate: 3 }, 3100, 4050, 0.38),
    },
  ],
};

// ---------------------------------------------------------------------------
// Choreography 2: Sharon Kostini — KS Monogram & Wordmark
// ---------------------------------------------------------------------------

export const SHARON_KS_CHOREOGRAPHY: TonninaChoreography = {
  id: 'sharon-ks',
  title: 'Sharon Kostini · KS Monogram',
  subtitle: 'Editorial architectural frame, interlocking KS & champagne gold rule',
  totalFrames: 4200,
  chapters: [
    {
      index: '01.',
      id: 'ks-exploded',
      title: 'Separated Editorial Layers',
      subtitle: 'Frame, foil rule, monogram, and wordmark in one DOM',
      narrative:
        'Each architectural piece of the Sharon Kostini mark holds its own spot-colour <g id="..."> wrapper so scroll triggers can sequence metals, frames, and ink independently.',
      startFrame: 0,
      endFrame: 839,
      focusFrame: 0,
      targetIds: [
        'layer-accent-frame',
        'layer-divider-rule',
        'layer-monogram-ks',
        'layer-wordmark-sharon',
        'layer-wordmark-kostini',
      ],
      techniqueLabel: 'explodeIt() · 5 layers',
    },
    {
      index: '02.',
      id: 'ks-frame',
      title: 'Burnt Sienna Gallery Frame',
      subtitle: 'Double-hairline border frames the stage first',
      narrative:
        'The #9E5A27 Shade of Beauty architectural rectangle scales smoothly into exact proportion before any typographic ink lands inside it.',
      startFrame: 840,
      endFrame: 1679,
      focusFrame: 1320,
      targetIds: ['layer-accent-frame'],
      techniqueLabel: 'scale() + opacity ramp',
    },
    {
      index: '03.',
      id: 'ks-monogram',
      title: 'Interlocking KS Serif Monogram',
      subtitle: 'Compound cubic Bezier sculpture locks to center',
      narrative:
        'Jet Obsidian (#0B0B0B) compound curves drop gently into the gallery frame without pixelation, maintaining crisp serif terminals at any viewport width.',
      startFrame: 1680,
      endFrame: 2519,
      focusFrame: 2200,
      targetIds: ['layer-monogram-ks'],
      techniqueLabel: 'translate() + settle',
    },
    {
      index: '04.',
      id: 'ks-gold-rule',
      title: 'Champagne Gold Foil Rule',
      subtitle: 'Hot-foil hairline & centered diamond bisect the mark',
      narrative:
        'The metallic #D6B46C hairline divider slides laterally into equilibrium beneath the monogram, visually separating emblem from typography.',
      startFrame: 2520,
      endFrame: 3359,
      focusFrame: 3000,
      targetIds: ['layer-divider-rule'],
      techniqueLabel: 'axis-aligned slide',
    },
    {
      index: '05.',
      id: 'ks-wordmark',
      title: 'SHARON KOSTINI Wordmark',
      subtitle: 'First & last names converge from opposing flanks',
      narrative:
        'Because SHARON and KOSTINI live in distinct <g id="..."> nodes, each name can glide in from opposite edges and click together cleanly.',
      startFrame: 3360,
      endFrame: 4200,
      focusFrame: 4200,
      targetIds: ['layer-wordmark-sharon', 'layer-wordmark-kostini'],
      techniqueLabel: 'dual-flank lockup',
    },
  ],
  transitions: [
    {
      selector: '#layer-accent-frame',
      label: 'Burnt Sienna Frame (#9E5A27)',
      role: 'Plate 3 · Border',
      frames: explodeIt({ tx: 0, ty: 0, scale: 1.14, rotate: 0 }, 300, 1280, 0.35),
    },
    {
      selector: '#layer-monogram-ks',
      label: 'Interlocking KS Monogram',
      role: 'Plate 1 · Emblem',
      frames: explodeIt({ tx: 0, ty: -90, scale: 0.85, rotate: -6 }, 1180, 2240, 0.45),
    },
    {
      selector: '#layer-divider-rule',
      label: 'Champagne Gold Rule (#D6B46C)',
      role: 'Plate 4 · Foil',
      frames: explodeIt({ tx: 140, ty: 44, scale: 0.72, rotate: 0 }, 2040, 2980, 0.25),
    },
    {
      selector: '#layer-wordmark-sharon',
      label: 'Wordmark: SHARON',
      role: 'Plate 2 · Ink',
      frames: explodeIt({ tx: -165, ty: 82, scale: 0.92, rotate: -2 }, 2760, 3860, 0.35),
    },
    {
      selector: '#layer-wordmark-kostini',
      label: 'Wordmark: KOSTINI',
      role: 'Plate 2 · Ink',
      frames: explodeIt({ tx: 165, ty: 82, scale: 0.92, rotate: 2 }, 2940, 4080, 0.35),
    },
  ],
};

// ---------------------------------------------------------------------------
// Choreography 3: Dynamic Builder for ANY Active Strata Canvas (incl. Break Apart)
// ---------------------------------------------------------------------------

export function buildDynamicChoreographyForLayerIds(
  layers: Array<{ id: string; label?: string; role?: string }>,
  brandTitle = 'Active Strata Canvas'
): TonninaChoreography {
  const safeLayers =
    layers.length > 0
      ? layers
      : [{ id: 'layer-root', label: 'Vector Layer', role: 'Primary Ink' }];
  const totalFrames = 4200;
  const count = safeLayers.length;

  const transitions: TonninaTransitionEntry[] = safeLayers.map((layer, idx) => {
    const angle = (idx / Math.max(1, count)) * Math.PI * 2;
    const radius = 120 + (idx % 3) * 28;
    const tx = Math.round(Math.cos(angle) * radius);
    const ty = Math.round(Math.sin(angle) * radius * 0.72);
    const rotateDeg = idx % 2 === 0 ? -8 - (idx % 4) * 3 : 8 + (idx % 4) * 3;
    const bandStart = Math.round((idx / count) * 2600) + 120;
    const bandEnd = Math.min(totalFrames - 80, bandStart + 1250);
    return {
      selector: `#${layer.id}`,
      label: layer.label || layer.id,
      role: layer.role || `Layer ${idx + 1}`,
      frames: explodeIt({ tx, ty, scale: 0.88, rotate: rotateDeg }, bandStart, bandEnd, 0.3),
    };
  });

  const chapters: TonninaChapter[] = [
    {
      index: '01.',
      id: 'dyn-explode',
      title: `Exploded ${count} <g id> Layers`,
      subtitle: 'Auto-generated from your live Strata workspace',
      narrative:
        'Every visible layer group—including pieces separated using Break Apart—automatically receives its own radial explode vector and scroll keyframe range.',
      startFrame: 0,
      endFrame: 1049,
      focusFrame: 0,
      targetIds: safeLayers.map((l) => l.id),
      techniqueLabel: `${count} live targets`,
    },
    {
      index: '02.',
      id: 'dyn-early',
      title: 'Primary Structure Locks In',
      subtitle: 'First wave of separated SVG layers converges',
      narrative:
        'Groups at the top of the stack settle into center first so visitors establish silhouette and proportion early in the scroll.',
      startFrame: 1050,
      endFrame: 2099,
      focusFrame: 1700,
      targetIds: safeLayers.slice(0, Math.ceil(count / 2)).map((l) => l.id),
      techniqueLabel: 'staggered assemble',
    },
    {
      index: '03.',
      id: 'dyn-late',
      title: 'Accents & Sub-Layers Register',
      subtitle: 'Fine details and Break-Apart pieces glide home',
      narrative:
        'Remaining glyphs, flourishes, or spot plates resolve rotation and scale while staying inside one lightweight SVG DOM tree.',
      startFrame: 2100,
      endFrame: 3249,
      focusFrame: 2800,
      targetIds: safeLayers.slice(Math.ceil(count / 2)).map((l) => l.id),
      techniqueLabel: 'rotate() → 0deg',
    },
    {
      index: '04.',
      id: 'dyn-master',
      title: 'Assembled Master Artwork',
      subtitle: 'Ready to export as a Layered SVG (.svg)',
      narrative:
        'Every layer has returned to translate(0, 0) scale(1) rotate(0deg). Export Layered SVG to copy these exact IDs into GSAP ScrollTrigger, d3-interpolate, or CSS scroll().',
      startFrame: 3250,
      endFrame: totalFrames,
      focusFrame: totalFrames,
      targetIds: safeLayers.map((l) => l.id),
      techniqueLabel: 'translate(0, 0) locked',
    },
  ];

  return {
    id: 'active-canvas',
    title: brandTitle,
    subtitle: `${count} live targetable <g id="..."> layers from your active Strata canvas`,
    totalFrames,
    chapters,
    transitions,
  };
}

// ---------------------------------------------------------------------------
// Production Front-End Code Snippet Generators
// ---------------------------------------------------------------------------

export function generateControllerCodeSnippet(
  controller: ScrollControllerKind,
  choreography: TonninaChoreography,
  timing?: Partial<TimingControlsConfig>
): string {
  const entries = choreography.transitions.slice(0, 8);
  const safeName = choreography.title.replace(/[^a-zA-Z0-9 ]+/g, '').trim() || 'StrataLogo';
  const activeEasing = timing?.easing ?? choreography.easing ?? 'ease-in-out';
  const easingMeta =
    EASING_OPTIONS.find((e) => e.id === activeEasing) ?? EASING_OPTIONS[0];
  const staggerFactor = timing?.stagger ?? 1;

  if (controller === 'd3-interpolate') {
    const blocks = entries
      .map((entry) => {
        const f0 = entry.frames[0] ?? {};
        const keys = Object.keys(entry.frames).map(Number).sort((a, b) => a - b);
        const fStart = keys[1] ?? 400;
        const fEnd = keys[keys.length - 1] ?? choreography.totalFrames;
        return `  '#${entry.selector.replace(/^#/, '')}': {
    0: { opacity: ${f0.opacity ?? 0.3}, tx: ${f0.tx ?? 0}, ty: ${f0.ty ?? 0}, scale: ${f0.scale ?? 0.9}, rotate: ${f0.rotate ?? 0} },
    ${fStart}: { opacity: 0.45, tx: ${Math.round((f0.tx ?? 0) * 0.85)}, ty: ${Math.round((f0.ty ?? 0) * 0.85)}, scale: ${f0.scale ?? 0.92}, rotate: ${Math.round((f0.rotate ?? 0) * 0.75)} },
    ${fEnd}: { opacity: 1, tx: 0, ty: 0, scale: 1, rotate: 0 },
  }`;
      })
      .join(',\n');

    return `// ${safeName} — Albino Tonnina Engine (d3-interpolate · ${easingMeta.label})
import { interpolateObject } from 'd3-interpolate';

const EASING = '${activeEasing}';
const transitions = {
${blocks}
};

function ease(raw) {
  const t = Math.max(0, Math.min(1, raw));
  if (EASING === 'linear') return t;
  if (EASING === 'ease-out') return 1 - Math.pow(1 - t, 3);
  if (EASING === 'ease-in') return t * t * t;
  if (EASING === 'spring') return 1 + 2.35 * Math.pow(t - 1, 3) + 1.35 * Math.pow(t - 1, 2);
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function onScrollTick(frame) {
  for (const [selector, keyframes] of Object.entries(transitions)) {
    const el = document.querySelector(selector);
    if (!el) continue;
    const keys = Object.keys(keyframes).map(Number).sort((a, b) => a - b);
    const start = keys.findLast((k) => k <= frame) ?? keys[0];
    const end = keys.find((k) => k > frame) ?? keys[keys.length - 1];
    const t = end === start ? 1 : ease((frame - start) / (end - start));
    const s = interpolateObject(keyframes[start], keyframes[end])(t);

    el.style.opacity = String(s.opacity);
    el.style.display = s.opacity === 0 ? 'none' : 'inline';
    el.style.transform = \`translate(\${s.tx}px, \${s.ty}px) scale(\${s.scale}) rotate(\${s.rotate}deg)\`;
  }
}

window.addEventListener('scroll', () => {
  requestAnimationFrame(() => onScrollTick(window.scrollY));
}, { passive: true });`;
  }

  if (controller === 'gsap-scrolltrigger') {
    const tweens = entries
      .map((entry, idx) => {
        const f0 = entry.frames[0] ?? {};
        const offset = (idx * 0.08 * staggerFactor).toFixed(2);
        return `  .from('${entry.selector}', {
    x: ${f0.tx ?? 0},
    y: ${f0.ty ?? 0},
    scale: ${f0.scale ?? 0.9},
    rotation: ${f0.rotate ?? 0},
    opacity: ${f0.opacity ?? 0.25},
    transformOrigin: 'center center',
    ease: '${easingMeta.gsapEase}',
  }, ${offset})`;
      })
      .join('\n');

    return `// ${safeName} — GSAP ScrollTrigger (${easingMeta.label} · ${choreography.totalFrames}px track)
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

gsap.timeline({
  scrollTrigger: {
    trigger: '#strata-scroll-track',
    start: 'top top',
    end: '+=${choreography.totalFrames}',
    scrub: 0.6,
    pin: '#strata-svg-stage',
  },
})
${tweens};`;
  }

  // Native CSS Scroll-Driven Animations
  const rules = entries
    .map((entry, idx) => {
      const f0 = entry.frames[0] ?? {};
      const id = entry.selector.replace(/^#/, '');
      const rangeStart = Math.min(72, Math.round(idx * 8 * staggerFactor));
      const rangeEnd = Math.min(100, rangeStart + 36);
      return `${entry.selector} {
  transform-box: fill-box;
  transform-origin: center center;
  animation: assemble-${id} ${easingMeta.cssTiming} both;
  animation-timeline: scroll(root block);
  animation-range: ${rangeStart}% ${rangeEnd}%;
}

@keyframes assemble-${id} {
  from {
    opacity: ${f0.opacity ?? 0.3};
    transform: translate(${f0.tx ?? 0}px, ${f0.ty ?? 0}px) scale(${f0.scale ?? 0.9}) rotate(${f0.rotate ?? 0}deg);
  }
  to {
    opacity: 1;
    transform: translate(0px, 0px) scale(1) rotate(0deg);
  }
}`;
    })
    .join('\n\n');

  return `/* ${safeName} — Native CSS animation-timeline: scroll() (${easingMeta.label}) */
${rules}`;
}

// ---------------------------------------------------------------------------
// Motion Preset Choreography Transformer
// ---------------------------------------------------------------------------

export function applyMotionPresetToChoreography(
  base: TonninaChoreography,
  preset: MotionPresetId
): TonninaChoreography {
  if (preset === 'explode') return base;

  const total = base.totalFrames;
  const count = Math.max(1, base.transitions.length);

  if (preset === 'stroke-draw') {
    const transitions: TonninaTransitionEntry[] = base.transitions.map((entry, idx) => {
      const span = Math.round(total * 0.42);
      const maxStart = Math.max(120, total - span - 160);
      const start = count === 1 ? 120 : Math.round((idx / (count - 1)) * maxStart);
      const drawEnd = Math.min(total - 120, start + Math.round(span * 0.72));
      const fillEnd = Math.min(total, start + span);
      const dashLen = 1800;

      return {
        ...entry,
        frames: {
          0: {
            opacity: 0.14,
            tx: 0,
            ty: 0,
            scale: 0.985,
            rotate: 0,
            strokeDasharray: dashLen,
            strokeDashoffset: dashLen,
            strokeWidth: 1.65,
            fillOpacity: 0.02,
          },
          [Math.max(1, start)]: {
            opacity: 0.92,
            tx: 0,
            ty: 0,
            scale: 0.99,
            rotate: 0,
            strokeDasharray: dashLen,
            strokeDashoffset: dashLen,
            strokeWidth: 1.65,
            fillOpacity: 0.04,
          },
          [drawEnd]: {
            opacity: 1,
            tx: 0,
            ty: 0,
            scale: 1,
            rotate: 0,
            strokeDasharray: dashLen,
            strokeDashoffset: 0,
            strokeWidth: 1.15,
            fillOpacity: 0.25,
          },
          [fillEnd]: {
            opacity: 1,
            tx: 0,
            ty: 0,
            scale: 1,
            rotate: 0,
            strokeDasharray: dashLen,
            strokeDashoffset: 0,
            strokeWidth: 0,
            fillOpacity: 1,
          },
        },
      };
    });

    return {
      ...base,
      subtitle: `${base.subtitle} · Stroke Draw Ink preset`,
      chapters: base.chapters.map((ch, idx) => ({
        ...ch,
        techniqueLabel:
          idx === 0
            ? 'stroke-dashoffset draw'
            : idx === base.chapters.length - 1
              ? 'fill-opacity → 1 locked'
              : 'outline trace → ink fill',
      })),
      transitions,
    };
  }

  // 'parallax': smooth multi-plane depth drift without aggressive rotation
  const transitions: TonninaTransitionEntry[] = base.transitions.map((entry, idx) => {
    const depth = (idx + 1) / count;
    const ty = Math.round((idx % 2 === 0 ? -1 : 1) * (46 + depth * 112));
    const tx = Math.round(((idx % 3) - 1) * (24 + depth * 36));
    const startScale = roundNum(0.92 + depth * 0.14, 2);
    const start = Math.round((idx / count) * total * 0.56) + 80;
    const end = Math.min(total, start + Math.round(total * 0.42));

    return {
      ...entry,
      frames: {
        0: {
          opacity: roundNum(0.24 + (1 - depth) * 0.28, 2),
          tx,
          ty,
          scale: startScale,
          rotate: 0,
          blur: 0,
        },
        [Math.max(1, start)]: {
          opacity: roundNum(0.45 + (1 - depth) * 0.2, 2),
          tx: roundNum(tx * 0.72, 1),
          ty: roundNum(ty * 0.72, 1),
          scale: roundNum(1 + (startScale - 1) * 0.65, 3),
          rotate: 0,
          blur: 0,
        },
        [end]: {
          opacity: 1,
          tx: 0,
          ty: 0,
          scale: 1,
          rotate: 0,
          blur: 0,
        },
      },
    };
  });

  return {
    ...base,
    subtitle: `${base.subtitle} · Scroll Parallax preset`,
    chapters: base.chapters.map((ch, idx) => ({
      ...ch,
      techniqueLabel:
        idx === 0
          ? 'multi-plane parallax'
          : idx === base.chapters.length - 1
            ? 'depth planes aligned'
            : 'staggered depth drift',
    })),
    transitions,
  };
}

/**
 * Rescales scroll distance, layer reveal stagger, easing curve, and auto-play
 * speed multiplier cleanly while preserving frame 0 exploded state and final
 * locked registration at `totalFrames`.
 */
export function applyTimingAndEasingToChoreography(
  choreography: TonninaChoreography,
  timing: TimingControlsConfig
): TonninaChoreography {
  const safeTotal = Math.max(1200, Math.min(10000, Math.round(timing.scrollDistancePx)));
  const safeStagger = Math.max(0.2, Math.min(1.6, timing.stagger));
  const safeSpeed = Math.max(0.4, Math.min(3, timing.speedMultiplier));
  const baseTotal = Math.max(1, choreography.totalFrames);
  const ratio = safeTotal / baseTotal;

  const chapters: TonninaChapter[] = choreography.chapters.map((ch, idx) => {
    const isLast = idx === choreography.chapters.length - 1;
    const startFrame = idx === 0 ? 0 : Math.round(ch.startFrame * ratio);
    const endFrame = isLast ? safeTotal : Math.max(startFrame + 1, Math.round(ch.endFrame * ratio));
    const focusFrame = isLast
      ? safeTotal
      : Math.max(startFrame, Math.min(endFrame, Math.round(ch.focusFrame * ratio)));
    return { ...ch, startFrame, endFrame, focusFrame };
  });

  const transitions: TonninaTransitionEntry[] = choreography.transitions.map((entry) => {
    const sortedKeys = Object.keys(entry.frames)
      .map(Number)
      .filter(Number.isFinite)
      .sort((a, b) => a - b);

    if (sortedKeys.length < 2) return entry;

    const firstKey = sortedKeys[0];
    const lastKey = sortedKeys[sortedKeys.length - 1];
    const startNormalized = sortedKeys.length > 2 ? sortedKeys[1] / baseTotal : 0;
    const endNormalized = lastKey / baseTotal;
    const durationNormalized = Math.max(0.08, endNormalized - startNormalized);

    // Adjust start offset according to stagger multiplier while keeping all
    // animations completing inside [0, safeTotal].
    const maxShift = Math.max(0, 1 - durationNormalized);
    const staggeredStartNorm = Math.max(0, Math.min(maxShift, startNormalized * safeStagger));
    const staggeredEndNorm = Math.min(1, staggeredStartNorm + durationNormalized);

    const nextFrames: TonninaKeyframeMap = {};
    sortedKeys.forEach((origKey, idx) => {
      if (idx === 0 && origKey === 0) {
        nextFrames[0] = entry.frames[firstKey];
        return;
      }
      let targetFrame: number;
      if (idx === sortedKeys.length - 1) {
        targetFrame = Math.min(safeTotal, Math.max(1, Math.round(staggeredEndNorm * safeTotal)));
      } else if (idx === 1 && sortedKeys.length > 2) {
        targetFrame = Math.max(1, Math.round(staggeredStartNorm * safeTotal));
      } else {
        const innerSpan = Math.max(1, lastKey - (sortedKeys[1] ?? firstKey));
        const localT = (origKey - (sortedKeys[1] ?? firstKey)) / innerSpan;
        const blendedNorm =
          staggeredStartNorm + localT * Math.max(0.02, staggeredEndNorm - staggeredStartNorm);
        targetFrame = Math.max(1, Math.round(blendedNorm * safeTotal));
      }

      // Guarantee strictly increasing integer keys so no keyframe collides
      const existing = Object.keys(nextFrames).map(Number);
      const maxExisting = existing.length > 0 ? Math.max(...existing) : -1;
      const safeKey = Math.max(maxExisting + 1, targetFrame);
      nextFrames[Math.min(safeTotal, safeKey)] = entry.frames[origKey];
    });

    return {
      ...entry,
      frames: nextFrames,
    };
  });

  return {
    ...choreography,
    totalFrames: safeTotal,
    easing: timing.easing,
    speedMultiplier: safeSpeed,
    chapters,
    transitions,
  };
}

// ---------------------------------------------------------------------------
// Standalone Self-Contained HTML Scrollytelling Exporter (Zero Gradients)
// ---------------------------------------------------------------------------

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function serializeForInlineScript(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

export function generateStandaloneScrollyHtml(
  choreography: TonninaChoreography,
  svgMarkup: string,
  motionPreset: MotionPresetId = 'explode'
): string {
  const safeTitle = escapeHtmlText(choreography.title);
  const safeSubtitle = escapeHtmlText(choreography.subtitle);
  const presetMeta =
    MOTION_PRESET_OPTIONS.find((p) => p.id === motionPreset) ?? MOTION_PRESET_OPTIONS[0];
  const safePresetLabel = escapeHtmlText(presetMeta.label);

  const chapterCardsHtml = choreography.chapters
    .map(
      (ch) => `      <article class="chapter-card" data-chapter-id="${escapeHtmlText(ch.id)}">
        <div class="chapter-meta">
          <span class="chapter-index">${escapeHtmlText(ch.index)}</span>
          <span class="chapter-range">${ch.startFrame}–${ch.endFrame}px</span>
        </div>
        <h2>${escapeHtmlText(ch.title)}</h2>
        <p>${escapeHtmlText(ch.narrative)}</p>
        <div class="chapter-footer">
          <span class="chapter-tech">${escapeHtmlText(ch.techniqueLabel)}</span>
          <button type="button" class="seek-btn" data-seek-frame="${ch.focusFrame}">Seek →</button>
        </div>
      </article>`
    )
    .join('\n');

  const jumpBtnsHtml = choreography.chapters
    .map(
      (ch) =>
        `        <button type="button" class="jump-btn" data-chapter-index="${escapeHtmlText(ch.index)}" data-seek-frame="${ch.focusFrame}">
          <span class="jump-num">${escapeHtmlText(ch.index)}</span>
          <span class="jump-title">${escapeHtmlText(ch.title.split('·')[0].trim())}</span>
        </button>`
    )
    .join('\n');

  const payload = serializeForInlineScript({
    totalFrames: choreography.totalFrames,
    easing: choreography.easing ?? 'ease-in-out',
    speedMultiplier: choreography.speedMultiplier ?? 1,
    chapters: choreography.chapters,
    transitions: choreography.transitions,
  });

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${safeTitle} — Interactive Scrollytelling</title>
  <style>
    :root {
      --bg: #F5F4F0;
      --paper: #FAF9F6;
      --surface: #FFFFFF;
      --ink: #11181C;
      --muted: #5A6570;
      --border: #DFDBD3;
      --accent: #752C2D;
      --forest: #1C381D;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Helvetica, Arial, sans-serif;
      line-height: 1.5;
    }
    header {
      position: sticky;
      top: 0;
      z-index: 20;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 12px 24px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .brand-title {
      font-size: 16px;
      font-weight: 700;
      letter-spacing: -0.01em;
    }
    .preset-tag {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      font-weight: 600;
      color: var(--accent);
      margin-left: 10px;
    }
    .header-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .btn {
      appearance: none;
      border: 1px solid #D8DCE0;
      background: var(--surface);
      color: var(--ink);
      padding: 7px 12px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn:hover { background: #ECEAE4; }
    .btn-primary {
      background: var(--ink);
      color: #FFFFFF;
      border-color: var(--ink);
    }
    .btn-primary:hover { background: #232A30; }
    .btn-accent {
      background: var(--accent);
      color: #FFFFFF;
      border-color: var(--accent);
    }
    .btn-accent:hover { background: #5E2324; }
    main {
      max-width: 1280px;
      margin: 0 auto;
      padding: 28px 24px 80px;
    }
    .masthead {
      border-bottom: 1px solid var(--border);
      padding-bottom: 20px;
      margin-bottom: 28px;
    }
    .eyebrow {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--accent);
      margin: 0 0 6px;
    }
    h1 {
      font-size: clamp(24px, 3vw, 36px);
      line-height: 1.15;
      margin: 0 0 8px;
      letter-spacing: -0.02em;
    }
    .subtitle {
      margin: 0;
      color: var(--muted);
      font-size: 14px;
      max-width: 72ch;
    }
    .story-grid {
      display: grid;
      grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
      gap: 32px;
      align-items: start;
    }
    .stage-col {
      position: sticky;
      top: 76px;
    }
    .stage-card {
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: 10px;
      overflow: hidden;
    }
    .stage-head {
      background: var(--surface);
      border-bottom: 1px solid #E4E6E8;
      padding: 10px 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: 12px;
    }
    .stage-frame {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      color: var(--muted);
      white-space: nowrap;
    }
    .svg-well {
      position: relative;
      height: clamp(280px, 52vh, 460px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 28px;
      overflow: hidden;
    }
    .svg-well::before, .svg-well::after {
      content: "";
      position: absolute;
      background: rgba(17, 24, 28, 0.06);
      pointer-events: none;
    }
    .svg-well::before { left: 0; right: 0; top: 50%; height: 1px; }
    .svg-well::after { top: 0; bottom: 0; left: 50%; width: 1px; }
    .svg-host {
      position: relative;
      width: 82%;
      height: 82%;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .svg-host svg {
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    .progress-track {
      height: 4px;
      background: #ECEAE4;
      width: 100%;
    }
    .progress-fill {
      height: 100%;
      width: 0%;
      background: var(--accent);
    }
    .stage-foot {
      background: var(--surface);
      border-top: 1px solid #E4E6E8;
      padding: 10px 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .stage-subtitle {
      font-size: 12px;
      font-weight: 600;
      margin: 0;
    }
    .jump-strip {
      margin-top: 10px;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(90px, 1fr));
      gap: 6px;
    }
    .jump-btn {
      text-align: left;
      padding: 7px 9px;
      background: var(--surface);
      border: 1px solid #E4E6E8;
      border-radius: 6px;
      cursor: pointer;
    }
    .jump-btn.active {
      background: var(--ink);
      border-color: var(--ink);
      color: #FFFFFF;
    }
    .jump-num {
      display: block;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 10px;
      font-weight: 700;
      color: var(--accent);
    }
    .jump-btn.active .jump-num { color: #E7C2C2; }
    .jump-title {
      display: block;
      font-size: 11px;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .chapters-col {
      display: flex;
      flex-direction: column;
      gap: 24px;
      padding-bottom: 40vh;
    }
    .chapter-card {
      background: var(--paper);
      border: 1px solid #E4E6E8;
      border-radius: 10px;
      padding: 24px;
      min-height: 360px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .chapter-card.active {
      background: var(--surface);
      border-color: var(--accent);
    }
    .chapter-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      margin-bottom: 10px;
    }
    .chapter-index { font-weight: 700; color: var(--accent); }
    .chapter-range { color: var(--muted); }
    .chapter-card h2 { font-size: 20px; margin: 0 0 10px; }
    .chapter-card p { font-size: 14px; color: #3F4852; margin: 0; }
    .chapter-footer {
      border-top: 1px solid #E4E6E8;
      margin-top: 20px;
      padding-top: 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .chapter-tech {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      color: var(--muted);
    }
    .seek-btn {
      background: transparent;
      border: 0;
      color: var(--accent);
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
    }
    footer {
      margin-top: 40px;
      border-top: 1px solid var(--border);
      padding-top: 18px;
      font-size: 12px;
      color: var(--muted);
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
    }
    @media (max-width: 900px) {
      .story-grid { grid-template-columns: 1fr; }
      .stage-col { position: relative; top: 0; }
      .chapters-col { padding-bottom: 24px; }
      .chapter-card { min-height: auto; }
    }
  </style>
</head>
<body>
  <header>
    <div>
      <span class="brand-title">${safeTitle}</span>
      <span class="preset-tag">${safePresetLabel}</span>
    </div>
    <div class="header-actions">
      <button type="button" class="btn btn-primary" id="play-toggle">Play Story</button>
      <button type="button" class="btn" id="reset-btn">Start</button>
      <button type="button" class="btn btn-accent" id="assemble-btn">Assemble</button>
    </div>
  </header>

  <main>
    <div class="masthead">
      <p class="eyebrow">Single-DOM SVG Scrollytelling Export · ${safePresetLabel}</p>
      <h1>${safeTitle}</h1>
      <p class="subtitle">${safeSubtitle}</p>
    </div>

    <div class="story-grid" id="story-track">
      <div class="stage-col">
        <div class="stage-card">
          <div class="stage-head">
            <strong id="active-chapter-title">${escapeHtmlText(choreography.chapters[0]?.title ?? safeTitle)}</strong>
            <span class="stage-frame" id="frame-readout">0 / ${choreography.totalFrames}px</span>
          </div>
          <div class="svg-well">
            <div class="svg-host" id="svg-host">
              ${svgMarkup}
            </div>
          </div>
          <div class="progress-track">
            <div class="progress-fill" id="progress-fill"></div>
          </div>
          <div class="stage-foot">
            <p class="stage-subtitle" id="active-chapter-subtitle">${escapeHtmlText(choreography.chapters[0]?.subtitle ?? '')}</p>
          </div>
        </div>

        <nav class="jump-strip" aria-label="Story chapters">
${jumpBtnsHtml}
        </nav>
      </div>

      <section class="chapters-col">
${chapterCardsHtml}
      </section>
    </div>

    <footer>
      <span>Generated as a standalone single-file HTML scrollytelling site (zero external dependencies).</span>
      <span>Scroll-driven SVG choreography · respects prefers-reduced-motion</span>
    </footer>
  </main>

  <script>
    (function () {
      const DATA = ${payload};
      const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const svgEl = document.querySelector('#svg-host svg');
      const trackEl = document.getElementById('story-track');
      const titleEl = document.getElementById('active-chapter-title');
      const subtitleEl = document.getElementById('active-chapter-subtitle');
      const readoutEl = document.getElementById('frame-readout');
      const progressEl = document.getElementById('progress-fill');
      const playBtn = document.getElementById('play-toggle');
      const resetBtn = document.getElementById('reset-btn');
      const assembleBtn = document.getElementById('assemble-btn');
      const chapterCards = Array.from(document.querySelectorAll('.chapter-card'));
      const jumpBtns = Array.from(document.querySelectorAll('.jump-btn'));

      if (svgEl) {
        svgEl.style.overflow = 'visible';
        svgEl.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      }

      const DEFAULTS = { opacity: 1, tx: 0, ty: 0, scale: 1, rotate: 0, blur: 0 };
      let currentFrame = prefersReduced ? DATA.totalFrames : 0;
      let playing = false;
      let rafId = null;

      function ease(raw) {
        const t = Math.max(0, Math.min(1, raw));
        switch (DATA.easing) {
          case 'linear': return t;
          case 'ease-out': return 1 - Math.pow(1 - t, 3);
          case 'ease-in': return t * t * t;
          case 'spring': {
            const c1 = 1.35;
            const c3 = c1 + 1;
            return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
          }
          default: return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        }
      }

      function lerp(a, b, t) {
        return a + (b - a) * t;
      }

      function normalize(obj) {
        return Object.assign({}, DEFAULTS, obj || {});
      }

      function interpolateFrames(frame, framesMap) {
        const keys = Object.keys(framesMap).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
        if (!keys.length) return normalize({});
        if (frame <= keys[0]) return normalize(framesMap[keys[0]]);
        if (frame >= keys[keys.length - 1]) return normalize(framesMap[keys[keys.length - 1]]);
        for (let i = 0; i < keys.length - 1; i++) {
          const s = keys[i];
          const e = keys[i + 1];
          if (frame >= s && frame <= e) {
            const raw = e > s ? (frame - s) / (e - s) : 1;
            const t = ease(raw);
            const a = normalize(framesMap[s]);
            const b = normalize(framesMap[e]);
            const out = {
              opacity: lerp(a.opacity, b.opacity, t),
              tx: lerp(a.tx, b.tx, t),
              ty: lerp(a.ty, b.ty, t),
              scale: lerp(a.scale, b.scale, t),
              rotate: lerp(a.rotate, b.rotate, t),
              blur: lerp(a.blur, b.blur, t),
            };
            if (a.strokeDasharray !== undefined && b.strokeDasharray !== undefined) {
              out.strokeDasharray = lerp(a.strokeDasharray, b.strokeDasharray, t);
            }
            if (a.strokeDashoffset !== undefined && b.strokeDashoffset !== undefined) {
              out.strokeDashoffset = lerp(a.strokeDashoffset, b.strokeDashoffset, t);
            }
            if (a.strokeWidth !== undefined || b.strokeWidth !== undefined) {
              out.strokeWidth = lerp(a.strokeWidth || 0, b.strokeWidth || 0, t);
            }
            if (a.fillOpacity !== undefined || b.fillOpacity !== undefined) {
              out.fillOpacity = lerp(a.fillOpacity !== undefined ? a.fillOpacity : 1, b.fillOpacity !== undefined ? b.fillOpacity : 1, t);
            }
            return out;
          }
        }
        return normalize(framesMap[keys[keys.length - 1]]);
      }

      function renderFrame(frame) {
        const clamped = Math.max(0, Math.min(DATA.totalFrames, frame));
        currentFrame = clamped;

        if (svgEl) {
          DATA.transitions.forEach(function (entry) {
            const safeId = entry.selector.replace(/^#/, '');
            const el = svgEl.querySelector('[id="' + safeId + '"]');
            if (!el) return;
            const st = interpolateFrames(clamped, entry.frames);
            const opacity = Math.max(0, Math.min(1, st.opacity));
            const parts = [
              'opacity: ' + opacity.toFixed(3),
              'display: ' + (opacity <= 0.002 ? 'none' : 'inline'),
              'transform: translate(' + st.tx.toFixed(2) + 'px, ' + st.ty.toFixed(2) + 'px) scale(' + st.scale.toFixed(3) + ') rotate(' + st.rotate.toFixed(2) + 'deg)',
              'transform-box: fill-box',
              'transform-origin: center center',
            ];
            if (st.strokeDasharray !== undefined && st.strokeDashoffset !== undefined) {
              parts.push('stroke-dasharray: ' + st.strokeDasharray.toFixed(1) + 'px');
              parts.push('stroke-dashoffset: ' + st.strokeDashoffset.toFixed(1) + 'px');
            }
            if (st.strokeWidth !== undefined && st.strokeWidth > 0.05) {
              parts.push('stroke: #070606');
              parts.push('stroke-width: ' + st.strokeWidth.toFixed(2) + 'px');
              parts.push('stroke-linecap: round');
              parts.push('stroke-linejoin: round');
            }
            if (st.fillOpacity !== undefined) {
              parts.push('fill-opacity: ' + Math.max(0, Math.min(1, st.fillOpacity)).toFixed(3));
            }
            el.setAttribute('style', parts.join('; ') + ';');
          });
        }

        const pct = DATA.totalFrames > 0 ? (clamped / DATA.totalFrames) * 100 : 100;
        if (progressEl) progressEl.style.width = pct.toFixed(1) + '%';
        if (readoutEl) readoutEl.textContent = Math.round(clamped) + ' / ' + DATA.totalFrames + 'px';

        const active = DATA.chapters.find(function (c) {
          return clamped >= c.startFrame && clamped <= c.endFrame;
        }) || DATA.chapters[DATA.chapters.length - 1];

        if (active) {
          if (titleEl) titleEl.textContent = active.index + ' ' + active.title;
          if (subtitleEl) subtitleEl.textContent = active.subtitle;
          chapterCards.forEach(function (card) {
            card.classList.toggle('active', card.getAttribute('data-chapter-id') === active.id);
          });
          jumpBtns.forEach(function (btn) {
            btn.classList.toggle('active', btn.getAttribute('data-chapter-index') === active.index);
          });
        }
      }

      function getScrollSpan() {
        const rect = trackEl ? trackEl.getBoundingClientRect() : null;
        const trackTop = rect ? rect.top + window.scrollY : 0;
        const trackHeight = trackEl ? trackEl.offsetHeight : document.body.scrollHeight;
        return {
          start: Math.max(0, trackTop - 80),
          span: Math.max(1, trackHeight - window.innerHeight * 0.65),
        };
      }

      function onScroll() {
        if (prefersReduced || playing) return;
        const bounds = getScrollSpan();
        const ratio = Math.max(0, Math.min(1, (window.scrollY - bounds.start) / bounds.span));
        renderFrame(ratio * DATA.totalFrames);
      }

      function jumpTo(frame) {
        stopPlay();
        const clamped = Math.max(0, Math.min(DATA.totalFrames, frame));
        renderFrame(clamped);
        const bounds = getScrollSpan();
        const y = bounds.start + (clamped / DATA.totalFrames) * bounds.span;
        window.scrollTo({ top: y, behavior: prefersReduced ? 'auto' : 'smooth' });
      }

      function stopPlay() {
        playing = false;
        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = null;
        if (playBtn) playBtn.textContent = 'Play Story';
      }

      if (playBtn) {
        playBtn.addEventListener('click', function () {
          if (playing) {
            stopPlay();
            return;
          }
          playing = true;
          playBtn.textContent = 'Pause';
          let prev = performance.now();
          if (currentFrame >= DATA.totalFrames - 10) currentFrame = 0;
          function tick(now) {
            if (!playing) return;
            const dt = Math.min(0.06, (now - prev) / 1000);
            prev = now;
            const next = currentFrame + 520 * (DATA.speedMultiplier || 1) * dt;
            renderFrame(next);
            const bounds = getScrollSpan();
            window.scrollTo(0, bounds.start + (Math.min(next, DATA.totalFrames) / DATA.totalFrames) * bounds.span);
            if (next >= DATA.totalFrames) {
              stopPlay();
              return;
            }
            rafId = requestAnimationFrame(tick);
          }
          rafId = requestAnimationFrame(tick);
        });
      }

      if (resetBtn) resetBtn.addEventListener('click', function () { jumpTo(0); });
      if (assembleBtn) assembleBtn.addEventListener('click', function () { jumpTo(DATA.totalFrames); });

      document.querySelectorAll('[data-seek-frame]').forEach(function (el) {
        el.addEventListener('click', function () {
          jumpTo(Number(el.getAttribute('data-seek-frame')) || 0);
        });
      });

      window.addEventListener('scroll', onScroll, { passive: true });
      renderFrame(currentFrame);
    })();
  </script>
</body>
</html>
`;
}

