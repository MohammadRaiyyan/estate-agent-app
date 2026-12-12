import { relative } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "@hono/node-server";
import { createApp } from "../app.ts";
import { logger } from "../logger.ts";
import { createE2eModel } from "../testing/e2e-model.ts";
import { createTestDatabase, fakeEmbedder } from "../testing/helpers.ts";

const port = Number(process.env.PORT ?? 3100);
const database = await createTestDatabase();
const webDist = fileURLToPath(new URL("../../../web/dist", import.meta.url));

const app = createApp({
  db: database.db,
  model: createE2eModel(),
  embedder: fakeEmbedder,
  config: {
    sessionSecret: "e2e-session-secret-that-is-long-enough",
    appOrigin: `http://localhost:${port}`,
    secureCookies: false,
    staticRoot: relative(process.cwd(), webDist),
  },
});

serve({ fetch: app.fetch, port }, () => logger.info("e2e server listening", { port }));
