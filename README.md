# Haven: an AI real-estate agent

Haven is a chat app for home buyers. You describe the home you want, and an AI agent searches real listings, estimates mortgage payments, explains the buying process from cited sources, and books viewings after you confirm them. Answers stream in, and every tool result appears in the conversation as an interactive widget instead of a block of text.

![Haven home screen, light mode](docs/screenshots/01-home-light.jpg)

**Stack:** Solid 2 · UI SDK · AI SDK 7 (Gemini by default; Claude or GPT through config) · Hono 5 · Drizzle · Postgres + pgvector (Neon) · Zod 4 · Tailwind 4 · TypeScript 7 · pnpm 12 · Vitest · Playwright · oxlint/oxfmt

## Contents

- [Features](#features)
- [Architecture](#architecture)
- [How a chat turn works](#how-a-chat-turn-works)
- [Guardrails and security](#guardrails-and-security)
- [Design system](#design-system)
- [Testing](#testing)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Scripts](#scripts)
- [Deployment and CI](#deployment-and-ci)
- [Credits](#credits)

## Features

### Search homes in plain language

Ask for "family homes in Austin under $800k" and the agent turns it into a hybrid search: hard filters (city, price, bedrooms, type) in SQL and the rest of the request ranked by vector similarity. Results come back as a carousel of listing cards. If nothing matches exactly, the search loosens a filter and the card row says which one, so you never get an empty answer.

| Results                                                     | While the agent is working                                          |
| ----------------------------------------------------------- | ------------------------------------------------------------------- |
| ![Listing carousel](docs/screenshots/04-search-results.jpg) | ![Skeleton while loading](docs/screenshots/03-loading-skeleton.jpg) |

Skeletons are the same size as the real cards, so nothing jumps when the results arrive (measured layout shift is about 0.001).

### Listing details

Opening a card shows a photo gallery, the description, features and year built. **Book a viewing** and **Estimate payment** start the next step of the conversation for you.

![Listing details dialog](docs/screenshots/05-listing-details.jpg)

### Mortgage estimate

The `calculateMortgage` tool returns an interactive calculator. The sliders recalculate the payment in the browser with the same shared function the server uses, so the numbers always agree.

![Mortgage calculator](docs/screenshots/06-mortgage-estimate.jpg)

### Answers with sources

Questions about closing costs, inspections, HOAs or making an offer go through retrieval over a knowledge base. The answer cites the articles it used in a collapsible **Sources** panel.

![Knowledge answer with sources](docs/screenshots/07-knowledge-sources.jpg)

### Booking with human approval

The agent never books on its own. `scheduleViewing` is marked `needsApproval`, so the agent proposes a booking and you confirm or decline it on a card that shows the home, the day and the time.

| Confirm                                                      | Booked                                                     |
| ------------------------------------------------------------ | ---------------------------------------------------------- |
| ![Booking approval](docs/screenshots/08-booking-confirm.jpg) | ![Booking confirmed](docs/screenshots/09-booking-done.jpg) |

### Feedback, history and guardrails

- **Feedback:** every answer has thumbs up and thumbs down. Thumbs down opens an optional comment form that you can close without sending.
- **Chat history:** a drawer lists your previous chats. You can reopen one or delete it. A delete removes the chat from the list at once and puts it back if the server refuses.
- **Guardrails:** prompt-injection attempts get a polite refusal in your language without calling the model, and card or social security numbers are redacted before the model sees them.

| Feedback                                      | History (dark)                                             | Guardrail                                       |
| --------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------- |
| ![Feedback](docs/screenshots/10-feedback.jpg) | ![Chat history](docs/screenshots/11-chat-history-dark.jpg) | ![Guardrail](docs/screenshots/12-guardrail.jpg) |

### Three languages, light and dark, any screen

- **Languages:** English, Spanish and Arabic. Arabic switches the whole layout to right-to-left, and the agent replies in the language you chose.
- **Themes:** light, dark, or follow the system. The choice persists between visits.
- **Screen sizes:** the layout works from phones to wide desktops.

| Arabic (RTL)                                      | Mobile, dark                                        |
| ------------------------------------------------- | --------------------------------------------------- |
| ![Arabic RTL](docs/screenshots/13-arabic-rtl.jpg) | ![Mobile dark](docs/screenshots/14-mobile-dark.jpg) |

![Home screen, dark mode](docs/screenshots/02-home-dark.jpg)

## Architecture

```
apps/
  server/    Hono API: agent, tools, RAG, guardrails, database. Node runs the .ts directly.
  web/       Solid 2 single-page app built with Vite
packages/
  shared/    Zod schemas, tool contracts, message types, locales, mortgage math
e2e/         Playwright specs that run against the production build
```

The repository is a plain pnpm workspace. Dependency versions are defined once in the `catalog:` section of `pnpm-workspace.yaml`. The shared package is the contract between server and browser: tool inputs and outputs, message part types and API schemas are written once in Zod and imported by both sides.

### Server (`apps/server`)

| Area      | Where                  | Notes                                                                                                                                             |
| --------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Agent     | `src/agent/`           | System instructions plus four tools: `searchListings`, `searchKnowledge`, `calculateMortgage` and `scheduleViewing` (needs approval).             |
| Models    | `src/ai/models.ts`     | An AI SDK provider registry. This is the only file that knows which vendors exist.                                                                |
| Retrieval | `src/rag/retriever.ts` | Hybrid search: SQL filters, then pgvector cosine ranking. Filters are loosened step by step when nothing matches.                                 |
| Data      | `src/db/`              | Drizzle schema and migrations, applied at startup. The seed has 36 listings in Austin, Denver, Raleigh and Seattle, plus 6 buying-guide articles. |
| Chats     | `src/chats/`           | Chats and messages are stored per session. Tool approvals are merged into the stored message.                                                     |
| Routes    | `src/routes/`          | `POST /api/chat` (stream), `GET /api/chat` (history), `DELETE /api/chat/:id`, `POST /api/feedback`, `GET /api/health`.                            |

### Web (`apps/web`)

| Area      | Where                         | Notes                                                                                               |
| --------- | ----------------------------- | --------------------------------------------------------------------------------------------------- |
| Chat      | `src/lib/`, `components/chat` | A small Solid binding over the AI SDK UI message stream, so tokens update only what changed.        |
| Widgets   | `components/widgets/`         | One widget per tool, each with a loading skeleton of the same layout and an error state.            |
| App shell | `components/app/`             | Header, language and theme controls, and the chat history drawer.                                   |
| i18n      | `src/i18n/`                   | Typed dictionaries for en, es and ar. Numbers, currency, dates and lists are formatted with `Intl`. |

## How a chat turn works

1. The browser sends only its newest message to `POST /api/chat`, along with `chatId` and `locale`. Zod validates the body.
2. The server loads the chat history from the database. It never trusts history sent by the browser: apart from the new text, it accepts only tool-approval decisions.
3. Guardrails check the new text. A prompt-injection attempt gets a translated refusal without calling the model, and PII is redacted before the model sees it.
4. `runAgent` streams the model's answer. The model can call tools for up to 6 steps.
5. The UI message stream goes to the browser, where each tool part renders as its widget. When the stream ends, the conversation is saved.

In the browser, the reply stays in one stable "thinking" row from the moment you send until visible content arrives. Assistant messages with nothing to show yet are filtered out, and the message list keeps each item's identity while tokens stream in, so the reply doesn't flicker or jump.

## Guardrails and security

**Guardrails**

- **Input:** pattern checks for prompt injection and PII run before any model call (`src/guardrails/input.ts`).
- **Agent:** topic rules in the system prompt, Zod validation on every tool input, a bounded tool loop and the provider's safety filters.
- **Actions:** a booking needs your explicit approval in the UI.

**Security**

- **Sessions:** a signed, HTTP-only session cookie, and every chat belongs to one session. Reading or deleting another session's chat returns 404.
- **Headers:** a strict CSP (images only from the app itself and Wikimedia), secure headers and a CSRF origin check.
- **Requests:** a request body limit, and a per-client rate limit on `POST /api/chat` only, so browsing your history is never throttled.
- **Config:** secrets come only from the environment. Startup validates every variable and stops if a configured provider has no API key.

## Design system

- **Components:** built on [UI SDK](https://ui-sdk.dev) for Solid: ScrollArea with stick-to-end, Textarea, Select, SegmentedControl, Carousel, Slider, Collapsible, Toggle, Dialog, Drawer and Toast. Tailwind 4 handles layout and theme tokens.
- **Typography:** Fraunces for display text and Instrument Sans for body text, with Noto Naskh Arabic and Noto Sans Arabic for Arabic. All fonts are self-hosted through Fontsource.
- **Accessibility:** both themes pass axe's WCAG 2 AA checks, colour contrast included, in every state the e2e suite visits.
- **Motion:** small animations (fade, rise and a calm skeleton shimmer) that are turned off when `prefers-reduced-motion` is set.

## Testing

| Layer         | Tooling                             | What it covers                                                                                                                                                                                                                                                                             |
| ------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Server        | Vitest, PGlite + pgvector           | Runs the real Hono app against in-memory Postgres with a deterministic embedder and a scripted model: routes, ownership, guardrails, retrieval, message merging and env validation.                                                                                                        |
| Web           | Vitest, Testing Library             | Components and the whole app against a fake API: streaming, widgets, approvals, feedback, history, i18n and theme. Coverage must stay at 95% or above; it is about 99.8% of lines.                                                                                                         |
| End to end    | Playwright, axe-core                | The production build served by the real server, with a rule-based mock model. Covers search, details, mortgage, sources, booking, history, feedback, es/ar, axe checks in both themes, visual snapshots and a mobile project. A console error, page error or CSP violation fails the test. |
| Agent quality | `pnpm --filter @estate/server eval` | Runs scripted conversations against the real model and prints the transcripts for review.                                                                                                                                                                                                  |

## Getting started

Requirements: Node 24 or newer and pnpm 12.

```sh
pnpm install
cp .env.example .env     # set GOOGLE_GENERATIVE_AI_API_KEY and SESSION_SECRET
pnpm db:seed             # creates the schema and embeds the demo listings and knowledge base
pnpm dev                 # API on :3000, web on http://localhost:5173
```

You don't need a database server for local development. Without `DATABASE_URL`, data goes to an embedded Postgres (PGlite) in `apps/server/.data`. To use a hosted database, set `DATABASE_URL` to a Postgres URL that has the pgvector extension available, such as a [Neon](https://neon.tech) connection string.

## Configuration

| Variable                       | Default                          | Purpose                                                      |
| ------------------------------ | -------------------------------- | ------------------------------------------------------------ |
| `SESSION_SECRET`               | (required)                       | At least 32 random characters for signing the session cookie |
| `CHAT_MODEL`                   | `google:gemini-flash-latest`     | Chat model, as `provider:model`                              |
| `EMBEDDING_MODEL`              | `google:gemini-embedding-001`    | Embedding model (`google:` or `openai:`)                     |
| `GOOGLE_GENERATIVE_AI_API_KEY` |                                  | Required when a `google:` model is configured                |
| `ANTHROPIC_API_KEY`            |                                  | Required when an `anthropic:` model is configured            |
| `OPENAI_API_KEY`               |                                  | Required when an `openai:` model is configured               |
| `DATABASE_URL`                 | `./.data/pglite`                 | Postgres URL, a PGlite folder, or `memory://`                |
| `PORT` / `APP_ORIGIN`          | `3000` / `http://localhost:5173` | Server port and the allowed browser origin                   |

To switch models, change one variable:

```sh
CHAT_MODEL=anthropic:claude-sonnet-5-5
CHAT_MODEL=openai:gpt-5
```

If you change `EMBEDDING_MODEL`, run `pnpm db:seed` again, because vectors from different models can't be compared.

## Scripts

| Command                            | What it does                                                         |
| ---------------------------------- | -------------------------------------------------------------------- |
| `pnpm dev`                         | Runs the API and the web app with live reload                        |
| `pnpm check`                       | Lint, format check, typecheck and unit tests (the same checks as CI) |
| `pnpm e2e` / `pnpm e2e:update`     | Runs the Playwright suite / refreshes the visual snapshots           |
| `pnpm test` / `pnpm typecheck`     | Unit tests or typechecks in every package                            |
| `pnpm lint` / `pnpm format`        | oxlint / oxfmt                                                       |
| `pnpm build`                       | Builds the web app (the server needs no build)                       |
| `pnpm db:generate`                 | Creates a migration after you change `db/schema.ts`                  |
| `pnpm db:migrate` / `pnpm db:seed` | Applies migrations / loads demo data                                 |

## Deployment and CI

- **Docker:** `docker compose up --build` starts the app and Postgres with pgvector. Run `docker compose exec app node src/db/seed.ts` once to load the demo data.
- **CI** (`.github/workflows/ci.yml`) has four jobs:
  - **check:** lint, format, typecheck, unit tests and build.
  - **e2e:** Playwright in Chromium. The report is uploaded when a test fails.
  - **migrations:** applies migrations to a real pgvector Postgres and checks that the schema matches them.
  - **image:** on `main`, publishes the image to GHCR.
- **Dependabot** keeps npm packages, Actions and the base image up to date.
- **Scaling:** the rate limiter keeps its counts in memory. If you run more than one instance, move it to a shared store such as Redis.

## Credits

Listing photos come from Wikimedia Commons under Creative Commons licences. Each photo shows its author and licence on the image and links to its source page. The listings themselves are fictional demo data.
