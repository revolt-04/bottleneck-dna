# Product Roadmap

---

## Completed (Current Release)
- **Phase 1 — Foundation & Overview:** Warm editorial UI, formula-backed KPI cards, `R-01`–`R-03` structural bottleneck cards, Supabase Auth + `profiles` RLS.
- **Phase 2 — Intelligence Engine & What-If Simulator:** 5-category deterministic detection (`INT-A1`..`INT-F1`), interval-merged blocked-hour accounting, non-mutating What-If simulation with newly-emerged bottleneck detection.
- **Phase 3 — Interactive Dependency Map:** 4-column React Flow (`@xyflow/react`) DAG with Employee, Approval, Task, and Project nodes, upstream/downstream highlighting, and multi-axis filters.
- **Phase 4 — Action Center & Multi-Scenario Demo:** Prioritized `P1`–`P4` interventions, 5 Mumbai demo workspaces (`Bandra Brandworks`..`Worli Works Agency`), collapsible sidebar, plain-English UX tooltips, 1-click simulator presets, and `/setup` onboarding (Manual, CSV/JSON upload, `POST /api/workspaces`, Campus & Industry templates).

---

## Near-Term (Post-Hackathon)
- **Complete Modularization Pass (`quality/final-pass`):** Finish splitting oversized engine/UI modules (< 300 lines per file), eliminate remaining `!` assertions, enforce strict ESLint rules with `--max-warnings 0`, and add GitHub Actions CI.
- **Multi-Workspace Cloud Switcher:** Allow authenticated users to store and switch between multiple saved snapshots in `public.user_workspaces`.
- **CSV/PDF Executive Export:** Export deterministic diagnostic reports and Action Center plans for sprint retrospectives.

---

## Long-Term
- **OAuth PM Tool Connectors:** Scheduled read-only sync from Jira, Linear, Asana, and ClickUp.
- **Distributed Rate Limiting & Webhooks:** Upstash Redis rate limiting and webhook ingestion with HMAC signature verification.
