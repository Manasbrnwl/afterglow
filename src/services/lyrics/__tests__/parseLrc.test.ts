import { parseLrc } from '../parser/parseLrc';

function synced(input: string) {
  const r = parseLrc(input);
  if (!r.ok || r.lyrics.kind !== 'synced')
    throw new Error(`expected synced, got ${JSON.stringify(r)}`);
  return r.lyrics;
}

describe('parseLrc', () => {
  it('parses the basic format from the brief', () => {
    const l = synced(
      '[00:12.50] First line of the song\n[00:16.20] Second line of the song\n[00:20.10] Third line of the song',
    );
    expect(l.lines).toEqual([
      { timeMs: 12_500, text: 'First line of the song' },
      { timeMs: 16_200, text: 'Second line of the song' },
      { timeMs: 20_100, text: 'Third line of the song' },
    ]);
  });

  it('handles 1-, 2- and 3-digit fractions and no fraction', () => {
    const l = synced('[00:01.5]a\n[00:02.50]b\n[00:03.500]c\n[00:04]d\n[00:05:25]e');
    expect(l.lines.map((x) => x.timeMs)).toEqual([1500, 2500, 3500, 4000, 5250]);
  });

  it('supports minutes beyond 59', () => {
    expect(synced('[75:00.00]long mix').lines[0]?.timeMs).toBe(4_500_000);
  });

  it('expands repeated timestamps and sorts the result', () => {
    const l = synced('[00:30.00][01:30.00]Chorus\n[00:10.00]Verse');
    expect(l.lines).toEqual([
      { timeMs: 10_000, text: 'Verse' },
      { timeMs: 30_000, text: 'Chorus' },
      { timeMs: 90_000, text: 'Chorus' },
    ]);
  });

  it('keeps file order for identical timestamps', () => {
    const l = synced('[00:05.00]first\n[00:05.00]second');
    expect(l.lines.map((x) => x.text)).toEqual(['first', 'second']);
  });

  it('reads metadata and the offset tag', () => {
    const l = synced('[ti:Song]\n[ar:Artist]\n[offset:+250]\n[length: 03:20]\n[00:01.00]x');
    expect(l.meta).toMatchObject({ ti: 'Song', ar: 'Artist', length: '03:20' });
    expect(l.fileOffsetMs).toBe(250);
    expect(synced('[offset:-400]\n[00:01.00]x').fileOffsetMs).toBe(-400);
  });

  it('keeps blank timed lines as instrumental gaps but drops leading ones', () => {
    const l = synced('[00:00.00]\n[00:05.00]sing\n[00:09.00]\n[00:12.00]again');
    expect(l.lines.map((x) => x.text)).toEqual(['sing', '', 'again']);
  });

  it('parses enhanced word timings and strips the tags from text', () => {
    const l = synced('[00:10.00]<00:10.00>Hello <00:10.50>bright <00:11.20>world');
    expect(l.lines[0]?.text).toBe('Hello bright world');
    expect(l.lines[0]?.words?.map((w) => w.timeMs)).toEqual([10_000, 10_500, 11_200]);
  });

  it('tolerates BOM, CRLF and trailing whitespace', () => {
    const l = synced('﻿[00:01.00]one  \r\n[00:02.00]two\r\n');
    expect(l.lines.map((x) => x.text)).toEqual(['one', 'two']);
  });

  it('ignores time tags with invalid seconds', () => {
    const l = synced('[00:75.00]bad\n[00:02.00]good');
    expect(l.lines.map((x) => x.text)).toEqual(['good']);
  });

  it('falls back to plain lyrics when there are no time tags', () => {
    const r = parseLrc('[ti:Plain]\nLine one\n\nLine two');
    expect(r).toEqual({
      ok: true,
      lyrics: { kind: 'plain', lines: ['Line one', 'Line two'], meta: { ti: 'Plain' } },
    });
  });

  it('returns typed errors instead of throwing', () => {
    expect(parseLrc('')).toEqual({ ok: false, error: 'empty' });
    expect(parseLrc('   \n  ')).toEqual({ ok: false, error: 'empty' });
    expect(parseLrc('[ti:Only metadata]\n[ar:Someone]')).toEqual({ ok: false, error: 'no-lyrics' });
    expect(parseLrc('[00:01.00]\n[00:02.00]')).toEqual({ ok: false, error: 'no-lyrics' });
  });

  it('survives binary-looking garbage', () => {
    expect(() => parseLrc('\u0000\u0001[[[::]]]<<>>�')).not.toThrow();
  });
});
