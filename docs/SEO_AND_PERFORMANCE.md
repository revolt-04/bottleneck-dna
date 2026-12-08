# SEO & Performance Architecture

BOTTLENECK DNA is optimized for fast initial load, clean crawlability, and zero layout shift.

---

## 1. SEO, Metadata & Crawlability

- **Root Metadata (`app/layout.tsx`):** Configures `metadataBase` from `NEXT_PUBLIC_SITE_URL` (`https://bottleneck-dna.vercel.app`), templated `<title>` (`%s | BOTTLENECK DNA`), Open Graph tags, Twitter summary card, and `robots: { index: true, follow: true }`.
- **Robots (`app/robots.ts`):** Exposes `/robots.txt` allowing `/` and pointing crawlers to `${siteUrl}/sitemap.xml`.
- **Sitemap (`app/sitemap.ts`):** Exposes `/sitemap.xml` indexing `/`, `/intelligence`, `/dependency-map`, `/simulator`, `/actions`, `/data`, and `/methodology`.

---

## 2. Performance & Bundle Efficiency

- **Deterministic System Font Stack (`app/globals.css`):** Uses native system sans, editorial serif, and monospace stacks—eliminating external Google Fonts network latency and render-blocking font downloads.
- **Pure Client Memoization:** `WorkspaceProvider` memoizes `computeAgencyOverview`, `analyzeAgencyIntelligence`, and `buildActionItems` via `useMemo`, keeping workspace switching and What-If simulations instantaneous (`< 15ms`).
- **Zero-Effect Local Storage Sync:** Uses React 19's `useSyncExternalStore` for sidebar collapse, workspace selection, and Action Center state without cascading `useEffect` re-renders.
- **Turbopack Production Build:** Next.js `16.5.1` Turbopack compiles all 14 routes cleanly with static prerendering for `/login`, `/signup`, `/robots.txt`, `/sitemap.xml`, and `/_not-found`.
