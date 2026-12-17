# Sample Bug Report

> Example of how I document defects found during exploratory or regression testing.

---

**ID:** BUG-104  
**Title:** Rejecting a `PENDING_REVIEW` transfer refunds only the principal amount, not the fee  
**Severity:** Critical (P0 — Financial discrepancy)  
**Priority:** High  
**Environment:** FinFlow Staging (`v1.4.2`), API `POST /api/transfers/:id/review`  
**Related Requirement:** REQ-05 (Compliance Reject must refund full debited amount)

### Summary
When a Compliance officer rejects a held transfer, the customer's balance is credited back with `amount` only. The transfer fee (`baseFee + fxFee`) remains deducted, causing the customer to lose money on a transfer that never settled.

### Preconditions
- Standard user (`standard@finflow.demo`) has `12,000.00 EUR` balance.
- User submits an external EUR transfer of `3,500.00 EUR` (fee: `52.50 EUR`, total debited: `3,552.50 EUR`).
- Transfer is created with status `PENDING_REVIEW`; balance drops to `8,447.50 EUR`.

### Steps to Reproduce
1. Log in as Compliance (`compliance@finflow.demo`).
2. Locate the `PENDING_REVIEW` transfer (`TX-1002`) in the review queue.
3. Click **Reject** (or send `POST /api/transfers/TX-1002/review` with `{"decision": "REJECT"}`).
4. Log back in as `standard@finflow.demo` and check the EUR balance.

### Expected Result
- Transfer status changes to `REJECTED`.
- Full debited amount (`3,552.50 EUR`) is refunded.
- EUR balance returns to `12,000.00 EUR`.

### Actual Result
- Transfer status changes to `REJECTED`.
- Only `3,500.00 EUR` is refunded.
- EUR balance is `11,947.50 EUR` (`52.50 EUR` missing).

### Impact
Direct customer financial loss and support escalations on every rejected high-value transfer.

### Regression Coverage
Covered by automated test `Compliance rejects held transfer and refunds principal + fee` in `tests/e2e/compliance.spec.ts` and `tests/api/compliance.api.spec.ts`.
