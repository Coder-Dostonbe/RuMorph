<script setup lang="ts">
// Dictionary: every word of the lexicon in alphabetical order, in two directions. Russian → Uzbek is
// searched by the Russian word (its form or beginning), Uzbek → Russian by the Uzbek translation.
// A letter column on the right jumps to that letter's section. Translations come from
// stores/translations.ts. Runs offline.
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { POS_FILTERS, type LexemeInfo, type PosFilter } from "../core/grammar";
import { keyValue } from "../data/keyValue";
import {
  compareRu, compareUz, ruInitial, sections, uzHead, uzInitial, uzMatch, RU_LETTERS, UZ_LETTERS, type Section,
} from "../dictionary/alphabet";
import { parseDirection, sourceLang, type Direction } from "../dictionary/direction";
import { addToCards } from "../dictionary/saveWord";
import { countThrough, grower, limitSections } from "../dictionary/progressive";
import { activeSection, scrollParent } from "../dictionary/scrollSpy";
import { allWords, searchAll, type ListedWord } from "../dictionary/words";
import { format, locale, useI18n } from "../i18n";
import { nextSpeed, stopAudio, type LastPress } from "../pronunciation/player";
import { pronounce } from "../pronunciation/pronounce";
import { loadManifest, lookup, wordKey, type Manifest } from "../pronunciation/source";
import { useCards } from "../stores/cards";
import { useCore } from "../stores/core";
import { useGrammar } from "../stores/grammar";
import { useTranslations } from "../stores/translations";
import { useSettings } from "../stores/settings";
import { useVocabulary, type WordRef } from "../stores/vocabulary";
import { useVoicePack } from "../stores/voicePack";
import { reducedMotion } from "../ui/motion";
import VocabEditor from "../ui/VocabEditor.vue";
import LexemeDetail from "../ui/grammar/LexemeDetail.vue";
import WordDialog from "../ui/WordDialog.vue";
import { callFailed, coreFailed } from "../ui/failure";
import CoreLoading from "../ui/base/CoreLoading.vue";
import EmptyState from "../ui/base/EmptyState.vue";
import AlphabetIndex from "../ui/dictionary/AlphabetIndex.vue";
import DirectionSwitch from "../ui/dictionary/DirectionSwitch.vue";
import SearchField from "../ui/dictionary/SearchField.vue";
import WordCard from "../ui/dictionary/WordCard.vue";

interface UzRow {
  word: ListedWord;
  translation: string;
  head: string;
}

const m = useI18n();
const core = useCore();
const g = useGrammar();
const vocab = useVocabulary();
const tr = useTranslations();
const route = useRoute();
const router = useRouter();

const tab = ref<"all" | "mine">(route.query.tab === "mine" ? "mine" : "all");
const dir = ref<Direction>(parseDirection(route.query.dir) ?? "ru_uz");
const query = ref(typeof route.query.q === "string" ? route.query.q : "");
const pos = ref<PosFilter | "">("");
const words = ref<ListedWord[] | null>(null);
const hits = ref<ListedWord[] | null>(null);
const busy = ref(false);
const failure = ref("");
const openId = ref<string | null>(typeof route.query.word === "string" ? route.query.word : null);
const openInfo = ref<LexemeInfo | null>(null);

const q = computed(() => query.value.trim());
const mine = computed(() => vocab.find(query.value));
/** The query is written in the other direction's alphabet: offer to switch instead of finding nothing. */
const mismatch = computed<Direction | null>(() => {
  if (dir.value === "ru_uz" && /[a-z]/i.test(q.value) && !/[а-яё]/i.test(q.value)) return "uz_ru";
  if (dir.value === "uz_ru" && /[а-яё]/i.test(q.value)) return "ru_uz";
  return null;
});

// Russian → Uzbek
const ruSections = computed<Section<ListedWord>[]>(() =>
  words.value ? sections([...words.value].sort((a, b) => compareRu(a.lemma, b.lemma)), (w) => ruInitial(w.lemma), RU_LETTERS) : [],
);
/** Exact forms first (книги → книга), then the words beginning with the query, alphabetically. */
const ruHits = computed(() => {
  if (!hits.value) return [];
  const forms = hits.value.filter((h) => h.match === "form");
  const rest = hits.value.filter((h) => h.match !== "form").sort((a, b) => compareRu(a.lemma, b.lemma));
  return [...forms, ...rest];
});

