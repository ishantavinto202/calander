# Discipline Calendar

## Local setup

1. Copy `.env.example` to `.env`.
2. Set `DATABASE_URL` to a PostgreSQL connection string.
3. Generate a Better Auth secret with `npx auth@latest secret` and set `BETTER_AUTH_SECRET`.
4. Keep `BETTER_AUTH_URL=http://localhost:3000` for local development.
5. Install dependencies with `npm install` and start with `npm run dev`.

## Database migrations

Schema changes are converted into versioned SQL migrations:

```bash
npm run db:generate
```

Apply committed migrations to whichever database `DATABASE_URL` references:

```bash
npm run db:migrate
```

For local PostgreSQL, put the local connection string in `.env` before running `db:migrate`. For Neon, copy the pooled Neon connection string into `DATABASE_URL` in `.env` (or provide it through the deployment environment), then run the same command. Do not commit either connection string.

Check migration consistency without applying migrations:

```bash
npm run db:check
```
