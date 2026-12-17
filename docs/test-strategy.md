# Test Strategy — FinFlow Payment Portal

## 1. Context & Goal
FinFlow is a small payment portal where Standard and VIP customers hold multi-currency accounts (EUR, USD), send domestic or cross-currency transfers, and go through automated AML review when a transfer crosses the risk threshold.

The goal of this test suite is simple: make sure money is calculated accurately, limits and compliance rules cannot be bypassed, and the main user flows work smoothly without flaky tests.

## 2. What Is In Scope
- **Authentication & Access Control:** login, wrong credentials, account lock after 3 failed attempts, role separation (User vs Compliance).
- **Transfer Rules & Math:** fee calculation, FX conversion, balance deduction, and refunds on rejected transfers.
- **Limits & Validation:** minimum amount, per-transfer cap, daily cap, IBAN format, insufficient funds.
- **Compliance (AML) Workflow:** holding high-value Standard transfers, approving to settle, rejecting with full refund.
- **API Safety:** idempotency keys (no double charges on retries) and unauthorized access checks.
- **UI Flows:** live fee preview, sending transfers, filtering/searching history, viewing receipts.

## 3. Out of Scope
- Load / stress testing and penetration testing.
- Visual pixel-diff testing across mobile viewports.
- External banking rails or real payment gateways (this demo uses deterministic in-memory state).

## 4. Risk-Based Priority
In payments, not all bugs hurt equally. Tests are prioritized by financial and compliance impact:

| Priority | Area | Why it matters | Test Level |
| :--- | :--- | :--- | :--- |
| **P0 (Critical)** | Balance math, fees, refunds, idempotency | Wrong math or double charges cause direct financial loss | API + E2E (`@smoke`) |
| **P0 (Critical)** | Auth lockout & Compliance permissions | Security breach or bypassing AML checks | API + E2E (`@smoke`) |
| **P1 (High)** | Per-transfer & daily limits | Regulatory and fraud exposure | API Data-Driven (`@regression`) |
| **P1 (High)** | AML hold, approve, and reject flow | Blocked customer money or missed risk checks | E2E + API (`@regression`) |
| **P2 (Medium)** | History filters, search, receipt modal | Poor user experience, support tickets | E2E (`@regression`) |

## 5. How We Split API vs UI Tests
- **API tests** handle the heavy lifting: all boundary values, fee combinations, negative validations, idempotency retries, and permission checks. They run fast and pinpoint backend issues immediately.
- **UI E2E tests** focus on real user journeys: logging in, checking the live fee quote, sending a transfer, reviewing it as Compliance, and checking the history and receipt.
- **Test Isolation:** every test resets the demo backend via `POST /api/test/reset` before running, so tests never affect each other and can run in any order.

## 6. Release Readiness (Exit Criteria)
- 100% of `@smoke` tests pass with zero retries.
- 100% of `@api` and `@e2e` regression tests pass in CI.
- No open P0/P1 defects in fee calculation, balance updates, or compliance transitions.
