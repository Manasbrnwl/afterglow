import type { LrcParseResult, LyricLine, LyricWord } from '@/types/lyrics';

const TIME_TAG = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;
const LEADING_TIME_TAGS = /^(\s*\[\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?\])+/;
const META_TAG = /^\s*\[([a-zA-Z#]+):(.*)\]\s*$/;
const WORD_TAG = /<(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?>/g;

/** "5" → 500 ms, "50" → 500 ms, "500" → 500 ms. */
function fractionToMs(frac: string | undefined): number {
  if (!frac) return 0;
  if (frac.length === 1) return Number(frac) * 100;
  if (frac.length === 2) return Number(frac) * 10;
  return Number(frac);
}

function toMs(min: string, sec: string, frac: string | undefined): number {
  return Number(min) * 60_000 + Number(sec) * 1000 + fractionToMs(frac);
}

function parseWords(body: string): { text: string; words?: LyricWord[] } {
  if (!body.includes('<')) return { text: body.trim() };
  const words: LyricWord[] = [];
  const parts = body.split(WORD_TAG);
  // split() with 3 capture groups yields: [pre, m, s, f, text, m, s, f, text, ...]
  for (let i = 1; i + 3 < parts.length + 1; i += 4) {
    const min = parts[i];
    const sec = parts[i + 1];
    const text = parts[i + 3] ?? '';
    if (min === undefined || sec === undefined) break;
    if (text.trim() !== '') words.push({ timeMs: toMs(min, sec, parts[i + 2]), text });
  }
  const text = body.replace(WORD_TAG, '').replace(/\s+/g, ' ').trim();
  return words.length > 0 ? { text, words } : { text };
}

/**
 * Parses LRC (simple, multi-timestamp and enhanced word-level) into
 * synced lyrics. Files without any time tags fall back to plain lyrics.
 * Never throws: malformed input returns a typed error.
 */
export function parseLrc(input: string): LrcParseResult {
  const source = input.replace(/^﻿/, '');
  if (source.trim() === '') return { ok: false, error: 'empty' };

  const meta: Record<string, string> = {};
  const timed: (LyricLine & { order: number })[] = [];
  const plain: string[] = [];
  let order = 0;

  for (const rawLine of source.split(/\r\n|\r|\n/)) {
    const line = rawLine.trimEnd();

    const leading = LEADING_TIME_TAGS.exec(line);
    if (leading) {
      const tags = leading[0];
      const body = line.slice(tags.length);
      const { text, words } = parseWords(body);
      for (const m of tags.matchAll(TIME_TAG)) {
        const [, min, sec, frac] = m;
        if (min === undefined || sec === undefined) continue;
        if (Number(sec) >= 60) continue;
        const entry: LyricLine & { order: number } = {
          timeMs: toMs(min, sec, frac),
          text,
          order: order++,
        };
        if (words) entry.words = words;
        timed.push(entry);
      }
      continue;
    }

    const metaMatch = META_TAG.exec(line);
    if (metaMatch) {
      const [, key, value] = metaMatch;
      if (key !== undefined && value !== undefined) meta[key.toLowerCase()] = value.trim();
      continue;
    }

    if (line.trim() !== '') plain.push(line.trim());
  }

  if (timed.length > 0) {
    // Stable sort: equal timestamps keep file order.
    timed.sort((a, b) => a.timeMs - b.timeMs || a.order - b.order);
    const lines: LyricLine[] = timed.map(({ order: _order, ...l }) => l);
    // Drop leading instrumental gaps; keep gaps between sung lines.
    while (lines.length > 0 && lines[0]?.text === '') lines.shift();
    if (lines.every((l) => l.text === '')) return { ok: false, error: 'no-lyrics' };
    const offset = Number.parseInt(meta.offset ?? '0', 10);
    return {
      ok: true,
      lyrics: { kind: 'synced', lines, fileOffsetMs: Number.isFinite(offset) ? offset : 0, meta },
    };
  }

  if (plain.length > 0) return { ok: true, lyrics: { kind: 'plain', lines: plain, meta } };
  return { ok: false, error: 'no-lyrics' };
}
