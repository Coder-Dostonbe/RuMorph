// The physics behind the Liquid Glass indicators: a damped spring for position and the
// squash-and-stretch that speed gives the shape. Pure functions; the components own the loop.
import { SPRING } from "../motion";

export interface SpringState {
  x: number;
  v: number;
}

export interface SpringParams {
  stiffness: number;
  damping: number;
  mass: number;
  restDelta: number;
  restSpeed: number;
}

/** Advances the spring by `dt` seconds in small steps. Frames down to 10 fps keep real time;
 *  a longer gap (a tab coming back from the background) is capped, so nothing jumps. */
export function stepSpring(state: SpringState, target: number, dt: number, p: SpringParams = SPRING): SpringState {
  let { x, v } = state;
  let left = Math.min(Math.max(dt, 0), 0.1);
  while (left > 0) {
    const h = Math.min(left, 1 / 240);
    v += ((-p.stiffness * (x - target) - p.damping * v) / p.mass) * h;
    x += v * h;
    left -= h;
  }
  return { x, v };
}

export function isSettled(state: SpringState, target: number, p: SpringParams = SPRING): boolean {
  return Math.abs(state.x - target) < p.restDelta && Math.abs(state.v) < p.restSpeed;
}

/** Faster movement stretches the shape slightly along the motion and narrows it across (about the
 *  same area); at most 12%, so the glass keeps its rounded shape. */
export function stretch(speed: number): { along: number; across: number } {
  const k = Math.min(Math.abs(speed) / 6000, 0.12);
  return { along: 1 + k, across: 1 - k * 0.35 };
}

/** The faint "neck" left behind at the old place, `progress` 0 → 1 over its short life: it pinches
 *  (narrows faster than it shortens), drifts a little toward the indicator and fades. */
export function neck(progress: number): { along: number; across: number; follow: number; opacity: number } {
  const p = Math.min(Math.max(progress, 0), 1);
  return { along: 1 - 0.45 * p, across: 1 - 0.8 * p, follow: 0.3 * p, opacity: 0.45 * (1 - p) };
}
