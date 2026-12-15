import type { MiddlewareHandler } from "hono";
import { getSignedCookie, setSignedCookie } from "hono/cookie";
import type { AppEnv } from "../types.ts";

const COOKIE_NAME = "sid";
const THIRTY_DAYS = 60 * 60 * 24 * 30;

/**
 * Anonymous session: a random id in a signed, HttpOnly, SameSite=Strict cookie.
 * Chats are bound to it, so one visitor can never read another's conversation.
 */
export function session(options: { secret: string; secure: boolean }): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const existing = await getSignedCookie(c, options.secret, COOKIE_NAME);
    const sessionId = existing || crypto.randomUUID();
    c.set("sessionId", sessionId);

    await next();

    // Set the cookie after the handler, so it also lands on streamed responses.
    if (!existing) {
      await setSignedCookie(c, COOKIE_NAME, sessionId, options.secret, {
        httpOnly: true,
        secure: options.secure,
        sameSite: "Strict",
        path: "/",
        maxAge: THIRTY_DAYS,
      });
    }
  };
}
