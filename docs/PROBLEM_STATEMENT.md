# Problem Statement & Track Alignment

**Hackathon Track:** *Campus & Industries | Build Smarter Ecosystems*

---

## 1. The Structural Problem

Across both **industry teams** (5–50 person creative, product, engineering, and marketing studios) and **campus ecosystems** (university innovation cells, student technical festivals, research & incubation labs), projects miss deadlines not because individuals work slowly, but because of **invisible structural bottlenecks**:

1. **Approval Funnels:** Routine sign-offs (copy tweaks, social resizes, purchase orders, safety permits) route through a single Founder, Dean, or Faculty Coordinator instead of delegated leads.
2. **Single Points of Failure (SPOFs):** A key specialist or student lead has zero designated backups while blocking multiple parallel tracks.
3. **Repeated Stage Blocking:** The same review stage stalls independent projects week after week.
4. **Cascading Critical Paths:** Multiple downstream deliverables wait behind one upstream gate simultaneously, making naive hour sums misleading (`120h` naive vs. `40h` merged wall-clock elapsed).

---

## 2. Why Existing Tools Fall Short

- Standard PM boards (Jira, Asana, Trello) show *what* is delayed, not **why the routing structure caused it**.
- Naive AI summaries invent numbers, cannot be audited by hand, and risk scoring/blaming individual team members.

---

## 3. The BOTTLENECK DNA Solution

BOTTLENECK DNA diagnoses **structural workflow coupling**—never employee performance—using:
- **6 Deterministic Detection Rules** (`INT-A1`, `INT-B1`, `INT-C1`, `INT-D1–D4`, `INT-E1`, `INT-F1`) with visible mathematical formulas.
- **Interval-Merged Impact Accounting** preventing double-counting across overlapping waits.
- **4-Column Interactive Dependency Map** (`@xyflow/react`) tracing Employee → Approval → Task → Project chains.
- **Non-Mutating What-If Simulator** testing delegation, backups, and task rebalancing—and warning when a fix introduces a *new* bottleneck elsewhere.
