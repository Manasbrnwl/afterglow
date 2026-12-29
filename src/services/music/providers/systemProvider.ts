import { MediaSessions, type NativeSessionSnapshot } from 'afterglow-media-sessions';

import { IDLE_SNAPSHOT, type PlaybackSnapshot } from '@/types/playback';

import type { Capability, MusicProvider, ProviderState } from '../types';

/** Friendly names for common players; anything else shows its package id. */
const KNOWN_APPS: Record<string, string> = {
  'com.spotify.music': 'Spotify',
  'com.google.android.apps.youtube.music': 'YouTube Music',
  'com.google.android.youtube': 'YouTube',
  'com.apple.android.music': 'Apple Music',
  'com.amazon.mp3': 'Amazon Music',
  'deezer.android.app': 'Deezer',
  'com.aspiro.tidal': 'TIDAL',
  'com.soundcloud.android': 'SoundCloud',
  'com.jio.media.jiobeats': 'JioSaavn',
  'com.gaana': 'Gaana',
  'com.bsbportal.music': 'Wynk Music',
  'com.maxmpz.audioplayer': 'Poweramp',
  'com.oneplus.music': 'Music',
  'com.heytap.music': 'Music',
};

/** Re-read the position this often while playing; sessions don't stream it. */
const RESYNC_MS = 5000;

export const isSystemMediaSupported = (): boolean => MediaSessions !== null;

export const systemMediaAccess = {
  granted: (): boolean => MediaSessions?.hasAccess() ?? false,
  openSettings: (): void => MediaSessions?.openAccessSettings(),
};

function toState(s: NativeSessionSnapshot | null): ProviderState {
  if (!s)
    return {
      snapshot: { ...IDLE_SNAPSHOT, capturedAt: performance.now() },
      capabilities: [],
      sourceLabel: null,
    };
  const capabilities: Capability[] = [];
  if (s.canPlayPause) capabilities.push('playPause');
  if (s.canNext) capabilities.push('next');
  if (s.canPrevious) capabilities.push('previous');
  if (s.canSeek) capabilities.push('seek');
  const snapshot: PlaybackSnapshot = {
    track: s.title
      ? {
          id: `${s.packageName}:${s.artist ?? ''}:${s.title}`,
          title: s.title,
          artist: s.artist,
          album: s.album,
          durationMs: s.durationMs,
          sourceApp: s.packageName,
        }
      : null,
    state: s.state,
    positionMs: s.positionMs,
    capturedAt: performance.now(),
    rate: s.rate,
  };
  return { snapshot, capabilities, sourceLabel: KNOWN_APPS[s.packageName] ?? s.packageName };
}

/**
 * Whatever is playing in another app (Spotify, YouTube Music, ...), via
 * Android's MediaSession API. Read-only metadata/position plus the
 * transport controls that app chooses to expose. Android only.
 */
class SystemProvider implements MusicProvider {
  readonly id = 'system' as const;

  subscribe(listener: (s: ProviderState) => void): () => void {
    const native = MediaSessions;
    if (!native || !native.hasAccess()) {
      listener(toState(null));
      return () => undefined;
    }
    let last = native.start();
    listener(toState(last));
    const sub = native.addListener('onChange', (e) => {
      last = e.snapshot;
      listener(toState(last));
    });
    const timer = setInterval(() => {
      if (last?.state !== 'playing') return;
      last = native.getSnapshot();
      listener(toState(last));
    }, RESYNC_MS);
    return () => {
      clearInterval(timer);
      sub.remove();
      native.stop();
    };
  }

  async play(): Promise<void> {
    await MediaSessions?.play();
  }
  async pause(): Promise<void> {
    await MediaSessions?.pause();
  }
  async next(): Promise<void> {
    await MediaSessions?.next();
  }
  async previous(): Promise<void> {
    await MediaSessions?.previous();
  }
  async seekTo(positionMs: number): Promise<void> {
    await MediaSessions?.seekTo(positionMs);
  }
}

export const systemProvider = new SystemProvider();
