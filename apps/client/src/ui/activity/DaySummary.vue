<script setup lang="ts">
// What one day's records say: reviews, tests and answers, readings and minutes, words added.
// Shared by the heatmap's tooltip and its sheet, in the calendar's words.
import { computed } from "vue";
import type { DayActivity } from "../../core/grammar";
import { format, useI18n } from "../../i18n";

const props = defineProps<{ day: Omit<DayActivity, "due"> }>();
const m = useI18n();

const lines = computed(() => {
  const d = props.day;
  const c = m.value.calendar;
  const out: string[] = [];
  if (d.reviews) out.push(format(c.reviews, { n: d.reviews, right: d.reviews_right }));
  if (d.tests) out.push(format(c.tests, { n: d.tests, right: d.test_right, answers: d.test_answers }));
  if (d.readings) out.push(format(c.readings, { n: d.readings, min: d.reading_minutes }));
  if (d.words_added) out.push(format(c.words, { n: d.words_added }));
  return out.length ? out : [c.nothing];
});
</script>

<template>
  <ul class="summary">
    <li v-for="line in lines" :key="line">{{ line }}</li>
  </ul>
</template>

<style scoped>
.summary {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: var(--sp-1);
}
</style>
