# Bug Reporting Guidelines & Sample Report

A good bug report saves developers hours of guesswork. Below are the rules I follow when logging defects, followed by a real-world fintech example.

---

## Part 1: Bug Reporting Rules

### 1. One bug = one ticket
Never bundle unrelated issues together. If you spot a validation issue while testing a calculation bug, log two separate tickets so they can be prioritized and fixed independently.

### 2. Write a clear Title (*What + Where + When*)
Anyone scanning the backlog should understand the problem from the title alone — without opening the ticket.
- **Bad:** *"Refund broken"* or *"Bug in compliance queue"*
- **Good:** *"[Compliance API] Rejecting a PENDING_REVIEW transfer refunds only the principal amount, not the fee"*

### 3. Always include core context
- **Environment:** build/version, browser or API endpoint, and test account role/tier.
- **Preconditions:** starting balance, user tier, or existing data needed before step 1.
- **Related Requirement:** link to the spec or acceptance criteria (`REQ-XX`) so everyone agrees on what "expected" means.

### 4. Keep Steps to Reproduce minimal and deterministic
Write numbered steps using exact test data (`3,500.00 EUR`, `standard@finflow.demo`). Avoid vague actions like *"try a big transfer"*. Someone who has never seen the feature should be able to reproduce the bug on the first try.

### 5. Separate Expected vs. Actual Result (facts only)
- **Expected:** what the requirement says should happen.
- **Actual:** what actually happened (exact numbers, HTTP status codes, error messages). Don't guess the root cause here — stick to what you observed.

### 6. Distinguish Severity from Priority
| Dimension | What it measures | Examples in Fintech |
| :--- | :--- | :--- |
| **Severity** | Technical/business damage of the bug | **Critical (P0):** wrong balance/fee math, broken auth, AML bypass. **Minor:** typo or alignment glitch. |
| **Priority** | How urgently it must be fixed | **High:** blocks release or hurts active customers now. **Low:** rare edge case on an internal admin screen. |

### 7. Attach evidence & close the loop with regression tests
- Attach screenshots, videos, Playwright traces, or raw API request/response payloads.
- Once fixed, add a regression test and link it in the ticket so the bug never comes back silently.

---

## Part 2: Sample Bug Report

**ID:** BUG-104  
**Title:** [Compliance] Rejecting a `PENDING_REVIEW` transfer refunds only the principal amount, not the fee  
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

### Evidence (API Response / State)
```json
// Balance before transfer: 12000.00 EUR
// After POST /api/transfers (amount: 3500, fee: 52.50): 8447.50 EUR
// After POST /api/transfers/TX-1002/review {"decision": "REJECT"}:
{
  "transfer": { "id": "TX-1002", "status": "REJECTED", "totalDebited": 3552.5 },
  "userBalanceEur": 11947.5
}
```

### Impact
Direct customer financial loss and support escalations on every rejected high-value transfer.

### Regression Coverage
Covered by automated tests:
- API: `TC-23: Compliance rejects PENDING_REVIEW transfer -> REJECTED and refunds amount + fee` in `tests/api/compliance.api.spec.ts`
- E2E: `TC-23: High-value transfer goes to PENDING_REVIEW, Compliance rejects, user gets full refund` in `tests/e2e/compliance.spec.ts`
