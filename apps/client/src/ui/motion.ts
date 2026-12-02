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

/** The desktop sidebar's liquid glass: the head runs to the target, the slower tail follows, and
 *  the gap between them is what stretches and pinches the shape. */
export const LIQUID_HEAD = { ...SPRING, stiffness: 380, damping: 28 } as const;
export const LIQUID_TAIL = { ...SPRING, stiffness: 160, damping: 21 } as const;

const query = typeof window !== "undefined" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

/** True while the system asks for reduced motion: no springs, sweeps or count-up then. */
export const reducedMotion = ref(query?.matches ?? false);
query?.addEventListener("change", (event) => {
  reducedMotion.value = event.matches;
});
