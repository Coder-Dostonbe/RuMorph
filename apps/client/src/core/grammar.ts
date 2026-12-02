// Typed calls to the grammar engine (tilsim_core.engine through the bridge) and the shapes of
// its replies. Shapes follow core/src/tilsim_core/engine/{analyze,context,tables,classify}.py.
import type { Locale } from "../i18n";
import { core } from "./client";

export type Status = "ok" | "ambiguous" | "error";

export interface EngineMessage {
  code: string;
  message: string;
}

export interface Government {
  case: string;
  meaning: string;
  example: string;
  rare: boolean;
}

export interface Reading {
  lexeme: string;
  lemma: string;
  /** The lemma with its stress mark (рука́) when the stress is known; otherwise the lemma. */
  lemma_accented?: string;
  form: string;
  /** The form with its stress mark when the stress is known; otherwise the form. */
  accented?: string;
  form_index: number;
  pos: string | null;
  description: string;
  rules: string[];
  confidence: number;
  frequency: number | null;
  notes: string[];
  government?: Government;
}

export interface Analysis {
  input: string;
  word: string;
  status: Status;
  lemmas: string[];
  readings: Reading[];
  warnings: string[];
  errors: EngineMessage[];
  suggestions: string[];
  stress_index: number | null;
}

export interface PhraseAnalysis {
  preposition: string;
  word: string;
  status: Status;
  governs: Government[];
  readings: Reading[];
  warnings: string[];
  errors: EngineMessage[];
  suggestions: string[];
}

export interface Cell {
  form: string;
  /** Present when the stress is known and worth marking (more than one vowel, not ё). */
  accented?: string;
  index?: number;
  also?: number[];
  rare?: boolean;
  variant?: boolean;
  constructed?: boolean;
  rule?: string;
}

export interface Row {
  key: string;
  cells: Cell[][];
}

export interface ExtraForm {
  form: string;
  accented?: string;
  index: number;
  tag: string;
  rare: boolean;
  description: string;
}

interface TableBase {
  extra: ExtraForm[];
}

export interface GridTable extends TableBase {
  kind: "noun" | "pronoun" | "numeral";
  columns: string[];
  rows: Row[];
}

export interface AdjectiveTable extends TableBase {
  kind: "adjective";
  columns: string[];
  rows: Row[];
  short: Cell[][] | null;
  comparative: Cell[] | null;
}

export interface Participle {
  key: string;
  lemma: Cell[];
  columns: string[];
  rows: Row[];
  short: Cell[][] | null;
}

export interface VerbTable extends TableBase {
  kind: "verb";
  aspect: "impf" | "perf" | "both" | null;
  transitivity: "tran" | "intr" | null;
  infinitive: Cell[];
  nonpast: { tense: "pres" | "futr"; columns: string[]; rows: Row[] }[];
  future_compound: Row[] | null;
  past: { columns: string[]; cells: Cell[][] } | null;
  imperative: Row[];
  participles: Participle[];
  gerunds: { key: string; cells: Cell[] }[];
}

export interface ListTable extends TableBase {
  kind: "list";
}

export type Table = GridTable | AdjectiveTable | VerbTable | ListTable;

export interface Finding {
  rule: string;
  detail: string;
  /** What the finding means for this word, in the reader's language (a preposition's meaning with one case). */
  note?: string;
}

export interface Profile {
  kind: string;
  category: string | null;
  findings: Finding[];
}

export interface WordSummary {
  id: string;
  lemma: string;
  /** The headword with its stress mark when the stress is known; otherwise the headword. */
  lemma_accented?: string;
  pos: string | null;
  description: string;
  frequency: number | null;
  rank: number | null;
}

export interface SearchResult {
  total: number;
  items: (WordSummary & { match: "form" | "prefix" | "browse" })[];
}

export interface KeyForm {
  form: string;
  accented?: string;
  grammemes: string[];
  index: number;
}

