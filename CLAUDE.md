# Discipline Calendar

A personal calendar with built-in trackers (medications, gym, custom habits), planned finance logging and insights. Accounts are private: each user sees only their own data. Roles: user and admin.

## Stack

- Next.js 16 (App Router, server actions), React, TypeScript, Tailwind CSS v4, shadcn/ui (`new-york`, Lucide icons) in `src/components/ui/`.
- better-auth for accounts (email verification required, Resend for email), configured in `src/server/auth.ts`.
- Neon PostgreSQL over HTTP with Drizzle ORM. Schema in `src/db/schema/`, migrations in `src/db/drizzle/`.
- Code is organised by feature in `src/features/<name>/` (`actions.ts` for server actions, `data.ts` for queries and mutations, `validation.ts` for zod schemas). Routes live in `src/app/`; `(auth)` and `(dashboard)` are route groups.

## Commands

| Task                                               | Command                                                                         |
| -------------------------------------------------- | ------------------------------------------------------------------------------- |
| Dev server (http://localhost:3000)                 | `npm run dev`                                                                   |
| Typecheck · lint · format check · build            | `npm run typecheck` · `npm run lint` · `npm run format:check` · `npm run build` |
| Format                                             | `npm run format`                                                                |
| Generate a migration after editing the schema      | `npm run db:generate`                                                           |
| Check migration consistency                        | `npm run db:check`                                                              |
| Apply migrations to the database in `DATABASE_URL` | `npm run db:migrate`                                                            |
| Seed the admin account                             | `npm run db:seed-admin`                                                         |

There is no test runner. `scripts/check-*.ts` are integration checks that talk to the database in `DATABASE_URL`; run them only against a development database.

## Rules

- Branches: `feat/*`, `fix/*`, `chore/*`, lowercase kebab-case. Open PRs; don't push to `main` directly.
- Don't commit, push or deploy unless the owner asks. The owner approves running migrations, changing secrets, touching production data and resetting local data.
- One commit per logical change, and every commit must typecheck on its own.
- Never reset, check out, stash or clean uncommitted work without asking.
- Strict types: no `any`, no `@ts-ignore` without a comment saying why.
- Theme tokens only (defined in `src/app/globals.css`): no hard-coded colours or fonts.
- Check every UI change at phone, tablet and desktop widths, in light and dark mode, with no console errors.
- Keep UI accessible: labelled controls, visible focus, keyboard operation, WCAG 2.2 AA contrast.

## Security rules

- Every server action starts with `requireUser()` from `src/server/current-user.ts` and validates input with its zod schema before touching the database.
- Every query and mutation filters on `userId`. Foreign keys between user-owned tables are composite `(user_id, id)`, so a row can't reference another user's row. Keep that pattern for new tables.
- Updates use the `version` column for optimistic locking.
- Never return raw database or driver errors to the client; log a generic message and return a safe one.
- Secrets live in `.env.local` or the deployment environment, never in git. `.env.example` lists every variable; add a row when you add a setting.
- Set `AUTH_IP_HEADER` to a header your trusted proxy overwrites before deploying, otherwise all users share one auth rate-limit bucket.

## Data conventions

- Calendar days are `YYYY-MM-DD` strings computed in the user's timezone (`dateKey` in `src/features/calendar/dates.ts`), not UTC timestamps. Don't build day boundaries with `new Date()` arithmetic.
- Tracker schedules are versioned: a change closes the active row (`validTo`) and starts a new revision, and entries keep a snapshot of the schedule they were logged against. Don't edit old revisions in place.
- User preferences (timezone, currency, week start, date and time formats) live on the user row and are read through `src/features/settings/preferences.ts`.

## Status

Done: auth and recovery, settings, tracker library, schedules and the Today checklist, month, week and day calendar views.
Not built yet, in this order:

1. Show tracker occurrences on calendar cells, plus a mini-month picker and layer toggles in the sidebar.
2. Events (create, edit, delete, all-day, recurring).
3. Finance (daily income and expenses, recurring bills, monthly totals); `/finance` is a placeholder.
4. Insights (streaks, adherence); `/insights` is a placeholder.
5. Automated tests.

Update this list when a step ships.
