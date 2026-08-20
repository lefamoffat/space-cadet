# Star Cadet

A space arcade that teaches math from counting to mixed operations. Campaign
progress saves in the browser. Sign in with email to sync stars and post scores
to the academy board.

**Play is free.** Policy: [`docs/ethics.md`](docs/ethics.md),
[`docs/monetization.md`](docs/monetization.md).

## Requirements

- Node 24
- pnpm 11
- TypeScript 7 (`tsc`). The `typescript` package is the 6.x API because TypeScript 7 has no compiler API yet.
- Biome (`pnpm lint` / `pnpm format` run `biome check`, including import sort)

## Run

```sh
pnpm install
pnpm dev
```

Open the URL Vite prints (default `http://localhost:5173`).

`pnpm install` points git at `.githooks/` so pre-commit runs `biome check` on staged files.

```sh
pnpm test
pnpm lint
pnpm typecheck
pnpm build
```

## Environment

Copy `.env.example` to `.env` when you need to override defaults.

| Variable             | Purpose                                 |
| -------------------- | --------------------------------------- |
| `BETTER_AUTH_SECRET` | Signs sessions. Required in production. |
| `BETTER_AUTH_URL`    | Public origin of the app.               |
| `DATABASE_URL`       | Postgres. Unset uses embedded PGLite.   |
| `VITE_AUTH_ENABLED`  | Set `false` to turn sign-in off.        |
