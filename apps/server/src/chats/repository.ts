import { type AgentUIMessage, messageText } from "@estate/shared/messages";
import type { ChatSummary } from "@estate/shared/schemas";
import { and, asc, desc, eq, notInArray, sql } from "drizzle-orm";
import type { Database } from "../db/client.ts";
import { chats, feedback, messages } from "../db/schema.ts";

/**
 * Creates the chat for this session if it is new.
 * Returns false when the chat id belongs to another session (never leak it).
 */
export async function claimChat(db: Database, chatId: string, sessionId: string): Promise<boolean> {
  await db.insert(chats).values({ id: chatId, sessionId }).onConflictDoNothing();
  const [chat] = await db
    .select({ sessionId: chats.sessionId })
    .from(chats)
    .where(eq(chats.id, chatId));
  return chat?.sessionId === sessionId;
}

export async function isChatOwner(
  db: Database,
  chatId: string,
  sessionId: string,
): Promise<boolean> {
  const [chat] = await db
    .select({ id: chats.id })
    .from(chats)
    .where(and(eq(chats.id, chatId), eq(chats.sessionId, sessionId)));
  return chat !== undefined;
}

export async function listChats(
  db: Database,
  sessionId: string,
  limit = 30,
): Promise<ChatSummary[]> {
  const rows = await db
    .select({ id: chats.id, updatedAt: chats.updatedAt, parts: messages.parts })
    .from(chats)
    .innerJoin(messages, and(eq(messages.chatId, chats.id), eq(messages.position, 0)))
    .where(eq(chats.sessionId, sessionId))
    .orderBy(desc(chats.updatedAt))
    .limit(limit);

  return rows.map((row) => ({
    id: row.id,
    title: messageText({ parts: row.parts }).trim().slice(0, 120),
    updatedAt: row.updatedAt.getTime(),
  }));
}

export async function deleteChat(
  db: Database,
  chatId: string,
  sessionId: string,
): Promise<boolean> {
  const deleted = await db
    .delete(chats)
    .where(and(eq(chats.id, chatId), eq(chats.sessionId, sessionId)))
    .returning({ id: chats.id });
  return deleted.length > 0;
}

export async function loadMessages(db: Database, chatId: string): Promise<AgentUIMessage[]> {
  const rows = await db
    .select()
    .from(messages)
    .where(eq(messages.chatId, chatId))
    .orderBy(asc(messages.position));

  return rows.map((row) => ({
    id: row.id,
    role: row.role,
    parts: row.parts,
    ...(row.metadata ? { metadata: row.metadata } : {}),
  }));
}

/** Makes the stored conversation exactly match `list` (upserts, and drops messages cut by a regenerate). */
export async function saveMessages(db: Database, chatId: string, list: AgentUIMessage[]) {
  if (list.length === 0) return;

  await db.transaction(async (tx) => {
    await tx.delete(messages).where(
      and(
        eq(messages.chatId, chatId),
        notInArray(
          messages.id,
          list.map((m) => m.id),
        ),
      ),
    );

    await tx
      .insert(messages)
      .values(
        list.map((message, position) => ({
          id: message.id,
          chatId,
          position,
          role: message.role,
          parts: message.parts,
          metadata: message.metadata ?? null,
        })),
      )
      .onConflictDoUpdate({
        target: [messages.chatId, messages.id],
        set: {
          position: sql`excluded.position`,
          parts: sql`excluded.parts`,
          metadata: sql`excluded.metadata`,
        },
      });

    await tx.update(chats).set({ updatedAt: new Date() }).where(eq(chats.id, chatId));
  });
}

export async function saveFeedback(
  db: Database,
  input: { chatId: string; messageId: string; rating: "up" | "down"; comment?: string | undefined },
): Promise<boolean> {
  const [message] = await db
    .select({ id: messages.id })
    .from(messages)
    .where(
      and(
        eq(messages.id, input.messageId),
        eq(messages.chatId, input.chatId),
        eq(messages.role, "assistant"),
      ),
    );
  if (!message) return false;

  const values = { rating: input.rating, comment: input.comment ?? null };
  await db
    .insert(feedback)
    .values({ chatId: input.chatId, messageId: input.messageId, ...values })
    .onConflictDoUpdate({
      target: [feedback.chatId, feedback.messageId],
      set: { ...values, createdAt: new Date() },
    });
  return true;
}
