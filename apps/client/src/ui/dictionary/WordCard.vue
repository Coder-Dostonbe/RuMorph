<script setup lang="ts">
// One word in the dictionary list: the headword (in the searched language), its translation, what
// kind of word it is, and two small actions. The whole card opens the word; Listen and the star sit
// above it. The star puts the word on the flashcards; once it is there the star opens the word,
// where taking it off is a deliberate step (removing a card also removes its review history).
// The list holds every word (3000+), so a card is kept cheap: no computed values and no child components.
import { format, useI18n } from "../../i18n";

defineProps<{
  head: string;
  headLang: "ru" | "uz";
  translation: string | null;
  /** The Russian word, for the spoken labels and the voice. */
  word: string;
  /** "ot · jonsiz · ayol jinsi": the first part is the part of speech, the rest its grammar. */
  description?: string;
  /** Shown instead of the description (My words: learning / known). */
  status?: string;
  unchecked?: boolean;
  active?: boolean;
  audio?: boolean;
  playing?: boolean;
  saved?: boolean;
  saving?: boolean;
  /** The word was put on the flashcards just now: the star pops once. */
  justSaved?: boolean;
}>();
const emit = defineEmits<{ open: []; listen: []; star: [] }>();
const m = useI18n();


const SEP = " · ";
const partOfSpeech = (description: string): string => description.split(SEP)[0]!.trim();
const grammar = (description: string): string => description.split(SEP).slice(1).join(SEP).trim();
</script>

<template>
  <article class="wcard" :class="{ active, saved }">
    <span class="accent" aria-hidden="true" />
    <button type="button" class="open" :aria-current="active ? 'true' : undefined" @click="emit('open')">
      <span class="head" :lang="headLang">{{ head }}</span>
      <span v-if="translation" class="tr" :lang="headLang === 'ru' ? 'uz' : 'ru'">{{ translation }}</span>
      <span class="meta">
        <span v-if="status" class="chip">{{ status }}</span>
        <template v-else-if="description">
          <span class="chip">{{ partOfSpeech(description) }}</span>
          <span v-if="grammar(description)" class="grammar">{{ grammar(description) }}</span>
        </template>
        <span v-if="unchecked" class="unchecked" :title="m.common.uncheckedHint">{{ m.common.unchecked }}</span>
      </span>
    </button>
    <div class="actions">
      <button v-if="audio" type="button" class="act listen" :class="{ playing }"
        :aria-label="format(m.pronounce.listenTo, { word })" :title="m.pronounce.listen" @click="emit('listen')">
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"
          stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
          <path class="wave" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
        </svg>
      </button>
      <button type="button" class="act star" :class="{ on: saved, pop: justSaved }" :disabled="saving"
        :aria-label="format(saved ? m.dictionary.inCardsOpen : m.dictionary.addWordToCards, { word })"
        :title="saved ? m.dictionary.inCards : m.dictionary.addToCards" @click="emit('star')">
        <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round">
          <path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" />
        </svg>
      </button>
    </div>
  </article>
</template>

<style scoped>
/* Cyan text and a gold star read well on navy; the light theme uses the deeper blue and amber. */
.wcard {
  --tr-color: var(--cyan);
  --star-color: var(--gold);
  --act: 2.25rem;
  --actions-w: calc(2 * var(--act) + 0.2rem);
  position: relative;
  /* Its own stacking context: the action buttons stay under the sticky letter headings. */
  isolation: isolate;
  display: grid;
  height: 100%;
  border-radius: var(--radius);
  border: 1px solid var(--card-border);
  background: var(--card-bg);
  box-shadow: var(--card-shadow);
  transition: transform var(--dur-2) var(--ease), border-color var(--dur-2) var(--ease);
}
/* Hover depth and the gradient rim are layers of their own: only their opacity changes. */
:root[data-theme="light"] .wcard {
  --tr-color: var(--accent);
  --star-color: var(--amber-text);
}
@media (prefers-color-scheme: light) {
  :root:not([data-theme="dark"]) .wcard {
    --tr-color: var(--accent);
    --star-color: var(--amber-text);
  }
}
.wcard::before,
.wcard::after {
  content: "";
  position: absolute;
  border-radius: inherit;
  opacity: 0;
  transition: opacity var(--dur-2) var(--ease);
  pointer-events: none;
}
.wcard::before {
  inset: 0;
  box-shadow: 0 14px 30px rgb(2 8 20 / 30%), 0 0 22px color-mix(in srgb, var(--accent) 16%, transparent);
}
.wcard::after {
  inset: -1px;
  padding: 1px;
  background: linear-gradient(135deg, color-mix(in srgb, var(--cyan) 75%, transparent),
    color-mix(in srgb, var(--accent) 35%, transparent) 55%, color-mix(in srgb, var(--amber) 55%, transparent));
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
}
@media (hover: hover) and (pointer: fine) {
  .wcard:hover {
    transform: translateY(-2px);
  }
  .wcard:hover::before,
  .wcard:hover::after {
    opacity: 1;
  }
  .wcard:hover .accent {
    transform: scaleY(1);
    opacity: 1;
  }
  .wcard:hover .head {
    color: var(--text);
    transform: translateX(2px);
  }
}
.wcard.active {
  border-color: color-mix(in srgb, var(--cyan) 70%, transparent);
}
.wcard.active .accent {
  transform: scaleY(1);
  opacity: 1;
}
.wcard:has(.open:focus-visible) {
  outline: 2px solid var(--cyan);
  outline-offset: 2px;
}

