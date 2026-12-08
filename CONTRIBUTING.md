# Contributing to BOTTLENECK DNA

Thank you for contributing to **BOTTLENECK DNA**! Please follow these engineering and quality conventions.

---

## 1. Local Development Setup

```bash
git clone https://github.com/revolt-04/bottleneck-dna.git
cd bottleneck-dna
npm install
cp .env.example .env.local   # Optional: add Supabase keys for cloud auth
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and click **Try Demo Workspace (No Sign-Up) →**.

---

## 2. Coding Standards

- **Strict TypeScript:** `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`. Never use `any`, `@ts-ignore`, or `@ts-nocheck`. Avoid non-null assertions (`!`).
- **Deterministic Core Logic:** Keep all calculation, detection, graph, and simulation logic inside pure TypeScript modules under `lib/` with zero LLM calls and zero employee-scoring logic.
- **Separation of Concerns:** Keep React UI components focused on presentation/interaction and route handlers thin (`parse -> validate -> authorize -> service -> respond`).
- **Accessibility:** Preserve all `aria-*` attributes, form `<label>` / `aria-label` associations, keyboard shortcuts, landmarks, and WCAG AA contrast.
- **Database Migrations:** All SQL files must live in `supabase/migrations/` with Row Level Security (RLS) enabled. Never edit an already-applied migration.

---

## 3. Commit & Pull Request Checklist

We use **Conventional Commits** (`feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`).

Before opening a PR or committing, verify all four gates pass:

```bash
npx tsc --noEmit
npm run lint
npm test
npm run build
```
