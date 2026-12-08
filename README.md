# BOTTLENECK DNA

Deterministic workflow diagnostics for small creative and marketing agencies (5–50 people).

BOTTLENECK DNA uncovers hidden approval queues, single-role dependency hubs, and cross-project handoff stalls using explicit, auditable rules—never AI guesswork and never employee blame.

## Phase 1 Foundation

- **Responsive App Shell & Navigation**: Desktop sidebar + accessible mobile drawer with persistent **Demo data** labeling.
- **Realistic Demo Agency Dataset**: *Northstar Creative Studio* (14 people, 6 active projects, 26 tasks) with deliberate structural bottlenecks and a healthy baseline project (`Kestrel Coffee — Social Retainer`) for direct contrast.
- **Overview Dashboard (`/`)**: 6 live-calculated impact metric cards (each showing its exact formula and expandable live math breakdown), detected structural bottlenecks (`R-01`, `R-02`, `R-03`), and project-level delay impact table.
- **Demo Data Inspector (`/data`)**: Filterable table of all source tasks, dependencies, and approval gates so anyone can audit every formula by hand.
- **Rules & Formulas (`/methodology`)**: Transparent documentation of detection thresholds, KPI formulas, and blameless structural design.

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Verification Commands

```bash
npx tsc --noEmit   # Strict TypeScript check
npm run lint       # ESLint check
npm test           # Unit tests for deterministic formulas & rules
npm run build      # Production build verification
```

## Environment Variables

Copy `.env.example` to `.env.local` and configure:

- `NEXT_PUBLIC_SUPABASE_URL` *(required for authentication)*: Your Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` *(required for authentication)*: Your Supabase project anon public key.
- `NEXT_PUBLIC_SITE_URL` *(optional)*: Canonical base URL used for auth callbacks, Open Graph metadata, `sitemap.xml`, and `robots.txt` (defaults to `http://localhost:3000` locally or `https://bottleneck-dna.vercel.app`).

## Database Migrations

All SQL migrations live in `supabase/migrations/`:

- `20261208000001_create_profiles.sql`: Creates `public.profiles`, automatic user-provisioning trigger on `auth.users`, and strict Row Level Security (RLS) policies so authenticated users can only read and update their own profile.

See [`docs/architecture.md`](./docs/architecture.md) for the full module breakdown.
