# BOTTLENECK DNA

**Deterministic, blameless structural workflow diagnostics for 5–50 person industry teams and campus innovation ecosystems.**

- **Live Deployment:** [https://bottleneck-dna.vercel.app](https://bottleneck-dna.vercel.app)
- **GitHub Repository:** [https://github.com/revolt-04/bottleneck-dna](https://github.com/revolt-04/bottleneck-dna)
- **Hackathon Track:** *PromptWars × ABC NMIET (Hack2skill) — Campus & Industries | Build Smarter Ecosystems*

---

## Table of Contents

1. [Problem Statement](#problem-statement)
2. [Target Audience](#target-audience)
3. [Solution & Core Capabilities](#solution--core-capabilities)
4. [Detection, Impact & Simulation Logic](#detection-impact--simulation-logic)
5. [Tech Stack](#tech-stack)
6. [Project Structure](#project-structure)
7. [Local Setup & Verification](#local-setup--verification)
8. [Environment Variables & Deployment](#environment-variables--deployment)
9. [Assumptions & Limitations](#assumptions--limitations)
10. [Documentation Index](#documentation-index)

---

## Problem Statement

Across both **industry teams** (5–50 person creative, product, engineering, and marketing studios) and **campus ecosystems** (university innovation cells, technical festivals, research & incubation labs), deadlines slip not because people work slowly, but because of **hidden structural dependencies**:

- Routine approvals funnel through a single decision-maker's calendar (a studio Founder or a campus Faculty Coordinator / Dean).
- A single unbacked specialist role becomes an upstream dependency hub across multiple concurrent deliverables.
- The same approval stage or handoff queue repeatedly stalls independent projects.
- Coordinators lack an auditable way to see *which* structural bottleneck is delaying downstream work—or what happens if they delegate routine reviews, assign a backup, or rebalance upstream tasks.

---

## Target Audience

- **Industry:** Founders, Operations Leads, and Project Managers at 5–50 person creative, product, engineering, and marketing teams.
- **Campus:** Faculty Coordinators, Student Innovation Cells, Incubation Labs, and Technical Festival Organizing Committees coordinating multi-track student-industry deliverables.

---

## Solution & Core Capabilities

**BOTTLENECK DNA** diagnoses hidden workflow bottlenecks using **deterministic rules and visible mathematical formulas**—never AI guesswork and never employee scoring or blame.

1. **Instant No-Sign-Up Demo Mode (`/login` → `Try Demo Workspace`)**: Explore **5 Mumbai creative agency demo scenarios** (*Bandra Brandworks*, *Colaba Creative Co.*, *Powai Pixel Studio*, *Lower Parel Labs*, *Worli Works Agency*, labeled **Demo data**) with a keyboard-navigable workspace switcher (`1`–`5` hotkeys).
2. **Overview Dashboard (`/`)**: Live-computed KPIs with expandable formulas, `R-01`–`R-03` structural cards, Project Impact Table, 4-step Quick-Start guide, and plain-English `?` metric tooltips.
3. **Bottleneck Intelligence (`/intelligence`)**: Six deterministic detection rules across five structural categories (`INT-A1`..`INT-F1`) with severity classification, concrete task evidence, and deduplicated impact totals.
4. **Interactive Dependency Map (`/dependency-map`)**: React Flow (`@xyflow/react`) 4-column DAG mapping **Employee → Approval → Task → Project** with upstream/downstream highlighting and multi-axis filters.
5. **What-If Simulator (`/simulator`)**: Non-mutating scenario testing with 1-click **Quick try** presets (*Delegate routine approvals*, *Add backup approver*, *Rebalance tasks*, *Apply all 3 fixes*), Before vs. After deltas, and automatic detection of **newly introduced** bottlenecks.
6. **Action Center (`/actions`)**: Prioritized `P1`–`P4` interventions generated directly from findings, with evidence panels, assumptions, and browser-local planning state (`Open`, `Planned`, `Completed`, `Dismissed`).
7. **Custom Data Onboarding & Sandbox (`/setup` & `/api/workspaces`)**: Enter tasks manually, load 1-click **Campus Ecosystem** or **Industry Studio** templates, upload CSV/JSON exports (Asana, Jira, ClickUp, Linear, Excel), or push JSON via `POST /api/workspaces`—with automatic DFS cycle-breaking and numeric bounds checking. Works in a browser sandbox with zero sign-up or persists to Supabase (`public.user_workspaces`) with Row Level Security when signed in.
8. **Raw Data Inspector (`/data`) & Rules Reference (`/methodology`)**: Full transparency so any coordinator or judge can audit every figure by hand.

---

## Detection, Impact & Simulation Logic

### Detection Rules (`lib/intelligence/detector.ts` & `rules.ts`)

| Rule ID | Category | Deterministic Trigger |
| :--- | :--- | :--- |
| `INT-A1` | **Approval Concentration** | ≥ 3 pending approvals AND ≥ 45% of pending approval queue owned by one role. |
| `INT-B1` | **Dependency Concentration** | ≥ 3 active downstream tasks AND ≥ 25% of active dependency edges pointing to one upstream role. |
| `INT-C1` | **Long Waiting Times** | Stalled task waiting ≥ priority-adjusted threshold (`12h` critical, `18h` high, `24h` medium/low). |
| `INT-D1–D4` | **Repeated Blocking** | ≥ 3 stalled tasks at the same stage (`INT-D1`) or upstream role (`INT-D2`) across ≥ 2 projects; ≥ 3 dependency-blocked tasks in one project (`INT-D3`); or ≥ 4 block events at one stage within 42 days (`INT-D4`). |
| `INT-E1` | **Single Points of Failure** | `0` designated backups AND ≥ 3 active/critical impacted tasks across ≥ 2 projects. |
| `INT-F1` | **Critical-Path Chain** | Sequential project task DAG chain ≥ 5 tasks with ≥ 1 actively stalled task. |

### Deduplicated & Interval-Merged Impact (`lib/intelligence/impact.ts`)
- **Blocked Tasks:** `Count(unique tasks where status ∈ {blocked, waiting_approval})`
- **Merged Non-Overlapping Blocked Hours:** When stalled tasks carry timestamped block intervals (`events`), overlapping intervals are merged (`Union([start, end])`) so concurrent waits are counted once rather than summed naively (`120h` naive → `40h` merged in *Lower Parel Labs*); otherwise aggregates unique stalled task IDs (`effectiveBlockedHours`).
- **Capacity Exposure:** `(Total Merged Blocked Hours ÷ Σ Team Weekly Capacity Hours) × 100`
- **Estimated Exposure:** `Total Merged Blocked Hours × ₹2,000/h` (explicit blended rate assumption).

---

## Tech Stack

- **Framework:** Next.js `16.5.1` (App Router, Turbopack, Route Proxy `proxy.ts`)
- **Language:** TypeScript `5` (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`)
- **UI & Visualization:** React `19.3.1`, Tailwind CSS `4`, React Flow (`@xyflow/react`)
- **Auth & Persistence:** Supabase SSR (`@supabase/ssr`, `@supabase/supabase-js`) + PostgreSQL RLS (`supabase/migrations/`)
- **Testing:** Node.js `24` native test runner (`node --test`, 38 tests across 7 suites, 97.73% line coverage)

---

## Project Structure

```text
bottelneck_dna/
├── app/
│   ├── (auth)/                 # /login (with Try Demo Workspace CTA) & /signup
│   ├── (dashboard)/            # /, /intelligence, /dependency-map, /simulator, /actions, /setup, /data, /methodology
│   ├── api/workspaces/         # Authenticated, rate-limited GET/POST workspace ingestion API
│   └── auth/                   # Server actions & PKCE /auth/callback route
├── components/
│   ├── actions/                # Action Center workspace
│   ├── auth/                   # Login & Sign-Up forms
│   ├── dashboard/              # MetricCard, BottleneckCard, ProjectImpactTable
│   ├── data/                   # Filterable raw data inspector
│   ├── graph/                  # Custom React Flow nodes & DependencyMapWorkspace
│   ├── intelligence/           # IntelligenceExplorer & WhatIfSimulator
│   ├── layout/                 # Collapsible AppShell & Ctrl+K QuickSearch
│   ├── setup/                  # Manual, CSV/JSON upload & API onboarding wizard
│   ├── ui/                     # BrandAura, custom SVG icons & InfoHint tooltips
│   └── workspace/              # WorkspaceProvider & WorkspaceSwitcher
├── lib/
│   ├── auth/                   # Validation, open-redirect protection & sliding-window rate limiter
│   ├── data/workspaces/        # 5 Mumbai demo datasets + cyclic tuple helper
│   ├── domain/                 # Core TypeScript domain models
│   ├── engine/                 # Overview KPIs & R-01..R-03 bottlenecks
│   ├── graph/                  # 4-column DAG builder & upstream/downstream highlights
│   ├── import/                 # CSV/JSON/manual parser, DFS cycle breaker & bounds clamping
│   ├── intelligence/           # 6-rule detector, severity, impact, simulator & actions
│   └── supabase/               # Env config & SSR server client
├── supabase/migrations/        # Versioned SQL migrations with strict RLS (profiles, user_workspaces)
├── tests/                      # 7 automated test suites (38 tests)
├── docs/                       # Complete technical, UX, legal & quality documentation (21 docs)
└── proxy.ts                    # Next.js 16 session refresh & route protection proxy
```

---

## Local Setup & Verification

```bash
git clone https://github.com/revolt-04/bottleneck-dna.git
cd bottleneck-dna
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and click **Try Demo Workspace (No Sign-Up) →**.

### Verification Commands

```bash
npx tsc --noEmit   # Strict TypeScript check
npm run lint       # ESLint check
npm test           # Run all 38 unit tests across 7 suites
npm run build      # Verify production Turbopack build
```

---

## Environment Variables & Deployment

Copy `.env.example` to `.env.local` to enable optional Supabase cloud accounts (**Demo Mode works completely without env vars**):

| Variable | Required | Description |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional | Supabase project URL for cloud authentication & persistence. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional | Supabase publishable/anon key (client-safe; enforced by RLS). |
| `NEXT_PUBLIC_SITE_URL` | Optional | Canonical base URL for SEO metadata, sitemap, and auth callbacks. |

See [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) and [`docs/supabase-setup.md`](./docs/supabase-setup.md) for full Vercel & Supabase setup instructions.

---

## Assumptions & Limitations

- Stalled task durations are deduplicated by unique task ID and merged across overlapping block intervals (`events`).
- Capacity exposure uses static `weeklyCapacityHours` (`40h`/week default per imported member); regional holidays and PTO calendars are not modeled.
- Financial exposure uses an explicit `₹2,000/h` blended rate assumption.
- Live two-way OAuth webhooks from Jira/Asana/Linear are not wired; teams import snapshots via CSV/JSON, manual entry, or `POST /api/workspaces` (capped at 500 tasks, `1 MB` payload, `10,000h`/task, with automatic cycle breaking).

---

## Documentation Index

| Category | Documents |
| :--- | :--- |
| **Architecture & API** | [`ARCHITECTURE.md`](./docs/ARCHITECTURE.md) · [`API.md`](./docs/API.md) · [`DATABASE_SCHEMA.md`](./docs/DATABASE_SCHEMA.md) · [`auth-and-profiles.md`](./docs/auth-and-profiles.md) · [`supabase-setup.md`](./docs/supabase-setup.md) |
| **Product & Guides** | [`PROBLEM_STATEMENT.md`](./docs/PROBLEM_STATEMENT.md) · [`USER_GUIDE.md`](./docs/USER_GUIDE.md) · [`DEMO.md`](./docs/DEMO.md) · [`DESIGN_SYSTEM.md`](./docs/DESIGN_SYSTEM.md) · [`ROADMAP.md`](./docs/ROADMAP.md) · [`LIMITATIONS_AND_FUTURE_SCOPE.md`](./docs/LIMITATIONS_AND_FUTURE_SCOPE.md) |
| **Quality & Operations** | [`TESTING.md`](./docs/TESTING.md) · [`DEPLOYMENT.md`](./docs/DEPLOYMENT.md) · [`TROUBLESHOOTING.md`](./docs/TROUBLESHOOTING.md) · [`ACCESSIBILITY.md`](./docs/ACCESSIBILITY.md) · [`SEO_AND_PERFORMANCE.md`](./docs/SEO_AND_PERFORMANCE.md) · [`QUALITY_REPORT.md`](./docs/QUALITY_REPORT.md) · [`QUALITY_STATE.md`](./docs/QUALITY_STATE.md) |
| **Governance & Legal** | [`SECURITY.md`](./SECURITY.md) · [`CONTRIBUTING.md`](./CONTRIBUTING.md) · [`CODE_OF_CONDUCT.md`](./CODE_OF_CONDUCT.md) · [`DISCLOSURE.md`](./DISCLOSURE.md) · [`CHANGELOG.md`](./CHANGELOG.md) · [`ETHICS_AND_SAFETY.md`](./docs/ETHICS_AND_SAFETY.md) · [`PRIVACY_POLICY.md`](./docs/PRIVACY_POLICY.md) · [`TERMS_OF_SERVICE.md`](./docs/TERMS_OF_SERVICE.md) |