export type WordInfo = WordSummary & { key_forms: KeyForm[] };

export interface CardState {
  due_at: string;
  interval_days: number;
  ease: number;
  reps: number;
  lapses: number;
  last_review_at: string | null;
}

export interface CatalogRule extends Rule {
  words: number;
}

export interface Catalog {
  groups: { id: "noun" | "adj" | "pron" | "num" | "verb" | "adv" | "prep" | "conj" | "prcl" | "intj" | "spelling"; rules: CatalogRule[] }[];
}

export interface RuleExamples {
  total: number;
  items: (WordSummary & { detail: string })[];
}

export interface PrepositionInfo {
  preposition: string;
  governs: Government[];
}

export type ExerciseKind = "case_form" | "conjugation" | "gender" | "preposition" | "aspect" | "translation";

export interface Question {
  kind: ExerciseKind;
  lexeme: string;
  lemma: string;
  /** The lemma with its stress mark when it is known (the options stay plain). */
  lemma_accented?: string;
  prompt: { grammemes?: string[]; preposition?: string; case?: string };
  options: string[];
  answer: number;
  rule: string | null;
  option_kind?: "grammeme";
}

export interface SpellIssue {
  start: number;
  end: number;
  word: string;
  level: "error" | "grammar" | "unknown" | "note" | "repeat";
  messages: string[];
  suggestions: string[];
  replace_start: number;
  replace_end: number;
}

export interface SpellResult {
  words: number;
  known: number;
  issues: SpellIssue[];
}

export interface ReadingToken {
  start: number;
  end: number;
  lexemes: string[];
  known: boolean;
  rank: number | null;
}

export interface PreparedText {
  tokens: ReadingToken[];
  words: number;
  distinct_lemmas: number;
  coverage: Record<"500" | "1000" | "3000", number>;
  unknown: number;
}

export interface DayActivity {
  day: string;
  reviews: number;
  reviews_right: number;
  readings: number;
  reading_minutes: number;
  tests: number;
  test_answers: number;
  test_right: number;
  words_added: number;
  due: number;
}

export interface Summary {
  today: string;
  words: { total: number; known: number; learning: number };
  cards: { total: number; new: number; learning: number; mature: number; due_now: number };
  today_done: Omit<DayActivity, "day">;
  week: { reviews: number; review_accuracy: number | null; test_accuracy: number | null; reading_minutes: number; tests: number; active_days: number };
  month_active_days: number;
  last_14_days: DayActivity[];
  /** Consecutive active days; the current run still counts yesterday while today is not active yet. */
  streak: { current: number; longest: number; today_active: boolean };
  /** Present when a daily target was passed: today's card reviews against it. */
  goal?: { target: number; done: number; remaining: number; reached: boolean };
  /** Oldest first. `goal`: that day's reviews reached the current daily target. */
  last_7_days: { day: string; state: "goal" | "active" | "empty" }[];
}

/** One day of the `activity` range: `actions` = reviews + test answers + readings + words added;
 *  `level` 0–4 by actions (0, 1–9, 10–24, 25–49, 50+: HEAT_LEVELS in stats.py). */
export interface ActivityDay extends DayActivity {
  actions: number;
  level: 0 | 1 | 2 | 3 | 4;
  active: boolean;
}

export const POS_FILTERS = ["NOUN", "ADJF", "VERB", "ADVB", "NPRO", "NUMR", "PREP", "CONJ", "PRCL", "PRED", "INTJ"] as const;
export type PosFilter = (typeof POS_FILTERS)[number];

export interface LexemeInfo {
  id: string;
  lemma: string;
  lemma_accented?: string;
  pos: string | null;
  description: string;
  source: string;
  frequency: number | null;
  rank: number | null;
  profile: Profile | null;
  table: Table;
}

export interface Rule {
  id: string;
  kind: string;
  name: string;
  explanation: string;
  example: string;
  reference: string;
  review_status: string;
}

