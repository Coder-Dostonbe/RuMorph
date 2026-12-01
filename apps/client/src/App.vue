<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import { visibleNav } from "./app/nav";
import { compact, platform } from "./app/platform";
import { useI18n } from "./i18n";
import { useAdmin } from "./stores/admin";
import AppIcon from "./ui/AppIcon.vue";
import UpdateBanner from "./ui/UpdateBanner.vue";

const m = useI18n();
const route = useRoute();
const admin = useAdmin();

const nav = computed(() => visibleNav(admin.unlocked).map((item) => ({ ...item, text: item.label(m.value) })));
const primary = computed(() => nav.value.filter((item) => item.primary));
// "More" is the active tab whenever the current page is not one of the primary ones.
const onSecondary = computed(() => !primary.value.some((item) => item.to === route.path));
</script>

<template>
  <!-- Android draws the app behind the status bar: this strip keeps the clock and icons readable. -->
  <div v-if="platform === 'android'" class="status-scrim" aria-hidden="true" />
  <div class="shell" :class="{ compact, android: platform === 'android' }">
    <aside v-if="!compact" class="sidebar">
      <div class="brand">
        <img src="/brand/zabon.png" alt="" class="logo" />
        <div>
          <div class="name">{{ m.app.name }}</div>
          <div class="tagline">{{ m.app.tagline }}</div>
        </div>
      </div>
      <nav :aria-label="m.nav.menu">
        <RouterLink v-for="item in nav" :key="item.to" :to="item.to" class="side-link">
          <AppIcon :name="item.icon" />
          <span>{{ item.text }}</span>
        </RouterLink>
      </nav>
    </aside>

    <main class="content">
      <UpdateBanner />
      <RouterView v-slot="{ Component }">
        <Transition name="page" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>

    <nav v-if="compact" class="bottom-nav" :aria-label="m.nav.menu">
      <RouterLink v-for="item in primary" :key="item.to" :to="item.to" class="bottom-link">
        <AppIcon :name="item.icon" />
        <span>{{ item.text }}</span>
      </RouterLink>
      <RouterLink to="/more" class="bottom-link" :class="{ 'router-link-exact-active': onSecondary }">
        <AppIcon name="more" />
        <span>{{ m.nav.more }}</span>
      </RouterLink>
    </nav>
  </div>
</template>

<style scoped>
.shell {
  display: grid;
  grid-template-columns: 248px minmax(0, 1fr);
  height: 100%;
  width: 100%;
  overflow: hidden;
}
.shell.compact {
  grid-template-columns: 1fr;
  grid-template-rows: minmax(0, 1fr) auto;
}

/* Height of the Android status bar. env() gives the exact value on WebViews that report it;
   28px covers those that report 0 while still drawing edge to edge. */
.shell.android {
  --status-h: max(env(safe-area-inset-top, 0px), 28px);
  padding-top: var(--status-h);
}
.status-scrim {
  position: fixed;
  inset: 0 0 auto 0;
  height: max(env(safe-area-inset-top, 0px), 28px);
  /* Above word windows too (WordDialog, z-index 100), so the status bar icons keep their contrast. */
  z-index: 200;
  /* Follows the phone's own light / dark mode, which decides the colour of the status bar icons
     (not the app's theme), so the icons always have contrast. */
  background: #f4f7fb;
}
@media (prefers-color-scheme: dark) {
  .status-scrim {
    background: #07142f;
  }
}

.sidebar {
  background: var(--brand);
  border-right: 1px solid var(--border);
  overflow-y: auto;
  color: var(--on-brand);
  padding: 1.25rem 0.85rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
.brand {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0 0.5rem;
}
.logo {
  width: 42px;
  height: 42px;
}
.name {
  font-weight: 700;
  font-size: 1.15rem;
  letter-spacing: 0.01em;
}
.tagline {
  font-size: 0.8rem;
  color: var(--on-brand-muted);
}
.side-link {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.6rem 0.75rem;
  border-radius: var(--radius-sm);
  color: var(--on-brand-muted);
  text-decoration: none;
  font-weight: 550;
  transition: background 150ms var(--ease), color 150ms var(--ease);
}
.side-link:hover {
  background: rgb(170 184 204 / 8%);
  color: var(--on-brand);
}
.side-link.router-link-exact-active {
  background: rgb(8 123 255 / 18%);
  color: var(--on-brand);
  font-weight: var(--fw-semibold);
  box-shadow: inset 3px 0 0 var(--cyan);
}

.content {
  min-width: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 2rem clamp(1rem, 4vw, 3rem);
}
.compact .content {
  padding: 1rem 1rem 1.5rem;
}

.bottom-nav {
  display: grid;
  grid-auto-columns: 1fr;
  grid-auto-flow: column;
  background: var(--surface);
  border-top: 1px solid var(--border);
  padding-bottom: env(safe-area-inset-bottom, 0px);
}
.bottom-link {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.15rem;
  min-height: 3.6rem;
  justify-content: center;
  color: var(--muted);
  text-decoration: none;
  font-size: 0.72rem;
  font-weight: 600;
}
.bottom-link.router-link-exact-active {
  color: var(--accent);
}

.page-enter-active,
.page-leave-active {
  transition: opacity 160ms var(--ease), transform 160ms var(--ease);
}
.page-enter-from {
  opacity: 0;
  transform: translateY(6px);
}
.page-leave-to {
  opacity: 0;
}
</style>
