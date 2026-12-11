import type { GoogleLanguageModelOptions } from "@ai-sdk/google";
import type { Locale } from "@estate/shared/i18n/locales";
import type { AgentUIMessage } from "@estate/shared/messages";
import {
  convertToModelMessages,
  type LanguageModel,
  smoothStream,
  stepCountIs,
  streamText,
} from "ai";
import { errorFields, logger } from "../logger.ts";
import { buildInstructions } from "./instructions.ts";
import type { Market } from "../rag/retriever.ts";
import type { AgentToolSet } from "./tools.ts";

export type RunAgentOptions = {
  model: LanguageModel;
  tools: AgentToolSet;
  messages: AgentUIMessage[];
  locale: Locale;
  markets: Market[];
  abortSignal?: AbortSignal;
};

/**
 * Gemini's built-in safety filters, one layer of the guardrails.
 * Provider options are keyed by vendor, so other models simply ignore this.
 */
const googleOptions = {
  // A chat turn is a few tool calls and a short answer; deeper thinking only adds seconds.
  thinkingConfig: { thinkingLevel: "low" },
  safetySettings: [
    { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
    { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
    { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
    { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
  ],
} satisfies GoogleLanguageModelOptions;

export async function runAgent({
  model,
  tools,
  messages,
  locale,
  markets,
  abortSignal,
}: RunAgentOptions) {
  return streamText({
    model,
    tools,
    instructions: buildInstructions({
      locale,
      markets,
      today: new Date().toISOString().slice(0, 10),
    }),
    messages: await convertToModelMessages(messages, { tools }),
    stopWhen: stepCountIs(6),
    maxOutputTokens: 1500,
    temperature: 0.3,
    abortSignal,
    providerOptions: { google: googleOptions },
    experimental_transform: smoothStream({ chunking: "word" }),
    onError: ({ error }) => logger.error("Model call failed", errorFields(error)),
  });
}
