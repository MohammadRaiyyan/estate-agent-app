import {
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  vector,
} from "drizzle-orm/pg-core";
import type { AgentMetadata, AgentUIMessage } from "@estate/shared/messages";
import type { Photo, propertyTypes, timeSlots } from "@estate/shared/schemas";

/** Gemini embeddings are requested at this size (fits pgvector's HNSW index). */
export const EMBEDDING_DIMENSIONS = 768;

const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow();

export const listings = pgTable(
  "listings",
  {
    id: text().primaryKey(),
    title: text().notNull(),
    address: text().notNull(),
    city: text().notNull(),
    price: integer().notNull(),
    bedrooms: integer().notNull(),
    bathrooms: real().notNull(),
    areaSqft: integer().notNull(),
    yearBuilt: integer().notNull(),
    propertyType: text().$type<(typeof propertyTypes)[number]>().notNull(),
    description: text().notNull(),
    features: jsonb().$type<string[]>().notNull().default([]),
    photos: jsonb().$type<Photo[]>().notNull().default([]),
    embedding: vector({ dimensions: EMBEDDING_DIMENSIONS }).notNull(),
  },
  (t) => [
    index("listings_city_idx").on(t.city),
    index("listings_embedding_idx").using("hnsw", t.embedding.op("vector_cosine_ops")),
  ],
);

/** Knowledge base for RAG: buying guides, fees, FAQs. */
export const knowledgeChunks = pgTable(
  "knowledge_chunks",
  {
    id: text().primaryKey(),
    title: text().notNull(),
    content: text().notNull(),
    embedding: vector({ dimensions: EMBEDDING_DIMENSIONS }).notNull(),
  },
  (t) => [index("knowledge_embedding_idx").using("hnsw", t.embedding.op("vector_cosine_ops"))],
);

export const chats = pgTable(
  "chats",
  {
    id: text().primaryKey(),
    sessionId: text().notNull(),
    createdAt: createdAt(),
    updatedAt: createdAt(),
  },
  (t) => [index("chats_session_idx").on(t.sessionId)],
);

/** Message ids come from the browser, so they are only unique within their chat. */
export const messages = pgTable(
  "messages",
  {
    id: text().notNull(),
    chatId: text()
      .notNull()
      .references(() => chats.id, { onDelete: "cascade" }),
    position: integer().notNull(),
    role: text().$type<AgentUIMessage["role"]>().notNull(),
    parts: jsonb().$type<AgentUIMessage["parts"]>().notNull(),
    metadata: jsonb().$type<AgentMetadata>(),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.chatId, t.id] }),
    index("messages_chat_position_idx").on(t.chatId, t.position),
  ],
);

export const feedback = pgTable(
  "feedback",
  {
    id: uuid().primaryKey().defaultRandom(),
    chatId: text()
      .notNull()
      .references(() => chats.id, { onDelete: "cascade" }),
    messageId: text().notNull(),
    rating: text().$type<"up" | "down">().notNull(),
    comment: text(),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("feedback_message_idx").on(t.chatId, t.messageId),
    foreignKey({
      columns: [t.chatId, t.messageId],
      foreignColumns: [messages.chatId, messages.id],
    }).onDelete("cascade"),
  ],
);

export const bookings = pgTable("bookings", {
  id: uuid().primaryKey().defaultRandom(),
  chatId: text()
    .notNull()
    .references(() => chats.id, { onDelete: "cascade" }),
  listingId: text()
    .notNull()
    .references(() => listings.id),
  date: text().notNull(),
  timeSlot: text().$type<(typeof timeSlots)[number]>().notNull(),
  contactName: text().notNull(),
  createdAt: createdAt(),
});
