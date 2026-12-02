<script setup lang="ts">
// A horizontal progress bar. The fill moves by transform only.
import { computed } from "vue";
import { toneColor, type Tone } from "./tone";

const props = withDefaults(defineProps<{ value: number; max: number; label: string; tone?: Tone }>(), { tone: "accent" });

const ratio = computed(() => (props.max > 0 ? Math.min(1, Math.max(0, props.value / props.max)) : 0));
</script>

<template>
  <div class="track" role="progressbar" :aria-label="label" :aria-valuenow="value" aria-valuemin="0" :aria-valuemax="max">
    <span class="fill" :style="{ transform: `scaleX(${ratio})`, background: toneColor[tone] }" />
  </div>
</template>

<style scoped>
.track {
  position: relative;
  height: 0.5rem;
  border-radius: var(--radius-pill);
  background: var(--surface-2);
  box-shadow: inset 0 0 0 1px var(--border);
  overflow: hidden;
}
.fill {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  transform-origin: left center;
  transition: transform var(--dur-3) var(--ease-out);
  animation: fill-in 600ms var(--ease-out) both;
}
@keyframes fill-in {
  from {
    transform: scaleX(0);
  }
}
</style>
