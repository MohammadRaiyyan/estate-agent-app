import { defineConfig } from "vitest/config";

export default defineConfig({
  // Starting an in-memory Postgres (PGlite) takes a few seconds.
  test: { environment: "node", testTimeout: 30_000, hookTimeout: 60_000 },
});
