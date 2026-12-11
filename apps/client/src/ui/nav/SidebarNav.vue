<script setup lang="ts">
// The desktop sidebar. Sections are grouped (Home, then the groups of the "All sections" screen),
// each group under a small title, so a long menu scans quickly. The current page sits on a raised
// pill with the FLOW ribbon as a thin bar at its left edge; the pill slides to a new page (a
// transform, so nothing re-lays out). Hovered items get a faint wash and their icon steps right
// by 2px. Collapsed, the sidebar shows icons only and group titles become thin dividers.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type ComponentPublicInstance } from "vue";
import { useRoute, useRouter } from "vue-router";
import { SECTION_GROUPS, visibleNav, type NavItem } from "../../app/nav";
import { useI18n } from "../../i18n";
import { useAdmin } from "../../stores/admin";
import { useSettings } from "../../stores/settings";
import AppIcon from "../AppIcon.vue";

const m = useI18n();
const route = useRoute();
const admin = useAdmin();
const settings = useSettings();
const collapsed = computed(() => settings.sidebarCollapsed);

interface Group {
  title: string | null;
  items: (NavItem & { text: string })[];
}

/** Home first and alone, then each group with the sections the current mode shows. */
const groups = computed<Group[]>(() => {
  const nav = visibleNav(admin.unlocked);
  const byPath = new Map(nav.map((item) => [item.to, { ...item, text: item.label(m.value) }]));
  const home = byPath.get("/");
  const out: Group[] = home ? [{ title: null, items: [home] }] : [];
  for (const group of SECTION_GROUPS) {
    const items = group.routes.map((to) => byPath.get(to)).filter((item): item is NonNullable<typeof item> => !!item);
    if (items.length) out.push({ title: group.title(m.value), items });
  }
  return out;
});

const navEl = ref<HTMLElement | null>(null);
const links = new Map<string, HTMLElement>();
const pill = ref<{ top: number; height: number } | null>(null);
/** The first placement is instant; later ones slide. */
const sliding = ref(false);

function setLink(to: string, el: Element | ComponentPublicInstance | null): void {
  const node = el && "$el" in el ? (el.$el as HTMLElement) : (el as HTMLElement | null);
  if (node) links.set(to, node);
  else links.delete(to);
}

function place(): void {
  const link = links.get(route.path);
  pill.value = link ? { top: link.offsetTop, height: link.offsetHeight } : null;
}

void useRouter().isReady().then(() => nextTick(() => {
  place();
  requestAnimationFrame(() => (sliding.value = true));
}));
watch(() => route.path, () => void nextTick(place));
watch([groups, collapsed], () => {
  sliding.value = false;
  void nextTick(() => {
    place();
    requestAnimationFrame(() => (sliding.value = true));
  });
});

let observer: ResizeObserver | null = null;
onMounted(() => {
  void nextTick(place);
  if (navEl.value && typeof ResizeObserver !== "undefined") {
    observer = new ResizeObserver(place);
    observer.observe(navEl.value);
  }
});
onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <aside class="sidebar" :class="{ collapsed }">
    <div class="brand">
      <img src="/brand/kalit.png" alt="" class="logo" />
      <div v-if="!collapsed" class="brand-text">
        <div class="name">{{ m.app.name }}</div>
        <div class="tagline">{{ m.app.tagline }}</div>
      </div>
    </div>

    <nav id="sidebar-nav" ref="navEl" class="links" :aria-label="m.nav.menu">
      <span v-if="pill" class="pill" :class="{ sliding }" aria-hidden="true"
        :style="{ transform: `translateY(${pill.top}px)`, height: `${pill.height}px` }" />
      <template v-for="(group, g) in groups" :key="group.title ?? 'home'">
        <div v-if="group.title" class="group-title" :class="{ divider: collapsed }" role="presentation">
          <span v-if="!collapsed">{{ group.title }}</span>
        </div>
        <RouterLink v-for="item in group.items" :key="item.to" :ref="(el) => setLink(item.to, el)" :to="item.to"
          class="side-link" :class="{ current: route.path === item.to, first: g === 0 }"
          :title="collapsed ? item.text : undefined">
          <AppIcon :name="item.icon" />
          <span class="label" :class="{ 'visually-hidden': collapsed }">{{ item.text }}</span>
        </RouterLink>
      </template>
    </nav>

    <button type="button" class="toggle" aria-controls="sidebar-nav" :aria-expanded="!collapsed"
      :aria-label="collapsed ? m.nav.expand : m.nav.collapse" :title="collapsed ? m.nav.expand : m.nav.collapse"
      @click="settings.setSidebarCollapsed(!collapsed)">
      <AppIcon :name="collapsed ? 'expand' : 'collapse'" />
    </button>
  </aside>
