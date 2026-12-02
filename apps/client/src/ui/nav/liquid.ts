// The lightweight Liquid Glass indicator of the phone's bottom bar (the desktop sidebar draws a
// morphing SVG shape instead: liquidShape.ts): a spring moves the glass, speed stretches it along
// the move, a short "neck" stays at the old place and fades, and a sheen crosses it once per move.
// Only transform and opacity change, so it stays cheap on mid-range phones, and the frame loop
// runs only while something moves. Under reduced motion it jumps with a short fade.
import { onBeforeUnmount, ref, type Ref } from "vue";
import { reducedMotion } from "../motion";
import { isSettled, neck, stepSpring, stretch, type SpringState } from "./spring";

const NECK_MS = 260;

export interface Slot {
  /** Offset along the axis, in px from the container's start. */
  start: number;
  /** Length along the axis, in px. */
  size: number;
}

export function useLiquidIndicator(
  axis: "x" | "y",
  blob: Ref<HTMLElement | null>,
  trailEl: Ref<HTMLElement | null>,
  sheen: Ref<HTMLElement | null>,
) {
  const shown = ref(false);
  let pos: SpringState = { x: 0, v: 0 };
  let target = 0;
  let trail: { at: number; start: number } | null = null;
  let frame = 0;
  let last = 0;
  let sweep: Animation | null = null;

  const transform = (p: number, along: number, across: number) =>
    axis === "y" ? `translate3d(0, ${p}px, 0) scale(${across}, ${along})` : `translate3d(${p}px, 0, 0) scale(${along}, ${across})`;

  function render(now: number): void {
    const b = blob.value;
    if (!b) return;
    const s = stretch(pos.v);
    // The trailing edge lags behind: stretch from the leading side.
    b.style.transformOrigin = axis === "y" ? (pos.v > 0 ? "50% 100%" : "50% 0%") : (pos.v > 0 ? "100% 50%" : "0% 50%");
    b.style.transform = transform(pos.x, s.along, s.across);
    const n = trailEl.value;
    if (!n) return;
    const p = trail ? (now - trail.start) / NECK_MS : 1;
    if (!trail || p >= 1) {
      trail = null;
      n.style.opacity = "0";
      return;
    }
    const k = neck(p);
    n.style.transform = transform(trail.at + (pos.x - trail.at) * k.follow, k.along, k.across);
    n.style.opacity = String(k.opacity);
  }

  function tick(now: number): void {
    const dt = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    pos = stepSpring(pos, target, dt);
    const settled = isSettled(pos, target);
    if (settled) pos = { x: target, v: 0 };
    render(now);
    if (settled && !trail) {
      frame = 0;
      last = 0;
      return;
    }
    frame = requestAnimationFrame(tick);
  }

  function stop(): void {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    trail = null;
  }

  /** Sends the indicator to `slot`, or hides it for null. A move from where it is now continues
   *  the running spring, so quick repeated changes retarget smoothly instead of jumping. */
  function place(slot: Slot | null, animate: boolean): void {
    if (!slot) {
      shown.value = false;
      return;
    }
    for (const el of [blob.value, trailEl.value]) if (el) el.style[axis === "y" ? "height" : "width"] = `${slot.size}px`;
    const wasShown = shown.value;
    shown.value = true;
    target = slot.start;
    if (!animate || !wasShown || reducedMotion.value) {
      stop();
      pos = { x: slot.start, v: 0 };
      render(performance.now());
      if (animate && wasShown) blob.value?.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 140, easing: "ease-out" });
      return;
    }
    if (Math.abs(pos.x - slot.start) > 4) {
      trail = { at: pos.x, start: performance.now() };
      sweep?.cancel();
      sweep = sheen.value?.animate([{ transform: "translateX(-110%)" }, { transform: "translateX(110%)" }],
        { duration: 650, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" }) ?? null;
    }
    if (!frame) frame = requestAnimationFrame(tick);
  }

  onBeforeUnmount(() => {
    stop();
    sweep?.cancel();
  });

  return { shown, place };
}
