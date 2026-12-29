import { create } from 'zustand';

import {
  deleteImageFiles,
  rotateImageFiles,
  imageFileExists,
  pickAndImportImage,
} from '@/services/images/imageImport';
import type { ImportResult } from '@/services/images/imageImport';
import { prefs } from '@/services/storage/prefs';
import { imageRepository } from '@/services/storage/repositories/imageRepository';
import type { BackgroundImage, ImageFit, ImageTransform } from '@/types/image';

interface BackgroundState {
  images: BackgroundImage[];
  activeId: string | null;
  importing: boolean;
  loaded: boolean;
  load: () => void;
  importFromGallery: () => Promise<ImportResult>;
  setActive: (id: string) => void;
  remove: (id: string) => void;
  setFraming: (id: string, fit: ImageFit, transform: ImageTransform) => void;
  rotating: boolean;
  /** Rotate a photo 90° clockwise (for photos stored sideways). */
  rotate: (id: string) => Promise<boolean>;
}

export const useBackgroundStore = create<BackgroundState>((set, get) => ({
  images: [],
  activeId: null,
  importing: false,
  loaded: false,

  load: () => {
    // Drop rows whose files vanished (e.g. app data partially cleared).
    const all = imageRepository.listRecent();
    const images: BackgroundImage[] = [];
    for (const img of all) {
      if (imageFileExists(img)) images.push(img);
      else imageRepository.remove(img.id);
    }
    const stored = prefs.getActiveImageId();
    const activeId = images.some((i) => i.id === stored) ? stored : (images[0]?.id ?? null);
    prefs.setActiveImageId(activeId);
    set({ images, activeId, loaded: true });
  },

  importFromGallery: async () => {
    if (get().importing) return { ok: false, reason: 'canceled', message: '' };
    set({ importing: true });
    try {
      const res = await pickAndImportImage();
      if (res.ok) {
        imageRepository.insert(res.image);
        prefs.setActiveImageId(res.image.id);
        set((s) => ({ images: [res.image, ...s.images], activeId: res.image.id }));
      }
      return res;
    } finally {
      set({ importing: false });
    }
  },

  setActive: (id) => {
    const now = Date.now();
    imageRepository.touch(id, now);
    prefs.setActiveImageId(id);
    set((s) => ({
      activeId: id,
      images: s.images
        .map((i) => (i.id === id ? { ...i, lastUsedAt: now } : i))
        .sort((a, b) => b.lastUsedAt - a.lastUsedAt),
    }));
  },

  setFraming: (id, fit, transform) => {
    imageRepository.setFraming(id, fit, transform);
    set((s) => ({ images: s.images.map((i) => (i.id === id ? { ...i, fit, transform } : i)) }));
  },

  rotating: false,
  rotate: async (id) => {
    const img = get().images.find((i) => i.id === id);
    if (!img || get().rotating) return false;
    set({ rotating: true });
    try {
      const rotated = await rotateImageFiles(img);
      imageRepository.replaceFiles(rotated);
      set((s) => ({ images: s.images.map((i) => (i.id === id ? rotated : i)) }));
      return true;
    } catch {
      return false;
    } finally {
      set({ rotating: false });
    }
  },

  remove: (id) => {
    const img = get().images.find((i) => i.id === id);
    imageRepository.remove(id);
    deleteImageFiles(id, img ? [img.fileUri, img.thumbUri, img.blurUri] : []);
    set((s) => {
      const images = s.images.filter((i) => i.id !== id);
      const activeId = s.activeId === id ? (images[0]?.id ?? null) : s.activeId;
      prefs.setActiveImageId(activeId);
      return { images, activeId };
    });
  },
}));

export const selectActiveImage = (s: BackgroundState): BackgroundImage | null =>
  s.images.find((i) => i.id === s.activeId) ?? null;
