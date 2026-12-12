import type { Locale } from "@estate/shared/i18n/locales";
import { type AgentMetadata, type AgentUIMessage, messageText } from "@estate/shared/messages";
import { chatRequestSchema, idSchema } from "@estate/shared/schemas";
import {
  createIdGenerator,
  createUIMessageStream,
  createUIMessageStreamResponse,
  toUIMessageStream,
  type UIMessageStreamWriter,
} from "ai";
import { Hono } from "hono";
import { runAgent } from "../agent/agent.ts";
import { type AgentToolSet, createAgentTools } from "../agent/tools.ts";
import { InvalidMessageError, mergeIncomingMessage } from "../chats/merge-message.ts";
import {
  claimChat,
  deleteChat,
  isChatOwner,
  listChats,
  loadMessages,
  saveMessages,
} from "../chats/repository.ts";
import { checkUserInput } from "../guardrails/input.ts";
import { apiError, validateJson } from "../http.ts";
import { listMarkets } from "../rag/retriever.ts";
import { errorFields, logger } from "../logger.ts";
import type { AppDeps, AppEnv } from "../types.ts";

const generateMessageId = createIdGenerator({ prefix: "msg", size: 16 });

const streamErrorMessage: Record<Locale, string> = {
  en: "Sorry, something went wrong. Please try again.",
  es: "Lo siento, algo salió mal. Inténtalo de nuevo.",
  ar: "عذرًا، حدث خطأ ما. يرجى المحاولة مرة أخرى.",
};

export function chatRoutes(deps: AppDeps) {
  const { db } = deps;

  return new Hono<AppEnv>()
    .get("/", async (c) => c.json({ chats: await listChats(db, c.get("sessionId")) }))

    .delete("/:chatId", async (c) => {
      const chatId = idSchema.safeParse(c.req.param("chatId"));
      if (!chatId.success) return apiError(c, 400, "invalid_request", "Invalid chat id");
      if (!(await deleteChat(db, chatId.data, c.get("sessionId")))) {
        return apiError(c, 404, "not_found", "Chat not found");
      }
      return c.body(null, 204);
    })

    .get("/:chatId", async (c) => {
      const chatId = idSchema.safeParse(c.req.param("chatId"));
      if (!chatId.success) return apiError(c, 400, "invalid_request", "Invalid chat id");

      // An unknown chat is simply empty; someone else's chat is "not found".
      const messages = await loadMessages(db, chatId.data);
      if (messages.length > 0 && !(await isChatOwner(db, chatId.data, c.get("sessionId")))) {
        return apiError(c, 404, "not_found", "Chat not found");
      }
      return c.json({ messages });
    })

    .post("/", validateJson(chatRequestSchema), async (c) => {
      const { chatId, locale, message } = c.req.valid("json");

      if (!(await claimChat(db, chatId, c.get("sessionId")))) {
        return apiError(c, 404, "not_found", "Chat not found");
      }

      let messages: AgentUIMessage[];
      try {
        messages = mergeIncomingMessage(await loadMessages(db, chatId), message);
      } catch (error) {
        if (error instanceof InvalidMessageError)
          return apiError(c, 400, "invalid_request", error.message);
        throw error;
      }

      const latest = messages.at(-1)!;
      const verdict =
        latest.role === "user" ? checkUserInput(messageText(latest), locale) : undefined;
      if (verdict?.status === "redacted") {
        messages = [
          ...messages.slice(0, -1),
          { ...latest, parts: [{ type: "text", text: verdict.text }] },
        ];
      }

      const metadata: AgentMetadata = {
        createdAt: Date.now(),
        ...(verdict && verdict.status !== "allowed" ? { guardrail: verdict.notice } : {}),
      };
      const tools = createAgentTools({ db, embedder: deps.embedder, chatId });

      const stream = createUIMessageStream<AgentUIMessage>({
        originalMessages: messages,
        generateId: generateMessageId,
        execute: async ({ writer }) => {
          if (verdict?.status === "blocked") {
            writeTextReply(writer, verdict.reply, metadata);
            return;
          }
          const result = await runAgent({
            model: deps.model,
            tools,
            messages,
            locale,
            markets: await listMarkets(db),
            abortSignal: c.req.raw.signal,
          });
          writer.merge(
            toUIMessageStream<AgentToolSet, AgentUIMessage>({
              stream: result.stream,
              tools,
              messageMetadata: ({ part }) => (part.type === "start" ? metadata : undefined),
              // Model errors are logged in runAgent; the user gets a localized, non-leaky message.
              onError: () => streamErrorMessage[locale],
            }),
          );
        },
        onEnd: async ({ messages: finalMessages }) => {
          try {
            await saveMessages(db, chatId, finalMessages);
          } catch (error) {
            logger.error("Failed to save chat", { chatId, ...errorFields(error) });
          }
        },
        onError: (error) => {
          logger.error("Agent stream failed", {
            chatId,
            requestId: c.get("requestId"),
            ...errorFields(error),
          });
          return streamErrorMessage[locale];
        },
      });

      return createUIMessageStreamResponse({ stream });
    });
}

function writeTextReply(
  writer: UIMessageStreamWriter<AgentUIMessage>,
  text: string,
  metadata: AgentMetadata,
) {
  const id = "guardrail";
  writer.write({ type: "start", messageMetadata: metadata });
  writer.write({ type: "text-start", id });
  writer.write({ type: "text-delta", id, delta: text });
  writer.write({ type: "text-end", id });
  writer.write({ type: "finish" });
}
