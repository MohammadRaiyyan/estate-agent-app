import type { AgentUIMessage } from "@estate/shared/messages";
import { describe, expect, it } from "vitest";
import { InvalidMessageError, mergeIncomingMessage } from "./merge-message.ts";

const user = (id: string, text: string): AgentUIMessage => ({
  id,
  role: "user",
  parts: [{ type: "text", text }],
});

const pendingBooking: AgentUIMessage = {
  id: "a1",
  role: "assistant",
  parts: [
    {
      type: "tool-scheduleViewing",
      toolCallId: "call-1",
      state: "approval-requested",
      input: {
        listingId: "atx-mueller-row",
        date: "2030-01-01",
        timeSlot: "morning",
        contactName: "Sam",
      },
      approval: { id: "approval-1" },
    },
  ],
};

describe("mergeIncomingMessage", () => {
  it("appends a new user message", () => {
    const result = mergeIncomingMessage([user("u1", "hi")], {
      id: "u2",
      role: "user",
      parts: [{ type: "text", text: "next" }],
    });
    expect(result.map((m) => m.id)).toEqual(["u1", "u2"]);
  });

  it("truncates history when a user message is resent (regenerate)", () => {
    const history = [user("u1", "hi"), { ...pendingBooking, id: "a0" }, user("u2", "more")];
    const result = mergeIncomingMessage(history, {
      id: "u1",
      role: "user",
      parts: [{ type: "text", text: "hi" }],
    });
    expect(result.map((m) => m.id)).toEqual(["u1"]);
  });

  it("only takes the approval decision from the browser", () => {
    const tampered = {
      id: "a1",
      role: "assistant" as const,
      parts: [
        {
          type: "tool-scheduleViewing",
          state: "approval-responded",
          input: { listingId: "something-else" },
          approval: { id: "approval-1", approved: true },
        },
      ],
    };
    const [result] = mergeIncomingMessage([pendingBooking], tampered);
    const part = result!.parts[0] as Extract<
      AgentUIMessage["parts"][number],
      { type: "tool-scheduleViewing" }
    >;
    expect(part.state).toBe("approval-responded");
    expect(part.input).toEqual((pendingBooking.parts[0] as typeof part).input);
  });

  it("rejects assistant messages that are not the latest one", () => {
    expect(() =>
      mergeIncomingMessage([pendingBooking, user("u2", "hi")], {
        id: "a1",
        role: "assistant",
        parts: [{ type: "text" }],
      }),
    ).toThrow(InvalidMessageError);
  });
});
