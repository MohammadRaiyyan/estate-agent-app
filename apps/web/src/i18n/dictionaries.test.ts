import { describe, expect, it } from "vitest";
import { dictionaries, interpolate } from "./dictionaries.ts";

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).toSorted();

describe("dictionaries", () => {
  it("uses the same placeholders in every language", () => {
    for (const [locale, dictionary] of Object.entries(dictionaries)) {
      for (const [key, english] of Object.entries(dictionaries.en)) {
        const translated = dictionary[key as keyof typeof dictionary];
        expect(placeholders(translated), `${locale}: ${key}`).toEqual(placeholders(english));
      }
    }
  });

  it("interpolates parameters and leaves unknown ones untouched", () => {
    expect(interpolate("{count} bd, {x}", { count: 3 })).toBe("3 bd, {x}");
  });
});
