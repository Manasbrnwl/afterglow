/**
 * Original placeholder lines (written for AFTERGLOW, not from any song) used
 * to preview how lyrics will float over the user's photo.
 */
export const SAMPLE_LYRICS = [
  'the window keeps the last of the light',
  'and every song remembers where we were',
  'stay a little longer in the glow',
] as const;

/** Synced sample used by the customization preview (original lines). */
export const SAMPLE_SYNCED = {
  kind: 'synced' as const,
  fileOffsetMs: 0,
  meta: {},
  lines: [
    { timeMs: 0, text: 'the window keeps the last of the light' },
    { timeMs: 5000, text: 'and every song remembers where we were' },
    { timeMs: 10000, text: 'stay a little longer in the glow' },
    { timeMs: 15000, text: 'a photograph that hums along' },
    { timeMs: 20000, text: 'the room goes quiet, the words stay on' },
    { timeMs: 25000, text: 'the city folds into the dark' },
  ],
};
