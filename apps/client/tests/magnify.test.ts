// Dock-style magnification of the sidebar (src/ui/nav/magnify.ts).
import { describe, expect, it } from "vitest";
import { magnification } from "../src/ui/nav/magnify";

const H = 44;
const centers = [22, 66, 110, 154, 198];

describe("sidebar magnification", () => {
  it("is strongest under the pointer, small for neighbours, zero further away", () => {
    const m = magnification(110, centers, H);
    expect(m[2]).toBe(1);
    expect(m[1]).toBeGreaterThan(0);
    expect(m[1]).toBeLessThan(0.15);
    expect(m[3]).toBe(m[1]);
    expect(m[0]).toBe(0);
    expect(m[4]).toBe(0);
  });

  it("shares the response between two items when the pointer is between them", () => {
    const m = magnification(88, centers, H);
    expect(m[1]).toBe(m[2]);
    expect(m[1]).toBeGreaterThan(0.5);
    expect(m[1]).toBeLessThan(1);
  });

  it("changes smoothly as the pointer moves", () => {
    let previous = magnification(100, centers, H)[2]!;
    for (let y = 101; y <= 110; y++) {
      const next = magnification(y, centers, H)[2]!;
      expect(next).toBeGreaterThanOrEqual(previous);
      expect(next - previous).toBeLessThan(0.1);
      previous = next;
    }
  });

  it("under reduced motion only the nearest item responds", () => {
    expect(magnification(100, centers, H, true)).toEqual([0, 0, 1, 0, 0]);
    expect(magnification(400, centers, H, true)).toEqual([0, 0, 0, 0, 0]);
  });

  it("handles an empty menu", () => {
    expect(magnification(10, [], H)).toEqual([]);
  });
});