// Uzbek → Russian: every word with a translation, under its Uzbek headword.
const uzRows = computed<UzRow[]>(() => {
  if (!words.value) return [];
  const rows: UzRow[] = [];
  for (const word of words.value) {
    const translation = tr.get(word.id);
    if (translation) rows.push({ word, translation, head: uzHead(translation) });
  }
  return rows.sort((a, b) => compareUz(a.head, b.head) || compareRu(a.word.lemma, b.word.lemma));
});
const uzSections = computed(() => sections(uzRows.value, (r) => uzInitial(r.head), UZ_LETTERS));
/** Meanings equal to the query first, then meanings beginning with it, then the rest. */
const uzHits = computed(() =>
  uzRows.value
    .map((row) => ({ row, score: uzMatch(q.value, row.translation) }))
    .filter((x) => x.score >= 0)
    .sort((a, b) => a.score - b.score)
    .map((x) => x.row),
);

const browsing = computed(() => tab.value === "all" && !q.value);
/** The word list (and, for Uzbek -> Russian, the translations) is still being read. */
const listLoading = computed(() =>
  !failure.value && core.status !== "failed" && (words.value === null || (dir.value === "uz_ru" && !tr.loaded)));

// Drawn in parts (dictionary/progressive.ts): a new list starts with one chunk and grows while idle.
const budget = ref(0);
const growth = grower((n) => (budget.value = n));
const listSize = computed(() => {
  if (tab.value !== "all") return 0;
  if (dir.value === "ru_uz") return q.value ? ruHits.value.length : words.value?.length ?? 0;
  return q.value ? uzHits.value.length : uzRows.value.length;
});
watch([listSize, dir, tab, pos, q, () => words.value], () => growth.restart(listSize.value), { immediate: true });
const shownRuSections = computed(() => limitSections(ruSections.value, budget.value));
const shownUzSections = computed(() => limitSections(uzSections.value, budget.value));
const shownRuHits = computed(() => ruHits.value.slice(0, budget.value));
const shownUzHits = computed(() => uzHits.value.slice(0, budget.value));
const letters = computed<string[]>(() => [...(dir.value === "ru_uz" ? RU_LETTERS : UZ_LETTERS), "#"]);
const indexLetters = computed(() => letters.value.filter((x) => x !== "#" || present.value.has("#")));
const present = computed(() => new Set((dir.value === "ru_uz" ? ruSections.value : uzSections.value).map((s) => s.letter)));
const shown = computed(() => {
  if (tab.value !== "all") return 0;
  if (dir.value === "ru_uz") return q.value ? ruHits.value.length : words.value?.length ?? 0;
  return q.value ? uzHits.value.length : uzRows.value.length;
});

let seq = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

/** Reads the word list (once per part of speech) and, for a Russian query, every match. */
async function refresh(): Promise<void> {
  if (core.status !== "ready" || tab.value !== "all") return;
  const mySeq = ++seq;
  busy.value = true;
  failure.value = "";
  try {
    const p = pos.value || null;
    const list = await allWords(locale.value, p);
    const found = dir.value === "ru_uz" && q.value && !mismatch.value ? await searchAll(q.value, locale.value, p) : null;
    if (mySeq !== seq) return;
    words.value = list;
    hits.value = found;
  } catch (e) {
    if (mySeq === seq) failure.value = callFailed(m.value, e);
  } finally {
    if (mySeq === seq) busy.value = false;
  }
}

