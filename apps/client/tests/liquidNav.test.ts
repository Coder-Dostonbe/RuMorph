// The Liquid Glass indicator's physics (src/ui/nav/spring.ts) and the sidebar's saved state.
import { createPinia, setActivePinia } from "pinia";
import { describe, expect, it, vi } from "vitest";

const storage = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
});
vi.stubGlobal("document", { documentElement: { dataset: {}, lang: "uz" } });

const { isSettled, neck, stepSpring, stretch } = await import("../src/ui/nav/spring");
const { SPRING } = await import("../src/ui/motion");
const { useSettings } = await import("../src/stores/settings");

/** Runs the spring at 60 fps until it settles; returns the frames it took and the path. */
function run(from: number, to: number, v = 0, maxFrames = 600) {
  let s = { x: from, v };
  const path: number[] = [];
  for (let i = 1; i <= maxFrames; i++) {
    s = stepSpring(s, to, 1 / 60);
    path.push(s.x);
    if (isSettled(s, to)) return { frames: i, path, state: s };
  }
  return { frames: Infinity, path, state: s };
}

describe("spring", () => {
  it("settles on the target in well under a second", () => {
    const { frames, state } = run(0, 300);
    expect(frames).toBeLessThan(40);
    expect(Math.abs(state.x - 300)).toBeLessThan(SPRING.restDelta);
  });

  it("overshoots by at most a few pixels over a long move", () => {
    const { path } = run(0, 500);
    expect(Math.max(...path)).toBeLessThan(510);
  });

  it("retargets from where it is, without a jump", () => {
    let s = { x: 0, v: 0 };
    for (let i = 0; i < 6; i++) s = stepSpring(s, 400, 1 / 60);
    const before = s.x;
    const after = stepSpring(s, 0, 1 / 60);
    expect(Math.abs(after.x - before)).toBeLessThan(80);
    expect(run(after.x, 0, after.v).frames).toBeLessThan(60);
  });

  it("caps a very long frame instead of flying off", () => {
    const s = stepSpring({ x: 0, v: 0 }, 300, 5);
    expect(s.x).toBeGreaterThan(0);
    expect(s.x).toBeLessThan(330);
  });

  it("stays put at the target", () => {
    expect(stepSpring({ x: 120, v: 0 }, 120, 1 / 60)).toEqual({ x: 120, v: 0 });
  });
});

describe("liquid shape", () => {
  it("is round at rest and stretches with speed, within limits", () => {
    expect(stretch(0)).toEqual({ along: 1, across: 1 });
    const fast = stretch(-2400);
    expect(fast.along).toBeGreaterThan(1);
    expect(fast.across).toBeLessThan(1);
    expect(stretch(1e6)).toEqual(stretch(-1e6));
    expect(stretch(1e6).along).toBeLessThanOrEqual(1.12);
  });

  it("the neck pinches, follows and fades out", () => {
    expect(neck(0)).toEqual({ along: 1, across: 1, follow: 0, opacity: 0.45 });
    const mid = neck(0.5);
    expect(mid.across).toBeLessThan(mid.along);
    expect(neck(1).opacity).toBe(0);
    expect(neck(2)).toEqual(neck(1));
  });
});

describe("sidebar collapsed state", () => {
  it("is expanded by default and keeps the saved choice", async () => {
    setActivePinia(createPinia());
    const settings = useSettings();
    await settings.load();
    expect(settings.sidebarCollapsed).toBe(false);
    await settings.setSidebarCollapsed(true);
    expect(storage.get("tilsim.sidebar_collapsed")).toBe("1");

    setActivePinia(createPinia());
    const again = useSettings();
    await again.load();
    expect(again.sidebarCollapsed).toBe(true);
  });
});
