/** Largest box with the given aspect ratio (w/h) that fits inside `box`. */
export function fitFrame(box: { w: number; h: number }, aspect: number) {
  if (box.w <= 0 || box.h <= 0 || aspect <= 0) return { width: 0, height: 0 };
  let height = box.h;
  let width = height * aspect;
  if (width > box.w) {
    width = box.w;
    height = width / aspect;
  }
  return { width: Math.floor(width), height: Math.floor(height) };
}
