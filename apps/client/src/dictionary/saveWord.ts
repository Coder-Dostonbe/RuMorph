// Putting a word on the learner's flashcards and taking it off, shared by the word window and the
// star on dictionary cards. Adding saves the word to "My words" (keeping its note, examples and
// status) and makes the Russian -> Uzbek card, and the Uzbek -> Russian card when the word has a
// translation. Removing deletes both cards and the saved word.
import type { VocabularyRow } from "../data/userData";
import type { useCards } from "../stores/cards";
import type { useTranslations } from "../stores/translations";
import type { useVocabulary, WordRef } from "../stores/vocabulary";

export interface SaveStores {
  vocab: ReturnType<typeof useVocabulary>;
  cards: ReturnType<typeof useCards>;
  tr: ReturnType<typeof useTranslations>;
}

export async function addToCards(word: WordRef, { vocab, cards, tr }: SaveStores): Promise<VocabularyRow> {
  const existing = vocab.byLexeme.get(word.id);
  const row = await vocab.save(word, {
    note: existing?.note ?? "", examples: existing?.examples ?? [], status: existing?.status ?? "learning",
  });
  await cards.add(word.id, "ru_uz");
  if (tr.get(word.id) !== null) await cards.add(word.id, "uz_ru");
  return row;
}

export async function removeFromCards(id: string, { vocab, cards }: Omit<SaveStores, "tr">): Promise<void> {
  await cards.remove(id, "ru_uz");
  await cards.remove(id, "uz_ru");
  await vocab.remove(id);
}
