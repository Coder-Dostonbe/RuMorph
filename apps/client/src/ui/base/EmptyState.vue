<script setup lang="ts">
// What a section shows before the learner has any data for it. The action goes in the slot.
import type { IconName } from "../../app/nav";
import AppIcon from "../AppIcon.vue";

defineProps<{ title: string; text?: string; icon?: IconName }>();
</script>

<template>
  <div class="empty">
    <span v-if="icon" class="mark"><AppIcon :name="icon" /></span>
    <p class="title">{{ title }}</p>
    <p v-if="text" class="text">{{ text }}</p>
    <div v-if="$slots.default" class="action"><slot /></div>
  </div>
</template>

<style scoped>
.empty {
  display: grid;
  justify-items: center;
  gap: var(--sp-2);
  padding: var(--sp-5) var(--sp-4);
  text-align: center;
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius);
}
.mark {
  display: inline-grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: var(--radius-pill);
  color: var(--accent);
  background: var(--accent-soft);
}
.title {
  margin: 0;
  font-weight: var(--fw-semibold);
}
.text {
  margin: 0;
  max-width: 46ch;
  color: var(--muted);
  font-size: var(--fs-sm);
}
.action {
  margin-top: var(--sp-2);
}
</style>
