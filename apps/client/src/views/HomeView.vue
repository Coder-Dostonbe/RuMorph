<script setup lang="ts">
// Dashboard: today's work and the learner's results, all counted from their own records by
// tilsim_core (stats.py). The state of the engine, the account and the server is in the admin panel.
import { computed, onMounted, ref, watch } from "vue";
import { useSync } from "../stores/sync";
import { grammar, type Summary } from "../core/grammar";
import { loadRecords, utcOffsetMinutes } from "../data/records";
import { readings, readingTexts, type ReadingTextRow } from "../data/userData";
import { format, shortDate, useI18n } from "../i18n";
import { useCards } from "../stores/cards";
import { useCore } from "../stores/core";
import { useSettings } from "../stores/settings";
import EmptyState from "../ui/base/EmptyState.vue";
import SkeletonBlock from "../ui/base/SkeletonBlock.vue";
import StatTile from "../ui/base/StatTile.vue";
import { callFailed, coreFailed } from "../ui/failure";
import DailyGoal from "../ui/home/DailyGoal.vue";
import RecentWords from "../ui/home/RecentWords.vue";
import StreakCard from "../ui/home/StreakCard.vue";
import WelcomeHeader from "../ui/home/WelcomeHeader.vue";

const m = useI18n();
const core = useCore();
const cards = useCards();
const settings = useSettings();

const summary = ref<Summary | null>(null);
const dueNow = ref(0);
const todayText = ref<ReadingTextRow | null>(null);
const failure = ref("");

async function load(): Promise<void> {
  if (core.status !== "ready") return;
  try {
    const records = await loadRecords();
    summary.value = await grammar.stats(records, new Date().toISOString(), utcOffsetMinutes(), settings.dailyGoal);
    await cards.load();
    dueNow.value = (await cards.queue()).length;
    const [texts, history] = await Promise.all([readingTexts.list(), readings.list()]);
    const last = new Map<string, string>();
    for (const h of history) if ((last.get(h.text_id) ?? "") < h.read_at) last.set(h.text_id, h.read_at);
    todayText.value = [...texts].sort((a, b) => (last.get(a.id) ?? "").localeCompare(last.get(b.id) ?? "") || a.created_at.localeCompare(b.created_at))[0] ?? null;
  } catch (e) {
    failure.value = callFailed(m.value, e);
  }
}
onMounted(() => void load());
// A sync brought changes from another device.
watch(() => useSync().revision, () => void load());
watch(() => core.status, () => void load());
watch(() => settings.dailyGoal, () => void load());

const loading = computed(() => summary.value === null && core.status !== "failed" && !failure.value);
const empty = computed(() => summary.value !== null && summary.value.words.total === 0 && summary.value.cards.total === 0);
const todaySummary = computed(() => {
  const t = summary.value?.today_done;
  return t ? format(m.value.home.doneToday, { reviews: t.reviews, tests: t.tests, words: t.words_added }) : undefined;
});

const bars = computed(() => {
  const days = summary.value?.last_14_days ?? [];
  const values = days.map((d) => ({ day: d.day, n: d.reviews + d.test_answers }));
  const max = Math.max(1, ...values.map((v) => v.n));
  return values.map((v) => ({ ...v, height: (100 * v.n) / max, label: shortDate(v.day) }));
});
const anyActivity = computed(() => bars.value.some((b) => b.n > 0));
</script>

