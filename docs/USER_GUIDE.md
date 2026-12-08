# User Guide

Welcome to **BOTTLENECK DNA**! This guide walks you through diagnosing workflow bottlenecks in under 2 minutes.

---

## 1. Getting Started (Two Ways)

### Option A: Instant Demo Mode (No Sign-Up)
1. Open [https://bottleneck-dna.vercel.app](https://bottleneck-dna.vercel.app).
2. Click **Try Demo Workspace (No Sign-Up) →** at the top of the login card.
3. Use the top-right **Workspace Switcher** (or keys `1`–`5` when open) to switch between 5 pre-loaded Mumbai agency scenarios, or open **Test Custom Data (`/setup`)** to test your own tasks in the browser.

### Option B: Cloud Account (Save Your Organization's Data)
1. Click **Create a cloud account** on `/login` and sign up with your work email.
2. Confirm your email via the link sent to your inbox, then sign in.
3. You will be guided to **Import / Connect Data (`/setup`)** where you can:
   - Enter tasks manually (or click **Load Campus Ecosystem Sample** / **Load Industry Studio Sample**),
   - Upload a `.csv` or `.json` export from Asana, Jira, ClickUp, Linear, or Excel, or
   - Send a JSON payload directly to `POST /api/workspaces`.

---

## 2. Navigating the Workspace

| Page | What It Does |
| :--- | :--- |
| **Overview Dashboard (`/`)** | Shows total blocked hours (with naive vs. merged elapsed comparison), top approver share, estimated INR exposure, a 4-step Quick-Start guide, and formula-backed KPI cards. |
| **Bottleneck Intelligence (`/intelligence`)** | Lists every detected finding (`INT-A1`..`INT-F1`), filterable by severity and category, with expandable proof, affected tasks, and blameless context. |
| **Dependency Map (`/dependency-map`)** | Interactive 4-column graph (`Employee → Approval → Task → Project`). Click any node to highlight upstream blockers and downstream affected work. Red animated arrows mark active blocks. |
| **What-If Simulator (`/simulator`)** | Use 1-click **Quick try** presets (*Delegate routine approvals*, *Add backup approver*, *Rebalance tasks*, *Apply all 3 fixes*) or custom dropdowns to preview Before vs. After savings and newly emerged bottlenecks. |
| **Action Center (`/actions`)** | Prioritized interventions (`P1`–`P4`) generated from findings. Mark actions as **Planned**, **Completed**, or **Dismissed** (saved locally in your browser). |
| **Agency Data (`/data`)** | Filterable raw table of every task, status, blocker, and approval record. |
| **Rules & Formulas (`/methodology`)** | Complete reference of thresholds, severity rules, and interval-merging math. |
