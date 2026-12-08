# Ethics, Blameless Design & Safety

BOTTLENECK DNA is engineered with **strict ethical guardrails** so workflow analytics empower teams without surveilling or scoring individuals.

---

## 1. Blameless Structural Diagnostics (Core Principle)

- **No Individual Performance Scoring:** The engine never assigns productivity grades, velocity scores, or "slowest employee" rankings.
- **Structural Framing Only:** Every finding describes *queue concentration*, *routing rules*, *missing backup coverage*, or *upstream dependency coupling* (e.g., *"Founder & CEO holds 78.6% of all pending approvals — review routing rule, not individual speed"*).
- **Visible Blameless Context:** Every `BottleneckCard` and `FindingDetailCard` displays a dedicated **Structural view** callout explaining why the issue is systemic.

---

## 2. Deterministic Transparency (Zero AI Black Box)

- All detection (`INT-A1`..`INT-F1`), impact accounting, and What-If simulations run via deterministic TypeScript rules—never opaque LLM guesses.
- Every KPI card exposes its exact mathematical formula, live plugged-in values, and supporting task IDs.

---

## 3. Data & Operational Safety

- **No Destructive Side Effects:** What-If simulations deep-clone the dataset (`cloneDataset`) so baseline records are never mutated.
- **Explicit Local State Disclosure:** Action Center status changes (`Planned`, `Completed`, `Dismissed`) display an explicit notice that tracking is stored locally in the browser and does not alter live agency tools.
- **Strict Tenant Isolation:** Authenticated users are isolated by Supabase Row Level Security (`auth.uid() = user_id`), and Demo Mode data is never mixed into real accounts.
