// One short message at a time at the bottom of the app (ui/base/AppToast.vue): the result of a
// refresh, an update, and the like. A new message replaces the old one.
import { ref } from "vue";

export type ToastTone = "ok" | "warn" | "err" | "info";

export interface Toast {
  id: number;
  text: string;
  tone: ToastTone;
}

export const toast = ref<Toast | null>(null);
let timer: ReturnType<typeof setTimeout> | null = null;
let next = 1;

export function showToast(text: string, tone: ToastTone = "info", ms = 3600): void {
  if (timer) clearTimeout(timer);
  toast.value = { id: next++, text, tone };
  timer = setTimeout(() => {
    toast.value = null;
    timer = null;
  }, ms);
}

export function hideToast(): void {
  if (timer) clearTimeout(timer);
  timer = null;
  toast.value = null;
}
