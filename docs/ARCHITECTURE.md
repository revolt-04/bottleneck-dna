# BOTTLENECK DNA — System Architecture

> Deterministic, blameless structural workflow diagnostics for 5–50 person industry teams and campus ecosystems.

---

## 1. Architectural Principles

1. **Deterministic Rules Only (Zero LLM Core):** Every KPI, severity tier, dependency graph edge, what-if delta, and recommended action is computed deterministically in pure TypeScript (`lib/engine/`, `lib/intelligence/`, `lib/graph/`). No black-box LLM calls or fabricated numbers.
2. **Single Source of Truth:** All dashboard views (`/`, `/intelligence`, `/dependency-map`, `/simulator`, `/actions`, `/data`, `/methodology`) read from the same `WorkspaceProvider` state (`overview`, `intelligence`, `actions`), guaranteeing 100% numerical consistency across pages.
3. **Blameless Structural Diagnostics:** Rules measure *queue routing*, *approval concentration*, and *cross-project dependency coupling*—never individual employee performance scores.
4. **Deduplicated & Interval-Merged Accounting:** Blocked hours are deduplicated by unique task ID and merged across overlapping timestamped block windows (`events`) so concurrent waits are never double-counted.
5. **Strict Account Isolation:** Authenticated Supabase users never see Demo Mode data mixed into their account; Demo Mode is an isolated cookie-gated sandbox (`bottleneck_dna_demo=1`).

---

## 2. High-Level Request & Data Flow

```text
Browser / Client
  ├── /login, /signup           ──► app/(auth)/ + app/auth/actions.ts (Server Actions + Supabase Auth)
  ├── Try Demo Workspace CTA    ──► enterDemoModeAction() sets HttpOnly bottleneck_dna_demo=1 cookie
  └── Authenticated / Demo Req  ──► proxy.ts (session refresh & route gate)
                                      └── app/(dashboard)/layout.tsx (SSR auth/demo guard + Supabase workspace load)
                                            └── WorkspaceProvider (React Context + localStorage sync)
                                                  ├── lib/engine/metrics.ts        (Overview KPIs & R-01..R-03)
                                                  ├── lib/intelligence/metrics.ts  (5-category findings + impact)
                                                  ├── lib/graph/builder.ts         (4-col React Flow DAG + highlights)
                                                  ├── lib/intelligence/simulation.ts (Non-mutating What-If diff)
                                                  └── lib/intelligence/actions.ts  (Prioritized Action Center)
```

---

## 3. Directory & Module Map

| Layer | Path | Responsibility |
| :--- | :--- | :--- |
| **Routing & Proxy** | `proxy.ts` | Next.js 16 route proxy refreshing Supabase SSR cookies and redirecting unauthenticated requests to `/login`. |
| **Auth Pages & Actions** | `app/(auth)/`, `app/auth/` | Split-screen Login/Sign-Up UI, PKCE email callback (`/auth/callback`), `loginAction`, `signupAction`, `logoutAction`, `enterDemoModeAction`. |
| **Dashboard Routes** | `app/(dashboard)/` | Protected workspace pages (`/`, `/intelligence`, `/dependency-map`, `/simulator`, `/actions`, `/setup`, `/data`, `/methodology`). |
| **API Route** | `app/api/workspaces/route.ts` | Authenticated, rate-limited `GET`/`POST` endpoint for parsing CSV/JSON/manual task payloads and persisting to Supabase. |
| **Domain Models** | `lib/domain/types.ts` | Core TypeScript interfaces (`AgencyDataset`, `TeamMember`, `Project`, `Task`, `ApprovalRecord`, `BlockEventRecord`). |
| **Overview Engine** | `lib/engine/` | `metrics.ts` and `bottlenecks.ts` computing formula-backed KPIs and `R-01`–`R-03` structural cards. |
| **Intelligence Engine** | `lib/intelligence/` | `detector.ts` (`INT-A1`..`INT-F1`), `rules.ts`, `impact.ts`, `recommendations.ts`, `simulation.ts`, `actions.ts`, `metrics.ts`. |
| **Graph Engine** | `lib/graph/` | `builder.ts` and `types.ts` building the 4-column Employee → Approval → Task → Project DAG and upstream/downstream trace sets. |
| **Import & Validation** | `lib/import/parser.ts` | RFC-4180 CSV parser, JSON parser, DFS circular-dependency breaker, numeric bounds clamping, and control-char sanitization. |
| **Demo Registry** | `lib/data/workspaces/` | 5 Mumbai-localized demo scenarios (`founder-funnel`, `single-point-of-failure`, `repeated-blocking`, `chain-reaction`, `healthy-control`). |
| **Auth & Security** | `lib/auth/` | Input validation, open-redirect protection (`validation.ts`), and sliding-window rate limiting (`rate-limit.ts`). |
| **Supabase SSR** | `lib/supabase/` | Environment config (`config.ts`) and cookie-backed SSR server client (`server.ts`). |
| **Database Migrations** | `supabase/migrations/` | Versioned PostgreSQL DDL & strict Row Level Security policies (`profiles`, `user_workspaces`). |

---

## 4. Verification Commands

```bash
npx tsc --noEmit   # Strict TypeScript check (including noUncheckedIndexedAccess)
npm run lint       # ESLint check
npm test           # Node 24 native test runner (38 tests across 7 suites)
npm run build      # Next.js 16.5.1 Turbopack production build
```
