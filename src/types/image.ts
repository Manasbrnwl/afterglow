export type ImageFit = 'cover' | 'contain' | 'blurred';

/** Zoom and pan, normalised so framing survives rotation (see services/display/framing). */
export interface ImageTransform {
  scale: number; // 1..4
  tx: number; // -1..1 of the horizontal room the zoom leaves to pan; 0 = centred
  ty: number; // -1..1 of the vertical room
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
