import { z } from "zod";
import {
  embeddingProviders,
  type ProviderName,
  providerApiKeyEnv,
  providerOf,
} from "./ai/models.ts";

const modelId = z
  .string()
  .regex(
    /^(google|anthropic|openai):.+$/,
    'Use "provider:model", e.g. "google:gemini-flash-latest"',
  );

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().default(3000),
    APP_ORIGIN: z.url().default("http://localhost:5173"),
    CHAT_MODEL: modelId.default("google:gemini-flash-latest"),
    EMBEDDING_MODEL: modelId.default("google:gemini-embedding-001"),
    GOOGLE_GENERATIVE_AI_API_KEY: z.string().optional(),
    ANTHROPIC_API_KEY: z.string().optional(),
    OPENAI_API_KEY: z.string().optional(),
    DATABASE_URL: z.string().default("./.data/pglite"),
    SESSION_SECRET: z.string().min(32, "Use at least 32 random characters"),
  })
  .superRefine((env, ctx) => {
    if (!embeddingProviders.includes(providerOf(env.EMBEDDING_MODEL) as ProviderName)) {
      ctx.addIssue({
        code: "custom",
        path: ["EMBEDDING_MODEL"],
        message: "Use a google: or openai: embedding model",
      });
    }
    // Whichever vendors are configured, their API keys must be present.
    for (const key of ["CHAT_MODEL", "EMBEDDING_MODEL"] as const) {
      const keyName = providerApiKeyEnv[providerOf(env[key]) as ProviderName] as keyof typeof env;
      if (!env[keyName])
        ctx.addIssue({ code: "custom", path: [keyName], message: `Required by ${key}` });
    }
  });

export type Env = z.infer<typeof envSchema>;

/** Validates configuration once at startup so misconfiguration fails fast and loudly. */
export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid environment:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