watch(query, () => {
  clearTimeout(timer);
  timer = setTimeout(() => void refresh(), 180);
});
watch([() => core.status, locale, tab, pos, dir], () => void refresh());
watch(dir, (d) => void keyValue.set("dictionary.direction", d));
watch([tab, dir, query, openId], () => {
  void router.replace({
    query: {
      ...(tab.value === "mine" ? { tab: "mine" } : {}),
      ...(dir.value === "uz_ru" ? { dir: "uz_ru" } : {}),
      ...(query.value ? { q: query.value } : {}),
      ...(openId.value ? { word: openId.value } : {}),
    },
  });
});
// The page stays mounted when only its query changes (a link to another word): follow it.
watch(() => route.query, (rq) => {
  if (typeof rq.q === "string" && rq.q !== query.value) query.value = rq.q;
  if (typeof rq.word === "string" && rq.word !== openId.value) open(rq.word);
  if ((rq.tab === "mine") !== (tab.value === "mine")) tab.value = rq.tab === "mine" ? "mine" : "all";
  const linked = parseDirection(rq.dir);
  if (linked && linked !== dir.value) dir.value = linked;
});
onMounted(async () => {
  void vocab.load();
  void tr.load();
  if (route.query.dir === undefined) {
    const saved = parseDirection(await keyValue.get("dictionary.direction"));
    if (saved) dir.value = saved;
  }
  void refresh();
});

function open(id: string): void {
  openId.value = id;
  openInfo.value = null;
}

// Card actions. Listen: the same voices as the word window, one word at a time; pressing again soon
// slows it down. The star puts the word on the flashcards (or, once there, opens the word).
const cards = useCards();
const settings = useSettings();
const voice = useVoicePack();
const manifest = shallowRef<Manifest | null>(null);
const playingId = ref<string | null>(null);
const savingIds = reactive(new Set<string>());
const justSaved = ref<string | null>(null);
const lastPress = new Map<string, LastPress>();
const notice = ref<{ text: string; tone: "ok" | "warn" } | null>(null);
let noticeTimer: ReturnType<typeof setTimeout> | undefined;
let playTimer: ReturnType<typeof setTimeout> | undefined;

function say(text: string, tone: "ok" | "warn"): void {
  clearTimeout(noticeTimer);
  notice.value = { text, tone };
  noticeTimer = setTimeout(() => (notice.value = null), tone === "ok" ? 3500 : 8000);
}

/** A stress homograph (замок) has no button: no voice can know which word is meant. */
function hasAudio(lemma: string): boolean {
  return manifest.value !== null && !manifest.value.homographs.includes(wordKey(lemma));
}

function cardState(id: string, lemma: string) {
  return {
    audio: hasAudio(lemma),
    playing: playingId.value === id,
    saved: vocab.byLexeme.has(id),
    saving: savingIds.has(id),
    justSaved: justSaved.value === id,
  };
}

async function listen(id: string, lemma: string): Promise<void> {
  if (!manifest.value || playingId.value === id) return;
  clearTimeout(playTimer);
  const now = Date.now();
  const speed = nextSpeed(lastPress.get(id) ?? null, now);
  lastPress.set(id, { speed, at: now });
  playingId.value = id;
  const problem = await pronounce(lemma, lookup(manifest.value, lemma), speed, { apiUrl: settings.apiUrl, pack: voice }, m.value);
  if (problem) say(problem, "warn");
  playTimer = setTimeout(() => {
    if (playingId.value === id) playingId.value = null;
  }, problem ? 0 : 700);
}

async function star(word: WordRef): Promise<void> {
  if (vocab.byLexeme.has(word.id)) {
    open(word.id);
    return;
  }
  if (savingIds.has(word.id)) return;
  savingIds.add(word.id);
  try {
    await addToCards(word, { vocab, cards, tr });
    justSaved.value = word.id;
    setTimeout(() => {
      if (justSaved.value === word.id) justSaved.value = null;
    }, 400);
    say(format(m.value.dictionary.addedToCards, { word: word.lemma }), "ok");
  } catch (e) {
    say(format(m.value.dictionary.saveFailed, { error: callFailed(m.value, e) }), "warn");
  } finally {
    savingIds.delete(word.id);
  }
}

onMounted(() => {
  void cards.load();
  void voice.load();
  loadManifest().then((data) => (manifest.value = data)).catch(() => (manifest.value = { words: {}, homographs: [] }));
});
onBeforeUnmount(() => {
  growth.stop();
  stopAudio();
  clearTimeout(noticeTimer);
  clearTimeout(playTimer);
});

const openWord = computed(() =>
  openInfo.value && openInfo.value.id === openId.value
    ? { id: openInfo.value.id, lemma: openInfo.value.lemma, pos: openInfo.value.pos }
    : null,
);

