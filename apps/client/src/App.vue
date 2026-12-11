<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { compact, platform } from "./app/platform";
import { installReloadKeys } from "./app/reloadKeys";
import { useI18n } from "./i18n";
import AmbientBackground from "./ui/AmbientBackground.vue";
import SplashIntro from "./ui/brand/SplashIntro.vue";
import BottomNav from "./ui/nav/BottomNav.vue";
import SidebarNav from "./ui/nav/SidebarNav.vue";
import UpdateBanner from "./ui/UpdateBanner.vue";
import AppToast from "./ui/base/AppToast.vue";
import PullToRefresh from "./ui/PullToRefresh.vue";
import ReloadConfirm from "./ui/ReloadConfirm.vue";

const m = useI18n();
const contentEl = ref<HTMLElement | null>(null);

// F5 / Ctrl+R refresh the content; Ctrl+Shift+R reloads the app safely (app/reloadKeys.ts).
let uninstall: (() => void) | null = null;
onMounted(() => (uninstall = installReloadKeys(() => m.value)));
onBeforeUnmount(() => uninstall?.());
</script>

<template>
  <!-- Android draws the app behind the status bar: this strip keeps the clock and icons readable. -->
  <div v-if="platform === 'android'" class="status-scrim" aria-hidden="true" />
  <AmbientBackground />
  <div class="shell" :class="{ compact, android: platform === 'android' }">
    <SidebarNav v-if="!compact" />

    <main ref="contentEl" class="content">
      <RouterView v-slot="{ Component }">
        <Transition name="page" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>

    <BottomNav v-if="compact" />
    <PullToRefresh v-if="compact" :target="contentEl" />
  </div>
  <UpdateBanner />
  <ReloadConfirm />
  <AppToast :style="compact ? { '--toast-offset': 'calc(4.6rem + var(--nav-inset, 0px))' } : undefined" />
  <SplashIntro />
</template>

<style scoped>
.shell {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  height: 100%;
  width: 100%;
  overflow: hidden;
}
.shell.compact {
  grid-template-columns: 1fr;
  grid-template-rows: minmax(0, 1fr) auto;
}

/* Below the Android status bar (--status-h is set for :root.android in style.css). */
.shell.android {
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
  background: #f5f6fc;
}
@media (prefers-color-scheme: dark) {
  .status-scrim {
    background: #060b1f;
  }
}

.content {
  min-width: 0;
  overflow-y: auto;
  overflow-x: hidden;
  /* A pull at the top is the app's own refresh gesture, not a bounce of the page. */
  overscroll-behavior-y: contain;
  padding: 2rem clamp(1rem, 4vw, 3rem);
}
.compact .content {
  padding: 1rem 1rem 1.5rem;
}

/* Page change: the old page fades out quickly, the new one fades in rising 10px. */
.page-enter-active {
  transition: opacity var(--dur-2) var(--ease-out), transform var(--dur-3) var(--ease-out);
}
.page-leave-active {
  transition: opacity var(--dur-1) var(--ease);
}
.page-enter-from {
  opacity: 0;
  transform: translateY(10px);
}
.page-leave-to {
  opacity: 0;
}
</style>
