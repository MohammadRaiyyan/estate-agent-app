import { describe, expect, it } from "vitest";
import { toInlineSegments, toTextBlocks } from "./text-blocks.ts";

describe("toTextBlocks", () => {
  it("groups paragraphs and bullet lists", () => {
    expect(toTextBlocks("Here are options:\n- One\n- Two\n\nAnything else?")).toEqual([
      { type: "paragraph", text: "Here are options:" },
      { type: "list", items: ["One", "Two"] },
      { type: "paragraph", text: "Anything else?" },
    ]);
  });
});

describe("toInlineSegments", () => {
  it("marks bold text", () => {
    expect(toInlineSegments("a **b** c")).toEqual([
      { text: "a ", bold: false },
      { text: "b", bold: true },
      { text: " c", bold: false },
    ]);
  });
});
