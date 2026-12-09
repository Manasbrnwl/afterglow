export interface TrackInfo {
  /** Provider-scoped id. */
  id: string;
  title: string;
  artist: string | null;
  album: string | null;
  durationMs: number | null;
  /** Android package of the app that is playing (system media provider). */
  sourceApp: string | null;
}

export type PlayState = 'playing' | 'paused' | 'buffering' | 'stopped';

export interface PlaybackSnapshot {
  track: TrackInfo | null;
  state: PlayState;
  /** Playback position at `capturedAt`. */
  positionMs: number;
  /** JS monotonic clock (performance.now()) when positionMs was true. */
  capturedAt: number;
  /** 1 = normal speed. */
  rate: number;
}

export const IDLE_SNAPSHOT: PlaybackSnapshot = {
  track: null,
  state: 'stopped',
  positionMs: 0,
  capturedAt: 0,
  rate: 1,
};
