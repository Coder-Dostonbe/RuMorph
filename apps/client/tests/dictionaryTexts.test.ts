// The dictionary's own words in every language: hints must name buttons that exist.
import { describe, expect, it } from "vitest";
import en from "../src/i18n/en";
import ru from "../src/i18n/ru";
import uz from "../src/i18n/uz";

describe.each([["uz", uz], ["ru", ru], ["en", en]] as const)("%s", (_, m) => {
  it("tells an empty My words list the real name of the add button", () => {
    expect(m.dictionary.mineEmpty).toContain(m.dictionary.addToCards);
  });

  it("tells a new user on Home the real name of the add button", () => {
    expect(m.home.startHere).toContain(m.dictionary.addToCards);
  });

  it("puts the query into the no-results title", () => {
    expect(m.dictionary.noResults).toContain("{q}");
  });
});
