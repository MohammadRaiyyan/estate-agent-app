import { getTableColumns, sql } from "drizzle-orm";
import type { Embedder } from "../ai/embedder.ts";
import type { Database } from "./client.ts";
import { attachPhotos } from "./photos.ts";
import { knowledgeChunks, listings } from "./schema.ts";
import { seedKnowledge, seedListings } from "./seed-data.ts";

const snakeCase = (key: string) => key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

const updateAllBut = (columns: Record<string, unknown>, key: string) =>
  Object.fromEntries(
    Object.keys(columns)
      .filter((name) => name !== key)
      .map((name) => [name, sql.raw(`excluded.${snakeCase(name)}`)]),
  );

/** Upserts the demo listings and knowledge base, so re-running applies edits. */
export async function seedDatabase(db: Database, embedder: Embedder) {
  const homes = attachPhotos(seedListings);
  const listingVectors = await embedder.embedDocuments(
    homes.map(
      (home) =>
        `${home.title}. ${home.propertyType} in ${home.address}, ${home.city}. ${home.bedrooms} bedrooms. ${home.description} ${home.features.join(", ")}`,
    ),
  );
  await db
    .insert(listings)
    .values(homes.map((home, i) => ({ ...home, embedding: listingVectors[i]! })))
    .onConflictDoUpdate({
      target: listings.id,
      set: updateAllBut(getTableColumns(listings), "id"),
    });

  const knowledgeVectors = await embedder.embedDocuments(
    seedKnowledge.map((doc) => `${doc.title}\n${doc.content}`),
  );
  await db
    .insert(knowledgeChunks)
    .values(seedKnowledge.map((doc, i) => ({ ...doc, embedding: knowledgeVectors[i]! })))
    .onConflictDoUpdate({
      target: knowledgeChunks.id,
      set: updateAllBut(getTableColumns(knowledgeChunks), "id"),
    });

  return { listings: homes.length, knowledge: seedKnowledge.length };
}
