// Dock-style magnification for the desktop sidebar: how strongly each item responds (0–1) to the
// pointer's distance from its centre. The item under the pointer gets about 1, a direct neighbour
// about a tenth, items further away nothing. Under reduced motion only the nearest item responds.

/** Falloff steepness: at one item height away the response is e^-2.2 ≈ 0.11. */
const FALLOFF = 2.2;
const CUTOFF = 0.02;

export function magnification(pointerY: number, centers: number[], itemHeight: number, nearestOnly = false): number[] {
  if (!centers.length || itemHeight <= 0) return centers.map(() => 0);
  if (nearestOnly) {
    let best = 0;
    centers.forEach((c, i) => {
      if (Math.abs(c - pointerY) < Math.abs(centers[best]! - pointerY)) best = i;
    });
    return centers.map((_, i) => (i === best && Math.abs(centers[best]! - pointerY) <= itemHeight ? 1 : 0));
  }
  return centers.map((c) => {
    const d = (pointerY - c) / itemHeight;
    const v = Math.exp(-FALLOFF * d * d);
    return v < CUTOFF ? 0 : Math.round(v * 1000) / 1000;
  });
}
