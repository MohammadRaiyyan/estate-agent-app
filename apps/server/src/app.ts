import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { csrf } from "hono/csrf";
import { HTTPException } from "hono/http-exception";
import { requestId } from "hono/request-id";
import { secureHeaders } from "hono/secure-headers";
import { apiError } from "./http.ts";
import { errorFields, logger } from "./logger.ts";
import { rateLimit } from "./middleware/rate-limit.ts";
import { requestLogger } from "./middleware/request-logger.ts";
import { session } from "./middleware/session.ts";
import { chatRoutes } from "./routes/chat.ts";
import { feedbackRoutes } from "./routes/feedback.ts";
import { healthRoutes } from "./routes/health.ts";
import type { AppDeps, AppEnv } from "./types.ts";

export function createApp(deps: AppDeps) {
  const { config } = deps;
  const app = new Hono<AppEnv>();

  app.use(requestId());
  app.use(requestLogger());
  app.use(
    secureHeaders({
      contentSecurityPolicy: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        // UI SDK positions popups, sliders and sheets with inline styles; scripts stay strict.
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "https://upload.wikimedia.org"],
        connectSrc: ["'self'"],
        frameAncestors: ["'none'"],
      },
    }),
  );

  app.use("/api/*", csrf({ origin: config.appOrigin }));
  app.use(
    "/api/*",
    bodyLimit({
      maxSize: 64 * 1024,
      onError: (c) => apiError(c, 413, "payload_too_large", "Request body is too large"),
    }),
  );
  app.use("/api/*", session({ secret: config.sessionSecret, secure: config.secureCookies }));

  // Model calls cost money: limit them per client (IP when behind a trusted proxy, else session).
  app.on(
    "POST",
    "/api/chat",
    rateLimit({
      limit: 20,
      windowMs: 60_000,
      key: (c) => c.req.header("x-forwarded-for")?.split(",")[0]?.trim() || c.get("sessionId"),
    }),
  );

  app.route("/api/health", healthRoutes(deps));
  app.route("/api/chat", chatRoutes(deps));
  app.route("/api/feedback", feedbackRoutes(deps));
  app.all("/api/*", (c) => apiError(c, 404, "not_found", "Route not found"));

  if (config.staticRoot) {
    app.use("/*", serveStatic({ root: config.staticRoot }));
    app.get("*", serveStatic({ root: config.staticRoot, path: "index.html" })); // SPA fallback
  }

  app.onError((error, c) => {
    if (error instanceof HTTPException) return error.getResponse();
    logger.error("Unhandled error", { requestId: c.get("requestId"), ...errorFields(error) });
    return apiError(c, 500, "internal_error", "Something went wrong");
  });

  return app;
}
