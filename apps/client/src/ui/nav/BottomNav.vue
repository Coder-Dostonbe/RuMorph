<script setup lang="ts">
// The phone's bottom bar. The current tab's icon sits on a soft pill, and a short FLOW ribbon
// line along the bar's top edge marks it too; both slide to a new tab (transforms only). A page
// with no tab of its own belongs to "All sections". The bar sits above the system navigation bar
// (--nav-inset) in its own grid row, so it never covers content, and it steps aside while a text
// field has focus on a touch screen (the on-screen keyboard is up).
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { MOBILE_TABS, tabIndex } from "../../app/nav";
import { useI18n } from "../../i18n";
import AppIcon from "../AppIcon.vue";

const m = useI18n();
const route = useRoute();

const tabs = computed(() => MOBILE_TABS.map((tab) => ({ ...tab, text: tab.label(m.value) })));
const current = computed(() => tabIndex(route.path));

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
onMounted(() => {
  document.addEventListener("focusin", onFocusIn);
  document.addEventListener("focusout", onFocusOut);
});
onBeforeUnmount(() => {
  document.removeEventListener("focusin", onFocusIn);
  document.removeEventListener("focusout", onFocusOut);
});
</script>

<template>
  <nav v-show="!typing" class="bottom-nav" :aria-label="m.nav.menu" :style="{ '--i': current, '--n': tabs.length }">
    <span class="ribbon" aria-hidden="true" />
    <RouterLink v-for="(tab, i) in tabs" :key="tab.to" :to="tab.to" class="tab" :class="{ current: current === i }"
      :aria-current="current === i ? 'page' : undefined">
      <span class="icon-wrap"><AppIcon :name="tab.icon" /></span>
      <span class="label">{{ tab.text }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.bottom-nav {
  position: relative;
  display: grid;
  grid-template-columns: repeat(var(--n), minmax(0, 1fr));
  padding: 6px 4px calc(6px + var(--nav-inset, env(safe-area-inset-bottom, 0px)));
  background: var(--nav-bg);
  border-top: 1px solid var(--nav-border);
  box-shadow: 0 -8px 24px rgb(1 4 16 / 10%);
}

/* A short ribbon on the top edge, over the current tab. */
.ribbon {
  position: absolute;
  top: -1px;
  left: 4px;
  width: calc((100% - 8px) / var(--n));
  height: 2px;
  pointer-events: none;
  transform: translateX(calc(var(--i) * 100%));
  transition: transform var(--dur-3) var(--ease-out);
}
.ribbon::before {
  content: "";
  position: absolute;
  inset: 0 28%;
  border-radius: 0 0 2px 2px;
  background: var(--flow);
}

.tab {
  position: relative;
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
  transition: color var(--dur-1) var(--ease);
}
/* The icon's pill: grows in from the middle when the tab becomes current. */
.icon-wrap {
  position: relative;
  display: grid;
  place-items: center;
  width: 3.5rem;
  height: 1.9rem;
}
.icon-wrap::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: var(--radius-pill);
  background: var(--nav-active);
  box-shadow: inset 0 0 0 1px var(--border);
  opacity: 0;
  transform: scaleX(0.4);
  transition: opacity var(--dur-2) var(--ease), transform var(--dur-3) var(--ease-out);
}
.icon-wrap .icon {
  position: relative;
  transition: transform var(--dur-2) var(--ease-out);
}
.tab.current {
  color: var(--text);
  font-weight: var(--fw-semibold);
}
.tab.current .icon-wrap::before {
  opacity: 1;
  transform: none;
}
.tab.current .icon {
  color: var(--accent);
}
/* Press feedback. */
.tab:active .icon-wrap {
  transform: scale(0.92);
}
.icon-wrap {
  transition: transform var(--dur-1) var(--ease);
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