// Columns in the card grid right now (CSS decides them): sections that are not laid out yet are
// given a height from it, so the scrollbar and the letter jumps stay right.
const sectionsEl = ref<HTMLElement | null>(null);
const cols = ref(2);
let resizer: ResizeObserver | null = null;
function measureColumns(): void {
  const grid = sectionsEl.value?.querySelector<HTMLElement>(".words");
  if (!grid) return;
  const n = getComputedStyle(grid).gridTemplateColumns.split(" ").filter(Boolean).length;
  if (n > 0 && n !== cols.value) cols.value = n;
}
watch(sectionsEl, (el) => {
  resizer?.disconnect();
  if (el && typeof ResizeObserver !== "undefined") {
    resizer = new ResizeObserver(measureColumns);
    resizer.observe(el);
  }
});
onBeforeUnmount(() => resizer?.disconnect());

// Letter column (ui/dictionary/AlphabetIndex.vue). A tap scrolls smoothly to the letter; a finger
// sliding along the column jumps at once. While the list scrolls, the current letter follows the
// section being read.
const sectionEls = new Map<string, HTMLElement>();
const current = ref<string | null>(null);
let scroller: HTMLElement | null = null;
let spyFrame = 0;
/** While a smooth jump runs, the passing sections must not move the letter. */
let jumping = false;
let jumpTimer: ReturnType<typeof setTimeout> | undefined;

function setSection(letter: string, el: unknown): void {
  if (el instanceof HTMLElement) sectionEls.set(letter, el);
  else sectionEls.delete(letter);
}

function shownLetters(): string[] {
  return (dir.value === "ru_uz" ? shownRuSections.value : shownUzSections.value).map((s) => s.letter);
}

function spy(): void {
  spyFrame = 0;
  if (jumping || !scroller || !browsing.value) return;
  const edge = scroller.getBoundingClientRect().top;
  const tops = shownLetters().flatMap((letter) => {
    const el = sectionEls.get(letter);
    return el ? [{ letter, top: el.getBoundingClientRect().top - edge }] : [];
  });
  const active = activeSection(tops);
  if (active !== current.value) current.value = active;
}

function onScroll(): void {
  if (!spyFrame) spyFrame = requestAnimationFrame(spy);
}

function endJump(letter: string): void {
  clearTimeout(jumpTimer);
  scroller?.removeEventListener("scrollend", onScrollEnd);
  jumping = false;
  // Sections laid out on the way can differ a little from their estimated height: land exactly.
  const el = sectionEls.get(letter);
  if (el && scroller && Math.abs(el.getBoundingClientRect().top - scroller.getBoundingClientRect().top) > 4) {
    el.scrollIntoView({ block: "start" });
  }
  current.value = letter;
}
let onScrollEnd: () => void = () => {};

async function jump(letter: string, instant = false): Promise<void> {
  if (!present.value.has(letter)) return;
  current.value = letter;
  // A section further down may not be drawn yet: draw the list as far as it first.
  const need = dir.value === "ru_uz" ? countThrough(ruSections.value, letter) : countThrough(uzSections.value, letter);
  if (need > budget.value) {
    growth.reach(need);
    await nextTick();
  }
  const el = sectionEls.get(letter);
  if (!el) return;
  if (instant || reducedMotion.value || !scroller) {
    el.scrollIntoView({ block: "start" });
    return;
  }
  jumping = true;
  onScrollEnd = () => endJump(letter);
  scroller.addEventListener("scrollend", onScrollEnd, { once: true });
  // scrollend may not come (no scroll needed, or an engine without it): settle after a while anyway.
  clearTimeout(jumpTimer);
  jumpTimer = setTimeout(() => endJump(letter), 1200);
  el.scrollIntoView({ block: "start", behavior: "smooth" });
}

watch(sectionsEl, (el) => {
  scroller?.removeEventListener("scroll", onScroll);
  scroller = scrollParent(el);
  scroller?.addEventListener("scroll", onScroll, { passive: true });
  if (el) void nextTick(spy);
});
watch([dir, pos, words], () => {
  current.value = null;
  void nextTick(spy);
});
onBeforeUnmount(() => {
  scroller?.removeEventListener("scroll", onScroll);
  scroller?.removeEventListener("scrollend", onScrollEnd);
  if (spyFrame) cancelAnimationFrame(spyFrame);
  clearTimeout(jumpTimer);
});
</script>