<template>
  <section class="page">
    <WelcomeHeader :summary="todaySummary" />
    <div v-if="core.status === 'failed'" class="alert err">{{ coreFailed(m, core.error) }}</div>
    <div v-if="failure" class="alert err">{{ failure }}</div>

    <EmptyState v-if="empty" :title="m.home.startTitle" :text="m.home.startHere" icon="book">
      <RouterLink to="/dictionary" class="btn primary">{{ m.home.openDictionary }}</RouterLink>
    </EmptyState>

    <div class="top">
      <DailyGoal v-if="summary?.goal" :goal="summary.goal" :today="summary.today_done" :due-now="dueNow" :today-text="todayText" />
      <div v-else-if="loading" class="card"><SkeletonBlock :lines="5" /></div>
      <StreakCard v-if="summary" :streak="summary.streak" :days="summary.last_7_days" :active-days="summary.week.active_days" />
      <div v-else-if="loading" class="card"><SkeletonBlock :lines="5" /></div>
    </div>

    <section class="stats" aria-labelledby="stats-title">
      <div class="stats-head">
        <h2 id="stats-title">{{ m.home.statsTitle }}</h2>
        <p class="muted small">{{ m.home.intro }}</p>
      </div>
      <div v-if="summary" class="tiles">
        <StatTile :value="summary.words.total" :label="m.home.words" :detail="format(m.home.wordsDetail, summary.words)" icon="book"
          :to="{ path: '/dictionary', query: { tab: 'mine' } }" />
        <StatTile :value="summary.cards.total" :label="m.home.cards" icon="cards" to="/cards"
          :detail="`${format(m.home.cardsDetail, summary.cards)}. ${format(m.home.cardsDue, { n: summary.cards.due_now })}`" />
        <StatTile :value="summary.week.reviews" :label="m.home.reviews7" icon="cards"
          :detail="summary.week.review_accuracy === null ? m.home.noAccuracy : format(m.home.accuracy, { p: summary.week.review_accuracy })" />
        <StatTile :value="summary.week.test_accuracy" suffix="%" :label="m.home.tests7" icon="tests" to="/tests"
          :detail="summary.week.test_accuracy === null ? m.home.noAccuracy : format(m.home.testsDetail, { n: summary.week.tests })" />
        <StatTile :value="summary.week.reading_minutes" :label="m.home.reading7" icon="reading" to="/reading"
          :detail="format(m.home.minutes, { n: summary.week.reading_minutes })" />
        <StatTile :value="summary.week.active_days" :label="m.home.active" icon="calendar" to="/calendar"
          :detail="format(m.home.activeDetail, { week: summary.week.active_days, month: summary.month_active_days })" />
      </div>
      <div v-else-if="loading" class="tiles">
        <div v-for="i in 6" :key="i" class="card"><SkeletonBlock :lines="3" /></div>
      </div>
    </section>

    <div class="bottom">
      <RecentWords />
      <article v-if="summary && anyActivity" class="card">
        <h2>{{ m.home.activity }}</h2>
        <div class="chart" role="img" :aria-label="m.home.activity">
          <div v-for="b in bars" :key="b.day" class="col" :title="format(m.home.activityBar, { day: b.label, n: b.n })">
            <span class="value small">{{ b.n || "" }}</span>
            <span class="bar" :style="{ height: `${Math.max(b.height, b.n ? 4 : 0)}%` }" />
            <span class="day small">{{ b.label }}</span>
          </div>
        </div>
        <table class="visually-hidden">
          <caption>{{ m.home.activity }}</caption>
          <tbody><tr v-for="b in bars" :key="b.day"><th scope="row">{{ b.label }}</th><td>{{ b.n }}</td></tr></tbody>
        </table>
      </article>
    </div>
  </section>
</template>

<style scoped>
.page {
  max-width: 1200px;
  display: grid;
  gap: var(--sp-4);
  align-content: start;
}
.top {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);
  gap: var(--sp-4);
}
.stats {
  display: grid;
  gap: var(--sp-3);
}
.stats-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--sp-1) var(--sp-4);
}
.stats-head h2,
.stats-head p {
  margin: 0;
}
.tiles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--sp-3);
}
.bottom {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr));
  gap: var(--sp-4);
  align-items: start;
}
@media (max-width: 980px) {
  .top {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 760px) {
  .tiles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--sp-2);
  }
}

.chart {
  display: grid;
  grid-template-columns: repeat(14, 1fr);
  gap: 2px;
  height: 160px;
  align-items: end;
  border-bottom: 1px solid var(--border);
  padding-top: 1.2rem;
  margin-bottom: 1.6rem;
}
.col {
  display: grid;
  grid-template-rows: auto 1fr;
  height: 100%;
  align-items: end;
  justify-items: center;
  position: relative;
}
.bar {
  width: min(70%, 28px);
  background: linear-gradient(180deg, var(--cyan), var(--accent));
  border-radius: 4px 4px 0 0;
  align-self: end;
}
.value {
  color: var(--muted);
  align-self: end;
}
.day {
  position: absolute;
  bottom: -1.5rem;
  color: var(--muted);
  font-size: 0.7rem;
  white-space: nowrap;
}
.col:nth-child(odd) .day {
  visibility: hidden;
}
</style>
