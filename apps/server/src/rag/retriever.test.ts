import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDatabase, fakeEmbedder } from "../testing/helpers.ts";
import { findHomes, listMarkets, searchKnowledge, searchListings } from "./retriever.ts";

describe("retriever", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  beforeAll(async () => {
    database = await createTestDatabase();
  });
  afterAll(() => database.close());

  it("applies hard filters and ranks by meaning", async () => {
    const results = await searchListings(
      { db: database.db, embedder: fakeEmbedder },
      { query: "fenced yard with raised garden beds", city: "austin", maxPrice: 700_000, limit: 4 },
    );
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((l) => l.city === "Austin" && l.price <= 700_000)).toBe(true);
    expect(results[0]!.id).toBe("atx-crestview-ranch");
  });

  it("returns exact matches without loosening anything", async () => {
    const result = await findHomes(
      { db: database.db, embedder: fakeEmbedder },
      { query: "family home", city: "Austin", maxPrice: 800_000, minBedrooms: 3, limit: 4 },
    );
    expect(result.relaxed).toEqual([]);
    expect(result.listings.length).toBeGreaterThan(0);
  });

  it("loosens one filter at a time until something close turns up", async () => {
    const result = await findHomes(
      { db: database.db, embedder: fakeEmbedder },
      {
        query: "house",
        city: "Denver",
        maxPrice: 600_000,
        minBedrooms: 4,
        propertyType: "house",
        limit: 4,
      },
    );
    expect(result.relaxed).toEqual(["propertyType", "minBedrooms"]);
    expect(result.listings.every((l) => l.bedrooms >= 3 && l.price <= 600_000)).toBe(true);
  });

  it("stretches the budget as a last resort, and reports nothing when nothing is close", async () => {
    const stretched = await findHomes(
      { db: database.db, embedder: fakeEmbedder },
      { query: "family house", city: "Seattle", maxPrice: 850_000, minBedrooms: 4, limit: 4 },
    );
    expect(stretched.relaxed).toEqual(["minBedrooms", "maxPrice"]);
    expect(stretched.listings.map((l) => l.id)).toEqual(["sea-columbia-city"]);

    const none = await findHomes(
      { db: database.db, embedder: fakeEmbedder },
      { query: "anything", city: "Miami", limit: 4 },
    );
    expect(none).toEqual({ listings: [], relaxed: [] });
  });

  it("summarizes the markets we cover", async () => {
    const markets = await listMarkets(database.db);
    expect(markets.map((m) => m.city)).toEqual(["Austin", "Denver", "Raleigh", "Seattle"]);
    expect(markets[0]).toMatchObject({ homes: 9, minPrice: 335_000, maxPrice: 1_340_000 });
  });

  it("finds the most relevant knowledge chunk", async () => {
    const [top] = await searchKnowledge(
      { db: database.db, embedder: fakeEmbedder },
      "what are closing costs",
    );
    expect(top?.id).toBe("kb-closing-costs");
  });
});
