import { createMMKV } from 'react-native-mmkv';
import type { StateStorage } from 'zustand/middleware';

/** Single app-wide key/value store for small preferences. */
export const kv = createMMKV({ id: 'afterglow-prefs' });

/** Adapter so Zustand's `persist` middleware can write to MMKV synchronously. */
export const zustandMMKVStorage: StateStorage = {
  getItem: (name) => kv.getString(name) ?? null,
  setItem: (name, value) => kv.set(name, value),
  removeItem: (name) => {
    kv.remove(name);
  },
};
