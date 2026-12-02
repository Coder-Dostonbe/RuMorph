<script setup lang="ts">
// The phone's bottom bar with the touch version of the Liquid Glass indicator: a tap navigates and
// the glass follows the current tab (a page with no tab of its own belongs to "All sections").
// The bar sits above the system navigation bar (--nav-inset) in its own grid row, so it never
// covers content, and it steps aside while a text field has focus on a touch screen (the
// on-screen keyboard is up).
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type ComponentPublicInstance } from "vue";
import { useRoute, useRouter } from "vue-router";
import { MOBILE_TABS, tabIndex } from "../../app/nav";
import { useI18n } from "../../i18n";
import AppIcon from "../AppIcon.vue";
import { useLiquidIndicator } from "./liquid";

const m = useI18n();
const route = useRoute();

const tabs = computed(() => MOBILE_TABS.map((tab) => ({ ...tab, text: tab.label(m.value) })));
const current = computed(() => tabIndex(route.path));

const navEl = ref<HTMLElement | null>(null);
const blobEl = ref<HTMLElement | null>(null);
const neckEl = ref<HTMLElement | null>(null);
const sheenEl = ref<HTMLElement | null>(null);
const links: (HTMLElement | null)[] = [];
const liquid = useLiquidIndicator("x", blobEl, neckEl, sheenEl);
const shown = liquid.shown;

/** Glass inset inside its tab, px. */
const INSET = 6;

function setLink(i: number, el: Element | ComponentPublicInstance | null): void {
  links[i] = el && "$el" in el ? (el.$el as HTMLElement) : (el as HTMLElement | null);
}

function place(animate: boolean): void {
  const link = links[current.value];
  liquid.place(link ? { start: link.offsetLeft + INSET, size: link.offsetWidth - 2 * INSET } : null, animate);
}

// The first route (a deep link, or the page the app reopened on) places the glass directly;
// only later changes move it.
let settled = false;
void useRouter().isReady().then(() => nextTick(() => {
  place(false);
  settled = true;
}));
watch(current, () => place(settled));

// The on-screen keyboard: a focused text field on a touch screen.
const typing = ref(false);
const coarse = typeof window !== "undefined" ? window.matchMedia("(pointer: coarse)") : null;
const TEXT = "input:not([type=button]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=submit]), textarea, select, [contenteditable=true]";
const onFocusIn = (e: FocusEvent) => {
  typing.value = !!coarse?.matches && e.target instanceof Element && e.target.matches(TEXT);
};
const onFocusOut = () => {
  typing.value = false;
};

let observer: ResizeObserver | null = null;
onMounted(() => {
  void nextTick(() => place(false));
  // Rotation and window size changes move the tabs: put the glass back without animating.
  if (navEl.value && typeof ResizeObserver !== "undefined") {
    observer = new ResizeObserver(() => place(false));
    observer.observe(navEl.value);
  }
  document.addEventListener("focusin", onFocusIn);
  document.addEventListener("focusout", onFocusOut);
});
onBeforeUnmount(() => {
  observer?.disconnect();
  document.removeEventListener("focusin", onFocusIn);
  document.removeEventListener("focusout", onFocusOut);
});
</script>

<template>
  <nav v-show="!typing" ref="navEl" class="bottom-nav" :aria-label="m.nav.menu">
    <span ref="neckEl" class="glass neck" aria-hidden="true" />
    <span ref="blobEl" class="glass blob" :class="{ hidden: !shown }" aria-hidden="true"><span ref="sheenEl" class="sheen" /></span>
    <RouterLink v-for="(tab, i) in tabs" :key="tab.to" :ref="(el) => setLink(i, el)" :to="tab.to" class="tab"
      :class="{ current: current === i }">
      <AppIcon :name="tab.icon" />
      <span class="label">{{ tab.text }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.bottom-nav {
  position: relative;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  padding: 6px 4px calc(6px + var(--nav-inset, env(safe-area-inset-bottom, 0px)));
  background: var(--surface);
  border-top: 1px solid var(--border);
  box-shadow: 0 -6px 20px rgb(7 20 47 / 8%);
}

.glass {
  position: absolute;
  left: 0;
  top: 6px;
  height: 3.5rem;
  border-radius: var(--radius);
  pointer-events: none;
  will-change: transform;
}
.blob {
  overflow: hidden;
  background:
    linear-gradient(180deg, rgb(255 255 255 / 16%), rgb(255 255 255 / 0%)),
    color-mix(in srgb, var(--accent) 16%, transparent);
  border: 1px solid color-mix(in srgb, var(--cyan) 35%, transparent);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 25%);
  transition: opacity var(--dur-2) var(--ease);
}
.blob.hidden {
  opacity: 0;
}
.neck {
  opacity: 0;
  background: color-mix(in srgb, var(--accent) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--cyan) 20%, transparent);
}
.sheen {
  position: absolute;
  inset: 0;
  transform: translateX(-110%);
  background: linear-gradient(100deg, transparent 20%, rgb(255 255 255 / 30%) 45%, rgb(255 212 90 / 14%) 56%, transparent 80%);
}

.tab {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.2rem;
  min-height: 3.5rem;
  min-width: 0;
  padding: 0 1px;
  border-radius: var(--radius);
  color: var(--muted);
  text-decoration: none;
  /* Long names ("Упражнения") fit a 360dp screen; with large system text the size stops at what
     the tab's width allows, and a two-word name wraps to a second line. */
  font-size: min(0.72rem, 2.9vw);
  letter-spacing: -0.01em;
  line-height: 1.15;
  font-weight: var(--fw-medium);
  transition: color var(--dur-1) var(--ease), transform var(--dur-1) var(--ease);
}
.tab:active {
  transform: scale(0.96);
}
.tab .icon {
  transition: transform var(--dur-2) var(--ease-out);
}
.tab.current {
  color: var(--accent);
  font-weight: var(--fw-bold);
}
.tab.current .icon {
  transform: scale(1.08);
}
.label {
  max-width: 100%;
  text-align: center;
}
.tab:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}
</style>
