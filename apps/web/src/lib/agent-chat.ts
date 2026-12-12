import type { Locale } from "@estate/shared/i18n/locales";
import type { AgentUIMessage } from "@estate/shared/messages";
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithApprovalResponses } from "ai";
import type { Accessor } from "solid-js";
import { fetchHistory } from "./api.ts";
import { createChat } from "./solid-chat.ts";

const CHAT_ID_KEY = "haven.chatId";

/** Chats created in this tab: known to be empty, so there is nothing to load. */
const freshChats = new Set<string>();

export function currentChatId(): string {
  return localStorage.getItem(CHAT_ID_KEY) ?? newChatId();
}

export function openChat(id: string): string {
  localStorage.setItem(CHAT_ID_KEY, id);
  return id;
}

export function newChatId(): string {
  const id = crypto.randomUUID();
  freshChats.add(id);
  localStorage.setItem(CHAT_ID_KEY, id);
  return id;
}

export type Conversation = { id: string; messages: AgentUIMessage[] };

/** A new chat is ready at once (no request, no loading state); others come from the server. */
export function loadConversation(id: string): Conversation | Promise<Conversation> {
  if (freshChats.has(id)) return { id, messages: [] };
  return fetchHistory(id).then((messages) => ({ id, messages }));
}

/**
 * Our chat, talking to POST /api/chat.
 * `locale` is an accessor so each request uses the language selected at that moment.
 */
export function createAgentChat(options: {
  chatId: string;
  messages: AgentUIMessage[];
  locale: Accessor<Locale>;
}) {
  return createChat<AgentUIMessage>({
    id: options.chatId,
    messages: options.messages,
    generateId: () => crypto.randomUUID(),
    transport: new DefaultChatTransport({
      api: "/api/chat",
      // The server owns the history, so only the newest message is sent (see ChatRequest).
      prepareSendMessagesRequest: ({ id, messages }) => ({
        body: { chatId: id, locale: options.locale(), message: messages.at(-1) },
      }),
    }),
    // After the user approves/declines a booking, continue the conversation automatically.
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  });
}

export type AgentChat = ReturnType<typeof createAgentChat>;
