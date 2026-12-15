import type { Context, MiddlewareHandler } from "hono";
import { apiError } from "../http.ts";
import type { AppEnv } from "../types.ts";

type Options = {
  limit: number;
  windowMs: number;
  key: (c: Context<AppEnv>) => string;
};

/**
 * Fixed-window, in-memory limiter. Good for a single instance; when running
 * several replicas, back it with a shared store such as Redis.
 */
export function rateLimit({ limit, windowMs, key }: Options): MiddlewareHandler<AppEnv> {
  const windows = new Map<string, { count: number; resetAt: number }>();

  return async (c, next) => {
    const now = Date.now();
    const id = key(c);

    let window = windows.get(id);
    if (!window || window.resetAt <= now) {
      window = { count: 0, resetAt: now + windowMs };
      windows.set(id, window);
    }
    window.count += 1;

    if (windows.size > 10_000) {
      for (const [k, w] of windows) if (w.resetAt <= now) windows.delete(k);
    }

    c.header("RateLimit-Limit", String(limit));
    c.header("RateLimit-Remaining", String(Math.max(0, limit - window.count)));

    if (window.count > limit) {
      c.header("Retry-After", String(Math.ceil((window.resetAt - now) / 1000)));
      return apiError(c, 429, "rate_limited", "Too many requests. Please wait a moment.");
    }
    await next();
  };
}
