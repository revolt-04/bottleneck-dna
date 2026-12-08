# Responsible AI, Data & Hackathon Disclosure

This document provides clear disclosures regarding data sources, deterministic logic, and operational boundaries in **BOTTLENECK DNA**.

---

## 1. Deterministic Engine (No AI/LLM Guessing)
- **Zero LLM in Core Diagnostics:** All KPIs, bottleneck detections (`INT-A1`..`INT-F1`), severity ratings, dependency graph edges, What-If simulations, and Action Center priorities are computed by deterministic TypeScript rules in `lib/engine/`, `lib/intelligence/`, and `lib/graph/`.
- **Auditable Math:** Every metric exposes its exact mathematical formula and plugged-in calculation values.

## 2. Fictional Demo Data Disclosure
- All five pre-loaded workspaces (*Bandra Brandworks*, *Colaba Creative Co.*, *Powai Pixel Studio*, *Lower Parel Labs*, and *Worli Works Agency*) are **100% fictional datasets** created for demonstration and testing.
- Every UI view running on demo records displays a **Demo data** badge in the top header and footer.
- All employee names, client names, and project timelines are fictional and do not represent real companies or individuals.

## 3. Financial & Simulation Assumptions
- **Estimated Financial Exposure (`₹2,000/h`):** Uses a clearly labeled blended hourly rate assumption multiplied by deduplicated/interval-merged blocked hours.
- **What-If Projections:** Delegated turnaround improvements and backup queue reductions rely on explicit empirical or baseline assumptions shown in the Simulator UI.
- **Local Planning State:** Action Center statuses (`Planned`, `Completed`, `Dismissed`) are stored in browser `localStorage` and do not alter external project-management tools.
