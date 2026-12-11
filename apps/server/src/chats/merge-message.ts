import type { AgentPart, AgentUIMessage } from "@estate/shared/messages";
import type { ChatRequest } from "@estate/shared/schemas";
import { isToolUIPart } from "ai";
import { z } from "zod";

type IncomingMessage = ChatRequest["message"];

export class InvalidMessageError extends Error {}

/**
 * Combines the stored history with the one message the browser sent.
 *
 * - A new user message is appended.
 * - A user message that already exists (edit / regenerate) replaces the
 *   history from that point on.
 * - An assistant message may only answer pending tool approvals. Only the
 *   approve/deny decision is taken from the browser; everything else comes
 *   from the server's copy, so tool inputs/outputs cannot be tampered with.
 */
export function mergeIncomingMessage(
  history: AgentUIMessage[],
  incoming: IncomingMessage,
): AgentUIMessage[] {
  if (incoming.role === "user") {
    const existing = history.findIndex((m) => m.id === incoming.id);
    const kept = existing === -1 ? history : history.slice(0, existing);
    return [
      ...kept,
      {
        id: incoming.id,
        role: "user",
        parts: userTextParts(incoming),
        metadata: { createdAt: Date.now() },
      },
    ];
  }

  const last = history.at(-1);
  if (!last || last.id !== incoming.id || last.role !== "assistant") {
    throw new InvalidMessageError("Assistant messages can only answer the latest pending approval");
  }
  return [...history.slice(0, -1), applyApprovalResponses(last, incoming)];
}

const textPartSchema = z.object({ type: z.literal("text"), text: z.string() });

/** Users can only send text. Anything else in the payload is dropped. */
function userTextParts(incoming: IncomingMessage): AgentUIMessage["parts"] {
  const parts = incoming.parts.flatMap((part) => {
    const parsed = textPartSchema.safeParse(part);
    return parsed.success ? [{ type: "text" as const, text: parsed.data.text }] : [];
  });
  if (parts.length === 0) throw new InvalidMessageError("A user message needs text");
  return parts;
}

const approvalResponseSchema = z.object({
  approval: z.object({
    id: z.string(),
    approved: z.boolean(),
    reason: z.string().max(500).optional(),
  }),
});

function applyApprovalResponses(stored: AgentUIMessage, incoming: IncomingMessage): AgentUIMessage {
  const responses = new Map(
    incoming.parts.flatMap((part) => {
      const parsed = approvalResponseSchema.safeParse(part);
      return parsed.success ? [[parsed.data.approval.id, parsed.data.approval] as const] : [];
    }),
  );

  const parts = stored.parts.map((part): AgentPart => {
    if (!isToolUIPart(part) || part.state !== "approval-requested") return part;
    const response = responses.get(part.approval.id);
    if (!response) return part;
    return {
      ...part,
      state: "approval-responded",
      approval: { ...part.approval, approved: response.approved, reason: response.reason },
    } as AgentPart;
  });

  return { ...stored, parts };
}
