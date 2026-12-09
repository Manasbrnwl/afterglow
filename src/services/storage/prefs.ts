import { kv } from './mmkv';

/** Typed accessors for small app preferences stored in MMKV. */
const KEYS = {
  onboardingDone: 'onboarding.done',
  activeImageId: 'background.activeId',
  musicSource: 'music.source',
} as const;

export const prefs = {
  isOnboardingDone: (): boolean => kv.getBoolean(KEYS.onboardingDone) ?? false,
  setOnboardingDone: (): void => kv.set(KEYS.onboardingDone, true),
  getActiveImageId: (): string | null => kv.getString(KEYS.activeImageId) ?? null,
  setActiveImageId: (id: string | null): void => {
    if (id === null) kv.remove(KEYS.activeImageId);
    else kv.set(KEYS.activeImageId, id);
  },
  getMusicSource: (): 'none' | 'local' | 'system' => {
    const v = kv.getString(KEYS.musicSource);
    return v === 'local' || v === 'system' ? v : 'none';
  },
  setMusicSource: (v: 'none' | 'local' | 'system'): void => kv.set(KEYS.musicSource, v),
};
