import type { PlaybackSnapshot } from '@/types/playback';

/** What a source can actually do. The UI renders controls only from this. */
export type Capability = 'playPause' | 'next' | 'previous' | 'seek';

export type SourceId = 'none' | 'local' | 'system';

export interface ProviderState {
  snapshot: PlaybackSnapshot;
  capabilities: readonly Capability[];
  /** Human-readable source app, e.g. "Spotify" (system provider). */
  sourceLabel: string | null;
}

export interface MusicProvider {
  readonly id: Exclude<SourceId, 'none'>;
  subscribe(listener: (state: ProviderState) => void): () => void;
  play(): Promise<void>;
  pause(): Promise<void>;
  next(): Promise<void>;
  previous(): Promise<void>;
  seekTo(positionMs: number): Promise<void>;
}
