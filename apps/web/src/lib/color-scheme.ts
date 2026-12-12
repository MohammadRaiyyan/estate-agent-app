import { createColorScheme, createLocalStorage } from "@ui-sdk/core";

export const colorScheme = createColorScheme({
  storage: createLocalStorage("haven.colorScheme"),
  global: true,
});

export const colorSchemes = ["light", "dark", "system"] as const;
export type ColorSchemeChoice = (typeof colorSchemes)[number];
