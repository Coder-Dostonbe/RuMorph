<script setup lang="ts">
// The app's background: midnight navy (or the light theme's pale lavender-white) with two soft
// FLOW ribbons, the emblem's blue → violet → warm sweep, far out of focus. They give the page
// depth and the brand's movement without competing with text. One static SVG: painted once,
// nothing animates, so it costs nothing while the app is in use.
</script>

<template>
  <div class="ambient" aria-hidden="true">
    <svg class="ribbons" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="amb-flow-a" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stop-color="var(--ribbon-blue)" />
          <stop offset="0.55" stop-color="var(--ribbon-violet)" />
          <stop offset="1" stop-color="var(--ribbon-warm)" />
        </linearGradient>
        <linearGradient id="amb-flow-b" x1="1" y1="0" x2="0" y2="0.6">
          <stop offset="0" stop-color="var(--ribbon-cyan)" />
          <stop offset="1" stop-color="var(--ribbon-blue)" />
        </linearGradient>
        <filter id="amb-soft" x="-20%" y="-40%" width="140%" height="180%">
          <feGaussianBlur stdDeviation="38" />
        </filter>
      </defs>
      <g filter="url(#amb-soft)" fill="none" stroke-linecap="round">
        <path d="M 620 -80 C 900 120, 1150 40, 1320 220 S 1560 520, 1720 430" stroke="url(#amb-flow-a)" stroke-width="150" />
        <path d="M 760 40 C 1020 220, 1260 140, 1420 320" stroke="url(#amb-flow-b)" stroke-width="70" />
        <path d="M -120 860 C 140 700, 380 820, 560 980" stroke="url(#amb-flow-a)" stroke-width="120" opacity="0.7" />
      </g>
    </svg>
  </div>
</template>

<style scoped>
.ambient {
  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
  background: linear-gradient(180deg, var(--bg) 0%, var(--bg) 55%, var(--bg-deep) 100%);
}
.ribbons {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
</style>
