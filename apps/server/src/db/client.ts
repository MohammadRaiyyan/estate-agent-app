import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle as drizzlePostgres } from "drizzle-orm/node-postgres";
import { migrate as migratePostgres } from "drizzle-orm/node-postgres/migrator";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { Pool } from "pg";
import * as schema from "./schema.ts";

export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

export type DatabaseConnection = {
  db: Database;
  migrate: () => Promise<void>;
  close: () => Promise<void>;
};

const migrationsFolder = new URL("../../drizzle", import.meta.url).pathname;

/**
 * `postgres://…` connects to a real Postgres (production, CI).
 * Anything else is an embedded PGlite: a folder path for local dev,
 * or `memory://` for fast, isolated tests. Both speak the same SQL.
 */
export function connectDatabase(url: string): DatabaseConnection {
  if (/^postgres(ql)?:\/\//.test(url)) {
    const pool = new Pool({ connectionString: url, max: 10 });
    const db = drizzlePostgres({ client: pool, schema, casing: "snake_case" });
    return {
      db,
      migrate: () => migratePostgres(db, { migrationsFolder }),
      close: () => pool.end(),
    };
  }

  if (!url.includes("://")) mkdirSync(url, { recursive: true }); // a local folder
  const client = new PGlite(url, { extensions: { vector } });
  const db = drizzlePglite({ client, schema, casing: "snake_case" });
  return {
    db,
    migrate: () => migratePglite(db, { migrationsFolder }),
    close: () => client.close(),
  };
}
