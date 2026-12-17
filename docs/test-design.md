# Test Design — FinFlow Payment Portal

Instead of guessing test cases, the scenarios in this project are built using four practical test design techniques.

---

## 1. Decision Table — Transfer Fees (REQ-04)

Fees depend on three factors: **User Tier**, **Transfer Type**, and **Currency Pair**.
- **Base fee:** Standard + External = `1.5%` (minimum `1.00`). Internal or VIP = `0.00`.
- **FX fee:** Cross-currency (`EUR → USD` or `USD → EUR`) adds `0.5%` for everyone.

| Rule | User Tier | Transfer Type | Cross-Currency? | Base Fee | FX Fee | Example (`100.00 EUR`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **R1** | Standard | External | No | `1.5%` (min `1.00`) | `0%` | Fee: `1.50` (`101.50` debit) |
| **R2** | Standard | External | Yes | `1.5%` (min `1.00`) | `0.5%` | Fee: `2.00` (`102.00` debit) |
| **R3** | Standard | Internal | No | `0%` | `0%` | Fee: `0.00` (`100.00` debit) |
| **R4** | Standard | Internal | Yes | `0%` | `0.5%` | Fee: `0.50` (`100.50` debit) |
| **R5** | VIP | External | No | `0%` | `0%` | Fee: `0.00` (`100.00` debit) |
| **R6** | VIP | External | Yes | `0%` | `0.5%` | Fee: `0.50` (`100.50` debit) |
| **R7** | VIP | Internal | No | `0%` | `0%` | Fee: `0.00` (`100.00` debit) |
| **R8** | VIP | Internal | Yes | `0%` | `0.5%` | Fee: `0.50` (`100.50` debit) |

**Extra edge case (minimum fee floor):**
- Standard + External transfer of `20.00 EUR`: `1.5%` is `0.30`, so the minimum `1.00 EUR` fee must kick in (`21.00 EUR` total debit).

---

## 2. Boundary Value Analysis (BVA) — Limits & AML Threshold (REQ-03, REQ-05)

### Transfer Amount (Standard User, EUR)
| Boundary | Test Value | Expected Result |
| :--- | :--- | :--- |
| Below minimum | `0.00` / `-10.00` | `400 Bad Request` — amount must be at least 0.01 |
| Exact minimum | `0.01` | `201 Created` — `COMPLETED` (base fee `1.00` for external) |
| At AML threshold | `3000.00` | `201 Created` — `COMPLETED` (no AML hold) |
| Just above AML threshold | `3000.01` | `201 Created` — `PENDING_REVIEW` (held for Compliance) |
| At per-tx limit | `5000.00` | `201 Created` — `PENDING_REVIEW` |
| Above per-tx limit | `5000.01` | `422 Unprocessable Entity` — exceeds per-transaction limit |

### Daily Limit (Standard User = `10,000.00`)
- Transfer 1 (`5,000.00`) + Transfer 2 (`5,000.00`) = `10,000.00` → Allowed.
- Transfer 3 (`0.01`) on the same day → Rejected (`422`, exceeds daily limit).

---

## 3. State Transition — Transfer Lifecycle (REQ-05)

| Current State | Action / Event | Next State | Balance Impact |
| :--- | :--- | :--- | :--- |
| *(New)* | Standard `<= 3000` or any VIP transfer | `COMPLETED` | `amount + fee` deducted |
| *(New)* | Standard `> 3000` | `PENDING_REVIEW` | `amount + fee` reserved (deducted) |
| `PENDING_REVIEW` | Compliance clicks **Approve** | `COMPLETED` | No change (stays deducted) |
| `PENDING_REVIEW` | Compliance clicks **Reject** | `REJECTED` | `amount + fee` refunded in full |
| `COMPLETED` | Compliance tries to Approve/Reject | *Error (`409`)* | No change |
| `REJECTED` | Compliance tries to Approve/Reject | *Error (`409`)* | No change |

---

## 4. Equivalence Partitioning — Auth & Validation (REQ-01, REQ-03)

- **Login credentials:**
  - Valid email + valid password → `200 OK` + session token.
  - Valid email + wrong password (1st, 2nd try) → `401 Unauthorized` + remaining attempts.
  - Valid email + wrong password (3rd try) → `423 Locked`.
  - Locked account + correct password → Still `423 Locked`.
- **Recipient IBAN:**
  - Valid format (`DE89370400440532013000`) → Accepted.
  - Too short / missing country code / special chars (`12345`, `INVALID!`) → `400 Bad Request`.
