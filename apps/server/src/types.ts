import type { LanguageModel } from "ai";
import type { Database } from "./db/client.ts";
import type { Embedder } from "./ai/embedder.ts";

export type AppEnv = {
  Variables: { sessionId: string; requestId: string };
};

/** Everything the app needs from the outside world, injected so tests can fake it. */
export type AppDeps = {
  db: Database;
  model: LanguageModel;
  embedder: Embedder;
  config: {
    sessionSecret: string;
    appOrigin: string;
    secureCookies: boolean;
    /** Folder with the built web app; served in production only. */
    staticRoot?: string;
  };
};
