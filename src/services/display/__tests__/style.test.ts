import {
  BUILT_IN_PRESETS,
  DEFAULT_FRAME,
  DEFAULT_STYLE,
  sanitizeFrame,
  sanitizeStyle,
} from '../style';

describe('sanitizeStyle', () => {
  it('returns defaults for garbage', () => {
    expect(sanitizeStyle(null)).toEqual(DEFAULT_STYLE);
    expect(sanitizeStyle('x')).toEqual(DEFAULT_STYLE);
  });
  it('clamps out-of-range numbers and rejects bad enums and colours', () => {
    const s = sanitizeStyle({
      lyrics: { scale: 99, opacity: -1, mode: 'karaoke', color: 'red', upcoming: 2.6, x: NaN },
      photo: { brightness: 0 },
    });
    expect(s.lyrics.scale).toBe(1.8);
    expect(s.lyrics.opacity).toBe(0.3);
    expect(s.lyrics.mode).toBe('synced');
    expect(s.lyrics.color).toBe(DEFAULT_STYLE.lyrics.color);
    expect(s.lyrics.upcoming).toBe(3);
    expect(s.lyrics.x).toBe(DEFAULT_STYLE.lyrics.x);
    expect(s.photo.brightness).toBe(0.3);
  });
  it('keeps valid values', () => {
    const s = sanitizeStyle({ lyrics: { align: 'right', font: 'sans', color: '#bde0fe' } });
    expect(s.lyrics).toMatchObject({ align: 'right', font: 'sans', color: '#bde0fe' });
  });
  it('every built-in preset is already valid', () => {
    for (const p of BUILT_IN_PRESETS) expect(sanitizeStyle(p.style)).toEqual(p.style);
  });
});

describe('sanitizeFrame', () => {
  it('only allows the offered auto-hide delays', () => {
    expect(sanitizeFrame({ autoHideMs: 1234 }).autoHideMs).toBe(DEFAULT_FRAME.autoHideMs);
    expect(sanitizeFrame({ autoHideMs: 10000, clock: true })).toMatchObject({
      autoHideMs: 10000,
      clock: true,
    });
  });
});

describe('rotation', () => {
  it('defaults to level, clamps and rounds', () => {
    expect(sanitizeStyle({}).lyrics.rotation).toBe(0);
    expect(sanitizeStyle({ lyrics: { rotation: 400 } }).lyrics.rotation).toBe(180);
    expect(sanitizeStyle({ lyrics: { rotation: -12.6 } }).lyrics.rotation).toBe(-13);
  });
});
