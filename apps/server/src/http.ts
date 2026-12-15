import { zValidator } from "@hono/zod-validator";
import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { type ZodType, z } from "zod";

export type ApiErrorCode =
  | "invalid_request"
  | "not_found"
  | "rate_limited"
  | "payload_too_large"
  | "internal_error";

/** One error shape for every endpoint: `{ error: { code, message } }`. */
export function apiError(
  c: Context,
  status: ContentfulStatusCode,
  code: ApiErrorCode,
  message: string,
) {
  return c.json({ error: { code, message } }, status);
}

export function validateJson<T extends ZodType>(schema: T) {
  return zValidator("json", schema, (result, c) => {
    if (!result.success) {
      return apiError(c, 400, "invalid_request", z.prettifyError(result.error));
    }
  });
}
