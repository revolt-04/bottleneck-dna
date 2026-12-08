# Demo Workspaces & 30-Second Walkthrough

BOTTLENECK DNA includes **5 deterministic Mumbai-localized demo workspaces** plus a **no-signup custom data sandbox**, accessible in one click from `/login` via **Try Demo Workspace (No Sign-Up) →**.

All demo datasets are explicitly labeled **Demo data** in the header and use fixed reference dates (`2026-12-08`) so every metric, graph, and simulation is 100% reproducible.

---

## 1. The 5 Demo Workspaces

| # | Workspace | Slug | Scenario | Key Deterministic Outcome |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **Bandra Brandworks** | `founder-funnel` | Founder Approval Funnel | ~77% of pending approvals funnel through the Founder; delegating routine approvals drops Founder share to ~18% and surfaces the Creative Director as the new #1 approver. |
| **2** | **Colaba Creative Co.** | `single-point-of-failure` | Single Point of Failure | Lead Brand Designer has 0 backups and 9 downstream dependents across multiple projects; assigning a backup reduces tasks at risk. |
| **3** | **Powai Pixel Studio** | `repeated-blocking` | Repeated Stage Blocking | Nova Skincare Launch stalls 5 times within 42 days at the same review stage (`INT-D4`). |
| **4** | **Lower Parel Labs** | `chain-reaction` | Cascading Critical Path | Naive sum of blocked waits = `120h`, while merged overlapping elapsed wall-clock time = `40h` (`INT-F1`). |
| **5** | **Worli Works Agency** | `healthy-control` | Healthy Control Baseline | Zero critical bottlenecks; max approver share ≤ 30% across balanced peer reviewers. |

---

## 2. 30-Second Live Evaluation Flow

1. Open [https://bottleneck-dna.vercel.app](https://bottleneck-dna.vercel.app) and click **Try Demo Workspace (No Sign-Up) →**.
2. On **Overview Dashboard (`/`)**, inspect the top slowdown, hover any `?` tooltip, and expand **Formula & calculation** on any KPI card.
3. Switch scenarios using the top-right **Workspace Switcher** (or press keys `1`–`5` while the dropdown is open).
4. Open **Dependency Map (`/dependency-map`)** and click any Employee, Approval, Task, or Project card to trace upstream blockers and downstream impact.
5. Open **What-If Simulator (`/simulator`)** and click **Apply all 3 fixes** to compare Before vs. After metrics and newly emerged bottlenecks.
6. Open **Test Custom Data (`/setup`)**, click **Load Campus Ecosystem Sample** (or upload a CSV/JSON file), and click **Save & Analyze Workspace →** to see live diagnostics on custom input.
