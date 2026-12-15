import { createEmbedder } from "../ai/embedder.ts";
import { connectDatabase } from "../db/client.ts";
import { seedDatabase } from "../db/seed.ts";
import { loadEnv } from "../env.ts";
import { logger } from "../logger.ts";

const env = loadEnv();
const connection = connectDatabase(env.DATABASE_URL);
try {
  await connection.migrate();
  logger.info(
    "Seed complete",
    await seedDatabase(connection.db, createEmbedder(env.EMBEDDING_MODEL)),
  );
} finally {
  await connection.close();
}
