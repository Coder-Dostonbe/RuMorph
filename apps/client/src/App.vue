<script setup lang="ts">
import { compact, platform } from "./app/platform";
import AmbientBackground from "./ui/AmbientBackground.vue";
import BottomNav from "./ui/nav/BottomNav.vue";
import SidebarNav from "./ui/nav/SidebarNav.vue";
import UpdateBanner from "./ui/UpdateBanner.vue";
</script>

<template>
  <!-- Android draws the app behind the status bar: this strip keeps the clock and icons readable. -->
  <div v-if="platform === 'android'" class="status-scrim" aria-hidden="true" />
  <AmbientBackground />
  <div class="shell" :class="{ compact, android: platform === 'android' }">
    <SidebarNav v-if="!compact" />

    <main class="content">
      <UpdateBanner />
      <RouterView v-slot="{ Component }">
        <Transition name="page" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>

    <BottomNav v-if="compact" />
  </div>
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
  background: #f4f7fb;
}
@media (prefers-color-scheme: dark) {
  .status-scrim {
    background: #07142f;
  }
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