export interface Grammemes {
  categories: string[];
  grammemes: Record<string, { name: string; category: string }>;
}

export interface LexiconSource {
  name: string;
  url: string;
  license: string;
  version?: string;
  revision?: string;
  via?: string;
}

export interface LexiconInfo {
  packages: { package: string; version: string; description: string; source: LexiconSource }[];
  lexemes: number;
  forms: number;
  /** Where the stress marks come from (tools/stress); null when the app has none. */
  stress?: { source: LexiconSource & { extracted?: string | null }; lexemes: number } | null;
}

export const grammar = {
  analyze: (word: string, lang: Locale) => core.call<Analysis>("analyze", { word, lang }),
  phrase: (preposition: string, word: string, lang: Locale) =>
    core.call<PhraseAnalysis>("phrase", { preposition, word, lang }),
  lexeme: (id: string, lang: Locale) => core.call<LexemeInfo>("lexeme", { id, lang }),
  rules: (lang: Locale) => core.call<Rule[]>("rules", { lang }),
  catalog: (lang: Locale) => core.call<Catalog>("grammar", { lang }),
  ruleExamples: (rule: string, lang: Locale, offset = 0, limit = 24) =>
    core.call<RuleExamples>("rule_examples", { rule, lang, offset, limit }),
  prepositions: (lang: Locale) => core.call<PrepositionInfo[]>("prepositions", { lang }),
  exercises: (kind: ExerciseKind, count: number, seed: number, maxRank: number,
    vocabulary: { lexeme_id: string; lemma: string; translation: string }[] = []) =>
    core.call<Question[]>("exercises", { kind, count, seed, max_rank: maxRank, vocabulary }),
  spellcheck: (text: string, lang: Locale) => core.call<SpellResult>("spellcheck", { text, lang }),
  reading: (text: string) => core.call<PreparedText>("reading", { text }),
  stats: (records: object, now: string, offset: number, dailyGoal?: number) =>
    core.call<Summary>("stats", { records, now, offset_minutes: offset, ...(dailyGoal === undefined ? {} : { daily_goal: dailyGoal }) }),
  calendar: (records: object, year: number, month: number, offset: number) =>
    core.call<DayActivity[]>("calendar", { records, year, month, offset_minutes: offset }),
  /** The last `days` local days ending today, oldest first (1–400). */
  activity: (records: object, now: string, days: number, offset: number) =>
    core.call<ActivityDay[]>("activity", { records, now, days, offset_minutes: offset }),
  words: (ids: string[], lang: Locale) => core.call<Record<string, WordInfo>>("words", { ids, lang }),
  srsReview: (card: CardState, grade: 0 | 1 | 2 | 3, now: string) =>
    core.call<{ card: CardState }>("srs_review", { card, grade, now }),
  srsPreview: (card: CardState, now: string) => core.call<{ days: Record<string, number> }>("srs_preview", { card, now }),
  srsQueue: (cards: (CardState & { id: string })[], now: string, newLimit: number, newSeenToday: number) =>
    core.call<{ ids: string[] }>("srs_queue", { cards, now, new_limit: newLimit, new_seen_today: newSeenToday }),
  search: (query: string, lang: Locale, opts: { pos?: PosFilter | null; limit?: number; offset?: number } = {}) =>
    core.call<SearchResult>("search", {
      query, lang, limit: opts.limit ?? 30, offset: opts.offset ?? 0, ...(opts.pos ? { pos: opts.pos } : {}),
    }),
  grammemes: (lang: Locale) => core.call<Grammemes>("grammemes", { lang }),
  lexiconInfo: () => core.call<LexiconInfo>("lexicon_info"),
};

/** Every form index a cell stands for (one text can be several forms of a lexeme). */
export function cellIndices(cell: Cell): number[] {
  return cell.index === undefined ? [] : [cell.index, ...(cell.also ?? [])];
}
