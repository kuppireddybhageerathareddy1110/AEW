# AI Enterprise Workspace (AEW)

An all-in-one AI command center for enterprise teams — Document Q&A (RAG), SQL Analytics Agent, Meeting Summarizer, Resume Screener, Code Review, Multi-Agent Research, Workflow Automation, and Admin Dashboard.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at `/api`)
- `pnpm --filter @workspace/ai-workspace run dev` — run the frontend (port 19531, proxied at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL`, `OPENAI_API_KEY`, `SESSION_SECRET`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS v4 + shadcn/ui + wouter (routing)
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- AI: OpenAI gpt-4o-mini
- Auth: JWT in localStorage (`aew_token`), HMAC-SHA256 passwords with SESSION_SECRET
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/db/src/schema/` — all Drizzle table definitions (barrel at `index.ts`)
- `lib/api-client-react/src/generated/` — Orval-generated hooks + Zod schemas
- `lib/api-client-react/src/custom-fetch.ts` — fetch wrapper (reads `aew_token` from localStorage)
- `artifacts/api-server/src/routes/` — all Express route handlers
- `artifacts/api-server/src/lib/` — auth helpers, openai client, logger
- `artifacts/ai-workspace/src/pages/` — all frontend page components
- `artifacts/ai-workspace/src/components/layout/` — sidebar + shell layout

## Architecture decisions

- Dark-only theme (no dark/light toggle) — sets dark background as default in `:root`, no `.dark` class needed
- JSON columns (actionItems, decisions, steps, etc.) stored as TEXT in Postgres, serialized/deserialized in route handlers
- Research jobs and Workflow execution run async pipelines after returning 201
- SQL agent uses a demo schema (no real target DB) — generates plausible SQL + summary
- Documents are stored as plain text content (no file upload) — paste-based ingestion

## Product

8 AI modules accessible from sidebar:
1. **Documents** — upload/delete company documents
2. **Document Q&A** — chat interface with RAG over uploaded docs + citation sources
3. **SQL Analytics** — natural language → SQL + business summary
4. **Meeting Summarizer** — transcript → summary + action items + decisions
5. **Resume Screener** — weighted scoring (skills 40%, experience 30%, projects 20%, education 10%)
6. **Code Review** — security, performance, issues, suggestions per submission
7. **Research** — 4-phase multi-agent pipeline (research → fact-check → summarize → report)
8. **Workflow Automation** — plain English command → AI-generated steps + execution log

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Never use `@apply dark` in body — it causes Tailwind v4 unknown utility error. Theme is dark-only via `:root` variables.
- `customFetch` must be explicitly exported from `lib/api-client-react/src/index.ts` (needed for document upload).
- After adding new routes to `api-server/src/routes/`, restart the API server workflow to rebuild.
- DB JSON columns: always `JSON.stringify` before insert, `JSON.parse` after select.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
