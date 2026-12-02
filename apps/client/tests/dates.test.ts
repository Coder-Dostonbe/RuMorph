// Dates written from the catalogs' own names (src/i18n/index.ts): the WebView has no Uzbek ICU data.
import { afterEach, describe, expect, it } from "vitest";
import { locale, longDate, monthYear, shortDate } from "../src/i18n";

describe("dates", () => {
  afterEach(() => {
    locale.value = "uz";
  });

  it("writes Uzbek dates without ICU", () => {
    expect(longDate("2026-12-02")).toBe("2-dekabr, chorshanba");
    expect(shortDate("2026-01-05")).toBe("5-yan");
    expect(longDate("2026-11-29")).toBe("29-noyabr, yakshanba");
  });

  it("writes Russian and English dates", () => {
    locale.value = "ru";
    expect(longDate("2026-12-02")).toBe("2 декабря, среда");
    locale.value = "en";
    expect(longDate("2026-12-02")).toBe("Wednesday, 2 December");
    expect(shortDate("2026-03-14")).toBe("14 Mar");
  });

  it("names a month with its year, in the standalone form", () => {
    expect(monthYear(2026, 11)).toBe("Dekabr 2026");
    locale.value = "ru";
    expect(monthYear(2026, 11)).toBe("Декабрь 2026");
  });

  it("reads a timestamp string as its calendar day", () => {
    expect(longDate("2026-12-02T23:30:00Z")).toBe("2-dekabr, chorshanba");
  });
});
