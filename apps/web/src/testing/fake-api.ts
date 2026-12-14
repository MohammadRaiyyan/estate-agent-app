/**
 * A fake backend for component tests: answers the same endpoints as the
 * real server, speaking the real AI SDK UI-message stream protocol.
 */
import type { AgentUIMessage } from "@estate/shared/messages";
import type { ChatSummary } from "@estate/shared/schemas";
import { createUIMessageStreamResponse, type UIMessageChunk } from "ai";
import { vi } from "vitest";

type Reply = UIMessageChunk[] | { status: number } | ReadableStream<UIMessageChunk>;

/** Like a real network: history takes a moment, so loading states behave as in production. */
const HISTORY_LATENCY_MS = 200;

export type FakeApiOptions = {
  history?: Record<string, AgentUIMessage[]>;
  historyStatus?: number;
  replies?: Reply[];
  feedbackStatus?: number;
  chats?: ChatSummary[];
  chatsStatus?: number;
  deleteStatus?: number;
};

export type RecordedCall = { method: string; path: string; body: unknown };

export function installFakeApi(options: FakeApiOptions = {}) {
  const calls: RecordedCall[] = [];
  const replies = [...(options.replies ?? [])];
  const state = {
    historyStatus: options.historyStatus ?? 200,
    feedbackStatus: options.feedbackStatus ?? 204,
    deleteStatus: options.deleteStatus ?? 204,
    chats: [...(options.chats ?? [])],
    chatsStatus: options.chatsStatus ?? 200,
  };

  const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
    const path =
      typeof input === "string" ? input : input instanceof URL ? input.pathname : input.url;
    const method = init?.method ?? "GET";
    const body = typeof init?.body === "string" ? JSON.parse(init.body) : undefined;
    calls.push({ method, path, body });

    if (method === "GET" && path === "/api/chat") {
      await new Promise((resolve) => setTimeout(resolve, HISTORY_LATENCY_MS));
      return state.chatsStatus === 200
        ? json({ chats: state.chats })
        : json({ error: {} }, state.chatsStatus);
    }
    if (method === "DELETE" && path.startsWith("/api/chat/")) {
      if (state.deleteStatus !== 204) return json({ error: {} }, state.deleteStatus);
      const id = decodeURIComponent(path.slice("/api/chat/".length));
      state.chats = state.chats.filter((chat) => chat.id !== id);
      return new Response(null, { status: 204 });
    }
    if (method === "GET" && path.startsWith("/api/chat/")) {
      await new Promise((resolve) => setTimeout(resolve, HISTORY_LATENCY_MS));
      if (state.historyStatus !== 200) return json({ error: {} }, state.historyStatus);
      const id = decodeURIComponent(path.slice("/api/chat/".length));
      return json({ messages: options.history?.[id] ?? [] });
    }
    if (method === "POST" && path === "/api/chat") {
      const reply = replies.shift() ?? textReply("OK");
      if ("status" in reply) return json({ error: {} }, reply.status);
      const stream = reply instanceof ReadableStream ? reply : streamOf(reply);
      return createUIMessageStreamResponse({ stream });
    }
    if (method === "POST" && path === "/api/feedback") {
      return state.feedbackStatus === 204
        ? new Response(null, { status: 204 })
        : json({ error: {} }, state.feedbackStatus);
    }
    return json({ error: {} }, 404);
  });

  vi.stubGlobal("fetch", fetchMock);
  return { calls, state, fetchMock };
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function streamOf(chunks: UIMessageChunk[]) {
  return new ReadableStream<UIMessageChunk>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });
}

export function textReply(text: string, messageId = "a1"): UIMessageChunk[] {
  return [
    { type: "start", messageId },
    { type: "text-start", id: "t" },
    { type: "text-delta", id: "t", delta: text },
    { type: "text-end", id: "t" },
    { type: "finish" },
  ];
}

/** A reply that never finishes until `finish()` is called (for "streaming" states). */
export function openReply(text: string) {
  let controller!: ReadableStreamDefaultController<UIMessageChunk>;
  const stream = new ReadableStream<UIMessageChunk>({
    start(c) {
      controller = c;
      c.enqueue({ type: "start", messageId: "streaming" });
      c.enqueue({ type: "text-start", id: "t" });
      c.enqueue({ type: "text-delta", id: "t", delta: text });
    },
  });
  return {
    stream,
    finish() {
      controller.enqueue({ type: "text-end", id: "t" });
      controller.enqueue({ type: "finish" });
      controller.close();
    },
  };
}

export const userMessage = (id: string, text: string): AgentUIMessage => ({
  id,
  role: "user",
  parts: [{ type: "text", text }],
});

export const assistantMessage = (
  id: string,
  parts: AgentUIMessage["parts"],
  metadata?: AgentUIMessage["metadata"],
): AgentUIMessage => ({ id, role: "assistant", parts, ...(metadata ? { metadata } : {}) });
