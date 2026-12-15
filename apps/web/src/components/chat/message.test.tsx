import type { AgentUIMessage } from "@estate/shared/messages";
import { screen } from "@testing-library/dom";
import { describe, expect, it } from "vitest";
import { assistantMessage, userMessage } from "../../testing/fake-api.ts";
import { renderWithChat } from "../../testing/render.tsx";
import { allowConsole } from "../../testing/setup.ts";
import { Message } from "./message.tsx";

const show = (message: AgentUIMessage, isStreaming = false) =>
  renderWithChat(() => <Message message={message} chatId="c1" isStreaming={isStreaming} />);

describe("Message", () => {
  it("formats text with paragraphs, lists and bold", () => {
    show(assistantMessage("a1", [{ type: "text", text: "Top picks:\n- **Oak St**\n- Elm St" }]));
    expect(screen.getByText("Top picks:").tagName).toBe("P");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("Oak St").tagName).toBe("STRONG");
  });

  it("shows when it was sent, in words", () => {
    const now = new Date();
    now.setHours(9, 5, 0, 0);
    show({ ...userMessage("u1", "Hi"), metadata: { createdAt: now.getTime() } });
    const time = screen.getByText("9:05 AM");
    expect(time.getAttribute("datetime")).toBe(now.toISOString());
  });

  it("offers feedback only on finished assistant answers", () => {
    show(assistantMessage("a1", [{ type: "text", text: "Done" }]));
    expect(screen.getByRole("button", { name: "Helpful" })).toBeTruthy();
  });

  it("hides feedback while the answer is still streaming", () => {
    show(assistantMessage("a1", [{ type: "text", text: "Typing" }]), true);
    expect(screen.queryByRole("button", { name: "Helpful" })).toBeNull();
  });

  it("explains a blocked request", () => {
    show(
      assistantMessage("a1", [{ type: "text", text: "I can't help with that." }], {
        guardrail: { action: "blocked", reason: "prompt-injection" },
      }),
    );
    expect(screen.getByRole("note").textContent).toBe(
      "This request was blocked by our safety rules.",
    );
  });

  it("explains a redacted request", () => {
    show({
      ...userMessage("u1", "My card is [redacted]"),
      metadata: { guardrail: { action: "redacted", reason: "card number" } },
    });
    expect(screen.getByRole("note").textContent).toBe(
      "We removed sensitive information (card number) from your message.",
    );
  });

  it("renders nothing for parts without a renderer", () => {
    show(assistantMessage("a1", [{ type: "step-start" }, { type: "text", text: "Hello" }]));
    expect(screen.getByRole("article").textContent).toContain("Hello");
  });

  it("contains a broken part so the rest of the message still shows", () => {
    allowConsole();
    const broken = {
      type: "tool-searchListings",
      toolCallId: "call-1",
      state: "output-available",
      input: { query: "x", limit: 4 },
      output: {}, // malformed: no listings
    } as unknown as AgentUIMessage["parts"][number];
    show(assistantMessage("a1", [broken, { type: "text", text: "Still here" }]));

    expect(screen.getByText("This part of the answer couldn't be displayed.")).toBeTruthy();
    expect(screen.getByText("Still here")).toBeTruthy();
  });
});
