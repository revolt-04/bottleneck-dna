# Accessibility Statement & Standards

BOTTLENECK DNA is built to meet **WCAG 2.1 Level AA** accessibility standards across keyboard navigation, screen-reader semantics, and color contrast.

---

## 1. Implemented Accessibility Controls

- **Skip-to-Content Landmark:** Every dashboard layout includes an `sr-only focus:not-sr-only` **Skip to main content** link jumping directly to `#main-content`.
- **Keyboard-Accessible Controls:**
  - `QuickSearch` opens with `Ctrl+K` / `Cmd+K` and closes with `Escape`.
  - `WorkspaceSwitcher` supports `ArrowDown`, `ArrowUp`, `Enter`, `Escape`, and `1`–`5` hotkeys with `role="listbox"` / `role="option"` and `aria-selected`.
  - `InfoHint` (`?` tooltips) open on hover, focus, or click/tap with `aria-expanded` and `aria-describedby`.
  - Mobile navigation drawer uses `role="dialog"`, `aria-modal="true"`, and `Escape` dismissal.
- **Form & Table Semantics:**
  - Manual task table in `/setup` provides explicit `scope="col"` headers and per-row `aria-label` attributes on every `<input>` and `<select>`.
  - Setup tabs implement `role="tablist"`, `role="tab"`, `aria-selected`, `aria-controls`, and `role="tabpanel"`.
  - Login and Sign-Up forms expose `aria-invalid`, `role="alert"` error banners, and password visibility toggles.
- **Live Regions:** What-If Simulator comparison metrics use `aria-live="polite"` so screen readers announce updated deltas when interventions are toggled.
- **Color Contrast & Focus:** Primary `#171614` and secondary `#575148` / `#5E584F` inks maintain ≥ 4.5:1 contrast on `#FAF8F4` and `#EDE7DC`; `:focus-visible` outlines (`2px solid #171614`) remain visible everywhere.
