import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';

import type { LocalTrack } from '@/types/music';
import { newId } from '@/utils/id';

function musicDir(): Directory {
  const dir = new Directory(Paths.document, 'music');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

/** "Artist - Title.mp3" → { artist, title }; otherwise the file name is the title. */
export function titleFromFileName(name: string): { title: string; artist: string | null } {
  const base = name
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/_/g, ' ')
    .trim();
  const parts = base.split(/\s+[-–—]\s+/);
  if (parts.length >= 2) {
    const [artist, ...rest] = parts;
    return { artist: artist?.trim() || null, title: rest.join(' - ').trim() || base };
  }
  return { title: base || 'Untitled', artist: null };
}

export type AudioImportResult =
  | { ok: true; tracks: LocalTrack[] }
  | { ok: false; reason: 'canceled' | 'failed'; message: string };

/**
 * Lets the user pick audio files (system document picker; no storage
 * permission) and copies them into app storage so they keep playing even
 * if the originals move.
 */
export async function pickAndImportAudio(): Promise<AudioImportResult> {
  let res: DocumentPicker.DocumentPickerResult;
  try {
    res = await DocumentPicker.getDocumentAsync({
      type: 'audio/*',
      multiple: true,
      copyToCacheDirectory: true,
    });
  } catch {
    return { ok: false, reason: 'failed', message: "The file picker couldn't open." };
  }
  if (res.canceled) return { ok: false, reason: 'canceled', message: '' };

  const dir = musicDir();
  const tracks: LocalTrack[] = [];
  for (const asset of res.assets) {
    const id = newId();
    const ext = (asset.name.match(/\.[a-z0-9]{2,5}$/i)?.[0] ?? '.mp3').toLowerCase();
    try {
      const dest = new File(dir, `${id}${ext}`);
      new File(asset.uri).moveSync(dest);
      const { title, artist } = titleFromFileName(asset.name);
      tracks.push({
        id,
        title,
        artist,
        fileUri: dest.uri,
        durationMs: null,
        createdAt: Date.now() + tracks.length,
      });
    } catch {
      // Skip files that can't be copied; report only if none worked.
    }
  }
  return tracks.length > 0
    ? { ok: true, tracks }
    : { ok: false, reason: 'failed', message: 'Those files couldn’t be added.' };
}

export function deleteAudioFile(fileUri: string): void {
  const f = new File(fileUri);
  if (f.exists) f.delete();
}
