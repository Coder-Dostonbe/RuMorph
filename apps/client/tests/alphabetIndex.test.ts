// The dictionary's letter column: which section is current, and what the column shows.
import { describe, expect, it } from "vitest";
import { createSSRApp, h, type Component } from "vue";
import { renderToString } from "vue/server-renderer";
import { activeSection } from "../src/dictionary/scrollSpy";
import AlphabetIndex from "../src/ui/dictionary/AlphabetIndex.vue";

describe("current section", () => {
  const at = (a: number, b: number, d: number) => [
    { letter: "A", top: a },
    { letter: "B", top: b },
    { letter: "D", top: d },
  ];

  it("is the first section before anything has scrolled", () => {
    expect(activeSection(at(120, 900, 1800))).toBe("A");
  });

  it("is the last section whose top reached the edge", () => {
    expect(activeSection(at(-500, -2, 700))).toBe("B");
    expect(activeSection(at(-1500, -800, 3))).toBe("D");
  });

  it("stays on a long section while it is read", () => {
    expect(activeSection(at(-4000, 600, 1400))).toBe("A");
  });

  it("is nothing when there are no sections", () => {
    expect(activeSection([])).toBeNull();
  });
});

describe("AlphabetIndex", () => {
  const render = (current: string | null) =>
    renderToString(createSSRApp({
      render: () => h(AlphabetIndex as Component, { letters: ["A", "B", "D", "#"], present: new Set(["A", "D", "#"]), current }),
    }));

  it("keeps every letter and disables the ones with no words", async () => {
    const html = await render("A");
    for (const l of ["A", "B", "D", "#"]) expect(html).toContain(`data-letter="${l}"`);
    expect(html).toMatch(/data-letter="B" disabled/);
    expect(html).toContain('aria-label="B harfiga o&#39;tish"');
  });

  it("marks the current letter", async () => {
    const html = await render("D");
    expect(html.match(/aria-current="true"/g)).toHaveLength(1);
    expect(html).toMatch(/class="(current letter|letter current)"[^>]*data-letter="D"/);
  });
});
