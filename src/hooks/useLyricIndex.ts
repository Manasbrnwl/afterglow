import { useEffect, useState } from 'react';

import {
  estimatePositionMs,
  lineIndexAt,
  lyricTimeMs,
  msUntilNextLine,
} from '@/services/lyrics/synchronization/sync';
import type { Lyrics } from '@/types/lyrics';
import type { PlaybackSnapshot } from '@/types/playback';

/**
 * Current synced-lyrics line. Battery-friendly: no per-frame loop; it
 * computes when the next line starts and sets a single timer, rescheduling
 * whenever a new playback snapshot arrives (seek, pause, resync).
 */
export function useLyricIndex(
  lyrics: Lyrics | null,
  snapshot: PlaybackSnapshot,
  userOffsetMs: number,
): number {
  const [index, setIndex] = useState(-1);
  const synced = lyrics?.kind === 'synced' ? lyrics : null;

  useEffect(() => {
    if (!synced) return;
    const { lines, fileOffsetMs } = synced;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const tick = () => {
      const t = lyricTimeMs(
        estimatePositionMs(snapshot, performance.now()),
        fileOffsetMs,
        userOffsetMs,
      );
      const i = lineIndexAt(lines, t);
      setIndex(i);
      if (snapshot.state !== 'playing') return;
      const wait = msUntilNextLine(lines, i, t);
      if (wait === null) return;
      // Timeline ms -> wall-clock ms; +16 ms lands just past the boundary.
      timer = setTimeout(tick, wait / (snapshot.rate || 1) + 16);
    };
    timer = setTimeout(tick, 0);
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [synced, snapshot, userOffsetMs]);

  return synced ? index : -1;
}