/* A short warm mark at the left edge: half drawn at rest, full on hover and on the open word. */
.accent {
  position: absolute;
  left: -1px;
  top: 0.85rem;
  width: 3px;
  height: 1.3rem;
  border-radius: 0 3px 3px 0;
  background: linear-gradient(180deg, var(--gold), var(--amber));
  opacity: 0.55;
  transform: scaleY(0.45);
  transition: transform var(--dur-2) var(--ease), opacity var(--dur-2) var(--ease);
}

.open {
  display: grid;
  align-content: start;
  gap: 0.2rem;
  min-width: 0;
  padding: 0.75rem 0.95rem;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
/* The whole card is the open button's target; the actions sit above it. */
.open::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
}
.open:focus-visible {
  outline: none;
}
.head {
  font-size: 1.12rem;
  font-weight: var(--fw-bold);
  line-height: 1.3;
  color: color-mix(in srgb, var(--text) 92%, var(--muted));
  overflow-wrap: break-word;
  transition: color var(--dur-2) var(--ease), transform var(--dur-2) var(--ease);
}
.tr {
  color: var(--tr-color);
  font-weight: var(--fw-semibold);
  line-height: 1.35;
  overflow-wrap: break-word;
}
/* The last row leaves room on the right for the two actions, so the words above get the full width. */
.meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.3rem 0.45rem;
  min-height: var(--act);
  margin-top: 0.15rem;
  padding-right: var(--actions-w);
}
.chip {
  padding: 0.05rem 0.5rem;
  border-radius: var(--radius-pill);
  background: color-mix(in srgb, var(--accent) 14%, transparent);
  color: color-mix(in srgb, var(--text) 85%, var(--accent));
  font-size: var(--fs-xs);
  font-weight: var(--fw-semibold);
  line-height: 1.6;
}
.grammar {
  color: var(--muted);
  font-size: var(--fs-xs);
}
/* The same mark as UncheckedMark.vue, drawn here so a card needs no child component. */
.unchecked {
  padding: 0.05rem 0.45rem;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border);
  color: var(--muted);
  font-size: 0.72rem;
  font-weight: 500;
  line-height: 1.5;
  white-space: nowrap;
}

.actions {
  position: absolute;
  right: 0.5rem;
  bottom: 0.55rem;
  z-index: 1;
  display: flex;
  gap: 0.1rem;
}
.act {
  display: grid;
  place-items: center;
  width: var(--act);
  height: var(--act);
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
  transition: background var(--dur-1) var(--ease), color var(--dur-1) var(--ease), transform var(--dur-1) var(--ease);
}
@media (pointer: coarse) {
  .wcard {
    --act: 2.6rem;
  }
}
.act:hover {
  background: color-mix(in srgb, var(--cyan) 14%, transparent);
  color: var(--cyan);
}
.act:active {
  transform: scale(0.88);
}
.act:disabled {
  opacity: 0.5;
  cursor: progress;
}
.act svg {
  width: 1.15rem;
  height: 1.15rem;
}
/* Playing: the sound waves pulse and a soft ring goes out. */
.listen.playing {
  color: var(--cyan);
  background: color-mix(in srgb, var(--cyan) 14%, transparent);
  animation: ring 0.9s var(--ease-out);
}
.listen.playing .wave {
  animation: wave 0.45s var(--ease-in-out) 2 alternate;
}
@keyframes ring {
  from {
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--cyan) 45%, transparent);
  }
  to {
    box-shadow: 0 0 0 10px transparent;
  }
}
@keyframes wave {
  to {
    opacity: 0.35;
  }
}
.star svg {
  fill: transparent;
  transition: fill var(--dur-2) var(--ease);
}
.star.on {
  color: var(--star-color);
}
.star.on svg {
  fill: var(--star-color);
}
.star.pop svg {
  animation: pop 0.34s var(--ease-out);
}
@keyframes pop {
  45% {
    transform: scale(1.25);
  }
}
</style>
