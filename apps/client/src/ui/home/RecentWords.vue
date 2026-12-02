<script setup lang="ts">
// The learner's latest saved words: the word with its stress mark, the translation, the day it was
// added and the listen button. A word opens its dictionary entry. Hidden while the list is empty.
import { computed, onMounted, ref, watch } from "vue";
import { grammar, type WordInfo } from "../../core/grammar";
import { locale, shortDate, useI18n } from "../../i18n";
import { useCore } from "../../stores/core";
import { useTranslations } from "../../stores/translations";
import { useVocabulary } from "../../stores/vocabulary";
import PronounceButton from "../PronounceButton.vue";
import UncheckedMark from "../UncheckedMark.vue";

const COUNT = 5;
const m = useI18n();
const core = useCore();
const vocab = useVocabulary();
const tr = useTranslations();
const info = ref<Record<string, WordInfo>>({});

onMounted(() => {
  void vocab.load();
  void tr.load();
});

const recent = computed(() => [...vocab.rows].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, COUNT));

watch([() => recent.value.map((r) => r.lexeme_id).join(), () => core.status, locale], async () => {
  const ids = recent.value.map((r) => r.lexeme_id);
  if (core.status !== "ready" || !ids.length) return;
  try {
    info.value = await grammar.words(ids, locale.value);
  } catch {
    // Without the engine the plain headword is shown.
  }
}, { immediate: true });
</script>

<template>
  <section v-if="recent.length" class="card recent" aria-labelledby="recent-title">
    <header class="head">
      <h2 id="recent-title">{{ m.home.recentTitle }}</h2>
      <RouterLink :to="{ path: '/dictionary', query: { tab: 'mine' } }" class="small all">{{ m.home.recentAll }}</RouterLink>
    </header>
    <ul class="list">
      <li v-for="w in recent" :key="w.id">
        <RouterLink :to="{ path: '/dictionary', query: { word: w.lexeme_id } }" class="word">
          <span class="ru" lang="ru">{{ info[w.lexeme_id]?.lemma_accented ?? w.lemma }}</span>
          <span class="uz">
            {{ tr.get(w.lexeme_id) ?? m.common.testMode }}
            <UncheckedMark v-if="tr.entry(w.lexeme_id)?.verified === false" />
          </span>
        </RouterLink>
        <time class="date small" :datetime="w.created_at">{{ shortDate(new Date(w.created_at)) }}</time>
        <PronounceButton :lemma="w.lemma" compact />
      </li>
    </ul>
  </section>
</template>

<style scoped>
.recent {
  display: grid;
  gap: var(--sp-3);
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
.all {
  text-decoration: none;
  font-weight: var(--fw-medium);
}
.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
}
.list li {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  padding: var(--sp-1) 0;
  border-bottom: 1px solid var(--border);
}
.list li:last-child {
  border-bottom: none;
}
.word {
  flex: 1;
  min-width: 0;
  display: grid;
  padding: var(--sp-2) 0;
  color: var(--text);
  text-decoration: none;
  border-radius: var(--radius-sm);
}
.word:hover .ru {
  color: var(--accent);
}
.ru {
  font-weight: var(--fw-semibold);
  font-size: var(--fs-lg);
}
.uz {
  color: var(--muted);
  font-size: var(--fs-sm);
  overflow: hidden;
  text-overflow: ellipsis;
}
.date {
  flex: none;
  color: var(--faint);
  font-variant-numeric: tabular-nums;
}
</style>
