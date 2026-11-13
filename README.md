# Discipline Calendar

## Local setup

1. Copy `.env.example` to `.env`.
2. Set `DATABASE_URL` to a Neon PostgreSQL connection string (the app uses Neon HTTP).
3. Generate a Better Auth secret with `npx auth@latest secret` and set `BETTER_AUTH_SECRET`.
4. Keep `BETTER_AUTH_URL=http://localhost:3000` for local development.
5. Install dependencies with `npm install`, run `npm run db:migrate`, and start with `npm run dev`.
6. Configure email delivery as described below before registering an account.

## Database migrations

Schema changes are converted into versioned SQL migrations:

```bash
npm run db:generate
```

Apply committed migrations to whichever database `DATABASE_URL` references:

```bash
npm run db:migrate
```

Copy the pooled Neon connection string into `DATABASE_URL` in `.env.local` or `.env` (or provide it through the deployment environment). A plain local PostgreSQL instance needs a Neon-compatible proxy and driver configuration; a local connection string alone does not support the app's HTTP driver. Do not commit connection strings.

Check migration consistency without applying migrations:

```bash
npm run db:check
```

## Seed an admin

After applying migrations, set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`
in `.env.local` or `.env`, then run:

```bash
npm run db:seed-admin
```

The command creates the admin through Better Auth so its password is hashed by
the configured auth provider. An existing admin is left unchanged. An existing
non-admin account causes an error: the script never promotes a pre-registered
account. Seeded admins are marked as verified and can log in immediately.

## Phase 2: accounts, recovery, and preferences

Set `RESEND_API_KEY` and `EMAIL_FROM` in `.env.local` or the deployment environment.
Use a sender address from a domain verified in Resend, such as
`Discipline <accounts@your-domain.example>`. Keep keys out of source control.
`BETTER_AUTH_URL` must be the application's canonical URL (HTTPS in production).
Restart the app after changing environment variables.

Registration requires email verification. Verification and password-reset links
expire in one hour. Password reset revokes existing sessions. Existing unverified
users, including users with older sessions, must verify their email before opening
the dashboard. Missing email configuration returns a service error before creating
a registration; delivery failures can be retried at `/verify-email` or
`/forgot-password`. Tokens and email payloads are never intentionally logged.

Authentication forms use Better Auth's HTTP endpoints with database-backed rate
limits. Configure `AUTH_IP_HEADER` only to a header your trusted reverse proxy
overwrites with the actual client IP. Without it, requests share a conservative
per-endpoint bucket (five login attempts per minute). Never trust a freely supplied
client header. No external cache or new package is required.

Settings saves timezone, currency, week start (Sunday/Monday/Saturday), date format,
and time format to the signed-in user. The calendar uses these preferences for
Today, week boundaries, selected dates, and time labels. Defaults are UTC, USD,
Sunday, MM/DD/YYYY, and 12-hour time. Currency is a default for future finance work,
not an exchange-rate conversion.

Run the checks without a live database or sending real email:

```bash
node --import tsx scripts/check-auth.ts
node --import tsx scripts/check-calendar.ts
npm run lint
npm run typecheck
npm run db:check
npm run build
```

`check-auth.ts` exercises the real auth configuration through HTTP requests with
an in-memory database and captured email callbacks. Before production rollout,
verify delivery to a mailbox you control using your configured Resend sender.

## Phase 3: trackers, custom fields, and tags

Open `/trackers` to manage the full library. `/medications` and `/gym` show the
corresponding categories with ready-to-use templates. Custom trackers support
checkbox, number, duration (minutes), and short-text field definitions. Scheduling
and recording values belong to Phase 4; this phase manages the tracker definitions.

Trackers have editable names, descriptions, icons, colors, and up to 50 fields and
30 assigned tags. Saved fields retain their IDs when renamed or archived. Their
types cannot change: archive the old field and add another with a new type. Archive
and restore retain the definitions; permanent deletion requires typing the current
name. Archived trackers are available under “Show archived.”

Tags are account-specific and their names are unique without regard to case.
Renaming keeps assignments. Merging moves assignments to the destination without
duplicates, then removes the source tag. Deleting a tag removes assignments but
does not delete trackers. Tracker saves and tag merges are atomic, and stale
tracker edits are rejected rather than overwriting newer changes. Composite foreign
keys prevent assigning another account's tags.

Run validation checks with:

```bash
node --import tsx scripts/check-trackers.ts
```

To exercise the configured database after migrating:

```bash
node --import tsx scripts/check-trackers.ts --database
```

The database check creates two temporary users with random IDs and `example.invalid`
emails, tests CRUD, account isolation, stale edits, archiving, and tag merging, then
deletes those users and their dependent data in a `finally` block. It never signs
in or sends email. Use a development database for routine integration checks.

## Phase 4: schedules and daily logging

Open `/today` to create one recurring schedule for each active tracker. A schedule
can run every day or on selected weekdays, at up to 12 times per day, with optional
start and end dates. Pause and resume changes take effect on the account's current
day. Editing a schedule also takes effect that day; older revisions remain stored
so existing history keeps its original schedule and tracker snapshot.

Each due item can be completed or skipped. Open its details to set the actual
completion time, record the tracker's custom field values, or add notes. Past days
are available from the previous-day control and their entries remain editable.
“Undo log” removes an incorrect entry and makes its occurrence available to log
again. Future items are read-only. A database uniqueness rule prevents the same
scheduled occurrence from being recorded twice, and version checks reject stale
schedule and entry edits.

Run the schedule checks with:

```bash
node --import tsx scripts/check-schedules.ts
```

After applying migrations to a development database, exercise revisions, pause
ranges, duplicate protection, ownership, editing, and undo with:

```bash
node --import tsx scripts/check-schedules.ts --database
```
