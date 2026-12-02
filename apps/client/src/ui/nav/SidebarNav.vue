<script setup lang="ts">
// The desktop sidebar with the Liquid Glass indicator. Hovering with a mouse or pen, or moving
// keyboard focus, sends the indicator to an item; only a click navigates. The indicator rests on
// the current page, which also keeps a marker bar and a bolder label, so it stays identifiable
// while the indicator is elsewhere. The animation loop runs only while the indicator moves.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type ComponentPublicInstance } from "vue";
import { useRoute, useRouter } from "vue-router";
import { visibleNav } from "../../app/nav";
import { useI18n } from "../../i18n";
import { useAdmin } from "../../stores/admin";
import { useSettings } from "../../stores/settings";
import AppIcon from "../AppIcon.vue";
import { reducedMotion } from "../motion";
import { useLiquidShape } from "./liquidShape";
import { magnification } from "./magnify";

const m = useI18n();
const route = useRoute();
const admin = useAdmin();
const settings = useSettings();

const items = computed(() => visibleNav(admin.unlocked).map((item) => ({ ...item, text: item.label(m.value) })));
const activeIndex = computed(() => items.value.findIndex((item) => item.to === route.path));
const hot = ref<number | null>(null);
const targetIndex = computed(() => hot.value ?? activeIndex.value);
const collapsed = computed(() => settings.sidebarCollapsed);

const navEl = ref<HTMLElement | null>(null);
const svgEl = ref<SVGSVGElement | null>(null);
const fillEl = ref<SVGPathElement | null>(null);
const clipEl = ref<SVGPathElement | null>(null);
const rimEl = ref<SVGPathElement | null>(null);
const edgeEl = ref<SVGPathElement | null>(null);
const lightsEl = ref<SVGGElement | null>(null);
const sheenEl = ref<SVGRectElement | null>(null);
const links: (HTMLElement | null)[] = [];
const liquid = useLiquidShape({ root: svgEl, paths: [fillEl, clipEl, rimEl, edgeEl], lights: lightsEl, sheen: sheenEl });
const shown = liquid.shown;
/** Size of the glass's highlights, which ride on its head. */
const glass = ref({ width: 200, height: 42 });

function setLink(index: number, el: Element | ComponentPublicInstance | null): void {
  links[index] = el && "$el" in el ? (el.$el as HTMLElement) : (el as HTMLElement | null);
}

const finePointer = typeof window !== "undefined" ? window.matchMedia("(hover: hover) and (pointer: fine)") : null;

function place(index: number, animate: boolean): void {
  const link = index < 0 ? null : links[index];
  if (link) glass.value = { width: link.offsetWidth, height: link.offsetHeight };
  liquid.place(link ? { top: link.offsetTop, height: link.offsetHeight, width: link.offsetWidth, cx: link.offsetLeft + link.offsetWidth / 2 } : null, animate);
}

function onEnter(event: PointerEvent, index: number): void {
  if (event.pointerType === "touch" || !finePointer?.matches) return;
  hot.value = index;
}

// Magnification: each item's --mag (0–1) drives its icon and label in CSS; set directly on the
// elements, once per frame at most, so the pointer never re-renders the menu.
let magFrame = 0;
let pointerY: number | null = null;

function setMags(values: number[]): void {
  links.forEach((link, i) => link?.style.setProperty("--mag", String(values[i] ?? 0)));
}

function applyMags(): void {
  magFrame = 0;
  const nav = navEl.value;
  if (!nav || pointerY === null) return;
  const items = links.filter((l): l is HTMLElement => !!l);
  const height = items[0]?.offsetHeight ?? 0;
  setMags(magnification(pointerY, links.map((l) => (l ? l.offsetTop + l.offsetHeight / 2 : -1e6)), height, reducedMotion.value));
}

function onMove(event: PointerEvent): void {
  if (event.pointerType === "touch" || !finePointer?.matches || !navEl.value) return;
  pointerY = event.clientY - navEl.value.getBoundingClientRect().top;
  if (!magFrame) magFrame = requestAnimationFrame(applyMags);
}

function onLeave(): void {
  hot.value = null;
  pointerY = null;
  if (magFrame) cancelAnimationFrame(magFrame);
  magFrame = 0;
  setMags([]);
}

function onFocus(event: FocusEvent, index: number): void {
  if (!(event.target as HTMLElement).matches(":focus-visible")) return;
  hot.value = index;
  setMags(links.map((_, i) => (i === index ? 1 : 0)));
}

function onFocusOut(event: FocusEvent): void {
  if (navEl.value?.contains(event.relatedTarget as Node | null)) return;
  hot.value = null;
  if (pointerY === null) setMags([]);
}

// The first route (a deep link, or the page the app reopened on) places the glass directly;
// only later changes move it.
let settled = false;
void useRouter().isReady().then(() => nextTick(() => {
  place(targetIndex.value, false);
  settled = true;
}));
watch(targetIndex, (index) => place(index, settled));
watch([() => items.value.length, collapsed], () => void nextTick(() => place(targetIndex.value, false)));

