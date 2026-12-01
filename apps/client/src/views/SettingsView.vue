<script setup lang="ts">
// Language, theme, the daily goal and the pronunciation voice pack. The server address is in the admin panel (src/admin/AdminServer.vue).
import { format, isLocale, localeNames, locales, locale, useI18n } from "../i18n";
import { DAILY_GOAL, themes, useSettings, type Theme } from "../stores/settings";
import VoicePacks from "../ui/VoicePacks.vue";

const m = useI18n();
const settings = useSettings();

function onLocale(event: Event): void {
  const value = (event.target as HTMLSelectElement).value;
  if (isLocale(value)) void settings.setLocale(value);
}

async function onGoal(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  // An invalid number goes back to the saved target rather than being saved.
  if (!(await settings.setDailyGoal(input.value))) input.value = String(settings.dailyGoal);
}
</script>

<template>
  <section class="page">
    <h1>{{ m.settings.title }}</h1>

    <div class="card">
      <div class="field">
        <label for="locale">{{ m.settings.language }}</label>
        <select id="locale" class="input" :value="locale" @change="onLocale">
          <option v-for="code in locales" :key="code" :value="code">{{ localeNames[code] }}</option>
        </select>
      </div>

      <fieldset class="field">
        <legend>{{ m.settings.theme }}</legend>
        <div class="segmented">
          <button v-for="t in themes" :key="t" type="button" class="seg" :class="{ active: settings.theme === t }"
            :aria-pressed="settings.theme === t" @click="settings.setTheme(t as Theme)">
            {{ m.settings.themes[t] }}
          </button>
        </div>
      </fieldset>

      <div class="field">
        <label for="daily-goal">{{ m.settings.dailyGoal }}</label>
        <div class="goal">
          <input id="daily-goal" class="input" type="number" inputmode="numeric" :min="DAILY_GOAL.min" :max="DAILY_GOAL.max"
            step="1" :value="settings.dailyGoal" aria-describedby="daily-goal-hint" @change="onGoal" />
          <span>{{ m.settings.dailyGoalUnit }}</span>
        </div>
        <p id="daily-goal-hint" class="muted small hint">{{ format(m.settings.dailyGoalHint, { min: DAILY_GOAL.min, max: DAILY_GOAL.max }) }}</p>
      </div>
    </div>

    <VoicePacks />
  </section>
</template>

<style scoped>
.page {
  max-width: 560px;
  display: grid;
  gap: 1rem;
  align-content: start;
}
fieldset {
  border: none;
  padding: 0;
  margin: 0 0 0.9rem;
}
.card > .field:last-child {
  margin-bottom: 0;
}
legend {
  font-weight: 600;
  font-size: 0.9rem;
  margin-bottom: 0.35rem;
}
.goal {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}
.goal .input {
  width: 6.5rem;
  flex: none;
}
.hint {
  margin: 0;
}
</style>
