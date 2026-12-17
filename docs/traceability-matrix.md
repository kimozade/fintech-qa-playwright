# Traceability Matrix

This table links business requirements to test cases and automated Playwright specs, making it easy to see what is covered and where to find each test.

| Req ID | Requirement Summary | Test Cases | Automated Spec | Tags | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **REQ-01** | User login, wrong password handling, and 3-attempt lockout | TC-01, TC-02, TC-03 | `tests/e2e/auth.spec.ts`, `tests/api/auth.api.spec.ts` | `@smoke`, `@e2e`, `@api` | Covered |
| **REQ-02** | Multi-currency accounts (EUR, USD) & balance updates | TC-04, TC-05 | `tests/e2e/transfers.spec.ts`, `tests/api/transfers.api.spec.ts` | `@smoke`, `@e2e`, `@api` | Covered |
| **REQ-03** | Transfer limits (min, per-tx, daily, insufficient funds, IBAN) | TC-06 – TC-12 | `tests/api/limits-bva.api.spec.ts`, `tests/e2e/transfers.spec.ts` | `@regression`, `@api`, `@e2e` | Covered |
| **REQ-04** | Fee calculation (Standard/VIP × External/Internal × FX) | TC-13 – TC-21 | `tests/api/fees-decision-table.api.spec.ts`, `tests/e2e/transfers.spec.ts` | `@smoke`, `@regression`, `@api` | Covered |
| **REQ-05** | AML review queue (hold `> 3000`, Approve, Reject + refund, invalid transitions) | TC-22 – TC-26 | `tests/e2e/compliance.spec.ts`, `tests/api/compliance.api.spec.ts` | `@regression`, `@e2e`, `@api` | Covered |
| **REQ-06** | API idempotency (`Idempotency-Key` prevents double debit) | TC-27 | `tests/api/transfers.api.spec.ts` | `@smoke`, `@api` | Covered |
| **REQ-07** | Transaction history filters, search, and receipt modal | TC-28 – TC-30 | `tests/e2e/history.spec.ts` | `@regression`, `@e2e` | Covered |
