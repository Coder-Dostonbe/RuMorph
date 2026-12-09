// The dictionary's translation direction. It decides which language is searched and shown first;
// it is not the interface language, which stays as the learner set it.

export type Direction = "ru_uz" | "uz_ru";

/** A stored or linked value, if it names a direction. */
export function parseDirection(value: unknown): Direction | null {
  return value === "ru_uz" || value === "uz_ru" ? value : null;
}

export function flip(dir: Direction): Direction {
  return dir === "ru_uz" ? "uz_ru" : "ru_uz";
}

/** The language a query is written in and the headword is shown in. */
export function sourceLang(dir: Direction): "ru" | "uz" {
  return dir === "ru_uz" ? "ru" : "uz";
}

/** The language of the translation shown under the headword. */
export function targetLang(dir: Direction): "ru" | "uz" {
  return dir === "ru_uz" ? "uz" : "ru";
}
