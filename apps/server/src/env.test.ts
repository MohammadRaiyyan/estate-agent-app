import { describe, expect, it } from "vitest";
import { loadEnv } from "./env.ts";

const base = { SESSION_SECRET: "s".repeat(32) };

describe("loadEnv", () => {
  it("defaults to Gemini and requires its key", () => {
    expect(() => loadEnv(base)).toThrow(/GOOGLE_GENERATIVE_AI_API_KEY/);
    expect(loadEnv({ ...base, GOOGLE_GENERATIVE_AI_API_KEY: "k" }).CHAT_MODEL).toBe(
      "google:gemini-flash-latest",
    );
  });

  it("lets you swap the chat model to another vendor", () => {
    const env = loadEnv({
      ...base,
      CHAT_MODEL: "anthropic:claude-sonnet-5-5",
      ANTHROPIC_API_KEY: "a",
      GOOGLE_GENERATIVE_AI_API_KEY: "g",
    });
    expect(env.CHAT_MODEL).toBe("anthropic:claude-sonnet-5-5");
  });

  it("rejects vendors without embeddings for EMBEDDING_MODEL", () => {
    expect(() =>
      loadEnv({
        ...base,
        EMBEDDING_MODEL: "anthropic:x",
        ANTHROPIC_API_KEY: "a",
        GOOGLE_GENERATIVE_AI_API_KEY: "g",
      }),
    ).toThrow(/EMBEDDING_MODEL/);
  });
});
