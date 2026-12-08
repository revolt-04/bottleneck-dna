# BOTTLENECK DNA — Architecture Overview (Phase 1)

## Design Principles

1. **Deterministic Rules Only**: Every KPI and structural bottleneck is computed directly from the underlying `AgencyDataset` via pure TypeScript functions in `lib/engine/`. No hardcoded statistics, no mock percentages, and no AI guesswork.
2. **Blameless Framing**: Bottlenecks diagnose approval queues, role concentration, and cross-project handoff structure—never individual employee scores.
3. **Full Auditability**: Every metric card displays its exact mathematical formula and live plugged-in calculation, backed by the `/data` source record inspector.
4. **Separation of Concerns**:
   - `lib/domain/types.ts` — Core TypeScript domain interfaces (`AgencyDataset`, `TeamMember`, `Project`, `Task`, `MetricCardData`, `DetectedBottleneck`, `OverviewSnapshot`).
   - `lib/data/demo-agency.ts` — Fictional 14-person creative agency dataset (`Northstar Creative Studio`, labeled `Demo data`) with three deliberate structural bottlenecks and one healthy baseline project.
   - `lib/engine/bottlenecks.ts` — Pure rule engine (`R-01`, `R-02`, `R-03`) with explicit, documented thresholds (`RULE_THRESHOLDS`).
   - `lib/engine/metrics.ts` — Pure KPI computation engine (`computeAgencyOverview`).
   - `components/layout/` — Responsive `AppShell` (desktop sidebar, mobile slide-over drawer, sticky Demo data header).
   - `components/dashboard/` — `MetricCard`, `BottleneckCard`, and `ProjectImpactTable`.
   - `components/data/` — Interactive `DemoDataInspector` with live status and project filters.
   - `app/(auth)/` — Editorial split-screen Login (`/login`) and Sign Up (`/signup`) routes with server-side validation, rate limiting, and Supabase Auth integration.
   - `app/(dashboard)/` — Authenticated dashboard routes (`/`, `/data`, `/methodology`) guarded by both `proxy.ts` and server-side `supabase.auth.getUser()` checks.
   - `app/auth/` — Server actions (`actions.ts`) and PKCE confirmation callback (`callback/route.ts`).
   - `lib/supabase/` — Environment config (`config.ts`), SSR server client (`server.ts`), and browser client (`client.ts`).
   - `lib/auth/` — Server-side input validation & open-redirect protection (`validation.ts`) and sliding-window rate limiter (`rate-limit.ts`).
   - `supabase/migrations/` — Versioned SQL migrations (`20261208000001_create_profiles.sql`) with Row Level Security (RLS).
   - `proxy.ts` — Next.js 16 route proxy refreshing Supabase sessions and gating unauthenticated access to `/login`.

## Verification

- TypeScript: `npx tsc --noEmit`
- ESLint: `npm run lint`
- Unit tests (Node 24 native test runner): `npm test`
- Production build: `npm run build`