// Fonts, the window size and the collapsed state move the items: snap to the new place.
let observer: ResizeObserver | null = null;
onMounted(() => {
  void nextTick(() => place(targetIndex.value, false));
  if (navEl.value && typeof ResizeObserver !== "undefined") {
    observer = new ResizeObserver(() => place(targetIndex.value, false));
    observer.observe(navEl.value);
  }
});
onBeforeUnmount(() => {
  observer?.disconnect();
  if (magFrame) cancelAnimationFrame(magFrame);
});
</script>

<template>
  <aside class="sidebar" :class="{ collapsed }">
    <div class="brand">
      <img src="/brand/zabon.png" alt="" class="logo" />
      <div v-if="!collapsed" class="brand-text">
        <div class="name">{{ m.app.name }}</div>
        <div class="tagline">{{ m.app.tagline }}</div>
      </div>
    </div>

    <nav id="sidebar-nav" ref="navEl" class="links" :aria-label="m.nav.menu" @pointermove="onMove" @pointerleave="onLeave"
      @focusout="onFocusOut">
      <svg ref="svgEl" class="glass" :class="{ hidden: !shown }" aria-hidden="true">
        <defs>
          <linearGradient id="zl-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#fff" stop-opacity="0.26" />
            <stop offset="0.38" stop-color="#78beff" stop-opacity="0.13" />
            <stop offset="0.72" stop-color="#087bff" stop-opacity="0.2" />
            <stop offset="1" stop-color="#24d5f5" stop-opacity="0.3" />
          </linearGradient>
          <linearGradient id="zl-edge" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#fff" stop-opacity="0.8" />
            <stop offset="0.45" stop-color="#96dcff" stop-opacity="0.32" />
            <stop offset="0.8" stop-color="#24d5f5" stop-opacity="0.6" />
            <stop offset="1" stop-color="#ffb45a" stop-opacity="0.6" />
          </linearGradient>
          <radialGradient id="zl-spec">
            <stop offset="0" stop-color="#fff" stop-opacity="0.5" />
            <stop offset="1" stop-color="#fff" stop-opacity="0" />
          </radialGradient>
          <radialGradient id="zl-warm">
            <stop offset="0" stop-color="#ffd45a" stop-opacity="0.45" />
            <stop offset="1" stop-color="#ff9a23" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="zl-sheen" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="#fff" stop-opacity="0" />
            <stop offset="0.45" stop-color="#fff" stop-opacity="0.4" />
            <stop offset="0.6" stop-color="#ffd45a" stop-opacity="0.22" />
            <stop offset="1" stop-color="#fff" stop-opacity="0" />
          </linearGradient>
          <clipPath id="zl-clip"><path ref="clipEl" /></clipPath>
        </defs>
        <path ref="fillEl" fill="url(#zl-fill)" />
        <g clip-path="url(#zl-clip)">
          <!-- A wide soft stroke clipped to the inside: the glass's thickness at its rim. -->
          <path ref="rimEl" fill="none" stroke="#bfe9ff" stroke-opacity="0.16" stroke-width="7" />
          <g ref="lightsEl">
            <ellipse :cx="glass.width * 0.42" :cy="glass.height * 0.2" :rx="glass.width * 0.42" :ry="glass.height * 0.32" fill="url(#zl-spec)" />
            <ellipse :cx="glass.width * 0.86" :cy="glass.height * 0.8" :rx="glass.width * 0.16" :ry="glass.height * 0.26" fill="url(#zl-warm)" />
            <rect ref="sheenEl" class="sheen" x="0" y="-4" :width="glass.width * 0.45" :height="glass.height + 8" fill="url(#zl-sheen)" />
          </g>
        </g>
        <path ref="edgeEl" fill="none" stroke="url(#zl-edge)" stroke-width="1.2" />
      </svg>
      <RouterLink v-for="(item, i) in items" :key="item.to" :ref="(el) => setLink(i, el)" :to="item.to" class="side-link"
        :class="{ hot: targetIndex === i, current: activeIndex === i }" :title="collapsed ? item.text : undefined"
        @pointerenter="onEnter($event, i)" @focus="onFocus($event, i)">
        <AppIcon :name="item.icon" />
        <span class="label" :class="{ 'visually-hidden': collapsed }">{{ item.text }}</span>
      </RouterLink>
    </nav>

    <button type="button" class="toggle" aria-controls="sidebar-nav" :aria-expanded="!collapsed"
      :aria-label="collapsed ? m.nav.expand : m.nav.collapse" :title="collapsed ? m.nav.expand : m.nav.collapse"
      @click="settings.setSidebarCollapsed(!collapsed)">
      <AppIcon :name="collapsed ? 'expand' : 'collapse'" />
    </button>
  </aside>
</template>

