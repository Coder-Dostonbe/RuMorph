<script setup lang="ts">
// Pull-to-refresh for touch screens (the phone layout). Pulling the page down while it is at the
// very top brings a round FLOW indicator down from under the top edge; its ribbon ring fills as
// the pull nears the threshold. Released past it, the app refreshes its content for real
// (app/refresh.ts) and the ring turns while that runs; the result is said in a toast.
//
// The gesture only starts at the top of the page, on a mostly vertical drag, outside any inner
// area that scrolls by itself; anything else is ordinary scrolling and is left alone. While a
// review or a test runs, refreshing is blocked and the indicator says so.
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { refreshBlocked, refreshContent, refreshing, type RefreshOutcome } from "../app/refresh";
import { showToast } from "../app/toast";
import { useI18n } from "../i18n";
import { reducedMotion } from "./motion";

const props = defineProps<{ target: HTMLElement | null }>();
const m = useI18n();

const THRESHOLD = 72; // px of indicator travel that triggers a refresh
const MAX = 110;
const HOLD = 60; // where the indicator rests while refreshing

const pull = ref(0);
const dragging = ref(false);
const ready = computed(() => pull.value >= THRESHOLD);
const progress = computed(() => Math.min(1, pull.value / THRESHOLD));

let startX = 0;
let startY = 0;
let tracking = false;

/** Rubber band: the indicator moves less the further the finger goes, and never past MAX. */
const damp = (dy: number) => MAX * (1 - Math.exp(-dy / (MAX * 1.6)));

/** An inner element between the touch and the page that is itself scrolled down. */
function innerScrolled(from: EventTarget | null, root: HTMLElement): boolean {
  for (let el = from instanceof Element ? from : null; el && el !== root; el = el.parentElement) {
    if (el.scrollTop > 0 && el.scrollHeight > el.clientHeight) return true;
  }
  return false;
}

function onStart(e: TouchEvent): void {
  const root = props.target;
  tracking = false;
  if (!root || refreshing.value || e.touches.length !== 1 || root.scrollTop > 0) return;
  if (innerScrolled(e.target, root)) return;
  startX = e.touches[0]!.clientX;
  startY = e.touches[0]!.clientY;
  tracking = true;
}

function onMove(e: TouchEvent): void {
  if (!tracking || !props.target) return;
  const t = e.touches[0]!;
  const dx = t.clientX - startX;
  const dy = t.clientY - startY;
  if (!dragging.value) {
    if (dy < 0 || Math.abs(dx) > 12 || props.target.scrollTop > 0) {
      tracking = false;
      return;
    }
    if (dy < 8 || dy < Math.abs(dx) * 1.5) return;
    dragging.value = true;
    startY = t.clientY; // start the indicator from here, not with a jump
  }
  e.preventDefault();
  pull.value = damp(Math.max(0, t.clientY - startY));
}

async function onEnd(): Promise<void> {
  if (!dragging.value) {
    tracking = false;
    return;
  }
  tracking = false;
  dragging.value = false;
  if (!ready.value) {
    pull.value = 0;
    return;
  }
  if (refreshBlocked.value) {
    pull.value = 0;
    showToast(m.value.refresh.blocked, "info");
    return;
  }
  pull.value = HOLD;
  const outcome: RefreshOutcome = await refreshContent();
  pull.value = 0;
  if (outcome === "done") showToast(m.value.refresh.done, "ok", 2200);
  else if (outcome === "offline") showToast(m.value.refresh.offline, "warn", 5000);
  else if (outcome === "failed") showToast(m.value.refresh.failed, "err", 5000);
  else showToast(m.value.refresh.blocked, "info");
}

let bound: HTMLElement | null = null;
function bind(el: HTMLElement | null): void {
  if (bound) {
    bound.removeEventListener("touchstart", onStart);
    bound.removeEventListener("touchmove", onMove);
    bound.removeEventListener("touchend", onEnd);
    bound.removeEventListener("touchcancel", onEnd);
  }
  bound = el;
  if (!el) return;
  el.addEventListener("touchstart", onStart, { passive: true });
  // Not passive: a pull must stop the page from scrolling or bouncing under the finger.
  el.addEventListener("touchmove", onMove, { passive: false });
  el.addEventListener("touchend", onEnd, { passive: true });
  el.addEventListener("touchcancel", onEnd, { passive: true });
}
watch(() => props.target, bind, { immediate: true });
onBeforeUnmount(() => bind(null));

const label = computed(() =>
  refreshing.value ? m.value.refresh.refreshing : ready.value ? m.value.refresh.release : m.value.refresh.pull,
);
</script>

<template>
  <div class="ptr" :class="{ dragging, ready, spinning: refreshing && !reducedMotion, shown: pull > 0 || refreshing }"
    :style="{ '--pull': `${pull}px`, '--p': progress }" aria-hidden="true">
    <svg class="ring" viewBox="0 0 40 40">
      <defs>
        <linearGradient id="ptr-flow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#2f6bff" />
          <stop offset="0.5" stop-color="#7a5cff" />
          <stop offset="1" stop-color="#ffa03c" />
        </linearGradient>
      </defs>
      <circle class="track" cx="20" cy="20" r="15" />
      <circle class="arc" cx="20" cy="20" r="15" pathLength="1" />
    </svg>
    <span class="wave"><i v-for="k in 3" :key="k" :style="{ '--k': k }" /></span>
  </div>
  <span class="visually-hidden" role="status" aria-live="polite">{{ refreshing ? label : "" }}</span>
</template>

<style scoped>
.ptr {
  position: absolute;
  top: calc(var(--status-h, 0px) - 46px);
  left: 50%;
  z-index: 50;
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  margin-left: -21px;
  border-radius: 50%;
  background: var(--surface-3);
  border: 1px solid var(--card-border);
  box-shadow: var(--shadow-2);
  opacity: 0;
  pointer-events: none;
  transform: translateY(var(--pull)) scale(calc(0.7 + var(--p) * 0.3));
  transition: transform var(--dur-3) var(--ease-out), opacity var(--dur-2) var(--ease);
}
.ptr.shown {
  opacity: 1;
}
.ptr.dragging {
  transition: none;
}
.ptr.ready {
  box-shadow: var(--shadow-2), 0 0 0 3px color-mix(in srgb, var(--accent) 22%, transparent);
}
.ring {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}
.track {
  fill: none;
  stroke: var(--divider);
  stroke-width: 3;
}
.arc {
  fill: none;
  stroke: url(#ptr-flow);
  stroke-width: 3;
  stroke-linecap: round;
  stroke-dasharray: 1;
  stroke-dashoffset: calc(1 - var(--p) * 0.85);
}
.spinning .ring {
  animation: spin 900ms linear infinite;
}
.spinning .arc {
  stroke-dashoffset: 0.7;
}
@keyframes spin {
  to {
    transform: rotate(270deg);
  }
}
/* The emblem's sound wave, small, in the middle; it speaks while refreshing. */
.wave {
  display: flex;
  align-items: center;
  gap: 2px;
  height: 12px;
}
.wave i {
  width: 2.5px;
  height: calc(5px + (2 - max(var(--k) - 2, 2 - var(--k))) * 4px);
  border-radius: 2px;
  background: var(--cyan);
}
.spinning .wave i {
  animation: talk 700ms calc(var(--k) * 110ms) var(--ease-in-out) infinite alternate;
}
@keyframes talk {
  to {
    transform: scaleY(0.4);
  }
}
</style>