<template>
  <section class="page">
    <h1 class="dict-title">{{ m.dictionary.title }}</h1>
    <div v-if="core.status === 'failed'" class="alert err">{{ coreFailed(m, core.error) }}</div>
    <CoreLoading v-else-if="core.status !== 'ready'" />

    <div class="controls">
      <div class="search-row">
        <SearchField v-model="query" class="find-search" :label="m.dictionary.search"
          :lang="tab === 'all' ? sourceLang(dir) : undefined"
          :placeholder="tab === 'mine' ? m.dictionary.searchMine : dir === 'ru_uz' ? m.dictionary.searchAll : m.dictionary.searchUz" />
        <DirectionSwitch v-model="dir" />
      </div>
      <div class="tabs" :class="tab" role="tablist">
        <span class="tabs-thumb" aria-hidden="true" />
        <button type="button" role="tab" class="tab-btn" :class="{ active: tab === 'all' }" :aria-selected="tab === 'all'" @click="tab = 'all'">
          {{ m.dictionary.tabAll }}
        </button>
        <button type="button" role="tab" class="tab-btn" :class="{ active: tab === 'mine' }" :aria-selected="tab === 'mine'" @click="tab = 'mine'">
          {{ m.dictionary.tabMine }} <span class="count">{{ vocab.rows.length }}</span>
        </button>
      </div>
      <div v-if="tab === 'all'" class="select-wrap" :class="{ chosen: pos !== '' }">
        <select v-model="pos" class="pos-select" :aria-label="m.dictionary.pos">
          <option value="">{{ m.dictionary.allPos }}</option>
          <option v-for="p in POS_FILTERS" :key="p" :value="p">{{ g.name(p === 'VERB' ? 'INFN' : p) }}</option>
        </select>
        <svg class="chevron" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"
          stroke-linecap="round" stroke-linejoin="round">
          <path d="m7 10 5 5 5-5" />
        </svg>
      </div>
    </div>

    <div v-if="failure" class="alert err">{{ failure }}</div>

    <div :key="tab + dir" class="dir-view">
    <template v-if="tab === 'all'">
      <div v-if="mismatch" class="alert warn switch">
        <span>{{ mismatch === 'uz_ru' ? m.dictionary.latinQuery : m.dictionary.cyrillicQuery }}</span>
        <button type="button" class="btn small-btn" @click="dir = mismatch">
          {{ mismatch === 'uz_ru' ? m.dictionary.dirUzRu : m.dictionary.dirRuUz }}
        </button>
      </div>
      <template v-else-if="listLoading">
        <p class="muted small" role="status">{{ m.dictionary.loadingWords }}</p>
        <!-- Placeholder cards in the shape of the real ones while the word list is read. -->
        <ul class="words ghosts" aria-hidden="true">
          <li v-for="i in 6" :key="i" class="ghost">
            <span class="skeleton" style="width: 55%; height: 1.1rem" />
            <span class="skeleton" style="width: 40%" />
            <span class="skeleton" style="width: 70%; height: 0.75rem" />
          </li>
        </ul>
      </template>
      <p v-else class="muted small">
        {{ format(q ? m.dictionary.found : m.dictionary.total, { n: shown }) }}
      </p>

      <EmptyState v-if="browsing && words && !listLoading && shown === 0" icon="book" :title="m.dictionary.emptyCategory"
        :text="m.dictionary.emptyCategoryHint">
        <button v-if="pos" type="button" class="btn" @click="pos = ''">{{ m.dictionary.allPos }}</button>
      </EmptyState>

      <!-- Browsing: letter sections and the letter column. -->
      <div v-else-if="browsing && words && !listLoading" class="browse">
        <div ref="sectionsEl" class="sections">
          <template v-if="dir === 'ru_uz'">
            <section v-for="s in shownRuSections" :key="'ru' + s.letter" :ref="(el) => setSection(s.letter, el)" class="letter-section">
              <h2 class="letter" lang="ru">{{ s.letter }}</h2>
              <ul class="words" :style="{ containIntrinsicSize: `auto ${Math.ceil(s.items.length / cols) * 134}px` }">
                <li v-for="w in s.items" :key="w.id">
                  <WordCard :head="w.lemma_accented ?? w.lemma" head-lang="ru" :translation="tr.get(w.id)" :word="w.lemma"
                    :description="w.description" :unchecked="tr.entry(w.id)?.verified === false" :active="w.id === openId"
                    v-bind="cardState(w.id, w.lemma)" @open="open(w.id)" @listen="listen(w.id, w.lemma)" @star="star(w)" />
                </li>
              </ul>
            </section>
          </template>
          <template v-else>
            <section v-for="s in shownUzSections" :key="'uz' + s.letter" :ref="(el) => setSection(s.letter, el)" class="letter-section">
              <h2 class="letter" lang="uz">{{ s.letter }}</h2>
              <ul class="words" :style="{ containIntrinsicSize: `auto ${Math.ceil(s.items.length / cols) * 134}px` }">
                <li v-for="r in s.items" :key="r.word.id">
                  <WordCard :head="r.translation" head-lang="uz" :translation="r.word.lemma_accented ?? r.word.lemma" :word="r.word.lemma"
                    :description="r.word.description" :unchecked="tr.entry(r.word.id)?.verified === false"
                    :active="r.word.id === openId" v-bind="cardState(r.word.id, r.word.lemma)" @open="open(r.word.id)"
                    @listen="listen(r.word.id, r.word.lemma)" @star="star(r.word)" />
                </li>
              </ul>
            </section>
          </template>
        </div>

        <AlphabetIndex :letters="indexLetters" :present="present" :current="current" @jump="(l, instant) => jump(l, instant)" />
      </div>

      <!-- Searching: one list, best matches first. -->
      <template v-else-if="q && !mismatch">
        <ul v-if="dir === 'ru_uz'" class="words">
          <li v-for="w in shownRuHits" :key="w.id">
            <WordCard :head="w.lemma_accented ?? w.lemma" head-lang="ru" :translation="tr.get(w.id)" :word="w.lemma"
              :description="w.description" :unchecked="tr.entry(w.id)?.verified === false" :active="w.id === openId"
              v-bind="cardState(w.id, w.lemma)" @open="open(w.id)" @listen="listen(w.id, w.lemma)" @star="star(w)" />
          </li>
        </ul>
        <ul v-else class="words">
          <li v-for="r in shownUzHits" :key="r.word.id">
            <WordCard :head="r.translation" head-lang="uz" :translation="r.word.lemma_accented ?? r.word.lemma" :word="r.word.lemma"
              :description="r.word.description" :unchecked="tr.entry(r.word.id)?.verified === false"
              :active="r.word.id === openId" v-bind="cardState(r.word.id, r.word.lemma)" @open="open(r.word.id)"
              @listen="listen(r.word.id, r.word.lemma)" @star="star(r.word)" />
          </li>
        </ul>
        <EmptyState v-if="!busy && shown === 0 && words" icon="search" :title="format(m.dictionary.noResults, { q })"
          :text="dir === 'ru_uz' ? m.dictionary.noResultsRu : m.dictionary.noResultsUz">
          <button v-if="pos" type="button" class="btn" @click="pos = ''">{{ m.dictionary.allPos }}</button>
        </EmptyState>
      </template>
    </template>

    <template v-else>
      <EmptyState v-if="vocab.rows.length === 0" icon="cards" :title="m.dictionary.mineEmptyTitle" :text="m.dictionary.mineEmpty">
        <button type="button" class="btn" @click="tab = 'all'">{{ m.dictionary.tabAll }}</button>
      </EmptyState>
      <ul v-else class="words">
        <li v-for="row in mine" :key="row.id">
          <WordCard v-if="dir === 'uz_ru' && tr.get(row.lexeme_id)" :head="tr.get(row.lexeme_id)!" head-lang="uz"
            :translation="row.lemma" :word="row.lemma" :status="m.dictionary.statuses[row.status]"
            :unchecked="tr.entry(row.lexeme_id)?.verified === false" :active="row.lexeme_id === openId"
            v-bind="cardState(row.lexeme_id, row.lemma)" @open="open(row.lexeme_id)" @listen="listen(row.lexeme_id, row.lemma)"
            @star="star({ id: row.lexeme_id, lemma: row.lemma, pos: row.pos })" />
          <WordCard v-else :head="row.lemma" head-lang="ru" :translation="tr.get(row.lexeme_id)" :word="row.lemma"
            :status="m.dictionary.statuses[row.status]" :unchecked="tr.entry(row.lexeme_id)?.verified === false"
            :active="row.lexeme_id === openId" v-bind="cardState(row.lexeme_id, row.lemma)" @open="open(row.lexeme_id)"
            @listen="listen(row.lexeme_id, row.lemma)" @star="star({ id: row.lexeme_id, lemma: row.lemma, pos: row.pos })" />
        </li>
      </ul>
      <EmptyState v-if="vocab.rows.length && mine.length === 0" icon="search" :title="format(m.dictionary.noResults, { q })"
        :text="m.dictionary.noResultsMine" />
    </template>
    </div>

    <WordDialog v-if="openId" @close="openId = null">
      <LexemeDetail :id="openId" closable @close="openId = null" @loaded="openInfo = $event">
        <VocabEditor v-if="openWord" :word="openWord" />
      </LexemeDetail>
    </WordDialog>

    <p v-if="g.lexicon" class="muted small source">
      {{ format(m.dictionary.sources, {
        name: g.lexicon.packages[0]?.source.name ?? '', license: g.lexicon.packages[0]?.source.license ?? '',
        lexemes: g.lexicon.lexemes,
      }) }}
    </p>
    <Transition name="toast">
      <div v-if="notice" class="toast" :class="notice.tone" role="status">{{ notice.text }}</div>
    </Transition>
  </section>
