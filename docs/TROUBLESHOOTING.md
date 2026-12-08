# Troubleshooting Guide

Common issues during local setup, Supabase integration, or Vercel deployment and how to resolve them.

---

## 1. `PGRST205: Could not find the table 'public.user_workspaces'`
- **Cause:** The second SQL migration (`supabase/migrations/20261208000002_create_user_workspaces.sql`) has not been executed in Supabase yet.
- **Fix:** Open **Supabase Dashboard → SQL Editor → New query**, paste the contents of `20261208000002_create_user_workspaces.sql`, and click **Run**. Until applied, signed-in workspaces fall back to browser `localStorage`.

---

## 2. Email Confirmation Link Fails or Redirects to Wrong Host
- **Cause:** `NEXT_PUBLIC_SITE_URL` or Supabase **Redirect URLs** do not match the deployed domain.
- **Fix:**
  1. Set `NEXT_PUBLIC_SITE_URL` to your exact Vercel URL (`https://bottleneck-dna.vercel.app`).
  2. Add `https://bottleneck-dna.vercel.app/auth/callback` and `http://localhost:3000/auth/callback` in **Supabase → Authentication → URL Configuration**.

---

## 3. `401 Unauthorized` on `POST /api/workspaces` in Demo Mode
- **Cause:** `POST /api/workspaces` is strictly restricted to authenticated Supabase users (`app/api/workspaces/route.ts`).
- **Expected Behavior:** In Demo Mode, `/setup` automatically runs the parser locally in the browser (`Custom Sandbox`) without calling `/api/workspaces`. To persist workspaces to PostgreSQL, sign in with a cloud account.

---

## 4. `Circular dependency` or Clamped Hours Warning on CSV/JSON Import
- **Cause:** Uploaded tasks contained a cycle (`A -> B -> A`), negative hours, `NaN`/`Infinity`, or values > `10,000h`.
- **Fix:** Review the yellow **Import cleanup notes** banner in `/setup` and adjust the source rows if needed; the importer automatically breaks back-edges and clamps bounds so the graph and metrics stay valid.

---

## 5. TypeScript Errors After Moving Route Files in Next.js 16
- **Fix:** Delete stale generated types in `.next/types` and re-run `npx next typegen && npx tsc --noEmit`.
