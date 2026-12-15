import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vitest/config";
import { isSolidGeneratedBranch } from "./src/testing/solid-coverage.ts";

export default defineConfig({
  root: "src",
  plugins: [solid(), tailwindcss()],
  server: {
    proxy: { "/api": "http://localhost:3000" },
  },
  build: { outDir: "../dist", emptyOutDir: true },
  resolve: { conditions: ["browser", "development"] },
  // One copy of @ui-sdk/core for the app and @ui-sdk/solid in development.
  optimizeDeps: { exclude: ["@ui-sdk/core"] },
  test: {
    root: ".",
    environment: "happy-dom",
    setupFiles: ["./src/testing/setup.ts"],
    server: { deps: { inline: [/solid-js/, /@solidjs/, /solid-icons/, /@ui-sdk/] } },
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/testing/**"],
      thresholds: { lines: 95, branches: 95, functions: 95, statements: 95 },
      ignoreNode: isSolidGeneratedBranch,
    },
  },
});
