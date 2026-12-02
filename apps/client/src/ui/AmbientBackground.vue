<script setup lang="ts">
// The app's ambient light: a few large, soft colour areas over the base navy (or the light theme's
// pale blue), so the background has depth without competing with text. Plain gradients, no image.
// Two of the lights drift very slowly (transform only, composited); the drift is off on Android
// and under reduced motion, and the background looks the same at rest.
</script>

<template>
  <div class="ambient" aria-hidden="true">
    <span class="light blue" />
    <span class="light cyan" />
    <span class="light amber" />
    <span class="light coral" />
    <span class="light lavender" />
  </div>
</template>

<style scoped>
.ambient {
  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
  background:
    linear-gradient(160deg, color-mix(in srgb, var(--aurora-blue) 60%, transparent) 0%, transparent 38%),
    linear-gradient(340deg, color-mix(in srgb, var(--aurora-amber) 55%, transparent) 0%, transparent 34%),
    var(--bg);
}
.light {
  position: absolute;
  border-radius: 50%;
}
/* Each light fades to nothing at its edge, so no blur filter is needed. */
.blue {
  width: 78vmax;
  height: 78vmax;
  left: -22vmax;
  top: -34vmax;
  background: radial-gradient(closest-side, var(--aurora-blue), transparent);
  animation: drift-a 70s ease-in-out infinite alternate;
}
.cyan {
  width: 56vmax;
  height: 56vmax;
  right: -18vmax;
  top: 8vh;
  background: radial-gradient(closest-side, var(--aurora-cyan), transparent);
}
.amber {
  width: 64vmax;
  height: 64vmax;
  right: -14vmax;
  bottom: -30vmax;
  background: radial-gradient(closest-side, var(--aurora-amber), transparent);
  animation: drift-b 90s ease-in-out infinite alternate;
}
.coral {
  width: 38vmax;
  height: 38vmax;
  left: 18vw;
  bottom: -20vmax;
  background: radial-gradient(closest-side, var(--aurora-coral), transparent);
}
.lavender {
  width: 40vmax;
  height: 40vmax;
  left: 42vw;
  top: -22vmax;
  background: radial-gradient(closest-side, var(--aurora-lavender), transparent);
}
.blue,
.amber {
  will-change: transform;
}
@keyframes drift-a {
  to {
    transform: translate3d(9vw, 7vh, 0) scale(1.08);
  }
}
@keyframes drift-b {
  to {
    transform: translate3d(-8vw, -9vh, 0) scale(1.06);
  }
}
:root.android .light {
  animation: none;
}
@media (prefers-reduced-motion: reduce) {
  .light {
    animation: none;
  }
}
</style>
