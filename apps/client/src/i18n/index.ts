import { computed, ref } from "vue";
import en from "./en";
import ru from "./ru";
import uz, { type Messages } from "./uz";

export const locales = ["uz", "ru", "en"] as const;
export type Locale = (typeof locales)[number];
export const localeNames: Record<Locale, string> = { uz: "O'zbekcha", ru: "Русский", en: "English" };

const catalogs: Record<Locale, Messages> = { uz, ru, en };

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

/** The interface language. The settings store loads and saves it. */
export const locale = ref<Locale>("uz");

export const messages = computed<Messages>(() => catalogs[locale.value]);

export function useI18n() {
  return messages;
}

/** Fills {name} placeholders: format("Hi {name}", { name: "Doston" }). */
export function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}

export type { Messages };

// Dates are written from the catalogs' own month and weekday names: the WebView's ICU data has no
// Uzbek, so toLocaleDateString("uz-Latn-UZ") gives "2026 M12".
const dayOf = (date: Date | string): Date => (typeof date === "string" ? new Date(`${date.slice(0, 10)}T12:00:00`) : date);
const fields = (date: Date | string, short: boolean) => {
  const d = dayOf(date);
  const names = messages.value.dates;
  return { day: d.getDate(), month: (short ? names.monthsShort : names.months)[d.getMonth()]!, weekday: names.weekdays[(d.getDay() + 6) % 7]! };
};

/** "2-dekabr, chorshanba". A string is read as a local calendar day (YYYY-MM-DD…). */
export function longDate(date: Date | string): string {
  return format(messages.value.dates.long, fields(date, false));
}

/** "2-dek". */
export function shortDate(date: Date | string): string {
  return format(messages.value.dates.short, fields(date, true));
}

/** "Dekabr 2026" (`month` 0–11). */
export function monthYear(year: number, month: number): string {
  const names = messages.value.dates;
  return format(names.monthYear, { month: names.monthsStandalone[month]!, year });
}

/** BCP 47 tag for dates and numbers in the interface language. */
export function dateLocale(): string {
  return { uz: "uz-Latn-UZ", ru: "ru-RU", en: "en-GB" }[locale.value];
}
