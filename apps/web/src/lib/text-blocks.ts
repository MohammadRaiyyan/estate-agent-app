/**
 * Tiny, safe formatter for model text: paragraphs, bullet lists and **bold**.
 * It produces data, not HTML, so nothing from the model is ever injected as markup.
 */
export type TextBlock = { type: "paragraph"; text: string } | { type: "list"; items: string[] };

const BULLET = /^\s*(?:[-*•]|\d+[.)])\s+/;

export function toTextBlocks(text: string): TextBlock[] {
  const blocks: TextBlock[] = [];
  for (const line of text.split("\n")) {
    const last = blocks.at(-1);
    if (line.trim() === "") {
      blocks.push({ type: "paragraph", text: "" });
    } else if (BULLET.test(line)) {
      const item = line.replace(BULLET, "");
      if (last?.type === "list") last.items.push(item);
      else blocks.push({ type: "list", items: [item] });
    } else if (last?.type === "paragraph" && last.text !== "") {
      last.text += `\n${line}`;
    } else {
      blocks.push({ type: "paragraph", text: line });
    }
  }
  return blocks.filter((block) => block.type === "list" || block.text !== "");
}

/** Splits "a **b** c" into [{ text: "a " }, { text: "b", bold: true }, { text: " c" }]. */
export function toInlineSegments(text: string): { text: string; bold: boolean }[] {
  return text
    .split(/(\*\*[^*]+\*\*)/g)
    .filter(Boolean)
    .map((segment) =>
      segment.startsWith("**") && segment.endsWith("**")
        ? { text: segment.slice(2, -2), bold: true }
        : { text: segment, bold: false },
    );
}
