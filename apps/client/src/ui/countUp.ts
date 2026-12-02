// Numbers that count up from 0 the first time they appear, then follow their value directly.
// No animation under reduced motion.
import { onBeforeUnmount, ref, watch, type Ref } from "vue";
import { reducedMotion } from "./motion";

export function useCountUp(source: () => number | null, duration = 700): Ref<number | null> {
  const shown = ref<number | null>(null);
  let started = false;
  let frame = 0;

  watch(source, (value) => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (value === null || started || value === 0 || reducedMotion.value || typeof requestAnimationFrame === "undefined") {
      shown.value = value;
      started ||= value !== null;
      return;
    }
    started = true;
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      shown.value = p < 1 ? Math.round(value * (1 - (1 - p) ** 3)) : value;
      frame = p < 1 ? requestAnimationFrame(step) : 0;
    };
    frame = requestAnimationFrame(step);
  }, { immediate: true });

  onBeforeUnmount(() => {
    if (frame) cancelAnimationFrame(frame);
  });
  return shown;
}
