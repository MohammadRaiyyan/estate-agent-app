import type { AgentUIMessage } from "@estate/shared/messages";
import type { ChatSummary, FeedbackRequest } from "@estate/shared/schemas";

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number) {
    super(`Request failed with status ${status}`);
    this.status = status;
  }
}

async function request(path: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(path, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  if (!response.ok) throw new ApiError(response.status);
  return response;
}

export async function fetchHistory(chatId: string): Promise<AgentUIMessage[]> {
  const response = await request(`/api/chat/${encodeURIComponent(chatId)}`);
  const body = (await response.json()) as { messages: AgentUIMessage[] };
  return body.messages;
}

export async function sendFeedback(feedback: FeedbackRequest): Promise<void> {
  await request("/api/feedback", { method: "POST", body: JSON.stringify(feedback) });
}

export async function fetchChats(): Promise<ChatSummary[]> {
  const response = await request("/api/chat");
  const body = (await response.json()) as { chats: ChatSummary[] };
  return body.chats;
}

export async function deleteChat(chatId: string): Promise<void> {
  await request(`/api/chat/${encodeURIComponent(chatId)}`, { method: "DELETE" });
}
