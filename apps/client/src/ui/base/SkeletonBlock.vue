<script setup lang="ts">
// Placeholder lines while data loads. Screen readers hear "Loading" once.
import { useI18n } from "../../i18n";

withDefaults(defineProps<{ lines?: number; height?: string }>(), { lines: 1, height: "0.9rem" });
const m = useI18n();
</script>

<template>
  <div class="lines" role="status">
    <span class="visually-hidden">{{ m.common.loading }}</span>
    <span v-for="i in lines" :key="i" class="skeleton" :style="{ height, width: i === lines && lines > 1 ? '60%' : '100%' }"
      aria-hidden="true" />
  </div>
</template>

<style scoped>
.lines {
  display: grid;
  gap: var(--sp-2);
}
</style>
