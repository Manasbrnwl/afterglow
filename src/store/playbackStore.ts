import { create } from 'zustand';

import { localProvider } from '@/services/music/providers/localProvider';
import { systemProvider } from '@/services/music/providers/systemProvider';
import type { Capability, MusicProvider, ProviderState, SourceId } from '@/services/music/types';
import { prefs } from '@/services/storage/prefs';
import { useLibraryStore } from '@/store/libraryStore';
import type { LocalTrack } from '@/types/music';
import { IDLE_SNAPSHOT } from '@/types/playback';

const IDLE: ProviderState = { snapshot: IDLE_SNAPSHOT, capabilities: [], sourceLabel: null };

interface PlaybackStore {
  sourceId: SourceId;
  current: ProviderState;
  /** Switch source (persisted). Stops local playback when leaving it. */
  setSource: (id: SourceId) => void;
  playLocal: (tracks: LocalTrack[], startIndex: number) => Promise<void>;
  togglePlay: () => Promise<void>;
  next: () => Promise<void>;
  previous: () => Promise<void>;
  seekTo: (ms: number) => Promise<void>;
  can: (c: Capability) => boolean;
}

let unsubscribe: (() => void) | null = null;

function providerFor(id: SourceId): MusicProvider | null {
  if (id === 'local') return localProvider;
  if (id === 'system') return systemProvider;
  return null;
}

export const usePlaybackStore = create<PlaybackStore>((set, get) => {
  const attach = (id: SourceId) => {
    unsubscribe?.();
    unsubscribe = null;
    set({ current: IDLE });
    const p = providerFor(id);
    if (p) unsubscribe = p.subscribe((current) => set({ current }));
  };

  return {
    sourceId: 'none',
    current: IDLE,

    setSource: (id) => {
      if (get().sourceId === 'local' && id !== 'local') localProvider.stop();
      prefs.setMusicSource(id);
      set({ sourceId: id });
      attach(id);
    },

    playLocal: async (tracks, startIndex) => {
      if (get().sourceId !== 'local') get().setSource('local');
      await localProvider.playQueue(tracks, startIndex);
    },

    togglePlay: async () => {
      const p = providerFor(get().sourceId);
      if (!p) return;
      if (get().current.snapshot.state === 'playing') await p.pause();
      else await p.play();
    },
    next: async () => providerFor(get().sourceId)?.next(),
    previous: async () => providerFor(get().sourceId)?.previous(),
    seekTo: async (ms) => providerFor(get().sourceId)?.seekTo(ms),
    can: (c) => get().current.capabilities.includes(c),
  };
});

/** Restores the last source on launch, and the last local song (paused). */
export function initPlayback(): void {
  const saved = prefs.getMusicSource();
  if (saved === 'none') return;
  usePlaybackStore.getState().setSource(saved);
  if (saved !== 'local') return;
  const tracks = useLibraryStore.getState().tracks;
  const index = tracks.findIndex((t) => t.id === prefs.getLastLocalTrack());
  if (index >= 0) void localProvider.prepareQueue(tracks, index);
}

/** Remember the local song so it can be restored next launch. */
usePlaybackStore.subscribe((s, prev) => {
  const id = s.current.snapshot.track?.id;
  if (s.sourceId === 'local' && id && id !== prev.current.snapshot.track?.id)
    prefs.setLastLocalTrack(id);
});

/** Re-attach the system source after the user returns from granting access. */
export function refreshSystemSource(): void {
  const s = usePlaybackStore.getState();
  if (s.sourceId === 'system') s.setSource('system');
}
