# Test Strategy — FinFlow Payment Portal

## 1. Context & Goal
FinFlow is a demo payment portal built as a self-contained test target. Standard and VIP customers hold multi-currency accounts (EUR, USD), send internal or external transfers, and go through an AML review step when a Standard transfer crosses the risk threshold.

The goal of this test suite is to verify fee math, transfer limits, compliance state transitions, and core user journeys in a deterministic setup.

## 2. What Is In Scope
- **Authentication & Access Control:** login, wrong credentials, account lock after 3 failed attempts, role separation (User vs Compliance), and unauthenticated API rejection.
- **Transfer Rules & Math:** fee calculation, FX conversion, balance deduction, and full refunds on rejected transfers.
- **Limits & Validation:** minimum amount, per-transfer cap, daily cap, IBAN format, insufficient funds.
- **Compliance (AML) Workflow:** holding high-value Standard transfers, approving to settle, rejecting with full refund, and blocking invalid transitions from `COMPLETED` or `REJECTED`.
- **API Safety:** sequential `Idempotency-Key` replay handling.
- **UI Flows:** live fee preview, sending transfers, filtering/searching history, viewing receipts.

## 3. Out of Scope & Demo SUT Simplifications
FinFlow is a lightweight training/portfolio SUT rather than a production banking core, so several areas are intentionally simplified or out of scope:
- **No real calendar or FX normalization for daily limits:** `getDailySpent()` sums active transfers in the current in-memory session (excluding the seeded historical `TX-1001`) across currencies as raw numeric amounts.
- **Sequential idempotency only:** `Idempotency-Key` is checked before reading the request body in a single-process Node server, so tests verify sequential retries rather than concurrent race conditions.
- **In-memory state & basic session tokens:** restarts clear state; no persistence, rate limiting, load/stress testing, or mobile pixel-diff checks.

## 4. Risk-Based Priority
In payments, defects carry uneven risk. Tests are prioritized by financial and compliance impact:

| Priority | Area | Why it matters | Test Level |
| :--- | :--- | :--- | :--- |
| **P0 (Critical)** | Balance math, fees, refunds, idempotency | Wrong math or double charges cause direct financial loss | API + E2E (`@smoke`) |
| **P0 (Critical)** | Auth lockout & Compliance permissions | Unauthorized access or bypassing AML checks | API + E2E (`@smoke`) |
| **P1 (High)** | Per-transfer & daily limits | Regulatory and fraud exposure | API Data-Driven (`@regression`) |
| **P1 (High)** | AML hold, approve, and reject flow | Blocked customer money or missed risk checks | E2E + API (`@regression`) |
| **P2 (Medium)** | History filters, search, receipt modal | Poor user experience, support tickets | E2E (`@regression`) |

## 5. How We Split API vs UI Tests
- **API tests** cover boundary values, the fee decision table, negative validations, sequential idempotency retries, and permission checks. They execute quickly and isolate backend rules.
- **UI E2E tests** cover end-to-end user journeys: logging in, checking the live fee quote, sending a transfer, reviewing it as Compliance, and checking history and receipts.
- **Test Isolation:** an automatic Playwright fixture (`resetSut` in `tests/fixtures/test.ts`) calls `POST /api/test/reset` before every test, and tests run with `workers: 1` against the single in-memory server to avoid cross-test interference.

## 6. Release Readiness (Exit Criteria)
- All `@smoke` checks pass with zero retries (`--retries=0`), enforced as a dedicated step in CI.
- The full `@api` and `@e2e` suite passes in CI (allowing 1 retry on non-smoke UI steps if needed, while investigating any flakiness).
- No open P0/P1 defects in fee calculation, balance updates, or compliance transitions.
