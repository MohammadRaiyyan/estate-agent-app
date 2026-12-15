import { embed, embedMany, type EmbeddingModel } from "ai";
import { EMBEDDING_DIMENSIONS } from "../db/schema.ts";
import { embeddingModel } from "./models.ts";

/** Turns text into vectors. An interface, so tests can swap in a fake without network calls. */
export type Embedder = {
  embedQuery: (text: string) => Promise<number[]>;
  embedDocuments: (texts: string[]) => Promise<number[][]>;
};

/**
 * Works with any embedding provider in the registry. Each provider reads only
 * its own options key, so we pass the vector size to all of them.
 * Changing the embedding model means re-running `pnpm db:seed`.
 */
const options = (task: "RETRIEVAL_QUERY" | "RETRIEVAL_DOCUMENT") => ({
  google: { outputDimensionality: EMBEDDING_DIMENSIONS, taskType: task },
  openai: { dimensions: EMBEDDING_DIMENSIONS },
});

export function createEmbedder(modelId: string): Embedder {
  const model: EmbeddingModel = embeddingModel(modelId);

  return {
    async embedQuery(text) {
      const { embedding } = await embed({
        model,
        value: text,
        providerOptions: options("RETRIEVAL_QUERY"),
      });
      return embedding;
    },
    async embedDocuments(texts) {
      const { embeddings } = await embedMany({
        model,
        values: texts,
        providerOptions: options("RETRIEVAL_DOCUMENT"),
      });
      return embeddings;
    },
  };
}
