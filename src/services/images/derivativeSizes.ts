/** Pure sizing math for image derivatives (unit-tested). */
export const MAX_DISPLAY_LONG_SIDE = 2560;
export const THUMB_LONG_SIDE = 256;
export const BLUR_LONG_SIDE = 64;

/** Longest side, in pixels, worth storing for a screen of this size. */
export function displayLongSide(screenW: number, screenH: number, pixelRatio: number): number {
  const screenLong = Math.max(screenW, screenH) * pixelRatio;
  return Math.min(Math.round(screenLong * 1.25), MAX_DISPLAY_LONG_SIDE);
}

/** Resize target that caps the longest side and never upscales. */
export function fitLongSide(
  width: number,
  height: number,
  maxLong: number,
): { width: number } | { height: number } | null {
  if (width <= 0 || height <= 0) return null;
  if (Math.max(width, height) <= maxLong) return null;
  return width >= height ? { width: maxLong } : { height: maxLong };
}