<style scoped>
/* The sidebar is Deep Navy in both themes, so its colours are fixed brand values. */
.sidebar {
  --side-cyan: #24d5f5;
  width: 248px;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: var(--sp-5);
  padding: 1.25rem 0.85rem 0.85rem;
  overflow-x: hidden;
  overflow-y: auto;
  color: var(--on-brand);
  /* Slightly translucent, so the ambient light shows through and the sidebar reads as a layer. */
  background:
    linear-gradient(180deg, rgb(36 213 245 / 4%), transparent 30%, rgb(255 154 35 / 4%)),
    linear-gradient(180deg, color-mix(in srgb, var(--brand) 92%, transparent), color-mix(in srgb, var(--brand) 84%, transparent));
  border-right: 1px solid rgb(170 184 204 / 10%);
  box-shadow: inset -1px 0 0 rgb(255 255 255 / 5%), 12px 0 36px rgb(2 8 20 / 22%);
}
.sidebar.collapsed {
  width: 76px;
  padding-inline: 0.75rem;
}

.brand {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-height: 42px;
  padding: 0 0.4rem;
}
.collapsed .brand {
  justify-content: center;
  padding: 0;
}
.logo {
  width: 42px;
  height: 42px;
  flex: none;
}
.brand-text {
  min-width: 0;
}
.name {
  font-weight: var(--fw-bold);
  font-size: 1.15rem;
  letter-spacing: 0.01em;
}
.tagline {
  font-size: 0.8rem;
  color: var(--on-brand-muted);
}

.links {
  position: relative;
  display: grid;
  gap: 2px;
}

/* The glass (ui/nav/liquidShape.ts): an SVG outline with a gradient body, an inner rim, a
   reflective edge and highlights. Its glow is a filter on this one small layer. No backdrop blur:
   the ambient light moving behind would make the browser recompute it on every frame. */
.glass {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
  filter: drop-shadow(0 0 10px rgb(36 213 245 / 30%)) drop-shadow(0 6px 16px rgb(2 8 20 / 45%));
  transition: opacity var(--dur-2) var(--ease);
}
.glass.hidden {
  opacity: 0;
}
.sheen {
  transform: translateX(-200%);
}

.side-link {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-height: 2.6rem;
  padding: 0 0.85rem;
  border-radius: var(--radius);
  color: var(--on-brand-muted);
  text-decoration: none;
  font-weight: var(--fw-medium);
  white-space: nowrap;
  transition: color var(--dur-1) var(--ease);
}
.collapsed .side-link {
  justify-content: center;
  padding: 0;
}
/* Dock-style magnification: --mag (0–1, set from the pointer's distance in script) scales the
   icon with a cyan glow, and grows, shifts, brightens and warms the label. Transforms only, so the
   items never move; the font weight eases along the variable font's axis. */
.side-link {
  --mag: 0;
}
.side-link .icon {
  transform: scale(calc(1 + var(--mag) * 0.38));
  filter: drop-shadow(0 0 calc(var(--mag) * 8px) rgb(36 213 245 / 55%));
  transition: transform 180ms var(--ease-out), color var(--dur-2) var(--ease), filter 180ms var(--ease-out);
}
.label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  transform-origin: left center;
  transform: translateX(calc(var(--mag) * 7px)) scale(calc(1 + var(--mag) * 0.09));
  font-weight: calc(550 + var(--mag) * 170);
  color: color-mix(in srgb, var(--on-brand) calc(var(--mag) * 100%), var(--on-brand-muted));
  text-shadow: 0 0 calc(var(--mag) * 14px) rgb(255 212 90 / calc(var(--mag) * 40%));
  transition: transform 180ms var(--ease-out), font-weight 180ms var(--ease-out), color 180ms var(--ease), text-shadow 180ms var(--ease);
}
.side-link.hot,
.side-link.hot .label {
  color: var(--on-brand);
}
.side-link.hot .icon {
  color: var(--side-cyan);
}
.side-link.current,
.side-link.current .label {
  color: var(--on-brand);
}
.side-link.current .label {
  font-weight: max(var(--fw-bold), calc(550 + var(--mag) * 170));
}
/* The current page keeps its marker wherever the indicator is. */
.side-link.current::before {
  content: "";
  position: absolute;
  left: -0.55rem;
  top: 28%;
  bottom: 28%;
  width: 3px;
  border-radius: 3px;
  /* Amber marks the selected page; cyan belongs to the moving glass. */
  background: linear-gradient(180deg, #ffd45a, #ff9a23);
  box-shadow: 0 0 8px rgb(255 154 35 / 45%);
}
.collapsed .side-link.current::before {
  left: -0.5rem;
}
.side-link:focus-visible,
.toggle:focus-visible {
  outline: 2px solid var(--side-cyan);
  outline-offset: 2px;
}

.toggle {
  margin-top: auto;
  align-self: flex-end;
  display: inline-grid;
  place-items: center;
  width: 2.5rem;
  height: 2.5rem;
  flex: none;
  border: 1px solid rgb(170 184 204 / 18%);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--on-brand-muted);
  cursor: pointer;
  transition: color var(--dur-1) var(--ease), background var(--dur-1) var(--ease);
}
.toggle:hover {
  color: var(--on-brand);
  background: rgb(255 255 255 / 6%);
}
.collapsed .toggle {
  align-self: center;
}
</style>
