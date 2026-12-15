import { feedbackRequestSchema } from "@estate/shared/schemas";
import { Hono } from "hono";
import { isChatOwner, saveFeedback } from "../chats/repository.ts";
import { apiError, validateJson } from "../http.ts";
import type { AppDeps, AppEnv } from "../types.ts";

export function feedbackRoutes({ db }: AppDeps) {
  return new Hono<AppEnv>().post("/", validateJson(feedbackRequestSchema), async (c) => {
    const input = c.req.valid("json");

    const saved =
      (await isChatOwner(db, input.chatId, c.get("sessionId"))) && (await saveFeedback(db, input));
    if (!saved) return apiError(c, 404, "not_found", "Message not found");

    return c.body(null, 204);
  });
}
