import { displayLongSide, fitLongSide, MAX_DISPLAY_LONG_SIDE } from '../derivativeSizes';

describe('displayLongSide', () => {
  it('scales the screen long side by 1.25', () => {
    expect(displayLongSide(400, 800, 2)).toBe(2000);
  });
  it('caps at the maximum', () => {
    expect(displayLongSide(500, 1100, 3.5)).toBe(MAX_DISPLAY_LONG_SIDE);
  });
});

describe('fitLongSide', () => {
  it('constrains width for landscape images', () => {
    expect(fitLongSide(8000, 6000, 2000)).toEqual({ width: 2000 });
  });
  it('constrains height for portrait images', () => {
    expect(fitLongSide(3000, 4000, 2000)).toEqual({ height: 2000 });
  });
  it('never upscales small images', () => {
    expect(fitLongSide(800, 600, 2000)).toBeNull();
  });
  it('rejects degenerate sizes', () => {
    expect(fitLongSide(0, 600, 2000)).toBeNull();
  });
});
