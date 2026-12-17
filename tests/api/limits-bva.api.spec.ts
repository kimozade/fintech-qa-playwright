import { test, expect } from '../fixtures/test';
import { USERS, VALID_IBAN } from '../data/users';

const AMOUNT_BOUNDARIES = [
  { tc: 'TC-07', label: '0.00 (below min)', amount: 0, expectedHttp: 400, expectedStatus: null },
  { tc: 'TC-08', label: '-10.00 (negative)', amount: -10, expectedHttp: 400, expectedStatus: null },
  { tc: 'TC-09', label: '0.01 (exact min)', amount: 0.01, expectedHttp: 201, expectedStatus: 'COMPLETED' },
  { tc: 'TC-10', label: '3000.00 (at AML threshold)', amount: 3000.0, expectedHttp: 201, expectedStatus: 'COMPLETED' },
  { tc: 'TC-11', label: '3000.01 (just above AML threshold)', amount: 3000.01, expectedHttp: 201, expectedStatus: 'PENDING_REVIEW' },
  { tc: 'TC-12', label: '5000.00 (at Standard per-tx limit)', amount: 5000.0, expectedHttp: 201, expectedStatus: 'PENDING_REVIEW' },
  { tc: 'TC-13', label: '5000.01 (above Standard per-tx limit)', amount: 5000.01, expectedHttp: 422, expectedStatus: null },
];

test.describe('API: Transfer Limits BVA & Validation (REQ-03) @api @regression', () => {
  for (const bva of AMOUNT_BOUNDARIES) {
    test(`${bva.tc}: Amount boundary ${bva.label}`, async ({ api }) => {
      const token = await api.loginAs(USERS.standard.email, USERS.standard.password);

      const res = await api.createTransfer(token, {
        recipientName: 'Boundary Vendor',
        recipientIban: VALID_IBAN,
        transferType: 'INTERNAL',
        fromCurrency: 'EUR',
        toCurrency: 'EUR',
        amount: bva.amount,
      });

      expect(res.status()).toBe(bva.expectedHttp);
      if (bva.expectedStatus) {
        const body = await res.json();
        expect(body.transfer.status).toBe(bva.expectedStatus);
      }
    });
  }

  test('TC-14: Daily limit (10,000 EUR) blocks transfer that pushes total over cap', async ({ api }) => {
    const token = await api.loginAs(USERS.standard.email, USERS.standard.password);

    const first = await api.createTransfer(token, {
      recipientName: 'Supplier A',
      recipientIban: VALID_IBAN,
      transferType: 'INTERNAL',
      fromCurrency: 'EUR',
      toCurrency: 'EUR',
      amount: 5000,
    });
    expect(first.status()).toBe(201);

    const second = await api.createTransfer(token, {
      recipientName: 'Supplier B',
      recipientIban: VALID_IBAN,
      transferType: 'INTERNAL',
      fromCurrency: 'EUR',
      toCurrency: 'EUR',
      amount: 5000,
    });
    expect(second.status()).toBe(201);

    // 10,000.01 total today -> should be rejected
    const third = await api.createTransfer(token, {
      recipientName: 'Supplier C',
      recipientIban: VALID_IBAN,
      transferType: 'INTERNAL',
      fromCurrency: 'EUR',
      toCurrency: 'EUR',
      amount: 0.01,
    });
    expect(third.status()).toBe(422);
    const body = await third.json();
    expect(body.error).toContain('daily limit');
  });

  test('TC-15: Insufficient funds rejected when amount + fee exceeds balance', async ({ api }) => {
    const token = await api.loginAs(USERS.standard.email, USERS.standard.password);

    // Standard USD balance is 4,000.00. External transfer of 3,990 + 1.5% fee (59.85) = 4,049.85 > 4,000
    const res = await api.createTransfer(token, {
      recipientName: 'US Vendor',
      recipientIban: VALID_IBAN,
      transferType: 'EXTERNAL',
      fromCurrency: 'USD',
      toCurrency: 'USD',
      amount: 3990,
    });
    expect(res.status()).toBe(422);
    const body = await res.json();
    expect(body.error).toContain('Insufficient funds');
  });

  test('TC-16: Invalid IBAN format is rejected with 400', async ({ api }) => {
    const token = await api.loginAs(USERS.standard.email, USERS.standard.password);

    const res = await api.createTransfer(token, {
      recipientName: 'Bad IBAN Co',
      recipientIban: '123-INVALID',
      amount: 50,
    });
    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.error).toContain('Invalid IBAN');
  });
});
