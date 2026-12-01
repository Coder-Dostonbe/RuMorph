<script setup lang="ts">
// The desktop sidebar with the Liquid Glass indicator. Hovering with a mouse or pen, or moving
// keyboard focus, sends the indicator to an item; only a click navigates. The indicator rests on
// the current page, which also keeps a marker bar and a bolder label, so it stays identifiable
// while the indicator is elsewhere. The animation loop runs only while the indicator moves.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type ComponentPublicInstance } from "vue";
import { useRoute } from "vue-router";
import { visibleNav } from "../../app/nav";
import { useI18n } from "../../i18n";
import { useAdmin } from "../../stores/admin";
import { useSettings } from "../../stores/settings";
import AppIcon from "../AppIcon.vue";
import { reducedMotion } from "../motion";
import { isSettled, neck, stepSpring, stretch, type SpringState } from "./spring";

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
const blobEl = ref<HTMLElement | null>(null);
const neckEl = ref<HTMLElement | null>(null);
const sheenEl = ref<HTMLElement | null>(null);
const shown = ref(false);
const links: (HTMLElement | null)[] = [];

function setLink(index: number, el: Element | ComponentPublicInstance | null): void {
  links[index] = el && "$el" in el ? (el.$el as HTMLElement) : (el as HTMLElement | null);
}

const finePointer = typeof window !== "undefined" ? window.matchMedia("(hover: hover) and (pointer: fine)") : null;

const NECK_MS = 260;
let pos: SpringState = { x: 0, v: 0 };
let target = 0;
let trail: { y: number; start: number } | null = null;
let frame = 0;
let last = 0;
let sweep: Animation | null = null;

function render(now: number): void {
  const blob = blobEl.value;
  if (!blob) return;
  const s = stretch(pos.v);
  // The trailing edge lags behind: stretch from the leading side.
  blob.style.transformOrigin = pos.v > 0 ? "50% 100%" : "50% 0%";
  blob.style.transform = `translate3d(0, ${pos.x}px, 0) scale(${s.across}, ${s.along})`;
  const n = neckEl.value;
  if (!n) return;
  const p = trail ? (now - trail.start) / NECK_MS : 1;
  if (!trail || p >= 1) {
    trail = null;
    n.style.opacity = "0";
    return;
  }
  const k = neck(p);
  n.style.transform = `translate3d(0, ${trail.y + (pos.x - trail.y) * k.follow}px, 0) scale(${k.across}, ${k.along})`;
  n.style.opacity = String(k.opacity);
}

function tick(now: number): void {
  const dt = last ? (now - last) / 1000 : 1 / 60;
  last = now;
  pos = stepSpring(pos, target, dt);
  const settled = isSettled(pos, target);
  if (settled) pos = { x: target, v: 0 };
  render(now);
  if (settled && !trail) {
    frame = 0;
    last = 0;
    return;
  }
  frame = requestAnimationFrame(tick);
}

function stop(): void {
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
  last = 0;
  trail = null;
}

function place(index: number, animate: boolean): void {
  const link = links[index];
  if (index < 0 || !link) {
    shown.value = false;
    return;
  }
  const top = link.offsetTop;
  for (const el of [blobEl.value, neckEl.value]) if (el) el.style.height = `${link.offsetHeight}px`;
  const wasShown = shown.value;
  shown.value = true;
  target = top;
  if (!animate || !wasShown || reducedMotion.value) {
    stop();
    pos = { x: top, v: 0 };
    render(performance.now());
    if (animate && wasShown) blobEl.value?.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 140, easing: "ease-out" });
    return;
  }
  if (Math.abs(pos.x - top) > 4) {
    trail = { y: pos.x, start: performance.now() };
    sweep?.cancel();
    sweep = sheenEl.value?.animate([{ transform: "translateX(-110%)" }, { transform: "translateX(110%)" }],
      { duration: 650, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" }) ?? null;
  }
  if (!frame) frame = requestAnimationFrame(tick);
}

function onEnter(event: PointerEvent, index: number): void {
  if (event.pointerType === "touch" || !finePointer?.matches) return;
  hot.value = index;
}

function onFocus(event: FocusEvent, index: number): void {
  if ((event.target as HTMLElement).matches(":focus-visible")) hot.value = index;
}

function onFocusOut(event: FocusEvent): void {
  if (!navEl.value?.contains(event.relatedTarget as Node | null)) hot.value = null;
}

watch(targetIndex, (index) => place(index, true));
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
  stop();
  sweep?.cancel();
  observer?.disconnect();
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

    <nav id="sidebar-nav" ref="navEl" class="links" :aria-label="m.nav.menu" @pointerleave="hot = null" @focusout="onFocusOut">
      <span ref="neckEl" class="glass neck" aria-hidden="true" />
      <span ref="blobEl" class="glass blob" :class="{ hidden: !shown }" aria-hidden="true"><span ref="sheenEl" class="sheen" /></span>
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
  background: linear-gradient(180deg, var(--brand), color-mix(in srgb, var(--brand) 90%, #087bff));
  border-right: 1px solid rgb(170 184 204 / 12%);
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

/* The glass: a translucent fill with an inner highlight and a 1px light edge. The blur stays on
   this one small element. */
.glass {
  position: absolute;
  inset: 0 0 auto 0;
  border-radius: var(--radius);
  pointer-events: none;
  will-change: transform;
}
.blob {
  overflow: hidden;
  background:
    linear-gradient(180deg, rgb(255 255 255 / 13%), rgb(255 255 255 / 3%)),
    rgb(8 123 255 / 22%);
  border: 1px solid rgb(150 210 255 / 28%);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 22%),
    inset 0 -1px 0 rgb(36 213 245 / 14%),
    0 6px 18px rgb(3 9 22 / 35%);
  backdrop-filter: blur(6px) saturate(140%);
  transition: opacity var(--dur-2) var(--ease);
}
.blob.hidden {
  opacity: 0;
}
.neck {
  opacity: 0;
  background: rgb(8 123 255 / 18%);
  border: 1px solid rgb(150 210 255 / 18%);
}
.sheen {
  position: absolute;
  inset: 0;
  transform: translateX(-110%);
  background: linear-gradient(100deg, transparent 20%, rgb(255 255 255 / 20%) 45%, rgb(255 212 90 / 14%) 56%, transparent 80%);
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
.label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.side-link .icon {
  transition: transform var(--dur-2) var(--ease-out), color var(--dur-2) var(--ease), filter var(--dur-2) var(--ease);
}
.side-link.hot {
  color: var(--on-brand);
}
.side-link.hot .icon {
  transform: scale(1.1);
  color: var(--side-cyan);
  filter: drop-shadow(0 0 6px rgb(36 213 245 / 45%));
}
.side-link.current {
  color: var(--on-brand);
  font-weight: var(--fw-bold);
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
  background: var(--side-cyan);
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
