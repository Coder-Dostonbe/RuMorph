// Motion settings for script-driven animation (count-up, the alphabet column). CSS durations
// and easings are the --dur-* and --ease* tokens in style.css.
import { ref } from "vue";

const query = typeof window !== "undefined" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

/** True while the system asks for reduced motion: no springs, sweeps or count-up then. */
export const reducedMotion = ref(query?.matches ?? false);
query?.addEventListener("change", (event) => {
  reducedMotion.value = event.matches;
});
