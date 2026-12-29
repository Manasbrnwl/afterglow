import type { LocalTrack } from '@/types/music';

import { getDb } from '../db';

interface Row {
  id: string;
  title: string;
  artist: string | null;
  file_uri: string;
  duration_ms: number | null;
  created_at: number;
}

const toModel = (r: Row): LocalTrack => ({
  id: r.id,
  title: r.title,
  artist: r.artist,
  fileUri: r.file_uri,
  durationMs: r.duration_ms,
  createdAt: r.created_at,
});

export const trackRepository = {
  list(): LocalTrack[] {
    return getDb().getAllSync<Row>('SELECT * FROM tracks ORDER BY created_at ASC').map(toModel);
  },
  insert(t: LocalTrack): void {
    getDb().runSync(
      'INSERT INTO tracks (id, title, artist, file_uri, duration_ms, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      t.id,
      t.title,
      t.artist,
      t.fileUri,
      t.durationMs,
      t.createdAt,
    );
  },
  setDuration(id: string, durationMs: number): void {
    getDb().runSync('UPDATE tracks SET duration_ms = ? WHERE id = ?', durationMs, id);
  },
  remove(id: string): void {
    getDb().runSync('DELETE FROM tracks WHERE id = ?', id);
  },
};