</template>

<style scoped>
/* Wide enough for four card columns on a large screen. */
.page {
  max-width: 1480px;
}
/* The title goes straight into the controls: no subtitle, little space. */
.dict-title {
  margin-bottom: 0.6rem;
}
/* The list fades in when the direction or the tab changes. */
.dir-view {
  animation: dir-in var(--dur-2) var(--ease);
}
@keyframes dir-in {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
}
/* Search with the RU <-> UZ switch beside it, then the tabs, then the part of speech: one row each.
   Each control has its own glass surface, so the group needs no card around it. */
.controls {
  display: grid;
  justify-items: start;
  gap: 0.5rem;
  margin-bottom: 0.9rem;
}
.search-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  justify-self: stretch;
  min-width: 0;
}
.find-search {
  flex: 1 1 auto;
  min-width: 0;
}

/* All words / My words: two equal halves with a glass thumb that slides under the chosen one.
   As wide as its labels on a large screen, the full row on a phone. */
.tabs {
  position: relative;
  display: inline-grid;
  grid-template-columns: 1fr 1fr;
  width: min(100%, 24rem);
  padding: 3px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: color-mix(in srgb, var(--surface-2) 70%, transparent);
}
.tabs-thumb {
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 3px;
  width: calc(50% - 3px);
  border-radius: calc(var(--radius-sm) - 3px);
  border: 1px solid color-mix(in srgb, var(--cyan) 40%, transparent);
  background:
    linear-gradient(180deg, rgb(255 255 255 / 16%), transparent 55%),
    linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 70%, var(--cyan)));
  box-shadow: 0 2px 8px color-mix(in srgb, var(--accent) 24%, transparent);
  transition: transform var(--dur-3) var(--ease-out);
}
.tabs.mine .tabs-thumb {
  transform: translateX(100%);
}
.tab-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  min-height: 2rem;
  padding: 0.2rem 0.75rem;
  border: 0;
  border-radius: calc(var(--radius-sm) - 3px);
  background: none;
  color: var(--muted);
  font: inherit;
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  white-space: nowrap;
  cursor: pointer;
  transition: color var(--dur-2) var(--ease);
}
/* A finger needs a taller target than a mouse pointer. */
@media (pointer: coarse) {
  .tab-btn {
    min-height: 2.5rem;
  }
}
@media (max-width: 600px) {
  .tabs {
    width: 100%;
  }
  .tab-btn {
    gap: 0.25rem;
    padding: 0.25rem 0.3rem;
  }
  .tabs .count {
    min-width: 1.2rem;
    padding: 0.05rem 0.3rem;
  }
}
/* The smallest phones: "My words" and its count must fit half of the row with room to spare. */
@media (max-width: 360px) {
  .tab-btn {
    font-size: var(--fs-xs);
  }
}
.tab-btn:hover:not(.active) {
  color: var(--text);
}
.tab-btn.active {
  color: var(--on-accent);
}
.count {
  min-width: 1.5rem;
  padding: 0.05rem 0.4rem;
  border-radius: var(--radius-pill);
  background: color-mix(in srgb, currentColor 16%, transparent);
  font-size: var(--fs-xs);
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
}

