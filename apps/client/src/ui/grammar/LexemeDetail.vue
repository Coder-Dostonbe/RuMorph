<script setup lang="ts">
// One word from the lexicon: its pronunciation, its translation, what it is, how frequent, the rules that explain it
// and every form.
// Used by the analysis page and the dictionary.
import { computed, ref, watch } from "vue";
import { grammar, type LexemeInfo } from "../../core/grammar";
import { locale, useI18n } from "../../i18n";
import FrequencyBadge from "./FrequencyBadge.vue";
import PronounceButton from "../PronounceButton.vue";
import ParadigmTable from "./ParadigmTable.vue";
import ProfileView from "./ProfileView.vue";
import TranslationExamples from "../TranslationExamples.vue";
import TranslationLine from "../TranslationLine.vue";
import { callFailed } from "../failure";
import AppIcon from "../AppIcon.vue";

const props = defineProps<{ id: string; selected?: number | null; closable?: boolean }>();
const emit = defineEmits<{ close: []; loaded: [info: LexemeInfo] }>();
const m = useI18n();

const info = ref<LexemeInfo | null>(null);
const failure = ref("");

async function load(): Promise<void> {
  failure.value = "";
  try {
    info.value = await grammar.lexeme(props.id, locale.value);
    emit("loaded", info.value);
  } catch (e) {
    info.value = null;
    failure.value = callFailed(m.value, e);
  }
}

watch([() => props.id, locale], () => void load(), { immediate: true });
/** "ot · jonsiz · ayol jinsi": the part of speech, then its grammar (the same split as the dictionary cards). */
const facts = computed(() => {
  const parts = (info.value?.description ?? "").split(" · ").map((p) => p.trim()).filter(Boolean);
  return { pos: parts[0] ?? "", grammar: parts.slice(1).join(" · ") };
});
const selectedIndex = computed(() => (info.value?.id === props.id ? props.selected ?? null : null));
</script>

<template>
  <article class="card detail">
    <div v-if="failure" class="alert err">{{ failure }}</div>
    <template v-else-if="info">
      <header class="head">
        <div class="title-block">
          <div class="title-row">
            <h2 lang="ru">{{ info.lemma_accented ?? info.lemma }}</h2>
            <PronounceButton :lemma="info.lemma" />
          </div>
          <TranslationLine :word="{ id: info.id, lemma: info.lemma }" />
          <div class="facts">
            <span v-if="facts.pos" class="chip">{{ facts.pos }}</span>
            <span v-if="facts.grammar" class="grammar">{{ facts.grammar }}</span>
            <FrequencyBadge :rank="info.rank" :frequency="info.frequency" />
          </div>
        </div>
        <button v-if="closable" type="button" class="close" :aria-label="m.analyze.close" :title="m.analyze.close"
          @click="emit('close')">
          <AppIcon name="close" />
        </button>
      </header>
      <TranslationExamples :id="info.id" />
      <slot />
      <h3>{{ m.analyze.rules }}</h3>
      <ProfileView :profile="info.profile" />
      <h3 class="table-title">{{ m.analyze.table }}</h3>
      <ParadigmTable :table="info.table" :selected="selectedIndex" />
    </template>
    <span v-else class="skeleton" style="width: 50%" />
  </article>
</template>

<style scoped>
.detail {
  position: relative;
  min-width: 0;
  overflow: hidden;
}
/* A thin cool-to-warm line along the top edge marks the word window. */
.detail::before {
  content: "";
  position: absolute;
  inset: 0 0 auto;
  height: 3px;
  background: linear-gradient(90deg, var(--cyan), var(--accent) 55%, var(--amber));
  opacity: 0.85;
}
.head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.75rem;
  margin-bottom: 0.8rem;
}
.title-block {
  flex: 1;
  min-width: 0;
}
.title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.2rem 0.9rem;
}
.head h2 {
  margin: 0;
  font-size: clamp(1.6rem, 1.2rem + 1.4vw, 2.1rem);
  font-weight: var(--fw-bold);
  letter-spacing: -0.01em;
  overflow-wrap: break-word;
}
.head :deep(.tr:not(.none)) {
  margin: 0.25rem 0 0.5rem;
  color: var(--cyan);
  font-size: 1.2rem;
}
:root[data-theme="light"] .head :deep(.tr:not(.none)) {
  color: var(--accent);
}
@media (prefers-color-scheme: light) {
  :root:not([data-theme="dark"]) .head :deep(.tr:not(.none)) {
    color: var(--accent);
  }
}
.facts {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.5rem;
}
.chip {
  padding: 0.1rem 0.6rem;
  border-radius: var(--radius-pill);
  background: color-mix(in srgb, var(--accent) 14%, transparent);
  color: color-mix(in srgb, var(--text) 85%, var(--accent));
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
}
.grammar {
  color: var(--muted);
  font-size: var(--fs-sm);
}
.close {
  flex: none;
  display: grid;
  place-items: center;
  width: var(--target);
  height: var(--target);
  padding: 0;
  border: 1px solid var(--border);
  border-radius: 50%;
  background: color-mix(in srgb, var(--surface-2) 70%, transparent);
  color: var(--muted);
  cursor: pointer;
  transition: color var(--dur-1) var(--ease), border-color var(--dur-1) var(--ease), transform var(--dur-1) var(--ease);
}
.close:hover {
  color: var(--text);
  border-color: color-mix(in srgb, var(--cyan) 55%, var(--border));
}
.close:active {
  transform: scale(0.92);
}
h3 {
  font-size: 0.95rem;
  margin: 1rem 0 0.5rem;
}
</style>
