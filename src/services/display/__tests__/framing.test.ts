import { clampTransform, framing, toUnit } from '../framing';

describe('framing', () => {
  it('cover fills a portrait frame with a landscape photo and allows horizontal pan', () => {
    const f = framing(4000, 3000, 400, 800, 'cover', 1);
    expect(f.height).toBeCloseTo(800);
    expect(f.width).toBeCloseTo(1066.67, 1);
    expect(f.maxX).toBeCloseTo(333.33, 1);
    expect(f.maxY).toBe(0);
  });
  it('contain shows the whole photo with no pan at zoom 1', () => {
    const f = framing(4000, 3000, 400, 800, 'contain', 1);
    expect(f.width).toBeCloseTo(400);
    expect(f.top).toBeCloseTo(250);
    expect(f.maxX).toBe(0);
    expect(f.maxY).toBe(0);
  });
  it('zoom creates room to pan', () => {
    const f = framing(1000, 1000, 500, 500, 'contain', 2);
    expect(f.maxX).toBeCloseTo(250);
  });
});

describe('clampTransform / toUnit', () => {
  it('clamps zoom and pan', () => {
    expect(clampTransform({ scale: 9, tx: 3, ty: -3 })).toEqual({ scale: 4, tx: 1, ty: -1 });
    expect(clampTransform({ scale: 0.2, tx: 0, ty: 0 }).scale).toBe(1);
  });
  it('maps px to -1..1 and handles no overflow', () => {
    expect(toUnit(50, 100)).toBe(0.5);
    expect(toUnit(500, 100)).toBe(1);
    expect(toUnit(50, 0)).toBe(0);
  });
});
