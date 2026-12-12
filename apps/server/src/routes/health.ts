import { sql } from "drizzle-orm";
import { Hono } from "hono";
import type { AppDeps, AppEnv } from "../types.ts";

/** Liveness + database readiness, for load balancers and container orchestrators. */
export function healthRoutes({ db }: AppDeps) {
  return new Hono<AppEnv>().get("/", async (c) => {
    try {
      await db.execute(sql`select 1`);
      return c.json({ status: "ok" });
    } catch {
      return c.json({ status: "unavailable" }, 503);
    }
  });
}
