import { placeBlock } from '../placement';

const W = 400;
const H = 800;
const pad = 20;

/** Centre of the block on screen from the translate values. */
const centre = (t: { translateX: number; translateY: number }, w: number, h: number) => ({
  x: t.translateX + w / 2,
  y: H + t.translateY - h / 2,
});

describe('placeBlock', () => {
  it('places an unrotated block by centre x and bottom edge', () => {
    const t = placeBlock(0.5, 0.75, 200, 100, 0, W, H, pad, 0);
    expect(centre(t, 200, 100)).toEqual({ x: 200, y: 550 });
  });

  it('keeps an unrotated block inside the frame', () => {
    const t = placeBlock(0, 1, 200, 100, 0, W, H, pad, 0);
    expect(centre(t, 200, 100)).toEqual({ x: 120, y: 730 });
  });

  it('uses the rotated bounding box at 90°', () => {
    // 300×100 block rotated 90° occupies 100×300.
    const t = placeBlock(1, 0.2, 300, 100, 90, W, H, pad, 0);
    const c = centre(t, 300, 100);
    expect(c.x).toBeCloseTo(330); // 400 - 20 - 50
    expect(c.y).toBeCloseTo(170); // top 20 + 150
  });

  it('respects the top inset (clock)', () => {
    const t = placeBlock(0.5, 0.1, 200, 100, 0, W, H, pad, 300);
    expect(centre(t, 200, 100).y).toBe(350);
  });

  it('scales down and centres a block too big to fit', () => {
    const t = placeBlock(0.9, 0.9, 1000, 100, 0, W, H, pad, 0);
    expect(t.scale).toBeCloseTo(360 / 1000);
    expect(centre(t, 1000, 100).x).toBeCloseTo(200);
  });

  it('shrinks a wide block rotated 45° so its corners stay inside', () => {
    const t = placeBlock(0.5, 0.5, 344, 200, 45, W, H, pad, 0);
    const box = (344 + 200) * Math.SQRT1_2 * t.scale;
    expect(t.scale).toBeLessThan(1);
    expect(box).toBeCloseTo(360);
  });

  it('does not scale a block that fits', () => {
    expect(placeBlock(0.5, 0.5, 200, 100, 0, W, H, pad, 0).scale).toBe(1);
  });

  it('treats 180° like 0° for bounds', () => {
    const a = placeBlock(0.5, 0.5, 200, 100, 0, W, H, pad, 0);
    const b = placeBlock(0.5, 0.5, 200, 100, 180, W, H, pad, 0);
    expect(b.translateX).toBeCloseTo(a.translateX);
    expect(b.translateY).toBeCloseTo(a.translateY);
  });
});
