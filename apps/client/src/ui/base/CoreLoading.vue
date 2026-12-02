<script setup lang="ts">
// Shown while the offline grammar module (Pyodide) starts: the Zabon logo breathing, a light
// running along a thin track, and what is happening. It exists only while loading, so its
// animations stop with it; under reduced motion they do not run.
import { useI18n } from "../../i18n";

const m = useI18n();
</script>

<template>
  <div class="loading" role="status" aria-live="polite">
    <span class="logo-wrap" aria-hidden="true">
      <img src="/brand/zabon.png" alt="" class="logo" />
    </span>
    <div class="text">
      <p class="message">{{ m.analyze.coreLoading }}</p>
      <span class="track" aria-hidden="true"><span class="run" /></span>
    </div>
  </div>
</template>

<style scoped>
.loading {
  display: flex;
  align-items: center;
  gap: var(--sp-4);
  margin-bottom: 0.9rem;
  padding: var(--sp-4) var(--sp-5);
  border: 1px solid color-mix(in srgb, var(--accent) 28%, var(--border));
  border-radius: var(--radius);
  background:
    radial-gradient(120% 160% at 0% 50%, color-mix(in srgb, var(--accent) 12%, transparent), transparent 60%),
    var(--surface);
}
.logo-wrap {
  flex: none;
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
}
.logo {
  width: 44px;
  height: 44px;
  animation: breathe 2.4s var(--ease-in-out) infinite alternate;
}
@keyframes breathe {
  from {
    transform: scale(0.94);
    opacity: 0.85;
  }
  to {
    transform: scale(1.04);
    opacity: 1;
  }
}
.text {
  display: grid;
  gap: var(--sp-2);
  min-width: 0;
  flex: 1;
}
.message {
  margin: 0;
  font-size: var(--fs-sm);
}
.track {
  position: relative;
  height: 3px;
  border-radius: var(--radius-pill);
  background: var(--surface-2);
  overflow: hidden;
}
.run {
  position: absolute;
  inset: 0 auto 0 0;
  width: 40%;
  border-radius: inherit;
  background: linear-gradient(90deg, transparent, var(--cyan), var(--accent), transparent);
  animation: run 1.6s var(--ease-in-out) infinite;
}
@keyframes run {
  from {
    transform: translateX(-100%);
  }
  to {
    transform: translateX(250%);
  }
}
</style>
