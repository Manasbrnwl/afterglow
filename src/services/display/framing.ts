import type { ImageFit, ImageTransform } from '@/types/image';

export interface Framing {
  /** Size of the image at zoom 1, centred in the frame. */
  width: number;
  height: number;
  left: number;
  top: number;
  /** Largest pan, in px, at the given zoom (0 when the image doesn't overflow). */
  maxX: number;
  maxY: number;
}

/**
 * Where the photo sits in a frame. `cover` fills the frame (cropping), `contain`
 * and `blurred` show the whole photo. Pan is stored as -1..1 of whatever
 * overflow the current zoom creates, so framing survives rotation.
 */
export function framing(
  imageW: number,
  imageH: number,
  frameW: number,
  frameH: number,
  fit: ImageFit,
  scale: number,
): Framing {
  'worklet';
  const iw = Math.max(1, imageW);
  const ih = Math.max(1, imageH);
  const base =
    fit === 'cover' ? Math.max(frameW / iw, frameH / ih) : Math.min(frameW / iw, frameH / ih);
  const width = iw * base;
  const height = ih * base;
  return {
    width,
    height,
    left: (frameW - width) / 2,
    top: (frameH - height) / 2,
    maxX: Math.max(0, (width * scale - frameW) / 2),
    maxY: Math.max(0, (height * scale - frameH) / 2),
  };
}

export const MAX_ZOOM = 4;

export function clampTransform(t: ImageTransform): ImageTransform {
  'worklet';
  return {
    scale: Math.min(MAX_ZOOM, Math.max(1, t.scale)),
    tx: Math.min(1, Math.max(-1, t.tx)),
    ty: Math.min(1, Math.max(-1, t.ty)),
  };
}

/** Pan in px → normalised -1..1 (0 if there is no room to pan). */
export function toUnit(px: number, max: number): number {
  'worklet';
  return max > 0 ? Math.min(1, Math.max(-1, px / max)) : 0;
}
