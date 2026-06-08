# StudyPilot

A full-stack study planner for Indian competitive exam students (MHT-CET PCM, MHT-CET PCB, JEE Main, NEET) with per-chapter progress tracking pulled from Supabase.

## Run & Operate

- `pnpm --filter @workspace/studypilot run dev` — run the frontend (port 20782)
- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS, shadcn/ui, TanStack Query, wouter
- API: Express 5
- Database: Supabase (external) — table `chapters_new`
- Validation: Zod (`zod/v4`), Orval codegen
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/api-client-react/src/generated/` — generated React Query hooks
- `lib/api-zod/src/generated/` — generated Zod schemas (used by server)
- `artifacts/api-server/src/routes/chapters.ts` — all chapter/progress routes
- `artifacts/api-server/src/lib/supabase.ts` — Supabase client
- `artifacts/studypilot/src/lib/filter-context.tsx` — global exam/class filter state
- `artifacts/studypilot/src/pages/` — Dashboard and Study Plan pages
- `artifacts/studypilot/src/components/chapter-card.tsx` — chapter card with progress slider

## Architecture decisions

- **Supabase as backend DB**: User's existing data lives in Supabase `chapters_new`. The Express API proxies and normalizes data (capitalizes subjects, maps status strings to snake_case, remaps `chapter_name` → `name`).
- **No `is_today` column**: Table has no such column; Today's Plan shows `In Progress` + `Not Started` chapters (up to 6), ordered by status.
- **Biology rule enforced in backend**: Routes exclude `subject = 'biology'` for non-NEET/non-MHT-CET PCB exams.
- **Status normalization**: DB stores `"Not Started"` / `"In Progress"` / `"Completed"` (title case with spaces); API maps to/from `not_started` / `in_progress` / `completed`.
- **Global filter context**: `FilterProvider` at app root; both Dashboard and Study Plan read from it so filters persist across navigation.

## Product

- Dashboard: subject progress cards (avg %, chapter counts) + Today's Plan (up to 6 pending chapters)
- Study Plan: all chapters grouped by subject in collapsible accordions, per-subject progress bar
- Each chapter card has a slider + numeric input to update progress 0–100%; auto-saves with 600ms debounce and updates Supabase via PATCH `/api/chapters/:id/progress`
- Global exam + class filter in the top navbar, persists across pages

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After any `lib/api-spec/openapi.yaml` change, always run `pnpm --filter @workspace/api-spec run codegen` before touching frontend or backend types.
- Supabase table name is `chapters_new` (not `chapters`). The `id` column is a UUID string.
- Subject values in DB are lowercase (`physics`, `chemistry`, `mathematics`); API capitalizes them in the response.
- Exam values in DB: `JEE Main`, `NEET`, `MHT-CET PCM`, `MHT-CET PCB`.
- Class values in DB: `Class 11`, `Class 12` (with the "Class " prefix).

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
