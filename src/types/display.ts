export type LyricFont = 'serif' | 'serifItalic' | 'sans';
export type LyricWeight = 'regular' | 'bold';
export type LyricAlign = 'left' | 'center' | 'right';
/**
 * synced: a few lines around the current one, scrolling as the song plays.
 * highlighted: a page of lines; the current one is lit, the page turns when it ends.
 * manual: every line, scrolled by hand; it follows the song again after a pause.
 */
export type LyricMode = 'synced' | 'highlighted' | 'manual';

export interface LyricStyle {
  /** Horizontal centre of the lyrics block, as a fraction of frame width. */
  x: number;
  /** Bottom edge of the lyrics block, as a fraction of frame height. */
  y: number;
  /** Block width as a fraction of frame width. */
  width: number;
  align: LyricAlign;
  font: LyricFont;
  weight: LyricWeight;
  /** Multiplier on the size that fits the screen. */
  scale: number;
  color: string;
  opacity: number;
  /** 0 = none, 1 = strong. */
  shadow: number;
  /** Opacity of a dark panel behind the lyrics; 0 = none. */
  backdrop: number;
  lineSpacing: number;
  /** Lines shown after the current one (synced) or page size helper (highlighted). */
  upcoming: number;
  mode: LyricMode;
  /** Rotation of the lyrics block in degrees, clockwise; 0 = level. */
  rotation: number;
}

export interface PhotoStyle {
  /** 1 = as shot; lower darkens the photo. */
  brightness: number;
  /** 0..1 maps to a blur radius. */
  blur: number;
}

/** What a preset captures. */
export interface DisplayStyle {
  lyrics: LyricStyle;
  photo: PhotoStyle;
}

export interface FramePrefs {
  clock: boolean;
  trackInfo: boolean;
  burnIn: boolean;
  autoHideMs: number;
}

export interface DisplayPreset {
  id: string;
  name: string;
  style: DisplayStyle;
  builtIn: boolean;
}
