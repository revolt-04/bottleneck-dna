# Authentication & User Profiles

BOTTLENECK DNA supports two cleanly separated access modes:

1. **Instant Demo Mode (No Sign-Up):** Triggered via the **Try Demo Workspace (No Sign-Up)** button on `/login`, which sets an `HttpOnly` cookie (`bottleneck_dna_demo=1`).
2. **Cloud Account Mode (Supabase Auth):** Email + password authentication with PKCE email confirmation, server-side validation, rate limiting, and per-user PostgreSQL persistence.

---

## 1. Access Control Layers

Every protected route is guarded at **two** server-side layers plus API-level checks:

1. **Route Proxy (`proxy.ts`):**
   - Refreshes Supabase SSR session cookies on every request.
   - Allows public access only to `/login`, `/signup`, `/auth/*`, `/api/*`, `/robots.txt`, and `/sitemap.xml`.
   - Redirects unauthenticated visitors without `bottleneck_dna_demo=1` to `/login?next=<encodedPath>`.
   - Redirects already-authenticated users away from `/login` and `/signup` to `/`.
2. **Dashboard Layout Guard (`app/(dashboard)/layout.tsx`):**
   - Server Component defense-in-depth check calling `supabase.auth.getUser()` and inspecting the `bottleneck_dna_demo` cookie.
   - Queries `public.profiles` for `full_name` and `agency_name`, and queries `public.user_workspaces` for the user's latest saved workspace.
3. **API Guard (`app/api/workspaces/route.ts`):**
   - Both `GET` and `POST` require `supabase.auth.getUser()`. Demo Mode cookies alone cannot call `/api/workspaces` (`401 Unauthorized`).

---

## 2. Account & Demo Isolation

- Authenticated accounts **never** see Demo Mode datasets (`Bandra Brandworks`, etc.) mixed into their workspace switcher or dashboard.
- First-time signed-in users with zero saved rows in `user_workspaces` are routed to `/setup` to enter manual tasks, load a Campus/Industry template, or upload CSV/JSON data.
- Returning signed-in users with a saved workspace in `user_workspaces` are routed directly to `/` on login.

---

## 3. Input Validation & Security Helpers (`lib/auth/`)

- **`validation.ts`:**
  - `validateLoginInput`: Normalizes email (`trim().toLowerCase()`), validates RFC-like email format, enforces minimum 8-character password.
  - `validateSignupInput`: Validates full name (`2–120` chars), agency name (`2–120` chars), email, password (`8–128` chars), and confirmation match.
  - `sanitizeRedirectPath`: Prevents open-redirect attacks by rejecting `//`, protocol schemes (`http:`, `javascript:`), and non-`/` paths.
- **`rate-limit.ts`:**
  - Sliding-window in-memory rate limiter (`checkRateLimit`) protecting `loginAction` (10 attempts / 15 min), `signupAction` (6 attempts / 15 min), and `POST /api/workspaces` (20 imports / 10 min).
