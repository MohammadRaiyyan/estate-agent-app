/**
 * Test doubles: a real app on an in-memory Postgres (PGlite + pgvector),
 * a deterministic embedder and a scripted language model. No network needed.
 */
import type { LanguageModelV4StreamPart } from "@ai-sdk/provider";
import type { AgentUIMessage } from "@estate/shared/messages";
import { type LanguageModel, simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { createApp } from "../app.ts";
import { connectDatabase, type Database } from "../db/client.ts";
import { EMBEDDING_DIMENSIONS } from "../db/schema.ts";
import { seedDatabase } from "../db/seed.ts";
import type { Embedder } from "../ai/embedder.ts";

/** Bag-of-words hashing: texts sharing words get similar vectors. */
export const fakeEmbedder: Embedder = {
  embedQuery: async (text) => hashEmbed(text),
  embedDocuments: async (texts) => texts.map(hashEmbed),
};

function hashEmbed(text: string): number[] {
  const vector = Array.from({ length: EMBEDDING_DIMENSIONS }, () => 0);
  for (const word of text.toLowerCase().match(/[a-z]+/g) ?? []) {
    let hash = 0;
    for (const char of word) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    vector[hash % EMBEDDING_DIMENSIONS]! += 1;
  }
  vector[0]! += 0.01; // never an all-zero vector
  return vector;
}

/** Builds one model "turn" as the provider would stream it. */
export const modelTurn = {
  text: (text: string): LanguageModelV4StreamPart[] => [
    { type: "stream-start", warnings: [] },
    { type: "text-start", id: "t1" },
    { type: "text-delta", id: "t1", delta: text },
    { type: "text-end", id: "t1" },
    finish("stop"),
  ],
  toolCall: (toolName: string, input: unknown): LanguageModelV4StreamPart[] => [
    { type: "stream-start", warnings: [] },
    { type: "tool-call", toolCallId: `call-${toolName}`, toolName, input: JSON.stringify(input) },
    finish("tool-calls"),
  ],
};

function finish(reason: "stop" | "tool-calls"): LanguageModelV4StreamPart {
  return {
    type: "finish",
    finishReason: { unified: reason, raw: undefined },
    usage: {
      inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 },
      outputTokens: { total: 5, text: 5, reasoning: 0 },
    },
  };
}

/** A model that plays back the given turns, one per call. */
export function scriptedModel(...turns: LanguageModelV4StreamPart[][]) {
  return new MockLanguageModelV4({
    doStream: turns.map((chunks) => ({ stream: simulateReadableStream({ chunks }) })),
  });
}

export const TEST_ORIGIN = "http://localhost:5173";

/** A migrated, seeded in-memory database. Create one per test file (it takes a few seconds). */
export async function createTestDatabase(embedder: Embedder = fakeEmbedder) {
  const connection = connectDatabase("memory://");
  await connection.migrate();

  await seedDatabase(connection.db, embedder);
  return connection;
}

/** The real app wired to test doubles, plus a browser-like client that keeps its cookie. */
export function createTestClient(
  db: Database,
  model: LanguageModel = scriptedModel(modelTurn.text("Hello!")),
  embedder: Embedder = fakeEmbedder,
) {
  const app = createApp({
    db,
    model,
    embedder,
    config: { sessionSecret: "x".repeat(32), appOrigin: TEST_ORIGIN, secureCookies: false },
  });

  let cookie = "";
  async function request(path: string, init: { method?: string; body?: unknown } = {}) {
    const response = await app.request(path, {
      method: init.method ?? "GET",
      headers: { "content-type": "application/json", origin: TEST_ORIGIN, cookie },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
    const setCookie = response.headers.get("set-cookie");
    if (setCookie) cookie = setCookie.split(";")[0]!;
    return response;
  }

  /** Sends a chat message and waits for the whole stream (and the save that follows it). */
  async function chat(chatId: string, message: ReturnType<typeof userMessage>, locale = "en") {
    const response = await request("/api/chat", {
      method: "POST",
      body: { chatId, locale, message },
    });
    return { status: response.status, body: await response.text() };
  }

  async function history(chatId: string) {
    const response = await request(`/api/chat/${chatId}`);
    const json = (await response.json()) as { messages?: AgentUIMessage[] };
    return { status: response.status, messages: json.messages ?? [] };
  }

  return { app, request, chat, history };
}

export function userMessage(id: string, text: string) {
  return { id, role: "user" as const, parts: [{ type: "text", text }] };
}
