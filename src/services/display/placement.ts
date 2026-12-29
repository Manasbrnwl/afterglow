/**
 * Where the lyrics block sits, given its stored position and rotation.
 * Position is the block's centre x and (unrotated) bottom edge, as fractions
 * of the frame. The rotated block's bounding box is kept inside the frame,
 * and below `topInset` (e.g. the clock); a block too big to fit is scaled down.
 */
export function placeBlock(
  fx: number,
  fy: number,
  blockW: number,
  blockH: number,
  rotationDeg: number,
  frameW: number,
  frameH: number,
  pad: number,
  topInset: number,
): { translateX: number; translateY: number; scale: number } {
  'worklet';
  const rad = (rotationDeg * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  const top = Math.max(pad, topInset);
  // A rotated block can be too big for the frame; shrink it just enough to fit.
  const rawW = blockW * cos + blockH * sin;
  const rawH = blockW * sin + blockH * cos;
  const roomW = frameW - pad * 2;
  const roomH = frameH - pad - top;
  const scale = Math.min(1, rawW > 0 ? roomW / rawW : 1, rawH > 0 && roomH > 0 ? roomH / rawH : 1);
  const boxW = rawW * scale;
  const boxH = rawH * scale;

  const clampTo = (v: number, lo: number, hi: number) =>
    hi < lo ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v));
  const cx = clampTo(fx * frameW, pad + boxW / 2, frameW - pad - boxW / 2);
  const cy = clampTo(fy * frameH - blockH / 2, top + boxH / 2, frameH - pad - boxH / 2);

  // The block is laid out at the frame's bottom-left corner; move its centre to (cx, cy).
  return { translateX: cx - blockW / 2, translateY: cy + blockH / 2 - frameH, scale };
}
