import type { StoredLyrics } from '@/types/music';

import { getDb } from '../db';

interface Row {
  id: string;
  track_key: string;
  title: string;
  artist: string | null;
  raw: string;
  user_offset_ms: number;
  created_at: number;
}

const toModel = (r: Row): StoredLyrics => ({
  id: r.id,
  trackKey: r.track_key,
  title: r.title,
  artist: r.artist,
  raw: r.raw,
  userOffsetMs: r.user_offset_ms,
  createdAt: r.created_at,
});

export const lyricsRepository = {
  findByKey(trackKey: string): StoredLyrics | null {
    const row = getDb().getFirstSync<Row>('SELECT * FROM lyrics WHERE track_key = ?', trackKey);
    return row ? toModel(row) : null;
  },
  list(): StoredLyrics[] {
    return getDb().getAllSync<Row>('SELECT * FROM lyrics ORDER BY created_at DESC').map(toModel);
  },
  /** One lyrics file per track: importing again replaces it (offset resets). */
  upsert(l: StoredLyrics): void {
    getDb().runSync(
      `INSERT INTO lyrics (id, track_key, title, artist, raw, user_offset_ms, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(track_key) DO UPDATE SET
         raw = excluded.raw, title = excluded.title, artist = excluded.artist,
         user_offset_ms = 0, created_at = excluded.created_at`,
      l.id,
      l.trackKey,
      l.title,
      l.artist,
      l.raw,
      l.userOffsetMs,
      l.createdAt,
    );
  },
  setOffset(trackKey: string, offsetMs: number): void {
    getDb().runSync('UPDATE lyrics SET user_offset_ms = ? WHERE track_key = ?', offsetMs, trackKey);
  },
  remove(id: string): void {
    getDb().runSync('DELETE FROM lyrics WHERE id = ?', id);
  },
};
