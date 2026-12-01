"""Analysis: from a typed word to every reading the lexicon supports.

A reading is (lexeme, form): the lemma, part of speech and the full tag of that
form. A word can have several readings, either from different lexemes (стали:
стать / сталь) or from one lexeme whose forms coincide (книги: gen. sing. and
nom./acc. plur.). Then the status is "ambiguous" and every reading is listed;
the engine never picks one silently. A word the lexicon does not know gets
"error" with "did you mean" suggestions, never a guessed analysis.
"""

from __future__ import annotations

from dataclasses import dataclass, field

from .grammemes import RARE_USAGE, describe
from .messages import Message
from .lexicon import Lexeme, Lexicon, WordForm, accent, default_lexicon
from .normalize import lookup_key, normalize_word

OK, AMBIGUOUS, ERROR = "ok", "ambiguous", "error"
_ALPHABET = "абвгдеёжзийклмнопрстуфхцчшщъыьэюя"
# A preposition that takes each case, for examples (у него, к нему, на него, с ним, о нём).
_EXAMPLE_PREP = {"gent": "у", "datv": "к", "accs": "на", "ablt": "с", "loct": "о"}


@dataclass
class Reading:
    lexeme: Lexeme
    form: WordForm
    notes: list[Message] = field(default_factory=list)
    accented: str | None = None         # the form with its stress mark, when the stress is known
    lemma_accented: str | None = None

    def to_dict(self, lang: str = "uz") -> dict:
        tag = self.form.tag
        return {
            "lexeme": self.lexeme.id,
            "lemma": self.lexeme.headword,
            "form": self.form.text,
            "form_index": self.form.index,
            "accented": self.accented or self.form.text,
            "lemma_accented": self.lemma_accented or self.lexeme.headword,
            "pos": tag.pos,
            "tag": tag.to_dict(),
            "description": tag.describe(lang),
            "source": "lexicon",
            "rules": ["lexicon.form"] + (["lexicon.rare_form"] if RARE_USAGE & tag.grammemes else []),
            "confidence": 1.0,
            "frequency": self.lexeme.freq,
            "notes": [n.text(lang) for n in self.notes],
        }


@dataclass
class Analysis:
    input: str
    word: str
    status: str
    readings: list[Reading] = field(default_factory=list)
    warnings: list[Message] = field(default_factory=list)
    errors: list[Message] = field(default_factory=list)
    suggestions: list[str] = field(default_factory=list)
    stress_index: int | None = None

    @property
    def lemmas(self) -> list[str]:
        return list(dict.fromkeys(r.lexeme.headword for r in self.readings))

    def to_dict(self, lang: str = "uz") -> dict:
        return {
            "input": self.input,
            "word": self.word,
            "status": self.status,
            "lemmas": self.lemmas,
            "readings": [r.to_dict(lang) for r in self.readings],
            "warnings": [w.text(lang) for w in self.warnings],
            "errors": [e.to_dict(lang) for e in self.errors],
            "suggestions": self.suggestions,
            "stress_index": self.stress_index,
        }


def _edits1(word: str) -> set[str]:
    splits = [(word[:i], word[i:]) for i in range(len(word) + 1)]
    deletes = {a + b[1:] for a, b in splits if b}
    transposes = {a + b[1] + b[0] + b[2:] for a, b in splits if len(b) > 1}
    replaces = {a + c + b[1:] for a, b in splits if b for c in _ALPHABET}
    inserts = {a + c + b for a, b in splits for c in _ALPHABET}
    return deletes | transposes | replaces | inserts


def suggest(key: str, lexicon: Lexicon, limit: int = 5) -> list[str]:
    """Known words one edit away (typo correction). Shown as suggestions, never applied."""
    found: list[str] = []
    for candidate in sorted(_edits1(key)):
        for _, form in lexicon.lookup(lookup_key(candidate)):
            if form.text not in found:
                found.append(form.text)
        if len(found) >= limit:
            break
    return found[:limit]


def analyze(text: str, lexicon: Lexicon | None = None) -> Analysis:
    lexicon = lexicon or default_lexicon()
    normalized = normalize_word(text)
    result = Analysis(input=text, word=normalized.word, status=ERROR,
                      warnings=list(normalized.warnings), stress_index=normalized.stress_index)
    if normalized.error:
        result.errors.append(normalized.error)
        return result

    for lexeme, form in lexicon.lookup(normalized.key):
        reading = Reading(lexeme, form, accented=lexicon.accented(lexeme, form.index),
                          lemma_accented=lexicon.accented_headword(lexeme))
        # A stress mark the user typed is checked against the dictionary's, when it has one.
        stress = lexicon.stress(lexeme, form.index)
        if normalized.stress_index is not None and stress and normalized.stress_index not in stress:
            reading.notes.append(Message("stress_differs", {"form": accent(form.text, stress, always=True)}))
        # ё matters for pronunciation: say when it was written as е, and when it does not match.
        if "ё" in form.text and "ё" not in normalized.word and form.text.replace("ё", "е") == normalized.word:
            reading.notes.append(Message("spelled_with_yo", {"form": form.text}))
        if "Af-p" in form.tag:
            prep = _EXAMPLE_PREP.get(form.tag.case or "", "")
            reading.notes.append(Message("after_prep_only", {"example": f"{prep} {form.text}".strip()}))
        rare = RARE_USAGE & form.tag.grammemes
        if rare:
            codes = sorted(rare)
            reading.notes.append(Message("rare_form", {"labels": lambda lang, c=codes: ", ".join(describe(g, lang) for g in c)}))
        result.readings.append(reading)

    if "ё" in normalized.word:
        exact = [r for r in result.readings if r.form.text == normalized.word]
        if exact:
            result.readings = exact

    if not result.readings:
        result.errors.append(Message("unknown_word", {"word": normalized.word}))
        result.suggestions = suggest(normalized.key, lexicon)
        return result

    # Usual forms before rare ones; among them, the more frequent word first (стали: стать before
    # сталь). Frequency only orders the readings: every one is still a valid reading, so none is
    # dropped and the status stays "ambiguous".
    result.readings.sort(key=lambda r: (bool(RARE_USAGE & r.form.tag.grammemes), -(r.lexeme.freq or 0.0)))
    result.status = OK if len(result.readings) == 1 else AMBIGUOUS
    return result
