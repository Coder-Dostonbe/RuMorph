// The sidebar glass outline (src/ui/nav/liquidShape.ts).
import { describe, expect, it } from "vitest";
import { liquidPath, tailWidth } from "../src/ui/nav/liquidShape";

/** The x of each cubic segment's end point: the right waist, the lower right, then the left side. */
const cubicEnds = (d: string) => [...d.matchAll(/C[-\d. ]+? ([-\d.]+) ([-\d.]+)(?= [A-Z])/g)].map((m) => Number(m[1]));
const xs = (d: string) => [...d.matchAll(/[MHQC ]([-\d.]+) ([-\d.]+)/g)].map((m) => Number(m[1]));

describe("liquid glass outline", () => {
  const H = 42;
  const W = 220;
  const CX = 110;

  it("is a plain rounded rectangle at rest", () => {
    const d = liquidPath({ top: 100, width: W }, { top: 100, width: W }, H, CX, 12);
    expect(d.startsWith("M12 100")).toBe(true);
    expect(d.endsWith("Z")).toBe(true);
    expect(cubicEnds(d)).toEqual([220, 220, 0, 0]);
    expect(Math.min(...xs(d))).toBe(0);
    expect(Math.max(...xs(d))).toBe(220);
  });

  it("pinches into a concave waist as head and tail part, more the further apart", () => {
    const near = cubicEnds(liquidPath({ top: 140, width: W }, { top: 100, width: W }, H, CX, 12));
    const far = cubicEnds(liquidPath({ top: 300, width: W }, { top: 100, width: W }, H, CX, 12));
    expect(near[0]).toBeLessThan(W);
    expect(far[0]).toBeLessThan(near[0]!);
    expect(far[2]).toBeGreaterThan(near[2]!);
    // Never closes: the waist keeps at least 38% of the width.
    expect(far[0]! - far[2]!).toBeGreaterThanOrEqual(W * 0.38 - 0.01);
  });

  it("spans from the upper capsule's top to the lower capsule's bottom, either way round", () => {
    const down = liquidPath({ top: 300, width: W }, { top: 100, width: 180 }, H, CX, 12);
    const up = liquidPath({ top: 100, width: 180 }, { top: 300, width: W }, H, CX, 12);
    expect(down).toBe(up);
    const ys = [...down.matchAll(/[MHQC ][-\d.]+ ([-\d.]+)/g)].map((m) => Number(m[1]));
    expect(Math.min(...ys)).toBe(100);
    expect(Math.max(...ys)).toBe(342);
  });

  it("narrows the tail as it falls behind, down to 70%", () => {
    expect(tailWidth(W, 0, H)).toBe(W);
    expect(tailWidth(W, H, H)).toBeLessThan(W);
    expect(tailWidth(W, 10 * H, H)).toBeCloseTo(W * 0.7);
  });
});
