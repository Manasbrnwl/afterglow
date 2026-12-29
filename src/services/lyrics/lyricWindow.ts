import type { LyricMode } from '@/types/display';

/** Inclusive range of line indices to render for a display mode. */
export function lyricWindow(
  mode: LyricMode,
  total: number,
  index: number,
  upcoming: number,
): { start: number; end: number } {
  if (total <= 0) return { start: 0, end: -1 };
  const last = total - 1;
  const current = Math.max(0, Math.min(index, last));
  if (mode === 'manual') return { start: 0, end: last };
  if (mode === 'highlighted') {
    const size = Math.max(3, upcoming + 2);
    const start = Math.floor(current / size) * size;
    return { start, end: Math.min(last, start + size - 1) };
  }
  return { start: Math.max(0, index - 1), end: Math.min(last, current + upcoming) };
}
