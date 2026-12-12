import { type Locale, localeInfo, localeSchema, matchLocale } from "@estate/shared/i18n/locales";
import type { JSX } from "@solidjs/web";
import { createContext, createEffect, createMemo, createSignal } from "solid-js";
import { formatCalendarDate, formatTimestamp } from "../lib/dates.ts";
import { dictionaries, interpolate, type MessageKey } from "./dictionaries.ts";

const STORAGE_KEY = "haven.locale";

function initialLocale(): Locale {
  const saved = localeSchema.safeParse(localStorage.getItem(STORAGE_KEY));
  return saved.success ? saved.data : matchLocale(navigator.languages);
}

function createI18n() {
  const [locale, setLocale] = createSignal<Locale>(initialLocale(), { name: "locale" });

  // Keep <html lang/dir> in sync so screen readers and RTL layout follow the language.
  createEffect(locale, (current) => {
    document.documentElement.lang = current;
    document.documentElement.dir = localeInfo[current].dir;
    localStorage.setItem(STORAGE_KEY, current);
  });

  const money = createMemo(
    () =>
      new Intl.NumberFormat(locale(), {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
      }),
  );
  const number = createMemo(() => new Intl.NumberFormat(locale()));
  const list = createMemo(() => new Intl.ListFormat(locale(), { type: "conjunction" }));

  return {
    locale,
    setLocale,
    t: (key: MessageKey, params?: Record<string, string | number>) =>
      interpolate(dictionaries[locale()][key], params),
    formatMoney: (value: number) => money().format(value),
    formatNumber: (value: number) => number().format(value),
    formatList: (items: string[]) => list().format(items),
    /** A YYYY-MM-DD date, e.g. "Tomorrow, Wed, Jan 7". */
    formatDate: (isoDate: string) => formatCalendarDate(isoDate, locale()),
    /** A moment, e.g. "2:45 PM" or "Yesterday, 2:45 PM". */
    formatTimestamp: (timestamp: number) => formatTimestamp(timestamp, locale()),
  };
}

export type I18n = ReturnType<typeof createI18n>;

export const I18nContext = createContext<I18n>();

export function I18nProvider(props: { children: JSX.Element }) {
  // Created once here: a call inside the JSX prop would re-run on every read.
  const i18n = createI18n();
  return <I18nContext value={i18n}>{props.children}</I18nContext>;
}
