import { lyricWindow } from '../lyricWindow';

describe('lyricWindow', () => {
  it('synced: previous, current and upcoming lines', () => {
    expect(lyricWindow('synced', 10, 4, 2)).toEqual({ start: 3, end: 6 });
    expect(lyricWindow('synced', 10, -1, 2)).toEqual({ start: 0, end: 2 });
    expect(lyricWindow('synced', 10, 9, 2)).toEqual({ start: 8, end: 9 });
  });
  it('highlighted: fixed pages that turn when the current line leaves them', () => {
    expect(lyricWindow('highlighted', 10, 0, 2)).toEqual({ start: 0, end: 3 });
    expect(lyricWindow('highlighted', 10, 3, 2)).toEqual({ start: 0, end: 3 });
    expect(lyricWindow('highlighted', 10, 4, 2)).toEqual({ start: 4, end: 7 });
    expect(lyricWindow('highlighted', 10, 9, 2)).toEqual({ start: 8, end: 9 });
  });
  it('manual: every line', () => {
    expect(lyricWindow('manual', 5, 2, 2)).toEqual({ start: 0, end: 4 });
  });
  it('handles no lines', () => {
    expect(lyricWindow('synced', 0, 0, 2)).toEqual({ start: 0, end: -1 });
  });
});
