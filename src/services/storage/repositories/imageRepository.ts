import type { BackgroundImage, ImageFit, ImageTransform } from '@/types/image';

import { getDb } from '../db';

interface ImageRow {
  id: string;
  original_name: string | null;
  file_uri: string;
  thumb_uri: string;
  blur_uri: string;
  width: number;
  height: number;
  fit: string;
  transform_json: string;
  last_used_at: number;
  created_at: number;
}

const DEFAULT_TRANSFORM: ImageTransform = { scale: 1, tx: 0, ty: 0 };

function parseFit(value: string): ImageFit {
  return value === 'contain' || value === 'blurred' ? value : 'cover';
}

function parseTransform(json: string): ImageTransform {
  try {
    const t = JSON.parse(json) as Partial<ImageTransform>;
    return {
      scale: typeof t.scale === 'number' && t.scale >= 1 ? t.scale : 1,
      tx: typeof t.tx === 'number' ? Math.max(-1, Math.min(1, t.tx)) : 0,
      ty: typeof t.ty === 'number' ? Math.max(-1, Math.min(1, t.ty)) : 0,
    };
  } catch {
    return DEFAULT_TRANSFORM;
  }
}

function toModel(r: ImageRow): BackgroundImage {
  return {
    id: r.id,
    originalName: r.original_name,
    fileUri: r.file_uri,
    thumbUri: r.thumb_uri,
    blurUri: r.blur_uri,
    width: r.width,
    height: r.height,
    fit: parseFit(r.fit),
    transform: parseTransform(r.transform_json),
    lastUsedAt: r.last_used_at,
    createdAt: r.created_at,
  };
}

export const imageRepository = {
  listRecent(limit = 24): BackgroundImage[] {
    return getDb()
      .getAllSync<ImageRow>('SELECT * FROM images ORDER BY last_used_at DESC LIMIT ?', limit)
      .map(toModel);
  },

  insert(img: BackgroundImage): void {
    getDb().runSync(
      `INSERT INTO images (id, original_name, file_uri, thumb_uri, blur_uri, width, height,
                          fit, transform_json, last_used_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      img.id,
      img.originalName,
      img.fileUri,
      img.thumbUri,
      img.blurUri,
      img.width,
      img.height,
      img.fit,
      JSON.stringify(img.transform),
      img.lastUsedAt,
      img.createdAt,
    );
  },

  setFraming(id: string, fit: ImageFit, transform: ImageTransform): void {
    getDb().runSync(
      'UPDATE images SET fit = ?, transform_json = ? WHERE id = ?',
      fit,
      JSON.stringify(transform),
      id,
    );
  },

  replaceFiles(img: BackgroundImage): void {
    getDb().runSync(
      `UPDATE images SET file_uri = ?, thumb_uri = ?, blur_uri = ?, width = ?, height = ?,
                         transform_json = ? WHERE id = ?`,
      img.fileUri,
      img.thumbUri,
      img.blurUri,
      img.width,
      img.height,
      JSON.stringify(img.transform),
      img.id,
    );
  },

  touch(id: string, at: number): void {
    getDb().runSync('UPDATE images SET last_used_at = ? WHERE id = ?', at, id);
  },

  remove(id: string): void {
    getDb().runSync('DELETE FROM images WHERE id = ?', id);
  },
};
