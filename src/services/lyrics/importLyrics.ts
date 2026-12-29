import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';

import { parseLrc } from '@/services/lyrics/parser/parseLrc';
import type { LrcParseError } from '@/types/lyrics';

export type LyricsFileResult =
  | { ok: true; raw: string; synced: boolean }
  | { ok: false; reason: 'canceled' | 'unreadable' | LrcParseError; message: string };

const MESSAGES: Record<LrcParseError | 'unreadable', string> = {
  empty: 'That file is empty.',
  'no-lyrics': 'No lyrics were found in that file.',
  unreadable: 'That file couldn’t be read. Choose an .lrc or .txt file.',
};

/** Picks an .lrc/.txt file and validates it before anything is saved. */
export async function pickLyricsFile(): Promise<LyricsFileResult> {
  let res: DocumentPicker.DocumentPickerResult;
  try {
    // .lrc has no registered MIME type on most devices, so accept any file and validate.
    res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  } catch {
    return { ok: false, reason: 'unreadable', message: MESSAGES.unreadable };
  }
  if (res.canceled || !res.assets[0]) return { ok: false, reason: 'canceled', message: '' };

  let raw: string;
  try {
    const file = new File(res.assets[0].uri);
    if ((file.size ?? 0) > 512 * 1024) {
      return { ok: false, reason: 'unreadable', message: 'That file is too large to be lyrics.' };
    }
    raw = await file.text();
  } catch {
    return { ok: false, reason: 'unreadable', message: MESSAGES.unreadable };
  }

  const parsed = parseLrc(raw);
  if (!parsed.ok) return { ok: false, reason: parsed.error, message: MESSAGES[parsed.error] };
  return { ok: true, raw, synced: parsed.lyrics.kind === 'synced' };
}
