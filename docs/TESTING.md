# Testing & Coverage Strategy

BOTTLENECK DNA uses **Node.js 24's built-in test runner (`node --test`)** with strict TypeScript verification and production build checks.

---

## 1. Test Suites (`tests/`)

| Suite | File | Scope Covered |
| :--- | :--- | :--- |
| **Overview Engine** | `tests/engine.test.ts` | Exact KPI formulas, `R-01`–`R-03` detection, empty/healthy dataset division-by-zero guards. |
| **Intelligence Engine** | `tests/intelligence.test.ts` | All 5 detection categories, determinism, no double-counting, malformed refs, boundary thresholds, What-If simulation & newly introduced bottleneck detection. |
| **5 Demo Workspaces** | `tests/workspaces.test.ts` | Registry completeness, referential integrity, DAG acyclicity, timestamp ordering, and exact scenario invariants across all 5 Mumbai datasets. |
| **Dependency Graph** | `tests/graph.test.ts` | Node/edge validity, multi-axis filters (project, employee, severity, blocked, edge kind), upstream/downstream highlighting, empty states. |
| **Action Center** | `tests/actions.test.ts` | Grounded action generation, empty-state handling, and single-source-of-truth parity across Overview, Intelligence, and Graph. |
| **Import Parser** | `tests/import-parser.test.ts` | Industry & Campus CSV templates, JSON template, malformed input rejection, DFS 2/3-node cycle breaking, `NaN`/`Infinity`/negative clamping, 500-row cap, control-char sanitization. |
| **Auth Validation** | `tests/auth-validation.test.ts` | Email normalization, password rules, open-redirect prevention, sliding-window rate limiter. |

---

## 2. Running Tests & Coverage

```bash
# Run all 38 tests across 7 suites
npm test

# Run with Node V8 coverage report
node --test --experimental-test-coverage tests/*.test.ts

# Full quality verification
npx tsc --noEmit && npm run lint && npm test && npm run build
```

### Measured Coverage Baseline
- **Tests:** `38 / 38` passing (`7` suites, `0` skipped)
- **Line Coverage:** `97.73%`
- **Branch Coverage:** `85.08%`
- **Function Coverage:** `94.63%`
