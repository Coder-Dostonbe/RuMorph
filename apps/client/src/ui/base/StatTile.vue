<script setup lang="ts">
// One number with its label. A tile with `to` is a link; a missing value shows a dash, never 0.
import { computed } from "vue";
import type { RouteLocationRaw } from "vue-router";
import type { IconName } from "../../app/nav";
import { dateLocale } from "../../i18n";
import AppIcon from "../AppIcon.vue";
import { toneColor, type Tone } from "./tone";

const props = withDefaults(
  defineProps<{ value: number | string | null; label: string; detail?: string; icon?: IconName; to?: RouteLocationRaw; tone?: Tone }>(),
  { tone: "accent" },
);

const shown = computed(() =>
  props.value === null ? "—" : typeof props.value === "number" ? new Intl.NumberFormat(dateLocale()).format(props.value) : props.value,
);
</script>

<template>
  <component :is="to ? 'RouterLink' : 'div'" :to="to" class="card tile" :class="{ interactive: to }"
    :style="{ '--tone': toneColor[tone] }">
    <span v-if="icon" class="mark"><AppIcon :name="icon" /></span>
    <span class="num">{{ shown }}</span>
    <span class="label">{{ label }}</span>
    <span v-if="detail" class="detail">{{ detail }}</span>
  </component>
</template>

<style scoped>
.tile {
  display: grid;
  align-content: start;
  gap: 0.1rem;
  min-width: 0;
  color: var(--text);
  text-decoration: none;
}
.mark {
  display: inline-grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  margin-bottom: var(--sp-2);
  border-radius: var(--radius-sm);
  color: var(--tone);
  background: color-mix(in srgb, var(--tone) 14%, transparent);
}
.num {
  font-size: var(--fs-3xl);
  font-weight: var(--fw-bold);
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
}
.label {
  font-weight: var(--fw-semibold);
}
.detail {
  color: var(--muted);
  font-size: var(--fs-sm);
}
</style>