</template>

<style scoped>
.sidebar {
  width: 252px;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  padding: 1rem 0.8rem 0.75rem;
  overflow-x: hidden;
  overflow-y: auto;
  background: var(--nav-bg);
  border-right: 1px solid var(--nav-border);
  transition: width var(--dur-3) var(--ease-in-out), padding var(--dur-3) var(--ease-in-out);
}
.sidebar.collapsed {
  width: 76px;
  padding-inline: 0.7rem;
}

.brand {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  min-height: 44px;
  padding: 0 0.35rem;
}
.collapsed .brand {
  justify-content: center;
  padding: 0;
}
.logo {
  width: 40px;
  height: 40px;
  flex: none;
  filter: drop-shadow(0 4px 10px rgb(47 107 255 / 28%));
}
.brand-text {
  min-width: 0;
}
.name {
  font-weight: var(--fw-bold);
  font-size: 1.12rem;
  letter-spacing: 0.08em;
}
.tagline {
  font-size: var(--fs-xs);
  color: var(--muted);
  white-space: nowrap;
}

.links {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

/* The current page's pill: raised surface, thin FLOW bar on the left. */
.pill {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  border-radius: var(--radius-sm);
  background: var(--nav-active);
  box-shadow: inset 0 0 0 1px var(--border);
  pointer-events: none;
}
.pill::before {
  content: "";
  position: absolute;
  left: 0;
  top: 22%;
  bottom: 22%;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--flow);
}
.pill.sliding {
  transition: transform var(--dur-3) var(--ease-out), height var(--dur-3) var(--ease-out);
}

.group-title {
  margin: 0.7rem 0 0.15rem;
  padding: 0 0.85rem;
  font-size: 0.7rem;
  font-weight: var(--fw-semibold);
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--faint);
  white-space: nowrap;
}
.group-title.divider {
  height: 1px;
  margin: 0.6rem 0.6rem;
  padding: 0;
  background: var(--divider);
}

.side-link {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-height: 2.35rem;
  padding: 0 0.85rem;
  border-radius: var(--radius-sm);
  color: var(--muted);
  text-decoration: none;
  font-weight: var(--fw-medium);
  font-size: var(--fs-md);
  white-space: nowrap;
  transition: color var(--dur-1) var(--ease), background var(--dur-1) var(--ease);
}
.collapsed .side-link {
  justify-content: center;
  padding: 0;
}
.side-link .icon {
  flex: none;
  transition: transform var(--dur-2) var(--ease-out), color var(--dur-1) var(--ease);
}
.label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
@media (hover: hover) and (pointer: fine) {
  .side-link:hover:not(.current) {
    color: var(--text);
    background: color-mix(in srgb, var(--nav-active) 55%, transparent);
  }
  .side-link:hover .icon {
    transform: translateX(2px);
  }
}
.side-link.current {
  color: var(--text);
  font-weight: var(--fw-semibold);
}
.side-link.current .icon {
  color: var(--accent);
}
.side-link:focus-visible,
.toggle:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}

.toggle {
  margin-top: auto;
  align-self: flex-end;
  display: inline-grid;
  place-items: center;
  width: 2.4rem;
  height: 2.4rem;
  flex: none;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--muted);
  cursor: pointer;
  transition: color var(--dur-1) var(--ease), background var(--dur-1) var(--ease);
}
.toggle:hover {
  color: var(--text);
  background: var(--nav-active);
}
.collapsed .toggle {
  align-self: center;
}
</style>
