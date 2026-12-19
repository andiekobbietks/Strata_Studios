/**
 * Pure helpers for HD Mockup Fabric Lighting Blend & Perspective Surface Warp.
 * Shared by both live viewport CSS transforms and 2x Canvas PNG/Lookbook exports.
 */

export type FabricBlendMode = 'normal' | 'multiply' | 'soft-light' | 'overlay';

export interface MockupWarpState {
  lightingBlend: number; // 0..100 (% fabric wrinkle/lighting integration)
  blendMode: FabricBlendMode;
  tiltX: number; // -28..28 deg
  tiltY: number; // -28..28 deg
  skewX: number; // -20..20 deg
  perspectivePx: number; // 400..1600
}

export const DEFAULT_MOCKUP_WARP: MockupWarpState = {
  lightingBlend: 24,
  blendMode: 'normal',
  tiltX: 0,
  tiltY: 0,
  skewX: 0,
  perspectivePx: 900,
};

export function clampMockupWarp(input: Partial<MockupWarpState>): MockupWarpState {
  const safeNum = (v: unknown, fallback: number, min: number, max: number) => {
    if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
    return Math.min(max, Math.max(min, Math.round(v * 10) / 10));
  };
  const validModes: FabricBlendMode[] = ['normal', 'multiply', 'soft-light', 'overlay'];
  const mode = validModes.includes(input.blendMode as FabricBlendMode)
    ? (input.blendMode as FabricBlendMode)
    : DEFAULT_MOCKUP_WARP.blendMode;

  return {
    lightingBlend: safeNum(input.lightingBlend, DEFAULT_MOCKUP_WARP.lightingBlend, 0, 100),
    blendMode: mode,
    tiltX: safeNum(input.tiltX, 0, -28, 28),
    tiltY: safeNum(input.tiltY, 0, -28, 28),
    skewX: safeNum(input.skewX, 0, -20, 20),
    perspectivePx: safeNum(input.perspectivePx, 900, 400, 1600),
  };
}

export function buildWarpCssTransform(warp: MockupWarpState, rotateDeg = 0): string {
  const safe = clampMockupWarp(warp);
  const parts = [`translate(-50%, -50%)`];
  if (safe.tiltX !== 0 || safe.tiltY !== 0) {
    parts.push(`perspective(${safe.perspectivePx}px)`);
    if (safe.tiltX !== 0) parts.push(`rotateX(${safe.tiltX}deg)`);
    if (safe.tiltY !== 0) parts.push(`rotateY(${safe.tiltY}deg)`);
  }
  if (safe.skewX !== 0) {
    parts.push(`skewX(${safe.skewX}deg)`);
  }
  if (rotateDeg !== 0) {
    parts.push(`rotate(${rotateDeg}deg)`);
  }
  return parts.join(' ');
}

export function computeFabricContrastFilter(lightingBlend: number, isDarkSurface = false): string {
  const clamped = Math.min(100, Math.max(0, Number.isFinite(lightingBlend) ? lightingBlend : 0));
  const factor = clamped / 100;
  // Gently blends artwork contrast/brightness to seat inks inside matte weave & creases
  const brightness = isDarkSurface ? 1 - factor * 0.06 : 1 - factor * 0.1;
  const contrast = 1 + factor * 0.08;
  return `brightness(${brightness.toFixed(3)}) contrast(${contrast.toFixed(3)})`;
}

export function isDefaultWarp(warp: MockupWarpState): boolean {
  return (
    warp.tiltX === 0 &&
    warp.tiltY === 0 &&
    warp.skewX === 0 &&
    warp.lightingBlend === DEFAULT_MOCKUP_WARP.lightingBlend &&
    warp.blendMode === DEFAULT_MOCKUP_WARP.blendMode
  );
}
