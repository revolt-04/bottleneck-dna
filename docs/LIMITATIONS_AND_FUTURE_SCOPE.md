# Limitations & Future Scope

An honest accounting of current system boundaries and planned extensions.

---

## 1. Current Limitations

1. **Snapshot-Based Ingestion (No Live OAuth Webhooks):** External tools (Jira, Asana, ClickUp, Linear, Trello) currently connect via CSV/JSON export, manual entry, or `POST /api/workspaces` rather than live two-way OAuth webhooks.
2. **In-Memory Rate Limiter:** `lib/auth/rate-limit.ts` uses per-instance serverless memory (`Map`), which resets on cold starts and is not shared across distributed edge/serverless instances.
3. **Weekly Capacity Baseline (No PTO/Holiday Calendar):** Capacity exposure compares blocked hours against static `weeklyCapacityHours` (`40h`/week default) without modeling regional holidays or individual PTO schedules.
4. **Deterministic 4-Column Graph Layout:** The Dependency Map places nodes in clean 4-column swimlanes (`Employee → Approval → Task → Project`) rather than persisting custom user-dragged coordinates.
5. **Import Bounds:** Custom workspace imports are capped at **500 tasks** per workspace, **1 MB** JSON request payload, and **`10,000h`** per task; circular dependencies are automatically broken to preserve a valid DAG.

---

## 2. Future Scope

- **Native OAuth Connectors:** Direct read-only sync adapters for Jira Cloud, Asana, Linear, and ClickUp.
- **Distributed Rate Limiting:** Back `checkRateLimit` with Upstash Redis for multi-region consistency.
- **Historical Trend Snapshots:** Store weekly `user_workspaces` snapshots to track bottleneck reduction over time.
- **Holiday & PTO-Aware Critical Path:** Incorporate team calendars into blocked-hour and turnaround calculations.
