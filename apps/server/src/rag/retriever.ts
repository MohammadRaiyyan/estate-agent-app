import type { Listing } from "@estate/shared/schemas";
import type {
  KnowledgeSource,
  RelaxedFilter,
  SearchListingsInput,
  SearchListingsOutput,
} from "@estate/shared/tools";
import {
  and,
  asc,
  cosineDistance,
  count,
  eq,
  getTableColumns,
  gte,
  ilike,
  lte,
  max,
  min,
  type SQL,
} from "drizzle-orm";
import type { Database } from "../db/client.ts";
import { knowledgeChunks, listings } from "../db/schema.ts";
import type { Embedder } from "../ai/embedder.ts";

export type RetrieverDeps = { db: Database; embedder: Embedder };

const { embedding: _embedding, ...listingColumns } = getTableColumns(listings);

/**
 * Hybrid search: hard filters (city, budget, bedrooms, type) narrow the
 * candidates in SQL, then semantic similarity to the buyer's wording ranks them.
 */
export async function searchListings(
  { db, embedder }: RetrieverDeps,
  input: SearchListingsInput,
): Promise<Listing[]> {
  const queryVector = await embedder.embedQuery(input.query);

  const filters: (SQL | undefined)[] = [
    input.city ? ilike(listings.city, input.city) : undefined,
    input.maxPrice !== undefined ? lte(listings.price, input.maxPrice) : undefined,
    input.minBedrooms !== undefined ? gte(listings.bedrooms, input.minBedrooms) : undefined,
    input.propertyType ? eq(listings.propertyType, input.propertyType) : undefined,
  ];

  return db
    .select(listingColumns)
    .from(listings)
    .where(and(...filters))
    .orderBy(cosineDistance(listings.embedding, queryVector))
    .limit(input.limit);
}

const BUDGET_STRETCH = 1.15;

const loosen: Record<RelaxedFilter, (input: SearchListingsInput) => SearchListingsInput> = {
  propertyType: ({ propertyType: _propertyType, ...input }) => input,
  minBedrooms: ({ minBedrooms, ...input }) =>
    minBedrooms === undefined ? input : { ...input, minBedrooms: Math.max(0, minBedrooms - 1) },
  maxPrice: ({ maxPrice, ...input }) =>
    maxPrice === undefined ? input : { ...input, maxPrice: Math.round(maxPrice * BUDGET_STRETCH) },
};

/**
 * Like searchListings, but never answers "nothing" while close matches exist:
 * it loosens one filter at a time and reports which ones it loosened.
 */
export async function findHomes(
  deps: RetrieverDeps,
  input: SearchListingsInput,
): Promise<SearchListingsOutput> {
  let current = input;
  const relaxed: RelaxedFilter[] = [];
  let homes = await searchListings(deps, current);

  for (const filter of Object.keys(loosen) as RelaxedFilter[]) {
    if (homes.length > 0) break;
    const next = loosen[filter](current);
    if (JSON.stringify(next) === JSON.stringify(current)) continue;
    current = next;
    relaxed.push(filter);
    // oxlint-disable-next-line no-await-in-loop -- each step loosens the previous one
    homes = await searchListings(deps, current);
  }
  return { listings: homes, relaxed };
}

export type Market = { city: string; homes: number; minPrice: number; maxPrice: number };

export async function listMarkets(db: Database): Promise<Market[]> {
  return db
    .select({
      city: listings.city,
      homes: count(),
      minPrice: min(listings.price).mapWith(Number),
      maxPrice: max(listings.price).mapWith(Number),
    })
    .from(listings)
    .groupBy(listings.city)
    .orderBy(asc(listings.city));
}

export async function searchKnowledge(
  { db, embedder }: RetrieverDeps,
  question: string,
  limit = 3,
): Promise<KnowledgeSource[]> {
  const queryVector = await embedder.embedQuery(question);

  return db
    .select({
      id: knowledgeChunks.id,
      title: knowledgeChunks.title,
      content: knowledgeChunks.content,
    })
    .from(knowledgeChunks)
    .orderBy(cosineDistance(knowledgeChunks.embedding, queryVector))
    .limit(limit);
}

export async function findListing(db: Database, id: string): Promise<Listing | undefined> {
  const [row] = await db.select(listingColumns).from(listings).where(eq(listings.id, id));
  return row;
}
