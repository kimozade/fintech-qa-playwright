# Traceability Matrix

This table maps business requirements to the exact test case IDs used in the Playwright specs.

| Req ID | Requirement Summary | Test Cases | Automated Spec | Tags | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **REQ-01** | User login, wrong password handling, 3-attempt lockout, auth guard | `TC-01` – `TC-04` | `tests/api/auth.api.spec.ts`, `tests/e2e/auth.spec.ts` | `@smoke`, `@api`, `@e2e` | Covered |
| **REQ-02** | Multi-currency accounts (EUR, USD), conversion & balance updates | `TC-05`, `TC-06` | `tests/api/transfers.api.spec.ts`, `tests/e2e/transfers.spec.ts` | `@smoke`, `@api`, `@e2e` | Covered |
| **REQ-03** | Transfer limits (min, per-tx, daily, insufficient funds, IBAN) | `TC-07` – `TC-17` | `tests/api/limits-bva.api.spec.ts`, `tests/e2e/transfers.spec.ts` | `@regression`, `@api`, `@e2e` | Covered |
| **REQ-04** | Fee calculation (Standard/VIP × External/Internal × FX) & live quote | `TC-18` – `TC-26`, `TC-06` | `tests/api/fees-decision-table.api.spec.ts`, `tests/e2e/transfers.spec.ts` | `@smoke`, `@regression`, `@api`, `@e2e` | Covered |
| **REQ-05** | AML review queue (`> 3000` hold, Approve, Reject + refund, invalid state transitions & role checks) | `TC-27` – `TC-33` | `tests/api/compliance.api.spec.ts`, `tests/api/transfers.api.spec.ts`, `tests/e2e/compliance.spec.ts` | `@regression`, `@api`, `@e2e` | Covered |
| **REQ-06** | Sequential API idempotency (`Idempotency-Key` prevents double debit) | `TC-34` | `tests/api/transfers.api.spec.ts` | `@smoke`, `@api` | Covered |
| **REQ-07** | Transaction history filters, search, and receipt modal | `TC-35` – `TC-37` | `tests/e2e/history.spec.ts` | `@regression`, `@e2e` | Covered |
