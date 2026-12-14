import { afterEach, beforeEach, vi } from "vitest";
import { cleanupRenders } from "./render.tsx";
import { isUiSdkTimingAdvice } from "./ui-sdk-advice.ts";

/**
 * Any console warning or error fails the test. Solid's dev diagnostics are
 * reported this way, and the Solid guides say: fix the cause, never ignore it.
 * Tests that expect an error must opt in with `allowConsole()`.
 */
let consoleAllowed = false;
export const allowConsole = () => {
  consoleAllowed = true;
};

// Like Chrome: scroll methods return a promise.
Element.prototype.scrollTo = function () {
  return Promise.resolve();
} as typeof Element.prototype.scrollTo;

beforeEach(() => {
  consoleAllowed = false;
  for (const method of ["warn", "error"] as const) {
    vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
      if (!consoleAllowed && !isUiSdkTimingAdvice(String(args[0])))
        throw new Error(`Unexpected console.${method}: ${args.map(String).join(" ")}`);
    });
  }
});

afterEach(() => {
  cleanupRenders();
  localStorage.clear();
  document.documentElement.removeAttribute("dir");
  document.documentElement.removeAttribute("lang");
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