.select-wrap {
  position: relative;
  width: min(100%, 15rem);
}
@media (max-width: 600px) {
  .select-wrap {
    width: 100%;
  }
}
.pos-select {
  width: 100%;
  min-height: 2.1rem;
  padding: 0 2.1rem 0 0.75rem;
  font-size: var(--fs-sm);
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: color-mix(in srgb, var(--surface-2) 70%, transparent);
  color: var(--text);
  font-family: inherit;
  appearance: none;
  cursor: pointer;
  transition: border-color var(--dur-2) var(--ease), box-shadow var(--dur-2) var(--ease);
}
.pos-select option {
  background: var(--surface);
  color: var(--text);
}
.pos-select:hover {
  border-color: color-mix(in srgb, var(--accent) 55%, var(--border-strong));
}
.pos-select:focus-visible {
  outline: none;
  border-color: var(--cyan);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--cyan) 16%, transparent);
}
/* A chosen part of speech is a filter in force: say so with the accent. */
.chosen .pos-select {
  border-color: color-mix(in srgb, var(--cyan) 60%, transparent);
  background: color-mix(in srgb, var(--cyan) 8%, var(--surface));
}
@media (pointer: coarse) {
  .pos-select {
    min-height: 2.5rem;
  }
}
.chevron {
  position: absolute;
  right: 0.65rem;
  top: 50%;
  width: 1rem;
  height: 1rem;
  margin-top: -0.5rem;
  color: var(--muted);
  pointer-events: none;
}
.chosen .chevron {
  color: var(--cyan);
}
.switch {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.8rem;
}
.small-btn {
  padding: 0.3rem 0.8rem;
}

