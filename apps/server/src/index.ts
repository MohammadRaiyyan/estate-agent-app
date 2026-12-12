import { relative } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "@hono/node-server";
import { createApp } from "./app.ts";
import { connectDatabase } from "./db/client.ts";
import { loadEnv } from "./env.ts";
import { logger } from "./logger.ts";
import { createEmbedder } from "./ai/embedder.ts";
import { languageModel } from "./ai/models.ts";

const env = loadEnv();
const isProduction = env.NODE_ENV === "production";

const database = connectDatabase(env.DATABASE_URL);
await database.migrate();

const webDist = fileURLToPath(new URL("../../web/dist", import.meta.url));

const app = createApp({
  db: database.db,
  model: languageModel(env.CHAT_MODEL),
  embedder: createEmbedder(env.EMBEDDING_MODEL),
  config: {
    sessionSecret: env.SESSION_SECRET,
    appOrigin: env.APP_ORIGIN,
    secureCookies: isProduction,
    staticRoot: isProduction ? relative(process.cwd(), webDist) : undefined,
  },
});

const server = serve({ fetch: app.fetch, port: env.PORT }, ({ port }) =>
  logger.info("Server listening", { port, model: env.CHAT_MODEL }),
);

// Graceful shutdown: finish in-flight requests, then release the database.
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    logger.info("Shutting down", { signal });
    server.close(async () => {
      await database.close();
      process.exit(0);
    });
  });
}
