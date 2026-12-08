# Changelog

All notable changes to **BOTTLENECK DNA** are documented in this file.

---

## [Unreleased] — `quality/final-pass`

### Changed
- Enabled `noUncheckedIndexedAccess`, `noImplicitOverride`, and `noFallthroughCasesInSwitch` in `tsconfig.json`.
- Replaced 28 non-null assertions (`!`) across all 5 demo workspace seeds and `tests/intelligence.test.ts` with a type-safe `pickCyclic` helper in `lib/data/workspaces/helpers.ts`.
- Renamed `docs/architecture.md` to `docs/ARCHITECTURE.md` and expanded project documentation across `docs/` and root governance files (`README.md`, `SECURITY.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `DISCLOSURE.md`, `CHANGELOG.md`, `AGENTS.md`).

### Removed
- Removed unused `lib/supabase/client.ts` (`createSupabaseBrowserClient` had zero importers).

---

## [0.1.0] — 2026-12-08 (Initial Release & Hackathon Submission)

### Added
- **Overview Dashboard (`/`):** Formula-backed KPI cards, `R-01`–`R-03` structural bottleneck cards, Project Impact Table, 4-step Quick-Start guide, and plain-English `?` metric tooltips.
- **Bottleneck Intelligence (`/intelligence`):** Deterministic 5-category detector (`INT-A1`, `INT-B1`, `INT-C1`, `INT-D1–D4`, `INT-E1`, `INT-F1`) with interval-merged blocked-hour accounting.
- **Interactive Dependency Map (`/dependency-map`):** 4-column React Flow (`@xyflow/react`) DAG (`Employee → Approval → Task → Project`) with upstream/downstream highlighting and multi-axis filters.
- **What-If Simulator (`/simulator`):** Non-mutating scenario testing with 1-click presets, Before/After deltas, and newly emerged bottleneck detection.
- **Action Center (`/actions`):** Prioritized `P1`–`P4` interventions with evidence panels and `localStorage` planning status (`Open`, `Planned`, `Completed`, `Dismissed`).
- **5 Mumbai Demo Workspaces:** *Bandra Brandworks*, *Colaba Creative Co.*, *Powai Pixel Studio*, *Lower Parel Labs*, and *Worli Works Agency*, accessible with zero sign-up via **Try Demo Workspace (No Sign-Up)**.
- **Custom Data Onboarding (`/setup` & `/api/workspaces`):** Manual task builder, 1-click Campus & Industry templates, CSV/JSON upload, REST API ingestion, DFS circular-dependency breaking, numeric bounds clamping, and Supabase `public.user_workspaces` persistence with RLS.
- **Auth & Security:** Supabase SSR authentication (`/login`, `/signup`, `/auth/callback`), `public.profiles` with RLS, `proxy.ts` + layout guard, open-redirect protection, and sliding-window rate limiting.
