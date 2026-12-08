# Security Policy

## 1. Supported Versions

| Branch | Status |
| :--- | :--- |
| `main` | Active production deployment (`https://bottleneck-dna.vercel.app`) |
| `quality/final-pass` | Active code-quality hardening branch |

---

## 2. Built-In Security Controls

- **Server-Side Authentication & Defense-in-Depth:**
  - `proxy.ts` refreshes Supabase SSR cookies and gates protected routes.
  - `app/(dashboard)/layout.tsx` independently verifies `supabase.auth.getUser()` or the `HttpOnly` `bottleneck_dna_demo=1` cookie.
  - `app/api/workspaces/route.ts` rejects unauthenticated and demo-only requests with `401 Unauthorized`.
- **PostgreSQL Row Level Security (RLS):**
  - `public.profiles` and `public.user_workspaces` enforce `auth.uid() = id` / `auth.uid() = user_id` for `authenticated` users only.
- **Input Validation & Bounds:**
  - `lib/auth/validation.ts` normalizes emails, enforces password rules, and blocks open redirects (`sanitizeRedirectPath`).
  - `lib/import/parser.ts` strips control characters, caps imports at `500` tasks (`1 MB` payload limit), clamps hour values (`[0, 10000]`), and breaks circular task dependencies.
- **Rate Limiting:**
  - Sliding-window rate limiting (`lib/auth/rate-limit.ts`) protects login, signup, and `POST /api/workspaces`.
- **Secrets Management:**
  - `.env.local` is gitignored; no `service_role`, `sb_secret`, or private API keys are stored in the repository or exposed to client bundles.

---

## 3. Reporting a Vulnerability

If you discover a security vulnerability, please **do not** open a public issue with exploit details. Contact the repository maintainer directly via GitHub (`@revolt-04`) with steps to reproduce, and we will investigate and patch promptly.
