import type { AgentUIMessage } from "@estate/shared/messages";

export function hasVisibleContent(message: Pick<AgentUIMessage, "parts">): boolean {
  return message.parts.some((part) =>
    part.type === "text" ? part.text.trim() !== "" : part.type.startsWith("tool-"),
  );
}
