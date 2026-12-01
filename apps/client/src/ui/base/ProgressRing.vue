<script setup lang="ts">
// A circular progress mark with free content in the middle (the default slot).
import { computed } from "vue";
import { toneColor, type Tone } from "./tone";

const props = withDefaults(
  defineProps<{ value: number; max: number; label: string; size?: number; stroke?: number; tone?: Tone }>(),
  { size: 112, stroke: 10, tone: "accent" },
);

const radius = computed(() => (props.size - props.stroke) / 2);
const length = computed(() => 2 * Math.PI * radius.value);
const ratio = computed(() => (props.max > 0 ? Math.min(1, Math.max(0, props.value / props.max)) : 0));
</script>

<template>
  <div class="ring" :style="{ width: `${size}px`, height: `${size}px` }" role="progressbar" :aria-label="label"
    :aria-valuenow="value" aria-valuemin="0" :aria-valuemax="max">
    <svg :viewBox="`0 0 ${size} ${size}`" aria-hidden="true">
      <circle class="track" :cx="size / 2" :cy="size / 2" :r="radius" :stroke-width="stroke" />
      <circle class="arc" :cx="size / 2" :cy="size / 2" :r="radius" :stroke-width="stroke" :stroke="toneColor[tone]"
        :stroke-dasharray="length" :stroke-dashoffset="length * (1 - ratio)" />
    </svg>
    <div class="center"><slot /></div>
  </div>
</template>

<style scoped>
.ring {
  position: relative;
  flex: none;
}
svg {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}
circle {
  fill: none;
}
.track {
  stroke: var(--surface-2);
}
.arc {
  stroke-linecap: round;
  transition: stroke-dashoffset var(--dur-3) var(--ease-out);
}
.center {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  text-align: center;
}
</style>
