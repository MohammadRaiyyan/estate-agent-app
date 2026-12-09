import { z } from "zod";

/** Every language the app ships. Add a locale here and in src/web/i18n/dictionaries. */
export const locales = ["en", "es", "ar"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";
export const localeSchema = z.enum(locales);

export const localeInfo: Record<Locale, { name: string; dir: "ltr" | "rtl"; currency: string }> = {
  en: { name: "English", dir: "ltr", currency: "USD" },
  es: { name: "Español", dir: "ltr", currency: "USD" },
  ar: { name: "العربية", dir: "rtl", currency: "USD" },
};

/** Picks the best supported locale from an Accept-Language style list. */
export function matchLocale(candidates: readonly string[]): Locale {
  for (const candidate of candidates) {
    const base = candidate.toLowerCase().split("-")[0];
    const match = locales.find((locale) => locale === base);
    if (match) return match;
  }
  return defaultLocale;
}
