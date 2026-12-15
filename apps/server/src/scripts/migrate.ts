/** Applies pending migrations. The server also does this on startup; CI uses it to verify them. */
import { logger } from "../logger.ts";
import { connectDatabase } from "../db/client.ts";

const connection = connectDatabase(process.env.DATABASE_URL ?? "./.data/pglite");
try {
  await connection.migrate();
  logger.info("Migrations applied");
} finally {
  await connection.close();
}
