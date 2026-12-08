# Design System & Visual Language

BOTTLENECK DNA uses a **warm editorial, high-contrast operational aesthetic** built with **Tailwind CSS 4** and custom CSS variables in [`app/globals.css`](../app/globals.css).

---

## 1. Color Tokens

| Token / Hex | Role | Usage |
| :--- | :--- | :--- |
| `#FAF8F4` (`--background`) | Primary Canvas | Main page background and warm off-white surfaces. |
| `#EDE7DC` (`--sidebar-sand`) | Navigation Rail | Collapsible left sidebar and drawer background. |
| `#FFFFFF` (`--surface`) | Card Surface | Metric cards, finding cards, simulator panels, graph canvas. |
| `#F4F0E8` (`--surface-warm`) | Subtle Surface | Scenario banners, active pills, input backgrounds. |
| `#171614` (`--foreground`) | Primary Ink | Headings, primary buttons, active indicators, focus outlines. |
| `#575148` / `#5E584F` | Secondary Ink | Subtitles, metadata labels (WCAG AA compliant on `#FAF8F4` and `#EDE7DC`). |
| `#0E5E6F` | Teal Accent | Links, formula breakdowns, Live Workspace badges. |
| `#DF4B26` / `#A52E18` | Critical Severity | Critical bottlenecks, active red dependency blocks. |
| `#DF8B17` / `#855A10` | High / Watch | High-severity findings, Demo data indicator dot. |
| `#1B4FD8` | Medium Severity | Medium-severity findings, Planned action badges. |
| `#1B8A72` / `#115E4D` | Healthy / Positive | Healthy baseline cards, Completed status, simulator gains. |

---

## 2. Typography

Configured in [`app/globals.css`](../app/globals.css) using deterministic system/editorial font stacks (zero external font network dependency):
- **Display / Editorial Serif (`.font-editorial`):** `"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, Cambria, serif` with `-0.02em` tracking for page headings and hero KPI figures.
- **Body Sans (`--font-sans`):** `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`.
- **Formula & Telemetry Mono (`--font-mono`):** `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` with `tabular-nums` for aligned metrics.

---

## 3. Reusable Primitives

- **`BrandAuraBackdrop` & `BrandPaletteDots`** (`components/ui/brand-aura.tsx`) — Subtle organic editorial gradients and palette dots.
- **`InfoHint`** (`components/ui/info-hint.tsx`) — Accessible `?` tooltip button explaining metrics in plain English on hover, focus, or tap.
- **Custom SVG Icon Set** (`components/ui/icons.tsx`) — Lightweight inline icons with `aria-hidden="true"` where decorative.
