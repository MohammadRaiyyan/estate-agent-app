import type { ChatTransport, UIMessage, UIMessageChunk } from "ai";
import { createRoot, flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { createChat, SolidChatState } from "./solid-chat.ts";

/** A transport that answers every request with a fixed text reply. */
const echoTransport = (reply: string): ChatTransport<UIMessage> => ({
  sendMessages: async () =>
    new ReadableStream<UIMessageChunk>({
      start(controller) {
        for (const chunk of [
          { type: "start" },
          { type: "text-start", id: "t" },
          { type: "text-delta", id: "t", delta: reply },
          { type: "text-end", id: "t" },
          { type: "finish" },
        ] satisfies UIMessageChunk[]) {
          controller.enqueue(chunk);
        }
        controller.close();
      },
    }),
  reconnectToStream: async () => null,
});

describe("createChat (Solid binding)", () => {
  it("streams a reply into reactive messages and status", async () => {
    await createRoot(async (dispose) => {
      const { chat, messages, status } = createChat({ transport: echoTransport("Hi!") });

      await chat.sendMessage({ text: "Hello" });
      flush();

      expect(status()).toBe("ready");
      expect(messages().map((m) => m.role)).toEqual(["user", "assistant"]);
      expect(messages()[1]?.parts).toContainEqual(
        expect.objectContaining({ type: "text", text: "Hi!" }),
      );
      dispose();
    });
  });

  it("lets the SDK read its own writes synchronously", () => {
    // Created inside a root; written from outside it, like an event handler would.
    const { api, dispose } = createRoot((disposeRoot) => ({
      api: createChat({ transport: echoTransport("") }),
      dispose: disposeRoot,
    }));
    api.chat.messages = [{ id: "1", role: "user", parts: [] }];

    expect(api.chat.messages).toHaveLength(1); // immediately, without a flush
    flush();
    expect(api.messages()).toHaveLength(1);
    dispose();
  });
});

describe("createChat streaming updates", () => {
  it("keeps each message's identity while it streams (fine-grained updates)", async () => {
    await createRoot(async (dispose) => {
      const { chat, messages } = createChat({ transport: echoTransport("streamed") });
      await chat.sendMessage({ text: "first" });
      flush();
      const firstUserMessage = messages()[0];

      await chat.sendMessage({ text: "second" });
      flush();

      expect(messages()[0]).toBe(firstUserMessage);
      expect(messages().at(-1)?.parts.at(-1)).toMatchObject({ type: "text", text: "streamed" });
      dispose();
    });
  });

  it("replaces the last answer when regenerating", async () => {
    await createRoot(async (dispose) => {
      const { chat, messages } = createChat({ transport: echoTransport("again") });
      await chat.sendMessage({ text: "hello" });
      const firstAnswerId = chat.messages.at(-1)?.id;

      await chat.regenerate();
      flush();

      expect(messages()).toHaveLength(2);
      expect(messages().at(-1)?.id).not.toBe(firstAnswerId);
      dispose();
    });
  });
});

describe("SolidChatState", () => {
  it("implements the whole ChatState contract, including popMessage", () => {
    const state = createRoot(() => new SolidChatState<UIMessage>([]));
    state.pushMessage({ id: "1", role: "user", parts: [] });
    state.pushMessage({ id: "2", role: "assistant", parts: [] });
    state.popMessage();
    flush();

    expect(state.view.messages.map((m) => m.id)).toEqual(["1"]);
  });
});
