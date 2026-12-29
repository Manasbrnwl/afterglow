import { create } from 'zustand';

import {
  deleteAudioFile,
  pickAndImportAudio,
  type AudioImportResult,
} from '@/services/music/importAudio';
import { trackRepository } from '@/services/storage/repositories/trackRepository';
import type { LocalTrack } from '@/types/music';

interface LibraryStore {
  tracks: LocalTrack[];
  importing: boolean;
  load: () => void;
  importAudio: () => Promise<AudioImportResult>;
  remove: (id: string) => void;
}

export const useLibraryStore = create<LibraryStore>((set, get) => ({
  tracks: [],
  importing: false,
  load: () => set({ tracks: trackRepository.list() }),
  importAudio: async () => {
    if (get().importing) return { ok: false, reason: 'canceled', message: '' };
    set({ importing: true });
    try {
      const res = await pickAndImportAudio();
      if (res.ok) {
        for (const t of res.tracks) trackRepository.insert(t);
        set((s) => ({ tracks: [...s.tracks, ...res.tracks] }));
      }
      return res;
    } finally {
      set({ importing: false });
    }
  },
  remove: (id) => {
    const t = get().tracks.find((x) => x.id === id);
    trackRepository.remove(id);
    if (t) deleteAudioFile(t.fileUri);
    set((s) => ({ tracks: s.tracks.filter((x) => x.id !== id) }));
  },
}));
