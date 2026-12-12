import type { Locale } from "@/content/types";

const EASTERN = "٠١٢٣٤٥٦٧٨٩";

/** Latin digits → Eastern Arabic digits. */
export const toArabicDigits = (s: string) => s.replace(/[0-9]/g, (d) => EASTERN[Number(d)]);

/** Arabic (U+0660…) and Persian (U+06F0…) digits → Latin digits. */
export const toLatinDigits = (s: string) =>
  s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));

/* Numbers are Western (0–9) in both languages (Nov 29 client revision). The locale argument is
   kept so a single switch here could bring Eastern Arabic digits back: set this to true. */
const EASTERN_IN_ARABIC = false;
const digits = (s: string, locale: Locale) => (EASTERN_IN_ARABIC && locale === "ar" ? toArabicDigits(s) : s);

/** A number with thousands separators: 12,500. */
export function formatNumber(n: number, locale: Locale): string {
  return digits(Math.round(n).toLocaleString("en-GB"), locale);
}

/** Two-digit index: 01, 02… */
export function twoDigit(n: number, locale: Locale): string {
  return digits(String(n).padStart(2, "0"), locale);
}

/** Plan figures are written without thousands separators. */
export function planFigure(n: number, locale: Locale): string {
  return digits(String(Math.round(n)), locale);
}

/** Replace {key} placeholders. */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

export const dirOf = (locale: Locale) => (locale === "ar" ? "rtl" : "ltr");

/** A path in the given language: Arabic lives at /, English at /en. */
export function localePath(path: string, locale: Locale): string {
  const clean = path === "/" ? "" : path;
  return locale === "ar" ? clean || "/" : `/en${clean}`;
}
