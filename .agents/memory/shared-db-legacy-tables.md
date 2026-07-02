---
name: Shared DB with legacy tables
description: Why drizzle-kit push can hang, and the fallback for adding new tables/columns
---

This project's PostgreSQL database is shared with many unrelated legacy tables (e.g. thesis_deep_dive, cognitive_maps, lectures) from prior iterations of the app.

Running `npm run db:push` (drizzle-kit push) is interactive and can hang waiting on TUI prompts asking whether an unrelated legacy table was "renamed" vs newly created, since it diffs the whole schema against the whole DB. These prompts can't be resolved non-interactively.

**Why:** drizzle-kit's push command does whole-database schema diffing, not just diffing the tables defined in `shared/schema.ts`.

**How to apply:** When `db:push` hangs on rename-detection prompts, don't fight it — connect directly with `psql "$DATABASE_URL"` and write the `CREATE TABLE` / `ALTER TABLE` SQL by hand, matching exactly what's defined in `shared/schema.ts` (column names, types, defaults, nullability). Double check for stale/leftover tables with the same name but a different (older) schema before creating — drop them first if found.
