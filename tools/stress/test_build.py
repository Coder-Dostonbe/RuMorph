import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parent))
import build  # noqa: E402

LEXICON = build.default_lexicon()


def entry(word, pos, forms, form_of=False):
    sense = {"glosses": ["x"]}
    if form_of:
        sense["form_of"] = [{"word": "y"}]
    return json.dumps({"word": word, "lang": "Russian", "lang_code": "ru", "pos": pos,
                       "forms": forms, "senses": [sense]}, ensure_ascii=False)


def f(form, *tags, source="declension"):
    out = {"form": form, "tags": list(tags)}
    if source:
        out["source"] = source
    return out


def lexeme(lemma, pos):
    return next(lx for lx in LEXICON.by_lemma(lemma) if lx.pos == pos)


def stressed(lx, found):
    """Form text with the stress shown as an apostrophe after the vowel, for every form with a stress."""
    out = {}
    for form, s in zip(lx.forms, build.stress_lexeme(lx, found)):
        if s:
            text = "".join(ch + ("'" if i in s else "") for i, ch in enumerate(form.text))
            out.setdefault(form.index, text)
    return out


RUKA = [
    f("рука́", "canonical", "feminine", "inanimate", source=None),
    f("ruka", "romanization", source=None),
    f("рука́", "nominative", "singular"), f("ру́ки", "nominative", "plural"),
    f("руки́", "genitive", "singular"), f("рук", "genitive", "plural"),
    f("руке́", "dative", "singular"), f("рука́м", "dative", "plural"),
    f("ру́ку", "accusative", "singular"), f("ру́ки", "accusative", "plural"),
    f("руко́й", "instrumental", "singular"), f("руко́ю", "instrumental", "singular"),
    f("рука́ми", "instrumental", "plural"),
    f("руке́", "prepositional", "singular"), f("рука́х", "prepositional", "plural"),
]


def test_parse_stressed():
    assert build.parse_stressed("молоко́") == ("молоко", frozenset({5}))
    assert build.parse_stressed("ёлка") == ("ёлка", frozenset({0}))
    assert build.parse_stressed("трёхэта́жный") == ("трёхэтажный", frozenset({6}))
    assert build.parse_stressed("до́м") == ("дом", frozenset({1}))
    assert build.parse_stressed("дом") == ("дом", frozenset({1}))       # one vowel
    assert build.parse_stressed("молоко") is None                       # no mark
    assert build.parse_stressed("тво́ро́г") == ("творог", frozenset({2, 4}))
    assert build.parse_stressed("самолѐтострое́ние") == ("самолетостроение", frozenset({12}))
    assert build.parse_stressed("ру́ки¹") == ("руки", frozenset({1}))
    assert build.parse_stressed("бу́ду чита́ть") is None
    assert build.parse_stressed("ruka") is None


def test_case_and_number_tell_homographs_apart():
    found = build.read_entries([entry("рука", "noun", RUKA)], {"рука"})
    lx = lexeme("рука", "NOUN")
    out = stressed(lx, found)
    by_tag = {lx.forms[i].tag.text.split()[-1]: text for i, text in out.items()}
    assert by_tag["sing,gent"] == "руки'"
    assert by_tag["plur,nomn"] == "ру'ки"
    assert by_tag["sing,accs"] == "ру'ку"
    assert by_tag["sing,nomn"] == "рука'"


def test_disagreement_gives_no_stress():
    # Two etymologies with different stress: за́мок and замо́к.
    lines = [entry("замок", "noun", [f("за́мок", "nominative", "singular"), f("за́мка", "genitive", "singular")]),
             entry("замок", "noun", [f("замо́к", "nominative", "singular"), f("замка́", "genitive", "singular")])]
    found = build.read_entries(lines, {"замок"})
    lx = lexeme("замок", "NOUN")
    out = build.stress_lexeme(lx, found)
    assert out[0] is None


