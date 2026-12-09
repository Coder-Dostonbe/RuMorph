// The dictionary's translation direction and its round RU <-> UZ switch.
import { describe, expect, it } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { flip, parseDirection, sourceLang, targetLang, type Direction } from "../src/dictionary/direction";
import DirectionSwitch from "../src/ui/dictionary/DirectionSwitch.vue";
import SearchField from "../src/ui/dictionary/SearchField.vue";

describe("direction", () => {
  it("flips both ways", () => {
    expect(flip("ru_uz")).toBe("uz_ru");
    expect(flip("uz_ru")).toBe("ru_uz");
  });

  it("names the searched and the translated language", () => {
    expect([sourceLang("ru_uz"), targetLang("ru_uz")]).toEqual(["ru", "uz"]);
    expect([sourceLang("uz_ru"), targetLang("uz_ru")]).toEqual(["uz", "ru"]);
  });

  it("accepts only known values from a link or storage", () => {
    expect(parseDirection("uz_ru")).toBe("uz_ru");
    expect(parseDirection("ru_uz")).toBe("ru_uz");
    expect(parseDirection("en_uz")).toBeNull();
    expect(parseDirection(undefined)).toBeNull();
    expect(parseDirection(["uz_ru"])).toBeNull();
  });
});

describe("DirectionSwitch", () => {
  const render = (modelValue: Direction) =>
    renderToString(createSSRApp({ render: () => h(DirectionSwitch, { modelValue }) }));

  it("is one button that says the current direction and what it does", async () => {
    const html = await render("ru_uz");
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).toContain('aria-label="Yo&#39;nalishni almashtirish. Hozir: Rus → O&#39;zbek"');
    expect(html).toContain(">RU<");
    expect(html).toContain(">UZ<");
    expect(html).toContain('aria-live="polite"');
  });

  it("follows the model value", async () => {
    const html = await render("uz_ru");
    expect(html).toMatch(/class="dir-switch uz_ru"/);
    expect(html).toContain("Hozir: O&#39;zbek → Rus");
    expect(html).toContain(">O&#39;zbek → Rus<");
  });
});

describe("SearchField", () => {
  const render = (modelValue: string) =>
    renderToString(createSSRApp({
      render: () => h(SearchField, { modelValue, placeholder: "kitob, uy…", label: "Qidirish", lang: "uz" }),
    }));

  it("has no clear button while empty", async () => {
    const html = await render("");
    expect(html).toContain('placeholder="kitob, uy…"');
    expect(html).toContain('aria-label="Qidirish"');
    expect(html).toContain('lang="uz"');
    expect(html).not.toContain("Qidiruvni tozalash");
  });

  it("offers to clear once something is typed", async () => {
    const html = await render("kit");
    expect(html).toContain('value="kit"');
    expect(html).toContain('aria-label="Qidiruvni tozalash"');
    expect(html).toMatch(/class="search-field filled"/);
  });
});
