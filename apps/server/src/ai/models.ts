/**
 * The only file that knows which AI vendors exist.
 *
 * Models are chosen by config strings of the form "provider:model", e.g.
 *   CHAT_MODEL=google:gemini-flash-latest
 *   CHAT_MODEL=anthropic:claude-sonnet-5-5
 *   CHAT_MODEL=openai:gpt-5
 * The rest of the app only sees the AI SDK's `LanguageModel` / `EmbeddingModel`
 * interfaces, so swapping vendors is a config change, not a code change.
 *
 * Each provider reads its own API key from the environment:
 *   GOOGLE_GENERATIVE_AI_API_KEY, ANTHROPIC_API_KEY, OPENAI_API_KEY
 */
import { anthropic } from "@ai-sdk/anthropic";
import { google } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import { createProviderRegistry } from "ai";

const registry = createProviderRegistry({ google, anthropic, openai });

export type ProviderName = "google" | "anthropic" | "openai";
type ModelId = `${ProviderName}:${string}`;

export const providerApiKeyEnv: Record<ProviderName, string> = {
  google: "GOOGLE_GENERATIVE_AI_API_KEY",
  anthropic: "ANTHROPIC_API_KEY",
  openai: "OPENAI_API_KEY",
};

/** Providers that offer embedding models (Anthropic does not). */
export const embeddingProviders: ProviderName[] = ["google", "openai"];

export function languageModel(id: string) {
  return registry.languageModel(id as ModelId);
}

export function embeddingModel(id: string) {
  return registry.embeddingModel(id as ModelId);
}

export function providerOf(id: string): string {
  return id.split(":")[0] ?? "";
}
