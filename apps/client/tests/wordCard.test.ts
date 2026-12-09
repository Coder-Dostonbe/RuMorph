// A dictionary card: what it shows and which actions it offers.
import { describe, expect, it, vi } from "vitest";
import { createSSRApp, h, type Component } from "vue";
import { renderToString } from "vue/server-renderer";
import { CHUNK, countThrough, grower, limitSections } from "../src/dictionary/progressive";
import WordCard from "../src/ui/dictionary/WordCard.vue";

const render = (props: Record<string, unknown>) =>
  renderToString(createSSRApp({ render: () => h(WordCard as Component, { word: "книга", ...props }) }));

describe("WordCard", () => {
  it("puts the headword first, then the translation, then the part of speech and grammar", async () => {
    const html = await render({ head: "кни́га", headLang: "ru", translation: "kitob", description: "ot · jonsiz · ayol jinsi" });
    const order = ["кни́га", "kitob", ">ot<", "jonsiz · ayol jinsi"].map((x) => html.indexOf(x));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(html).toMatch(/class="head" lang="ru"/);
    expect(html).toMatch(/class="tr" lang="uz"/);
  });

  it("reads the other way in the Uzbek direction", async () => {
    const html = await render({ head: "kitob", headLang: "uz", translation: "кни́га" });
    expect(html).toMatch(/class="head" lang="uz"/);
    expect(html).toMatch(/class="tr" lang="ru"/);
  });

  it("shows no translation, part of speech or check mark it does not have", async () => {
    const html = await render({ head: "книга", headLang: "ru", translation: null });
    expect(html).not.toContain('class="tr"');
    expect(html).not.toContain('class="chip"');
    expect(html).not.toContain("tekshirilmagan");
  });

  it("offers Listen only when the word can be heard", async () => {
    expect(await render({ head: "книга", headLang: "ru", translation: null, audio: true })).toContain("книга so&#39;zini tinglash");
    expect(await render({ head: "замок", headLang: "ru", translation: null, audio: false })).not.toContain("tinglash");
  });

  it("says what the star does", async () => {
    const off = await render({ head: "книга", headLang: "ru", translation: null });
    expect(off).toContain("«книга» so&#39;zini kartochkalarga qo&#39;shish");
    const on = await render({ head: "книга", headLang: "ru", translation: null, saved: true, status: "O'rganilmoqda" });
    expect(on).toMatch(/class="(on act star|act star on)"/);
    expect(on).toContain("kartochkalarda bor");
    expect(on).toContain("O&#39;rganilmoqda");
  });

  it("marks an unchecked translation and the open word", async () => {
    const html = await render({ head: "книга", headLang: "ru", translation: "kitob", unchecked: true, active: true });
    expect(html).toContain("tekshirilmagan");
    expect(html).toMatch(/class="wcard active"/);
    expect(html).toContain('aria-current="true"');
  });
});

describe("progressive list", () => {
  const all = [
    { letter: "A", items: [1, 2, 3] },
    { letter: "B", items: [4, 5] },
    { letter: "D", items: [6, 7, 8, 9] },
  ];

  it("draws sections as far as the budget reaches, cutting the last one", () => {
    expect(limitSections(all, 4)).toEqual([{ letter: "A", items: [1, 2, 3] }, { letter: "B", items: [4] }]);
    expect(limitSections(all, 100)).toEqual(all);
    expect(limitSections(all, 0)).toEqual([]);
  });

  it("knows how far to draw for a letter to be complete", () => {
    expect(countThrough(all, "B")).toBe(5);
    expect(countThrough(all, "D")).toBe(9);
    expect(countThrough(all, "Z")).toBe(0);
  });

  it("grows a chunk at a time up to the total and starts over on restart", async () => {
    vi.useFakeTimers();
    const seen: number[] = [];
    const g = grower((n) => seen.push(n));
    g.restart(CHUNK * 2 + 10);
    await vi.runAllTimersAsync();
    expect(seen).toEqual([CHUNK, CHUNK * 2, CHUNK * 3]);
    g.restart(5);
    expect(seen.at(-1)).toBe(CHUNK);
    g.reach(CHUNK * 4);
    expect(seen.at(-1)).toBe(CHUNK * 4);
    g.stop();
    vi.useRealTimers();
  });
});
