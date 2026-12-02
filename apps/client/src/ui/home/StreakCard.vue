<script setup lang="ts">
// Consecutive active days (current and longest) and the last 7 days. A day's mark differs by shape,
// not only colour: a check for the daily goal reached, a filled dot for activity, a dashed ring
// for none.
import { computed } from "vue";
import type { Summary } from "../../core/grammar";
import { format, longDate, useI18n } from "../../i18n";
import AppIcon from "../AppIcon.vue";
import { useCountUp } from "../countUp";

const props = defineProps<{ streak: Summary["streak"]; days: Summary["last_7_days"]; activeDays: number }>();
const m = useI18n();
const current = useCountUp(() => props.streak.current);

const hint = computed(() => {
  if (props.streak.today_active) return m.value.home.streakToday;
  return props.streak.current > 0 ? m.value.home.streakKeep : m.value.home.streakStart;
});
const stateLabel = computed(() => ({ goal: m.value.home.dayGoal, active: m.value.home.dayActive, empty: m.value.home.dayEmpty }));
const weekday = (day: string) => m.value.calendar.weekdays[(new Date(`${day}T12:00:00`).getDay() + 6) % 7];
</script>

<template>
  <section class="card streak" aria-labelledby="streak-title">
    <header class="head">
      <span class="flame"><AppIcon name="flame" /></span>
      <h2 id="streak-title">{{ m.home.streakTitle }}</h2>
    </header>
    <p class="count">
      <span class="num">{{ current ?? streak.current }}</span>
      <span class="unit">{{ m.home.streakUnit }}</span>
    </p>
    <p class="hint">{{ hint }}</p>
    <p class="longest small">{{ format(m.home.streakLongest, { n: streak.longest }) }}</p>

    <h3 class="week-title">{{ m.home.weekTitle }}</h3>
    <ol class="week">
      <li v-for="d in days" :key="d.day" :class="d.state" :aria-label="`${longDate(d.day)}: ${stateLabel[d.state]}`">
        <span class="mark" aria-hidden="true"><AppIcon v-if="d.state === 'goal'" name="check" /></span>
        <span class="wd" aria-hidden="true">{{ weekday(d.day) }}</span>
      </li>
    </ol>
    <p class="consistency small">{{ format(m.home.weekConsistency, { n: activeDays }) }}</p>
    <ul class="legend small" aria-hidden="true">
      <li class="goal"><span class="mark"><AppIcon name="check" /></span>{{ m.home.dayGoal }}</li>
      <li class="active"><span class="mark" />{{ m.home.dayActive }}</li>
      <li class="empty"><span class="mark" />{{ m.home.dayEmpty }}</li>
    </ul>
  </section>
</template>

<style scoped>
.streak {
  display: grid;
  align-content: start;
  gap: var(--sp-2);
  background:
    radial-gradient(110% 90% at 0% 0%, color-mix(in srgb, var(--amber) 14%, transparent), transparent 65%),
    var(--surface);
  border-color: color-mix(in srgb, var(--amber) 30%, var(--border));
}
.head {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}
.head h2 {
  margin: 0;
}
.flame {
  display: inline-grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border-radius: var(--radius-sm);
  color: var(--amber);
  background: var(--amber-soft);
}
.count {
  display: flex;
  align-items: baseline;
  gap: var(--sp-2);
  margin: var(--sp-2) 0 0;
}
.num {
  font-size: 2.6rem;
  font-weight: var(--fw-bold);
  line-height: 1;
  color: var(--amber-text);
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
}
.unit {
  font-weight: var(--fw-semibold);
}
.hint {
  margin: 0;
}
.longest,
.consistency {
  margin: 0;
  color: var(--muted);
}
.week-title {
  margin: var(--sp-3) 0 0;
  font-size: var(--fs-sm);
  color: var(--muted);
}
.week {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: var(--sp-1);
}
.week li {
  display: grid;
  justify-items: center;
  gap: var(--sp-1);
}
.mark {
  display: inline-grid;
  place-items: center;
  width: 1.9rem;
  height: 1.9rem;
  border-radius: var(--radius-pill);
}
.mark .icon {
  width: 1rem;
  height: 1rem;
  stroke-width: 2.6;
}
.goal .mark {
  background: var(--amber);
  color: var(--on-gold);
}
.active .mark {
  background: var(--amber-soft);
  box-shadow: inset 0 0 0 2px var(--amber);
}
.active .mark::after {
  content: "";
  width: 0.55rem;
  height: 0.55rem;
  border-radius: 50%;
  background: var(--amber);
}
.empty .mark {
  border: 2px dashed var(--border-strong);
}
.wd {
  color: var(--muted);
  font-size: var(--fs-xs);
}
.legend {
  list-style: none;
  margin: var(--sp-1) 0 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-1) var(--sp-3);
  color: var(--muted);
}
.legend li {
  display: flex;
  align-items: center;
  gap: var(--sp-1);
}
.legend .mark {
  width: 1rem;
  height: 1rem;
}
.legend .mark .icon {
  width: 0.65rem;
  height: 0.65rem;
}
.legend .active .mark::after {
  width: 0.3rem;
  height: 0.3rem;
}
</style>
