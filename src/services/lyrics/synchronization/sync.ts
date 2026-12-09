import type { LyricLine } from '@/types/lyrics';
import type { PlaybackSnapshot } from '@/types/playback';

/** Current playback position, extrapolated from the last snapshot. */
export function estimatePositionMs(snapshot: PlaybackSnapshot, nowMs: number): number {
  if (snapshot.state !== 'playing') return snapshot.positionMs;
  const elapsed = Math.max(0, nowMs - snapshot.capturedAt);
  return snapshot.positionMs + elapsed * snapshot.rate;
}

/**
 * Position on the lyrics timeline. Positive offsets show lyrics earlier
 * (LRC [offset:] convention); the user offset adds to the file offset.
 */
export function lyricTimeMs(
  positionMs: number,
  fileOffsetMs: number,
  userOffsetMs: number,
): number {
  return positionMs + fileOffsetMs + userOffsetMs;
}

/** Index of the line sung at `timeMs`; -1 before the first line. Binary search. */
export function lineIndexAt(lines: readonly LyricLine[], timeMs: number): number {
  let lo = 0;
  let hi = lines.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const line = lines[mid];
    if (line === undefined) break;
    if (line.timeMs <= timeMs) {
      found = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return found;
}

/** Milliseconds of playback until the line after `index` starts; null if none. */
export function msUntilNextLine(
  lines: readonly LyricLine[],
  index: number,
  timeMs: number,
): number | null {
  const next = lines[index + 1];
  if (!next) return null;
  return Math.max(0, next.timeMs - timeMs);
}
