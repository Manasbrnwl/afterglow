export type ImageFit = 'cover' | 'contain' | 'blurred';

/** Pan/zoom in normalised units so framing survives rotation. */
export interface ImageTransform {
  scale: number; // >= 1
  tx: number; // fraction of viewport width, centred at 0
  ty: number; // fraction of viewport height, centred at 0
}

export interface BackgroundImage {
  id: string;
  originalName: string | null;
  fileUri: string;
  thumbUri: string;
  blurUri: string;
  width: number;
  height: number;
  fit: ImageFit;
  transform: ImageTransform;
  lastUsedAt: number;
  createdAt: number;
}
