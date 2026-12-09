// The sidebar glass outline and motion (src/ui/nav/liquidShape.ts, LIQUID_* in src/ui/motion.ts).
import { describe, expect, it } from "vitest";
import { LIQUID_HEAD, LIQUID_SHAPE, LIQUID_TAIL } from "../src/ui/motion";
import { liquidPath, tailWidth } from "../src/ui/nav/liquidShape";
import { isSettled, stepSpring, type SpringState } from "../src/ui/nav/spring";

/** The x of each cubic segment's end point: the right waist, the lower right, then the left side. */
const cubicEnds = (d: string) => [...d.matchAll(/C[-\d. ]+? ([-\d.]+) ([-\d.]+)(?= [A-Z])/g)].map((m) => Number(m[1]));
const xs = (d: string) => [...d.matchAll(/[MHQC ]([-\d.]+) ([-\d.]+)/g)].map((m) => Number(m[1]));

const H = 42;
const W = 220;
const CX = 110;

describe("liquid glass outline", () => {
  it("is a plain rounded rectangle at rest", () => {
    const d = liquidPath({ top: 100, width: W }, { top: 100, width: W }, H, CX, 12);
    expect(d.startsWith("M12 100")).toBe(true);
    expect(d.endsWith("Z")).toBe(true);
    expect(cubicEnds(d)).toEqual([220, 220, 0, 0]);
    expect(Math.min(...xs(d))).toBe(0);
    expect(Math.max(...xs(d))).toBe(220);
  });

  it("pinches into a shallow concave waist as head and tail part", () => {
    const near = cubicEnds(liquidPath({ top: 120, width: W }, { top: 100, width: W }, H, CX, 12));
    const far = cubicEnds(liquidPath({ top: 300, width: W }, { top: 100, width: W }, H, CX, 12));
    expect(near[0]).toBeLessThan(W);
    expect(far[0]).toBeLessThan(near[0]!);
    // Subtle: the waist always keeps at least 86% of the width.
    expect(far[0]! - far[2]!).toBeGreaterThanOrEqual(W * (1 - LIQUID_SHAPE.maxPinch) - 0.01);
  });

  it("spans from the upper capsule's top to the lower capsule's bottom, either way round", () => {
    const down = liquidPath({ top: 300, width: W }, { top: 100, width: 180 }, H, CX, 12);
    const up = liquidPath({ top: 100, width: 180 }, { top: 300, width: W }, H, CX, 12);
    expect(down).toBe(up);
    const ys = [...down.matchAll(/[MHQC ][-\d.]+ ([-\d.]+)/g)].map((m) => Number(m[1]));
    expect(Math.min(...ys)).toBe(100);
    expect(Math.max(...ys)).toBe(342);
  });

  it("narrows the tail only a little as it falls behind", () => {
    expect(tailWidth(W, 0, H)).toBe(W);
    expect(tailWidth(W, H / 4, H)).toBeLessThan(W);
    expect(tailWidth(W, 10 * H, H)).toBeCloseTo(W * (1 - LIQUID_SHAPE.tailNarrow));
  });
});

/** Runs head and tail toward `targets` (switching every `every` frames) at 60 fps, as the sidebar
 *  does, and reports timing and the largest visible stretch. */
function simulate(targets: number[], every = 1000) {
  let head: SpringState = { x: 0, v: 0 };
  let tail: SpringState = { x: 0, v: 0 };
  let stretchMax = 0;
  let overshoot = 0;
  let reached95 = 0;
  let settled = 0;
  const last = targets[targets.length - 1]!;
  for (let frame = 1; frame <= 120; frame++) {
    const target = targets[Math.min(targets.length - 1, Math.floor((frame - 1) / every))]!;
    head = stepSpring(head, target, 1 / 60, LIQUID_HEAD);
    tail = stepSpring(tail, target, 1 / 60, LIQUID_TAIL);
    const drawn = Math.min(Math.abs(tail.x - head.x), H * LIQUID_SHAPE.reach);
    stretchMax = Math.max(stretchMax, drawn / H);
    if (target === last) overshoot = Math.max(overshoot, Math.sign(last) * (head.x - last), Math.sign(last) * (tail.x - last));
    if (!reached95 && target === last && Math.abs(head.x) >= 0.95 * Math.abs(last)) reached95 = (frame * 1000) / 60;
    if (!settled && target === last && isSettled(head, last, LIQUID_HEAD) && isSettled(tail, last, LIQUID_TAIL)) settled = (frame * 1000) / 60;
  }
  return { stretchMax, overshoot, reached95, settled };
}

describe("liquid glass motion", () => {
  it("moves fast, settles within ~320ms and barely overshoots on a long jump", () => {
    const r = simulate([300]);
    expect(r.reached95).toBeLessThanOrEqual(160);
    expect(r.settled).toBeLessThanOrEqual(380);
    expect(r.overshoot).toBeLessThan(1);
    expect(r.stretchMax).toBeLessThanOrEqual(LIQUID_SHAPE.reach + 1e-9);
  });

  it("moves to the next item even quicker", () => {
    const r = simulate([44]);
    expect(r.settled).toBeLessThanOrEqual(300);
    expect(r.overshoot).toBeLessThan(0.5);
  });

  it("stays only slightly stretched while the pointer sweeps quickly across the menu", () => {
    const r = simulate([44, 88, 132, 176, 220, 264, 308, 352, 396, 440], 2);
    expect(r.stretchMax).toBeLessThanOrEqual(LIQUID_SHAPE.reach + 1e-9);
    expect(r.settled).toBeGreaterThan(0);
    expect(r.overshoot).toBeLessThan(2);
  });
});
