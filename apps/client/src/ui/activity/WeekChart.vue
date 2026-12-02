<script setup lang="ts">
// The last 7 days as bars: actions per day (reviews, test answers, readings, words added) or
// reading minutes. One axis, values written on the bars; bars grow in on first show.
import { computed, ref } from "vue";
import type { ActivityDay } from "../../core/grammar";
import { format, longDate, useI18n } from "../../i18n";

const props = defineProps<{ days: ActivityDay[] }>();
const m = useI18n();
const metric = ref<"actions" | "reading">("actions");

const bars = computed(() => {
  const values = props.days.map((d) => (metric.value === "actions" ? d.actions : d.reading_minutes));
  const max = Math.max(1, ...values);
  return props.days.map((d, i) => ({
    day: d.day,
    value: values[i]!,
    ratio: values[i]! / max,
    weekday: m.value.calendar.weekdays[(new Date(`${d.day}T12:00:00`).getDay() + 6) % 7]!,
    label: format(metric.value === "actions" ? m.value.activity.barActions : m.value.activity.barReading,
      { day: longDate(d.day), n: values[i]! }),
  }));
});
const empty = computed(() => bars.value.every((b) => b.value === 0));
</script>

<template>
  <div class="week">
    <div class="head">
      <h3>{{ m.activity.week }}</h3>
      <div class="segmented" role="group" :aria-label="m.activity.metricLabel">
        <button type="button" class="seg" :class="{ active: metric === 'actions' }" :aria-pressed="metric === 'actions'"
          @click="metric = 'actions'">{{ m.activity.metricActions }}</button>
        <button type="button" class="seg" :class="{ active: metric === 'reading' }" :aria-pressed="metric === 'reading'"
          @click="metric = 'reading'">{{ m.activity.metricReading }}</button>
      </div>
    </div>
    <p class="hint small">{{ metric === "actions" ? m.activity.actionsHint : m.activity.readingHint }}</p>

    <p v-if="empty" class="empty small">{{ metric === "actions" ? m.activity.weekEmpty : m.activity.weekNoReading }}</p>
    <div v-else :key="metric" class="chart" :class="metric" aria-hidden="true">
      <div v-for="(b, i) in bars" :key="b.day" class="col" :class="{ today: i === bars.length - 1 }" :title="b.label">
        <span class="value">{{ b.value || "" }}</span>
        <span class="track"><span class="bar" :style="{ transform: `scaleY(${b.ratio})`, transitionDelay: `${i * 40}ms` }" /></span>
        <span class="wd">{{ b.weekday }}</span>
      </div>
    </div>
    <table class="visually-hidden">
      <caption>{{ m.activity.week }}: {{ metric === "actions" ? m.activity.metricActions : m.activity.metricReading }}</caption>
      <tbody><tr v-for="b in bars" :key="b.day"><th scope="row">{{ longDate(b.day) }}</th><td>{{ b.value }}</td></tr></tbody>
    </table>
  </div>
</template>

<style scoped>
.week {
  display: grid;
  gap: var(--sp-2);
}
.head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-2) var(--sp-3);
}
.head h3 {
  margin: 0;
}
.seg {
  min-height: 2.25rem;
  padding: 0.3rem 0.75rem;
  font-size: var(--fs-sm);
}
.hint,
.empty {
  margin: 0;
  color: var(--muted);
}
.empty {
  padding: var(--sp-5) 0;
  text-align: center;
}
.chart {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: var(--sp-2);
  height: 168px;
  padding-top: var(--sp-2);
}
.col {
  display: grid;
  grid-template-rows: auto 1fr auto;
  justify-items: center;
  gap: var(--sp-1);
  min-width: 0;
}
.value {
  min-height: 1.2em;
  color: var(--muted);
  font-size: var(--fs-xs);
  font-weight: var(--fw-semibold);
  font-variant-numeric: tabular-nums;
}
.track {
  position: relative;
  width: min(100%, 36px);
  border-radius: var(--radius-sm) var(--radius-sm) 3px 3px;
  background: var(--surface-2);
  overflow: hidden;
}
.bar {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(180deg, var(--cyan), var(--accent));
  transform-origin: bottom;
  transition: transform var(--dur-3) var(--ease-out);
  animation: grow var(--dur-3) var(--ease-out) both;
}
/* Reading minutes are a second series: lavender, so the two views do not read as the same data. */
.reading .bar {
  background: linear-gradient(180deg, var(--lavender), color-mix(in srgb, var(--lavender) 45%, var(--accent)));
}
@keyframes grow {
  from {
    transform: scaleY(0);
  }
}
.wd {
  color: var(--muted);
  font-size: var(--fs-xs);
}
.today .wd {
  color: var(--text);
  font-weight: var(--fw-bold);
}
</style>
