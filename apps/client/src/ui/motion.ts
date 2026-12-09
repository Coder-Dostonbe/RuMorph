// Motion settings for script-driven animation (navigation indicators, count-up). CSS durations
// and easings are the --dur-* and --ease* tokens in style.css.
import { ref } from "vue";

/** Spring for the Liquid Glass indicators: settles in about 350 ms without a visible overshoot. */
export const SPRING = {
  stiffness: 420,
  damping: 34,
  mass: 1,
  /** The loop stops once position and speed are both below these (px, px/s). */
  restDelta: 0.5,
  restSpeed: 5,
} as const;

/** The desktop sidebar's liquid glass: the head runs to the target, the tail follows a little
 *  behind, and the gap between them is what stretches and pinches the shape. Both are nearly
 *  critically damped: on a 300px jump the head covers 95% in ~135ms, the tail closes the gap by
 *  ~250ms and everything rests by ~320ms, with under 1px of overshoot. */
export const LIQUID_HEAD = { ...SPRING, stiffness: 800, damping: 48 } as const;
export const LIQUID_TAIL = { ...SPRING, stiffness: 560, damping: 42 } as const;

/** How far the sidebar glass may deform, in item heights and fractions of its width. */
export const LIQUID_SHAPE = {
  /** The tail is drawn at most this many item heights behind the head. */
  reach: 0.5,
  /** The waist narrows by at most this share of the width... */
  maxPinch: 0.14,
  /** ...reached when head and tail are this many item heights apart. */
  pinchSpan: 2,
  /** The tail narrows by at most this share of the width. */
  tailNarrow: 0.08,
} as const;

const query = typeof window !== "undefined" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

/** True while the system asks for reduced motion: no springs, sweeps or count-up then. */
export const reducedMotion = ref(query?.matches ?? false);
query?.addEventListener("change", (event) => {
  reducedMotion.value = event.matches;
});
