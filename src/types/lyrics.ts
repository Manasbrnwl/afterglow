export interface LyricWord {
  timeMs: number;
  text: string;
}

export interface LyricLine {
  /** Start time in ms, before any offset is applied. */
  timeMs: number;
  /** Display text; '' marks an instrumental gap. */
  text: string;
  /** Word timings from enhanced LRC (`<mm:ss.xx>`), when present. */
  words?: LyricWord[];
}

export type Lyrics =
  | {
      kind: 'synced';
      lines: LyricLine[];
      /** From the file's [offset:] tag. Positive shows lyrics earlier. */
      fileOffsetMs: number;
      meta: Record<string, string>;
    }
  | { kind: 'plain'; lines: string[]; meta: Record<string, string> };

export type LrcParseError = 'empty' | 'no-lyrics';

export type LrcParseResult = { ok: true; lyrics: Lyrics } | { ok: false; error: LrcParseError };
