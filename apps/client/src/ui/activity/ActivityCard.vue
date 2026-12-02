<script setup lang="ts">
// Activity on the home page: the last 7 days as a chart, and the last 12 months as a heatmap
// behind a toggle (remembered in settings). `days` starts on a Monday and ends today.
import { computed } from "vue";
import type { ActivityDay } from "../../core/grammar";
import { useI18n } from "../../i18n";
import { useSettings } from "../../stores/settings";
import ActivityHeatmap from "./ActivityHeatmap.vue";
import WeekChart from "./WeekChart.vue";

const props = defineProps<{ days: ActivityDay[] }>();
const m = useI18n();
const settings = useSettings();
const week = computed(() => props.days.slice(-7));
</script>

<template>
  <section class="card activity" aria-labelledby="activity-title">
    <h2 id="activity-title">{{ m.activity.title }}</h2>
    <WeekChart :days="week" />
    <div class="year">
      <div class="year-head">
        <h3>{{ m.activity.year }}</h3>
        <button type="button" class="btn quiet" aria-controls="activity-year" :aria-expanded="settings.heatmapOpen"
          @click="settings.setHeatmapOpen(!settings.heatmapOpen)">
          {{ settings.heatmapOpen ? m.activity.hide : m.activity.show }}
        </button>
      </div>
      <div v-if="settings.heatmapOpen" id="activity-year">
        <p class="hint small">{{ m.activity.yearHint }}</p>
        <ActivityHeatmap :days="days" />
      </div>
    </div>
  </section>
</template>

<style scoped>
.activity {
  display: grid;
  gap: var(--sp-4);
  min-width: 0;
}
.activity h2 {
  margin: 0;
}
.year {
  display: grid;
  gap: var(--sp-2);
  padding-top: var(--sp-3);
  border-top: 1px solid var(--border);
}
.year-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-2);
}
.year-head h3 {
  margin: 0;
}
.hint {
  margin: 0 0 var(--sp-2);
  color: var(--muted);
}
</style>
