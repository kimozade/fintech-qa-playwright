# FinFlow — Fintech QA & Playwright Automation Showcase

[![Playwright Tests](https://github.com/kimozade/fintech-qa-playwright/actions/workflows/playwright.yml/badge.svg)](https://github.com/kimozade/fintech-qa-playwright/actions/workflows/playwright.yml)

A portfolio project built from a **Test Analyst** perspective, combining structured test analysis with **Playwright + TypeScript** API and E2E automation.

Instead of pointing tests at an unstable public demo site, this repo includes **FinFlow** — a small, self-contained demo payment portal (UI + REST API) modeling core fintech rules: multi-currency accounts, tiered transfer fees, transaction limits, idempotency protection, and an AML compliance review queue. *(Note: FinFlow is a simplified in-memory demo SUT; known simplifications are documented in the Test Strategy.)*

---

## What's Inside

### 1. Test Analysis & QA Docs (`docs/`)
- [**Test Strategy**](docs/test-strategy.md) — scope, demo SUT simplifications, risk-based priorities (P0–P2), API vs UI split, and release criteria.
- [**Test Design**](docs/test-design.md) — practical application of Decision Tables (fees), Boundary Value Analysis (limits & AML thresholds), State Transitions (review lifecycle), and Equivalence Partitioning.
- [**Traceability Matrix**](docs/traceability-matrix.md) — maps every requirement (`REQ-01`–`REQ-07`) to exact test case IDs (`TC-01`–`TC-37`) and Playwright specs.
- [**Bug Reporting Rules & Sample**](docs/bug-report-example.md) — defect reporting guidelines (title format, severity vs. priority, evidence) plus an illustrative financial bug report.

### 2. Automated Test Suite (`tests/`)
- **40 automated test cases** (31 API + 9 UI E2E; `TC-01`, `TC-03`, and `TC-28` are covered at both API and E2E layers).
- **Page Object Model** (`tests/pages/`) and typed **API client** (`tests/api/finflow-api.ts`).
- **Automatic state reset fixture** (`tests/fixtures/test.ts`) that resets the in-memory backend before every test, running in a single worker to keep runs deterministic.
- **Hybrid testing:** API seeding prepares test data quickly before UI checks.
- **Tag-based runs:** `@smoke`, `@regression`, `@api`, `@e2e`.

---

## Project Structure

```text
fintech-qa-playwright/
├── docs/                           # Test Strategy, Test Design, Traceability Matrix, Bug Report
├── sut/                            # Self-contained FinFlow demo app (Node HTTP API + UI)
│   ├── server.mjs
│   └── public/
├── tests/
│   ├── api/                        # API specs (Auth, Fees Decision Table, Limits BVA, Idempotency, AML)
│   ├── e2e/                        # Browser E2E specs (Auth, Transfers, Compliance flow, History/Receipts)
│   ├── pages/                      # Page Object Model classes
│   ├── fixtures/                   # Custom Playwright fixtures & automatic state reset
│   └── data/                       # Test users & constants
├── .github/workflows/playwright.yml # CI pipeline (GitHub Actions)
└── playwright.config.ts
```

---

## Quick Start

```bash
# 1. Install dependencies & Chromium
npm install
npx playwright install chromium

# 2. Run the full suite (starts FinFlow automatically)
npm test

# 3. Open the HTML report
npm run report
```

### Useful Scripts

| Command | What it runs |
| :--- | :--- |
| `npm test` | Full API + E2E suite (40 tests) |
| `npm run test:smoke` | Critical `@smoke` checks only |
| `npm run test:api` | API & business-rule tests |
| `npm run test:e2e` | Browser E2E user journeys |
| `npm run test:ui` | Interactive Playwright UI mode |
| `npm run typecheck` | TypeScript strict check (`tsc --noEmit`) |
| `npm run start:sut` | Run FinFlow manually at `http://127.0.0.1:3100` |
