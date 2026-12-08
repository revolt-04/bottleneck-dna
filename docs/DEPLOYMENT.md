# Deployment Guide (Vercel + Supabase)

BOTTLENECK DNA is deployed on **Vercel** at [https://bottleneck-dna.vercel.app](https://bottleneck-dna.vercel.app).

---

## 1. Prerequisites

- GitHub repository: `https://github.com/revolt-04/bottleneck-dna` (`main` branch)
- Node.js `20+` (verified on Node `24.22.1`)
- Supabase project with both SQL migrations applied (see [`supabase-setup.md`](./supabase-setup.md))

---

## 2. Environment Variables

Configure these variables in **Vercel → Project Settings → Environment Variables** (matching [`.env.example`](../.env.example)):

| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional (Required for Cloud Auth) | Supabase project URL (`https://<ref>.supabase.co`). |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional (Required for Cloud Auth) | Supabase publishable/anon key (client-safe; enforced by RLS). |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Canonical production URL (`https://bottleneck-dna.vercel.app`) for SEO metadata, `sitemap.xml`, and auth callbacks. |

---

## 3. Deploy Steps

1. Import `revolt-04/bottleneck-dna` in [Vercel](https://vercel.com/new) with **Framework Preset: Next.js** and **Branch: `main`**.
2. Add the 3 environment variables above.
3. Click **Deploy**. Vercel runs `npm run build` (`next build` with Turbopack).
4. In **Supabase → Authentication → URL Configuration**, set **Site URL** to `https://bottleneck-dna.vercel.app` and add `https://bottleneck-dna.vercel.app/auth/callback` to **Redirect URLs**.

---

## 4. Post-Deployment Smoke Verification

Verified live against `https://bottleneck-dna.vercel.app`:
- Unauthenticated `GET /`, `/intelligence`, `/setup` → `307` redirect to `/login`.
- `GET /login`, `/signup`, `/robots.txt`, `/sitemap.xml` → `200 OK`.
- Demo Mode (`bottleneck_dna_demo=1`) across `/`, `/intelligence`, `/dependency-map`, `/simulator`, `/actions`, `/setup`, `/data`, `/methodology` → `200 OK`.
- Unauthenticated & Demo-only `POST /api/workspaces` → `401 Unauthorized`.
