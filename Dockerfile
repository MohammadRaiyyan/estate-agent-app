# syntax=docker/dockerfile:1

# ---- Base: Node + pnpm ---------------------------------------------------------
FROM node:26-slim AS base
RUN npm install --global pnpm@12.29.0
WORKDIR /app
# Manifests first, so dependency layers are cached until they change.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/

# ---- Build the web app -----------------------------------------------------------
FROM base AS build
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm --filter @estate/web build

# ---- Runtime: server + its production dependencies only ---------------------------
FROM base AS runtime
ENV NODE_ENV=production PORT=3000
RUN pnpm install --frozen-lockfile --prod --filter "@estate/server..."
COPY packages/shared/src packages/shared/src
COPY apps/server/src apps/server/src
COPY apps/server/drizzle apps/server/drizzle
COPY --from=build /app/apps/web/dist apps/web/dist

USER node
WORKDIR /app/apps/server
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD node -e "fetch('http://localhost:3000/api/health').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
# Node runs TypeScript directly (type stripping); there is no server build step.
CMD ["node", "src/index.ts"]
