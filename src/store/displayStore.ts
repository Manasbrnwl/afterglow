import { create } from 'zustand';

import {
  BUILT_IN_PRESETS,
  DEFAULT_FRAME,
  DEFAULT_STYLE,
  sanitizeFrame,
  sanitizeStyle,
} from '@/services/display/style';
import { kv } from '@/services/storage/mmkv';
import { presetRepository } from '@/services/storage/repositories/presetRepository';
import type {
  DisplayPreset,
  DisplayStyle,
  FramePrefs,
  LyricStyle,
  PhotoStyle,
} from '@/types/display';
import { newId } from '@/utils/id';

const STYLE_KEY = 'display.style.v1';
const FRAME_KEY = 'display.frame.v1';

function read<T>(key: string, sanitize: (v: unknown) => T, fallback: T): T {
  const raw = kv.getString(key);
  if (!raw) return fallback;
  try {
    return sanitize(JSON.parse(raw));
  } catch {
    return fallback;
  }
}

interface DisplayStore {
  style: DisplayStyle;
  frame: FramePrefs;
  presets: DisplayPreset[];
  load: () => void;
  setLyrics: (patch: Partial<LyricStyle>) => void;
  setPhoto: (patch: Partial<PhotoStyle>) => void;
  setFrame: (patch: Partial<FramePrefs>) => void;
  applyPreset: (preset: DisplayPreset) => void;
  savePreset: (name: string) => DisplayPreset | null;
  deletePreset: (id: string) => void;
}

export const useDisplayStore = create<DisplayStore>((set, get) => {
  const saveStyle = (style: DisplayStyle) => {
    const clean = sanitizeStyle(style);
    kv.set(STYLE_KEY, JSON.stringify(clean));
    set({ style: clean });
  };

  return {
    style: DEFAULT_STYLE,
    frame: DEFAULT_FRAME,
    presets: [...BUILT_IN_PRESETS],

    load: () =>
      set({
        style: read(STYLE_KEY, sanitizeStyle, DEFAULT_STYLE),
        frame: read(FRAME_KEY, sanitizeFrame, DEFAULT_FRAME),
        presets: [...BUILT_IN_PRESETS, ...presetRepository.list()],
      }),

    setLyrics: (patch) =>
      saveStyle({ ...get().style, lyrics: { ...get().style.lyrics, ...patch } }),
    setPhoto: (patch) => saveStyle({ ...get().style, photo: { ...get().style.photo, ...patch } }),

    setFrame: (patch) => {
      const frame = sanitizeFrame({ ...get().frame, ...patch });
      kv.set(FRAME_KEY, JSON.stringify(frame));
      set({ frame });
    },

    applyPreset: (preset) => saveStyle(preset.style),

    savePreset: (name) => {
      const trimmed = name.trim().slice(0, 40);
      if (!trimmed) return null;
      const preset: DisplayPreset = {
        id: newId(),
        name: trimmed,
        style: get().style,
        builtIn: false,
      };
      presetRepository.insert(preset, Date.now());
      set((s) => ({ presets: [...s.presets, preset] }));
      return preset;
    },

    deletePreset: (id) => {
      if (id.startsWith('builtin:')) return;
      presetRepository.remove(id);
      set((s) => ({ presets: s.presets.filter((p) => p.id !== id) }));
    },
  };
});

/** True when the current style matches a preset exactly. */
export function isActivePreset(style: DisplayStyle, preset: DisplayPreset): boolean {
  return JSON.stringify(style) === JSON.stringify(sanitizeStyle(preset.style));
}
