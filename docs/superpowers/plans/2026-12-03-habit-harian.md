# Habit Harian Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A daily habit card on the student dashboard (streak, saves, week dots, 3-item checklist), a habit intro in onboarding, and honest habit copy on the landing page.

**Architecture:** One read-only endpoint `GET /habit/today` derives three booleans from existing tables using the Jakarta day already used by streak. The web card combines it with `GET /streak` and `subtest.content.recent`. No migration.

**Tech Stack:** oRPC + Drizzle (Postgres), TanStack Start/Query, Tailwind, bun test.

**Spec:** `docs/superpowers/specs/2026-12-03-habit-harian-design.md`

## Global Constraints

- No schema change, no migration.
- Day boundary: Asia/Jakarta, via `getJakartaDayNumber` / `jakartaDayNumberToDate` in `packages/api/src/routers/streak/logic.ts`.
- If `habit.today` fails (API not yet deployed), the card renders nothing; the dashboard stays usable.
- Reading Habits and Mabok Vocab are described as community (WA/Discord) programs, never as app features.
- Copy in Indonesian, casual, no em dashes.

## Review Focus

- A student who completed Brain Gym yesterday at 23:50 WIB sees it unchecked today (Jakarta day, not UTC).
- A student with no recent material: the material and practice rows link to `/classes`, not a broken link.
- A free student whose last viewed material is premium-locked: link still goes to the class page, which already shows the premium gate.
- Old API (no `/habit/today`): card hidden, no error screen.
- Narrow phones (320 px): week dots and checklist fit without horizontal scroll.

---

### Task 1: `GET /habit/today`

**Files:**
- Create: `packages/api/src/routers/habit/index.ts`
- Modify: `packages/api/src/routers/index.ts` (register `habit: habitRouter`, add to the `appRouter` type)
- Test: in-memory Postgres check (temporary, not committed) plus a unit test `packages/api/src/routers/habit/day.test.ts`

**Interfaces:**
- Produces: `habitRouter.today` → `{ brainGym: boolean; material: boolean; practice: boolean }`
- Produces: `startOfJakartaDay(now: Date): Date` in `packages/api/src/routers/habit/day.ts`

- [ ] Step 1: test `startOfJakartaDay(new Date("2026-12-03T16:59:00Z"))` equals `2026-12-02T17:00:00Z` and `…T17:00:00Z` maps to itself.
- [ ] Step 2: run `bun test packages/api/src/routers/habit` → FAIL.
- [ ] Step 3: implement with `jakartaDayNumberToDate(getJakartaDayNumber(now))`.
- [ ] Step 4: endpoint (authed, path `/habit/today`, GET). `brainGym`: `user.lastCompletedFlashcardAt >= start`. `material`: exists `user_progress` for the user with `(video_completed or note_completed) and updated_at >= start`. `practice`: exists `content_practice_answer` for the user with `answered_at >= start`.
- [ ] Step 5: in-memory Postgres check from all migrations: yesterday-23:50-WIB activity → false, today → true, other user's rows ignored.
- [ ] Step 6: type check, commit.

### Task 2: Dashboard card

**Files:**
- Create: `apps/web/src/routes/_authenticated/-components/habit-today.tsx`
- Create: `apps/web/src/routes/_authenticated/-components/habit-today-logic.ts` + `.test.ts`
- Modify: `apps/web/src/routes/_authenticated/dashboard/index.tsx` (above `UserProgress`)

**Interfaces:**
- Consumes: `orpc.habit.today`, `orpc.streak.get`, `orpc.subtest.content.recent`
- Produces: `habitItems(status, recent)` → `Array<{ key: "brainGym" | "material" | "practice"; label: string; done: boolean; to: string }>`

- [ ] Step 1: tests: no recent content → material and practice `to` is `/classes`; with recent content → `/classes/{shortName}/{contentId}` and `…/latihan-soal`; brainGym `to` is `/dashboard/flashcard`; `done` mirrors status.
- [ ] Step 2: FAIL, implement, PASS.
- [ ] Step 3: card: streak count, saves left of max, 7 week dots (Mon-first `weekDays`, today highlighted), checklist with "x/3", a short message at 3/3. Hidden when `habit.today` errors (`retry: false`).
- [ ] Step 4: browser check against a mock API at 320, 390 and 1366 px; old-API case hides the card.
- [ ] Step 5: commit.

### Task 3: Onboarding and landing copy

**Files:**
- Modify: `apps/web/src/routes/_auth/-onboarding/onboarding-wizard.tsx` (one info screen after the profile questions, no new field)
- Modify: `apps/web/src/routes/-home/features.tsx` (habit system wording; Reading Habits / Mabok Vocab as community programs)

- [ ] Step 1: onboarding info screen with Continue; existing onboarding tests still pass.
- [ ] Step 2: landing copy updated.
- [ ] Step 3: lint, type check, full tests, browser check of `/` and onboarding; commit.
