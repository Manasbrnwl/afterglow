import type { LyricLine } from '@/types/lyrics';
import type { PlaybackSnapshot } from '@/types/playback';

import {
  estimatePositionMs,
  lineIndexAt,
  lyricTimeMs,
  msUntilNextLine,
} from '../synchronization/sync';

const lines: LyricLine[] = [
  { timeMs: 1000, text: 'a' },
  { timeMs: 3000, text: 'b' },
  { timeMs: 3000, text: 'b2' },
  { timeMs: 7000, text: 'c' },
];

const snap = (o: Partial<PlaybackSnapshot>): PlaybackSnapshot => ({
  track: null,
  state: 'playing',
  positionMs: 10_000,
  capturedAt: 5_000,
  rate: 1,
  ...o,
});

describe('estimatePositionMs', () => {
  it('extrapolates while playing', () => {
    expect(estimatePositionMs(snap({}), 6_500)).toBe(11_500);
  });
  it('respects playback rate', () => {
    expect(estimatePositionMs(snap({ rate: 2 }), 6_000)).toBe(12_000);
  });
  it('freezes when paused or buffering', () => {
    expect(estimatePositionMs(snap({ state: 'paused' }), 99_999)).toBe(10_000);
    expect(estimatePositionMs(snap({ state: 'buffering' }), 99_999)).toBe(10_000);
  });
  it('never runs backwards if the clock is behind the snapshot', () => {
    expect(estimatePositionMs(snap({}), 4_000)).toBe(10_000);
  });
});

describe('lyricTimeMs', () => {
  it('adds file and user offsets (positive = lyrics earlier)', () => {
    expect(lyricTimeMs(10_000, 250, -500)).toBe(9_750);
  });
});

describe('lineIndexAt', () => {
  it('is -1 before the first line', () => {
    expect(lineIndexAt(lines, 999)).toBe(-1);
  });
  it('switches exactly on the timestamp', () => {
    expect(lineIndexAt(lines, 1000)).toBe(0);
    expect(lineIndexAt(lines, 2999)).toBe(0);
  });
  it('lands on the last of equal timestamps', () => {
    expect(lineIndexAt(lines, 3000)).toBe(2);
  });
  it('stays on the final line after the end', () => {
    expect(lineIndexAt(lines, 1_000_000)).toBe(3);
  });
  it('handles empty input', () => {
    expect(lineIndexAt([], 5000)).toBe(-1);
  });
});

describe('msUntilNextLine', () => {
  it('measures to the next line', () => {
    expect(msUntilNextLine(lines, 0, 1500)).toBe(1500);
    expect(msUntilNextLine(lines, -1, 0)).toBe(1000);
  });
  it('is null after the last line', () => {
    expect(msUntilNextLine(lines, 3, 8000)).toBeNull();
  });
});
