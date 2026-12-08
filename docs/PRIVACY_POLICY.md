# Privacy Policy (BOTTLENECK DNA)

*Last updated: December 8, 2026*

BOTTLENECK DNA is an operational workflow diagnostics application. This policy explains what data is processed and how it is protected.

---

## 1. Data We Collect & Process

- **Demo Mode (No Sign-Up):** Clicking **Try Demo Workspace (No Sign-Up)** sets a single functional `HttpOnly` cookie (`bottleneck_dna_demo=1`). Custom sandbox imports and Action Center planning states stay in your browser's `localStorage` and are not uploaded to our servers.
- **Cloud Accounts:** When you register, we store your **email address**, **full name**, **organization/agency name**, and **role** in `public.profiles` via Supabase Auth.
- **Imported Workspaces:** When signed in and submitting via `/setup` or `POST /api/workspaces`, your normalized workspace snapshot is stored in `public.user_workspaces` scoped strictly to your `user_id`.

---

## 2. Security & Access Controls

- All cloud tables enforce **PostgreSQL Row Level Security (RLS)** (`auth.uid() = id` / `auth.uid() = user_id`).
- No third-party ad trackers, behavioral analytics, or data-broker sharing are used.
- No employee performance scores are computed or stored.

---

## 3. Data Deletion

Signed-in users can request account deletion through the project administrator or Supabase Auth user deletion, which cascades (`ON DELETE CASCADE`) to delete all rows in `public.profiles` and `public.user_workspaces`. Browser-local Demo/Action data can be cleared at any time via browser storage settings.
