import { screen } from "@testing-library/dom";
import { expect, it, vi } from "vitest";
import { installFakeApi } from "./testing/fake-api.ts";

it("mounts the app into #root", async () => {
  installFakeApi();
  const root = document.createElement("div");
  root.id = "root";
  document.body.append(root);

  vi.resetModules();
  await import("./main.tsx");
  expect(await screen.findByRole("heading", { level: 1, name: "Haven" })).toBeTruthy();
}, 20_000);
