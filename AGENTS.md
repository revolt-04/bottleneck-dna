<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

---

## BOTTLENECK DNA — Agent & Engineering Conventions

- **Deterministic Core:** Never introduce LLM calls into `lib/engine/`, `lib/intelligence/`, `lib/graph/`, or `lib/import/`. Keep all calculations pure, deterministic, and unit-tested.
- **Blameless Design:** Findings describe structural workflow coupling, approval concentration, and missing backups—never individual employee scores.
- **Strict TypeScript:** `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, and `noFallthroughCasesInSwitch` are enabled in `tsconfig.json`. Zero `any`, zero `@ts-ignore`, and avoid `!` assertions.
- **Auth & Demo Isolation:** Never mix Demo Mode datasets into authenticated Supabase accounts. Keep `POST /api/workspaces` authenticated and rate-limited.
- **Database Migrations:** Keep all SQL in `supabase/migrations/` with RLS enabled; never modify already-applied migrations.
- **Verification Gate:** Run `npx tsc --noEmit`, `npm run lint`, `npm test`, and `npm run build` after changes.
