# Supabase Setup Guide

Follow these steps to connect a Supabase project for cloud authentication and workspace persistence.

> **Note:** Demo Mode works even without Supabase configured, but Cloud Sign-Up/Login and `public.user_workspaces` persistence require a Supabase project.

---

## 1. Create Project & Copy Keys

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **Project Settings → API** and copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable / `anon` key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Create `.env.local` from `.env.example`:
   ```bash
   cp .env.example .env.local
   ```
   Fill in your Supabase URL, anon key, and `NEXT_PUBLIC_SITE_URL=http://localhost:3000` (or your Vercel URL in production).

> **Security:** Never put `service_role` or `sb_secret_*` keys in `.env.local` or client code. Only the RLS-protected publishable/anon key is used.

---

## 2. Apply SQL Migrations

Open **Supabase Dashboard → SQL Editor → New query** and run both migrations in exact chronological order:

1. [`supabase/migrations/20261208000001_create_profiles.sql`](../supabase/migrations/20261208000001_create_profiles.sql)
   - Creates `public.profiles`, the `handle_new_user()` trigger on `auth.users`, and user-scoped RLS policies.
2. [`supabase/migrations/20261208000002_create_user_workspaces.sql`](../supabase/migrations/20261208000002_create_user_workspaces.sql)
   - Creates `public.user_workspaces` with JSONB `dataset` storage, `(user_id, updated_at DESC)` index, and strict RLS policies.

---

## 3. Configure Auth URLs

In **Supabase Dashboard → Authentication → URL Configuration**:
- **Site URL:** `https://bottleneck-dna.vercel.app` (or `http://localhost:3000` for local-only dev)
- **Redirect URLs:** Add both:
  - `http://localhost:3000/auth/callback`
  - `https://bottleneck-dna.vercel.app/auth/callback`

---

## 4. Verify RLS Protection

Anonymous (`anon`) REST requests to `/rest/v1/profiles` and `/rest/v1/user_workspaces` should return `HTTP 401` (`42501: permission denied`), confirming Row Level Security is active.