def test_form_of_entries_and_other_words_are_ignored():
    # A "form of" entry (руки: plural of рука) is kept apart: an inflected word never uses it.
    lines = [entry("руки", "noun", [f("ру́ки", "canonical", source=None)], form_of=True)]
    assert build.read_entries(lines, {"руки"})["руки"][0]["form_of"] is True
    # A word that does not inflect may (вы́ше: comparative of высокий, an adverb here).
    found = build.read_entries([entry("выше", "adj", [f("вы́ше", "canonical", source=None)], form_of=True)], {"выше"})
    assert build.stress_lexeme(lexeme("выше", "ADVB"), found) == [frozenset({1})]
    lines = [json.dumps({"word": "рука", "lang": "Bulgarian", "lang_code": "bg", "pos": "noun",
                         "forms": [f("ру́ка", "canonical", source=None)], "senses": [{}]}, ensure_ascii=False)]
    assert build.read_entries(lines, {"рука"}) == {}


def test_the_same_part_of_speech_is_preferred():
    # до́ма (adverb) and the noun's form дома́ are different words.
    lines = [entry("дома", "adv", [f("до́ма", "canonical", source=None)]),
             entry("дома", "noun", [f("дома́", "canonical", source=None)])]
    found = build.read_entries(lines, {"дома"})
    lx = lexeme("дома", "ADVB")
    assert build.stress_lexeme(lx, found) == [frozenset({1})]


def test_an_indeclinable_word_takes_its_head_form():
    found = build.read_entries([entry("уже", "adv", [f("уже́", "canonical", source=None)])], {"уже"})
    assert build.stress_lexeme(lexeme("уже", "ADVB"), found) == [frozenset({2})]


def test_participles_keep_the_stress_of_their_stem():
    verb = [f("чита́ть", "canonical", source=None),
            f("чита́ю", "first-person", "singular", "present", source="conjugation"),
            f("чита́ющий", "active", "participle", "present", source="conjugation"),
            f("чита́вший", "active", "participle", "past", source="conjugation"),
            f("чита́л", "masculine", "past", "singular", source="conjugation")]
    found = build.read_entries([entry("читать", "verb", verb)], build.all_keys(LEXICON))
    lx = lexeme("читать", "INFN")
    out = stressed(lx, found)
    texts = set(out.values())
    assert {"чита'ю", "чита'л", "чита'ющий", "чита'ющего", "чита'ющими", "чита'вшую"} <= texts
    assert not any(t.startswith("читае") for t in texts)          # not in the data: no stress


def test_short_forms_need_a_short_form_in_the_data():
    adj = [f("но́вый", "canonical", source=None), f("но́вый", "masculine", "nominative", "singular"),
           f("нова́", "short-form", "feminine", "singular")]
    found = build.read_entries([entry("новый", "adj", adj)], {"новый"})
    lx = lexeme("новый", "ADJF")
    out = stressed(lx, found)
    assert "нова'" in out.values()
    assert "но'вый" in out.values()


def test_encoding_and_validation():
    assert build.encode("молоко", frozenset({5})) == ("3", None)
    assert build.encode("творог", frozenset({2, 4})) == ("*", [1, 2])
    assert build.encode("молоко", None) == ("0", None)
    found = build.read_entries([entry("рука", "noun", RUKA)], {"рука"})
    data = build.build(LEXICON, found, "2026-10-30")
    build.validate(data, LEXICON)
    assert list(data["stress"]) == [lexeme("рука", "NOUN").id]
    bad = json.loads(json.dumps(data))
    bad["stress"][lexeme("рука", "NOUN").id] = "9" + bad["stress"][lexeme("рука", "NOUN").id][1:]
    with pytest.raises(build.BuildError):
        build.validate(bad, LEXICON)


def test_one_cell_with_two_stresses_keeps_the_first():
    verb = [f("да́ть", "canonical", source=None),
            f("дало́", "neuter", "past", "singular", source="conjugation"),
            f("да́ло", "neuter", "past", "singular", source="conjugation"),
            f("дала́", "feminine", "past", "singular", source="conjugation")]
    found = build.read_entries([entry("дать", "verb", verb)], {"дать"})
    lx = lexeme("дать", "INFN")
    out = dict(zip((f.text for f in lx.forms), build.stress_lexeme(lx, found)))
    assert out["дало"] == frozenset({3})          # the first one listed
    assert out["дала"] == frozenset({3})
