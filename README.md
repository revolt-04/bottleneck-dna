# BOTTLENECK DNA

**Deterministic structural workflow diagnostics for 5–50 person industry teams and campus innovation ecosystems.**

- **Live Deployment**: [https://bottleneck-dna.vercel.app](https://bottleneck-dna.vercel.app)
- **GitHub Repository**: [https://github.com/revolt-04/bottleneck-dna](https://github.com/revolt-04/bottleneck-dna)

---

## Hackathon Track & Problem Alignment

**Campus & Industries | Build Smarter Ecosystems — Operations Intelligence & Workflow Productivity**

---

## Problem Statement

Across both **industry teams** (5–50 person product, creative, and marketing studios) and **campus ecosystems** (university innovation cells, student technical festivals, research and incubation labs), multi-project deadlines slip not because individuals work slowly, but because of **hidden structural dependencies**:

- Routine approvals funnel through a single decision-maker's calendar (a studio Founder or a campus Faculty Coordinator / Dean).
- A single unbacked specialist role becomes an upstream dependency hub across multiple concurrent deliverables.
- The same approval stage or handoff queue repeatedly stalls independent projects.
- Coordinators lack an explainable way to see *which* structural bottleneck is delaying downstream work—or what happens if they delegate routine reviews, assign a backup, or rebalance upstream tasks.

---

## Target Audience

- **Industry**: Founders, Operations Leads, and Project Managers at 5–50 person creative, product, engineering, and marketing teams.
- **Campus**: Faculty Coordinators, Student Innovation Cells, Incubation Labs, and Technical Festival Organizing Committees coordinating multi-track student-industry deliverables.

---

## Proposed Solution

**BOTTLENECK DNA** diagnoses hidden workflow bottlenecks using **clear, deterministic rules and visible mathematical formulas**—never AI guesswork and never employee scoring or blame.

1. **Overview Dashboard (`/`)**: Live-computed impact metrics where every card exposes its exact formula and expandable calculation breakdown, plus a 4-step Quick-Start guide and plain-English metric tooltips. Ships with **5 Mumbai creative agency demo workspaces** (*Bandra Brandworks*, *Colaba Creative Co.*, *Powai Pixel Studio*, *Lower Parel Labs*, *Worli Works Agency* — explicitly labeled **Demo data** via the **Try Demo Workspace** button on `/login`) as well as `/setup` onboarding for real agencies (manual form, CSV/JSON upload, or REST API sync).
2. **Bottleneck Intelligence (`/intelligence`)**: Five-category deterministic detection engine with rule thresholds, severity classification, concrete task evidence, and deduplicated agency impact metrics.
3. **Interactive Dependency Map (`/dependency-map`)**: React Flow (`@xyflow/react`) graph mapping Employees, Approval Gates, Tasks, and Projects with upstream/downstream highlighting, Phase 2 finding drill-downs, and multi-axis filters.
4. **What-If Simulator (`/simulator`)**: Non-mutating scenario modeling to test delegating approvals, adding backup approvers, or reassigning upstream dependencies—comparing baseline vs. simulated metrics and surfacing newly introduced bottlenecks.
5. **Action Center (`/actions`)**: Prioritized operational interventions generated directly from detected findings, with evidence panels, assumptions, deep links, and local planning status tracking (`Open`, `Planned`, `Completed`, `Dismissed`).
6. **Custom Data Onboarding & Sandbox (`/setup`)**: Enter tasks manually, load 1-click **Campus Ecosystem** or **Industry Studio** templates, upload CSV/JSON exports (Asana, Jira, ClickUp, Linear, Excel), or push JSON via `POST /api/workspaces`—with automatic cycle-breaking DAG validation and numeric bounds checking. Works in a browser sandbox with zero sign-up or persists to Supabase (`public.user_workspaces`) with Row Level Security when signed in.
7. **Raw Data Inspector (`/data`) & Rules Reference (`/methodology`)**: Full transparency so any coordinator or reviewer can audit every figure by hand against the underlying task records.

---

## Core Innovation

- **Blameless Structural Diagnostics**: Measures approval routing, role concentration, and dependency coupling—never scores or ranks individual employees.
- **100% Auditable Math**: Every KPI, severity tier, and bottleneck finding displays its exact formula and live plugged-in numbers.
- **Deduplicated Blocked-Time Accounting**: Aggregates unique stalled task IDs so blocked hours are never double-counted even when one task triggers multiple findings.
- **Safe What-If Reassignment Detection**: Simulating a change not only shows resolved bottlenecks, but also detects when delegating or reassigning work accidentally overloads another role and introduces a *new* bottleneck.

---

## Detection Methodology

All five detection categories live in [`lib/intelligence/detector.ts`](./lib/intelligence/detector.ts) with configurable thresholds in [`lib/intelligence/rules.ts`](./lib/intelligence/rules.ts):

| Rule ID | Category | Deterministic Trigger |
| :--- | :--- | :--- |
| `INT-A1` | **Approval Concentration** | ≥ 3 pending approvals AND ≥ 45% of the agency's pending approval queue controlled by one role. |
| `INT-B1` | **Dependency Concentration** | ≥ 3 active downstream tasks AND ≥ 25% of all active dependency edges pointing to one upstream role. |
| `INT-C1` | **Long Waiting Times** | Stalled task waiting duration ≥ priority-adjusted threshold (`12h` critical, `18h` high, `24h` medium/low), factoring in due-date urgency and downstream impact. |
| `INT-D1/D2/D3` | **Repeated Blocking** | ≥ 3 stalled tasks at the same approval stage across ≥ 2 projects, OR ≥ 3 blocked tasks waiting on the same upstream role across ≥ 2 projects, OR ≥ 3 dependency-blocked tasks in one project. |
| `INT-E1` | **Single Points of Failure** | 0 designated backup members AND ≥ 3 active/critical impacted tasks spanning ≥ 2 projects. |

### Severity Classification

Implemented deterministically in `classifySeverity` ([`lib/intelligence/rules.ts`](./lib/intelligence/rules.ts)):
- **Critical**: High concentration (≥ 70%) with critical tasks or ≥ 3 projects, OR no-backup SPOF across ≥ 4 projects with ≥ 40h blocked, OR ≥ 2 critical tasks across ≥ 3 projects with ≥ 50h blocked.
- **High**: ≥ 50% concentration, OR ≥ 3 projects with ≥ 24h blocked, OR no-backup SPOF across ≥ 2 projects with ≥ 20h blocked, OR urgent critical task waiting ≥ 16h.
- **Medium**: ≥ 12h blocked, ≥ 2 affected projects, or ≥ 1 critical task.
- **Low**: Localized informational risk with limited cross-project spread.

---

## Impact Calculation Methodology

Implemented in [`lib/intelligence/impact.ts`](./lib/intelligence/impact.ts):

- **Blocked Tasks**: `Count(unique tasks where status ∈ {blocked, waiting_approval})`
- **Merged Non-Overlapping Blocked Hours**: When stalled tasks carry timestamped block intervals (`events`), overlapping intervals are merged on a timeline so concurrent waits are counted once rather than summed naively; tasks without event intervals fall back to unique stalled task durations (`effectiveBlockedHours`).
- **Capacity Exposure**: `(Total Deduplicated Blocked Hours ÷ Σ Team Weekly Capacity Hours) × 100`
- **Estimated Financial Exposure**: `Total Deduplicated Blocked Hours × ₹2,000/h` (explicitly labeled blended assumption in INR).

---

## What-If Simulation Methodology

Implemented in [`lib/intelligence/simulation.ts`](./lib/intelligence/simulation.ts):

1. Deep-clones the input dataset (the original baseline is never mutated).
2. Applies selected interventions (`delegate_approvals`, `add_backup_approver`, `reassign_dependencies`).
3. Re-executes the full intelligence engine (`analyzeAgencyIntelligence`) on the cloned dataset.
4. Diffs baseline vs. simulated findings into **Resolved**, **Remaining**, and **Newly Introduced** bottlenecks, along with exact deltas and explicit assumption explanations.

---

## Tech Stack

- **Framework**: Next.js 16.5 (App Router, Turbopack, Route Proxy)
- **Language**: TypeScript 5 (strict mode)
- **UI & Styling**: React 19, Tailwind CSS 4
- **Graph Visualization**: React Flow (`@xyflow/react`)
- **Authentication & Optional Persistence**: Supabase Auth (`@supabase/ssr`, `@supabase/supabase-js`) with PostgreSQL Row Level Security (`supabase/migrations/`)
- **Testing**: Node 24 native test runner (`node --test`)

---

## Architecture

```text
app/
  (auth)/           # Login & Sign Up pages (/login with Demo Login button, /signup)
  (dashboard)/      # Workspace pages (/, /intelligence, /dependency-map, /simulator, /actions, /setup, /data, /methodology)
  api/workspaces/   # Authenticated, rate-limited workspace persistence & JSON/CSV import API
  auth/             # Server actions & PKCE callback route
components/
  actions/          # Action Center interactive workspace
  auth/             # Login & Sign Up forms
  dashboard/        # MetricCard, BottleneckCard, ProjectImpactTable
  data/             # Filterable DemoDataInspector
  graph/            # Custom React Flow nodes & DependencyMapWorkspace
  intelligence/     # IntelligenceExplorer & WhatIfSimulator
  layout/           # Responsive AppShell & live QuickSearch
lib/
  auth/             # Server-side input validation, open-redirect protection & rate limiting
  data/             # 5 Mumbai creative agency demo workspaces (Demo data)
  domain/           # Core TypeScript domain models
  engine/           # Overview KPI calculations
  graph/            # Pure 4-column dependency graph builder & highlight logic
  import/           # Manual, CSV, and JSON workspace import parser & validator
  intelligence/     # 5-category detector, severity rules, deduplicated impact, simulator & actions
  supabase/         # Env config & SSR/browser clients
supabase/migrations/# Versioned SQL migrations with RLS
tests/              # Automated unit tests across all engines
```

See [`docs/architecture.md`](./docs/architecture.md) for additional architectural notes.

---

## Screenshots

Run `npm run dev` locally or open the deployed app to view:
- **Overview Dashboard (`/`)**: Editorial hero banner, 6 formula-backed metric cards, structural bottlenecks, and project impact table.
- **Bottleneck Intelligence (`/intelligence`)**: Deduplicated risk summary, severity & category filters, evidence panels, and recommendations.
- **Interactive Dependency Map (`/dependency-map`)**: 4-column Employee → Approval → Task → Project React Flow graph with side inspector.
- **What-If Simulator (`/simulator`)**: Interactive delegation, backup, and reassignment controls with live Before vs. After diff.
- **Action Center (`/actions`)**: Prioritized operational queue with local planning state and confirmation guards.

---

## Local Installation

```bash
git clone https://github.com/revolt-04/bottleneck-dna.git
cd bottleneck-dna
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Click **Try Demo Workspace (No Sign-Up)** on `/login` to explore all 5 Mumbai demo scenarios immediately, or sign up to connect/upload your own agency data via `/setup`.

### Verification Commands

```bash
npx tsc --noEmit   # Strict TypeScript check
npm run lint       # ESLint check
npm test           # Run all automated unit tests
npm run build      # Verify production build
```

---

## Environment Variables

Copy `.env.example` to `.env.local` if you want to enable optional Supabase user accounts. **The application works completely with Demo data even when Supabase environment variables are absent.**

| Variable | Required | Description |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional | Supabase project URL for optional email/password authentication. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional | Supabase publishable/anon key (client-safe; enforced by RLS). |
| `NEXT_PUBLIC_SITE_URL` | Optional | Canonical base URL for SEO metadata, sitemap, and auth callbacks. |

---

## Deployment Instructions (Vercel)

1. Import `revolt-04/bottleneck-dna` at [https://vercel.com/new](https://vercel.com/new).
2. *(Optional)* Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL` in Vercel Environment Variables.
3. Click **Deploy**. No authentication is required to explore the Demo data workspace.

---

## Assumptions

- Stalled task durations are deduplicated by unique task ID (and merged across overlapping block intervals when event timestamps exist) to prevent double-counting.
- Capacity exposure compares accumulated blocked hours against one standard weekly team capacity baseline (`Σ weeklyCapacityHours`, defaulting to `40h` per imported member).
- Financial exposure uses an explicit ₹2,000/h blended rate assumption displayed alongside every INR figure.
- In What-If simulations, delegated approval turnarounds use the target reviewer's empirical dataset average (or a `6h` baseline when no prior history exists), and backup/reassignment reductions use explicit assumptions displayed in the UI.
- Action Center status updates (`Planned`, `Completed`, `Dismissed`) and Demo Mode custom sandbox imports are stored locally in browser `localStorage` and do not alter external project-management tools.

---

## Limitations

- Live two-way OAuth webhooks from Jira, Asana, or Linear are not wired; teams currently import snapshots via CSV/JSON upload, manual table entry, or authenticated `POST /api/workspaces`.
- Imported custom datasets cap at 500 tasks per workspace and `10,000h` per task, and automatically break circular task dependencies (`A → B → A`) with a visible warning so the dependency graph remains acyclic.
- Dependency graph layout uses deterministic 4-column swimlanes rather than persisted manual node coordinates.
- Multi-hop calendar scheduling (accounting for public holidays or individual PTO calendars) is not modeled.

---

## Live Deployment URL

- **GitHub Repository**: [https://github.com/revolt-04/bottleneck-dna](https://github.com/revolt-04/bottleneck-dna)
- **Live Deployment URL**: [https://bottleneck-dna.vercel.app](https://bottleneck-dna.vercel.app)
