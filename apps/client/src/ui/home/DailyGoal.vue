<script setup lang="ts">
// Today's card reviews against the daily goal (set in Settings), what else was done today, and
// quick links to the learning sections. "Review cards" shows only while cards are due.
import { computed } from "vue";
import type { Summary } from "../../core/grammar";
import { format, useI18n } from "../../i18n";
import AppIcon from "../AppIcon.vue";
import ProgressRing from "../base/ProgressRing.vue";

const props = defineProps<{
  goal: NonNullable<Summary["goal"]>;
  today: Summary["today_done"];
  dueNow: number;
  todayText: { id: string; title: string } | null;
}>();
const m = useI18n();

const rows = computed(() => [
  { icon: "cards" as const, label: m.value.home.todayReviews, value: String(props.today.reviews) },
  { icon: "book" as const, label: m.value.home.todayWords, value: String(props.today.words_added) },
  { icon: "reading" as const, label: m.value.home.todayReading, value: format(m.value.home.minutesShort, { n: props.today.reading_minutes }) },
  { icon: "tests" as const, label: m.value.home.todayTests, value: String(props.today.tests) },
]);
</script>

<template>
  <section class="card goal-card" aria-labelledby="goal-title">
    <header class="head">
      <h2 id="goal-title">{{ m.home.goalTitle }}</h2>
      <RouterLink to="/settings" class="change small">{{ m.home.goalChange }}</RouterLink>
    </header>

    <div class="body">
      <ProgressRing :value="goal.done" :max="goal.target" :label="m.settings.dailyGoal" :size="128" :stroke="11">
        <div class="ring-text">
          <strong>{{ goal.done }}</strong>
          <span>/ {{ goal.target }}</span>
        </div>
      </ProgressRing>
      <div class="side">
        <p class="status" :class="{ reached: goal.reached }">
          <AppIcon v-if="goal.reached" name="check" />
          {{ goal.reached ? m.home.goalDone : format(m.home.goalLeft, { n: goal.remaining }) }}
        </p>
        <ul class="today">
          <li v-for="r in rows" :key="r.label">
            <AppIcon :name="r.icon" />
            <span class="label">{{ r.label }}</span>
            <span class="value">{{ r.value }}</span>
          </li>
        </ul>
      </div>
    </div>

    <nav class="actions" :aria-label="m.home.actions">
      <RouterLink v-if="dueNow" to="/cards" class="btn primary">
        {{ m.home.reviewCards }} <span class="count">{{ dueNow }}</span>
      </RouterLink>
      <RouterLink to="/tests" class="btn" :class="{ primary: !dueNow }">{{ m.home.practice }}</RouterLink>
      <RouterLink :to="todayText ? { path: '/reading', query: { text: todayText.id } } : '/reading'" class="btn">{{ m.home.readText }}</RouterLink>
      <RouterLink to="/dictionary" class="btn">{{ m.home.openDictionary }}</RouterLink>
    </nav>
    <p class="notes small">
      <span>{{ dueNow ? format(m.home.dueCards, { n: dueNow }) : m.home.noDue }}</span>
      <span>{{ todayText ? format(m.home.todayText, { title: todayText.title }) : m.home.noText }}</span>
    </p>
  </section>
</template>

<style scoped>
.goal-card {
  display: grid;
  gap: var(--sp-4);
  align-content: start;
}
.head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--sp-3);
}
.head h2 {
  margin: 0;
}
.change {
  text-decoration: none;
  font-weight: var(--fw-medium);
}
.body {
  display: flex;
  align-items: center;
  gap: var(--sp-5);
}
.ring-text {
  display: grid;
  line-height: 1.1;
}
.ring-text strong {
  font-size: var(--fs-2xl);
  font-weight: var(--fw-bold);
  font-variant-numeric: tabular-nums;
}
.ring-text span {
  color: var(--muted);
  font-size: var(--fs-sm);
}
.side {
  flex: 1;
  min-width: 0;
}
.status {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  margin: 0 0 var(--sp-3);
  font-weight: var(--fw-semibold);
}
.status.reached {
  color: var(--ok);
}
.today {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--sp-2) var(--sp-4);
}
.today li {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  min-width: 0;
  font-size: var(--fs-sm);
}
.today .icon {
  color: var(--accent);
  width: 1.1rem;
  height: 1.1rem;
}
.today .label {
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.today .value {
  margin-left: auto;
  font-weight: var(--fw-semibold);
  font-variant-numeric: tabular-nums;
}
.actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--sp-2);
}
.actions .btn {
  min-width: 0;
  text-align: center;
}
.count {
  display: inline-grid;
  place-items: center;
  min-width: 1.5rem;
  padding: 0 0.35rem;
  border-radius: var(--radius-pill);
  background: rgb(255 255 255 / 22%);
  font-size: var(--fs-xs);
  font-variant-numeric: tabular-nums;
}
.notes {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-1) var(--sp-4);
  margin: 0;
  color: var(--muted);
}
@media (max-width: 520px) {
  .body {
    gap: var(--sp-4);
  }
  .today {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
