"""Stress marks (data/ru_stress.json, built by tools/stress from Wiktionary)."""

import pytest

from tilsim_core.bridge import dispatch
from tilsim_core.engine import analyze, default_lexicon
from tilsim_core.engine.lexicon import Lexicon, LexiconError, accent

LEX = default_lexicon()


def lexeme(lemma, pos):
    return next(lx for lx in LEX.by_lemma(lemma) if lx.pos == pos)


def accented_forms(lx, *grammemes):
    return [LEX.accented(lx, f.index) for f in lx.find(*grammemes)]


def test_accent_marks_only_where_a_reader_needs_it():
    assert accent("молоко", (5,)) == "молоко́"
    assert accent("дом", (1,)) == "дом"                 # one vowel
    assert accent("ёлка", (0,)) == "ёлка"               # ё is always stressed
    assert accent("ёлка", (0,), always=True) == "ё́лка"
    assert accent("рука", ()) == "рука"
    assert accent("творог", (2, 4)) == "тво́ро́г"         # two correct stresses


def test_the_bundled_lexicon_has_stress():
    info = LEX.info()["stress"]
    assert info["source"]["license"] == "CC BY-SA 4.0"
    assert info["lexemes"] > 2500


@pytest.mark.parametrize(("lemma", "pos", "grammemes", "expected"), [
    ("рука", "NOUN", ("sing", "gent"), ["руки́"]),
    ("рука", "NOUN", ("plur", "nomn"), ["ру́ки"]),
    ("рука", "NOUN", ("sing", "accs"), ["ру́ку"]),
    ("город", "NOUN", ("plur", "nomn"), ["города́"]),
    ("звонить", "INFN", ("VERB", "3per", "sing"), ["звони́т"]),      # not the colloquial зво́нит
    ("начать", "INFN", ("VERB", "past", "femn"), ["начала́"]),
    ("начать", "INFN", ("VERB", "past", "masc"), ["на́чал"]),
    ("понять", "INFN", ("VERB", "past", "plur"), ["по́няли"]),
    ("читать", "INFN", ("PRTF", "pres", "actv", "masc", "sing", "gent"), ["чита́ющего"]),
])
def test_known_stresses(lemma, pos, grammemes, expected):
    assert accented_forms(lexeme(lemma, pos), *grammemes) == expected


def test_homographs_get_no_stress():
    # за́мок (castle) and замо́к (lock) are one lexeme in OpenCorpora: no stress is better than a wrong one.
    zamok = lexeme("замок", "NOUN")
    assert LEX.stress(zamok, 0) == ()
    assert LEX.accented(zamok, 0) == "замок"


def test_the_same_spelling_in_another_word_keeps_its_own_stress():
    # голова́ (mayor, animate) and голова́ (head): accusative го́лову and голову́.
    heads = {lx.lemma_tag.text: LEX.accented(lx, lx.find("sing", "accs")[0].index) for lx in LEX.by_lemma("голова")}
    assert set(heads.values()) == {"голову́", "го́лову"}


def test_stress_of_a_lexeme_whose_paradigm_changed_is_ignored():
    rows = [["", "а", 0], ["", "и", 1]]
    package = {"package": "t", "version": "1", "tags": ["NOUN,inan,femn sing,nomn", "NOUN,inan,femn sing,gent"],
               "paradigms": [rows], "lexemes": [["рук", 0]]}
    lexicon = Lexicon.from_package(package)
    lid = next(iter(lexicon.lexemes))
    assert lexicon.add_stress({"format": "zabon-stress", "version": 1, "stress": {lid: "1"}}) == 0
    assert lexicon.add_stress({"format": "zabon-stress", "version": 1, "stress": {lid: "22"}}) == 1
    lx = lexicon.lexemes[lid]
    assert lexicon.accented(lx, 1) == "руки́"
    with pytest.raises(LexiconError):
        lexicon.add_stress({"format": "other", "version": 1})


def test_analysis_shows_the_stress_and_checks_a_typed_one():
    result = analyze("руки")
    assert {r.form.tag.text.split()[-1]: r.to_dict()["accented"] for r in result.readings} == {
        "sing,gent": "руки́", "plur,nomn": "ру́ки", "plur,accs": "ру́ки"}
    assert result.readings[0].to_dict()["lemma_accented"] == "рука́"
    # A stress typed on the right vowel says nothing; on a wrong one, where it should be.
    assert analyze("ру́ку").readings[0].to_dict("en")["notes"] == []
    assert analyze("руку́").readings[0].to_dict("en")["notes"] == ["The stress falls on another syllable: ру́ку."]


def test_tables_and_word_lists_carry_accented_forms():
    chitat = lexeme("читать", "INFN")
    info = dispatch("lexeme", {"id": chitat.id, "lang": "uz"})
    assert info["lemma_accented"] == "чита́ть"
    first = info["table"]["nonpast"][0]["rows"][0]["cells"][0][0]
    assert (first["form"], first["accented"]) == ("читаю", "чита́ю")
    future = info["table"]["future_compound"][0]["cells"][0][0]
    assert future["accented"] == "бу́ду чита́ть"
    words = dispatch("words", {"ids": [chitat.id], "lang": "uz"})[chitat.id]
    assert words["lemma_accented"] == "чита́ть"
    assert all("accented" in f for f in words["key_forms"])
    hit = dispatch("search", {"query": "молоко", "limit": 1, "lang": "uz"})["items"][0]
    assert hit["lemma_accented"] == "молоко́"


def test_a_form_without_a_known_stress_has_no_accented_field():
    dom = lexeme("дом", "NOUN")
    info = dispatch("lexeme", {"id": dom.id, "lang": "uz"})
    cell = info["table"]["rows"][0]["cells"][0][0]
    assert cell["form"] == "дом" and "accented" not in cell       # one vowel: nothing to mark


def test_a_copied_stress_mark_does_not_stop_the_search():
    hit = dispatch("search", {"query": "рука́", "limit": 1, "lang": "uz"})["items"][0]
    assert hit["lemma"] == "рука"
