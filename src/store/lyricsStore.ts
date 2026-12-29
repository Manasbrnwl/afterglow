import { create } from 'zustand';

import { pickLyricsFile, type LyricsFileResult } from '@/services/lyrics/importLyrics';
import { trackKey } from '@/services/lyrics/normalize';
import { parseLrc } from '@/services/lyrics/parser/parseLrc';
import { lyricsRepository } from '@/services/storage/repositories/lyricsRepository';
import type { Lyrics } from '@/types/lyrics';
import type { StoredLyrics } from '@/types/music';
import type { TrackInfo } from '@/types/playback';
import { newId } from '@/utils/id';

const OFFSET_LIMIT_MS = 30_000;

interface LyricsStore {
  key: string | null;
  track: TrackInfo | null;
  entry: StoredLyrics | null;
  lyrics: Lyrics | null;
  library: StoredLyrics[];
  /** Look up lyrics for the track now playing (no-op if unchanged). */
  syncTo: (track: TrackInfo | null) => void;
  importForCurrent: () => Promise<LyricsFileResult>;
  nudgeOffset: (deltaMs: number) => void;
  resetOffset: () => void;
  loadLibrary: () => void;
  removeFromLibrary: (id: string) => void;
}

function parsed(entry: StoredLyrics | null): Lyrics | null {
  if (!entry) return null;
  const r = parseLrc(entry.raw);
  return r.ok ? r.lyrics : null;
}

export const useLyricsStore = create<LyricsStore>((set, get) => ({
  key: null,
  track: null,
  entry: null,
  lyrics: null,
  library: [],

  syncTo: (track) => {
    const key = track ? trackKey(track.title, track.artist) : null;
    if (key === get().key) return;
    const entry = key ? lyricsRepository.findByKey(key) : null;
    set({ key, track, entry, lyrics: parsed(entry) });
  },

  importForCurrent: async () => {
    const { key, track } = get();
    if (!key || !track) {
      return {
        ok: false,
        reason: 'unreadable',
        message: 'Start a song first, then add its lyrics.',
      };
    }
    const res = await pickLyricsFile();
    if (!res.ok) return res;
    const entry: StoredLyrics = {
      id: newId(),
      trackKey: key,
      title: track.title,
      artist: track.artist,
      raw: res.raw,
      userOffsetMs: 0,
      createdAt: Date.now(),
    };
    lyricsRepository.upsert(entry);
    set({ entry, lyrics: parsed(entry) });
    get().loadLibrary();
    return res;
  },

  nudgeOffset: (deltaMs) => {
    const { entry, key } = get();
    if (!entry || !key) return;
    const userOffsetMs = Math.max(
      -OFFSET_LIMIT_MS,
      Math.min(OFFSET_LIMIT_MS, entry.userOffsetMs + deltaMs),
    );
    lyricsRepository.setOffset(key, userOffsetMs);
    set({ entry: { ...entry, userOffsetMs } });
  },

  resetOffset: () => {
    const { entry, key } = get();
    if (!entry || !key) return;
    lyricsRepository.setOffset(key, 0);
    set({ entry: { ...entry, userOffsetMs: 0 } });
  },

  loadLibrary: () => set({ library: lyricsRepository.list() }),

  removeFromLibrary: (id) => {
    lyricsRepository.remove(id);
    const { entry } = get();
    set((s) => ({
      library: s.library.filter((l) => l.id !== id),
      ...(entry?.id === id ? { entry: null, lyrics: null } : {}),
    }));
  },
}));