/* The list and, on its right, the letter column that stays in view while the list scrolls. */
.browse {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0.5rem;
  align-items: start;
}
.letter-section {
  margin-bottom: 0.6rem;
}
.letter {
  position: sticky;
  top: 0;
  z-index: 1;
  margin: 0 0 0.4rem;
  padding: 0.3rem 0.2rem;
  font-size: 1.15rem;
  color: var(--accent);
  background: var(--bg);
  border-bottom: 1px solid var(--border);
}
.letter-section .words {
  /* Sections off screen are not laid out until they come near, so the full list stays fast on a phone. */
  content-visibility: auto;
}

/* As many columns as fit cards of at least 17rem (one on a phone, whatever its width), never more
   than four: a card stays wide enough for a long word, and rows stay short enough to read. */
.words {
  --gap: 0.6rem;
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(max(min(17rem, 100%), calc((100% - 3 * var(--gap)) / 4)), 1fr));
  gap: var(--gap);
}

/* Placeholder cards while the list loads. */
.ghost {
  display: grid;
  gap: 0.55rem;
  align-content: start;
  min-height: 7rem;
  padding: 0.95rem;
  border-radius: var(--radius);
  border: 1px solid var(--card-border);
  background: var(--card-bg);
}

/* What the card actions report (added, no voice, offline): at the bottom of the view, above the list. */
.toast {
  position: sticky;
  bottom: 0.9rem;
  z-index: 5;
  width: fit-content;
  max-width: min(36rem, 100%);
  margin: 1rem auto 0;
  padding: 0.6rem 1rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--card-border);
  background: var(--surface);
  box-shadow: var(--shadow-3);
  font-size: var(--fs-sm);
}
.toast.ok {
  border-color: color-mix(in srgb, var(--cyan) 45%, transparent);
}
.toast.warn {
  border-color: color-mix(in srgb, var(--warn) 55%, transparent);
}
.toast-enter-active,
.toast-leave-active {
  transition: opacity var(--dur-2) var(--ease), transform var(--dur-2) var(--ease);
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
.source {
  margin-top: 1.2rem;
}
</style>
