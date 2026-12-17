import { test, expect } from '../fixtures/test';
import { USERS, VALID_IBAN } from '../data/users';

test.describe('API: Transfers, Balances & Idempotency (REQ-02, REQ-06) @api', () => {
  test('TC-05: Cross-currency transfer deducts amount + fee and converts correctly @smoke', async ({ api }) => {
    const token = await api.loginAs(USERS.standard.email, USERS.standard.password);

    const res = await api.createTransfer(token, {
      recipientName: 'Global SaaS Inc',
      recipientIban: VALID_IBAN,
      transferType: 'EXTERNAL',
      fromCurrency: 'EUR',
      toCurrency: 'USD',
      amount: 200,
      reference: 'Annual license',
    });

    expect(res.status()).toBe(201);
    const body = await res.json();

    // Base fee: 1.5% of 200 = 3.00; FX fee: 0.5% of 200 = 1.00; Total debited = 204.00
    expect(body.transfer.totalFee).toBe(4.0);
    expect(body.transfer.totalDebited).toBe(204.0);
    expect(body.transfer.convertedAmount).toBe(220.0); // 200 * 1.10
    expect(body.accounts.EUR.balance).toBe(11796.0); // 12,000 - 204
  });

  test('TC-34: Sequential repeat with same Idempotency-Key replays response without double charge @smoke', async ({ api }) => {
    const token = await api.loginAs(USERS.standard.email, USERS.standard.password);
    const key = 'idem-order-98765';
    const payload = {
      recipientName: 'Cloud Hosting Ltd',
      recipientIban: VALID_IBAN,
      transferType: 'INTERNAL' as const,
      fromCurrency: 'EUR' as const,
      toCurrency: 'EUR' as const,
      amount: 500,
    };

    const first = await api.createTransfer(token, payload, key);
    expect(first.status()).toBe(201);
    const firstBody = await first.json();

    const replay = await api.createTransfer(token, payload, key);
    expect(replay.status()).toBe(200);
    expect(replay.headers()['x-idempotent-replay']).toBe('true');

    const replayBody = await replay.json();
    expect(replayBody.transfer.id).toBe(firstBody.transfer.id);
    // Balance was only deducted once: 12,000 - 500 = 11,500
    expect(replayBody.accounts.EUR.balance).toBe(11500.0);
  });

  test('TC-33: Compliance role cannot initiate customer transfers (403)', async ({ api }) => {
    const complianceToken = await api.loginAs(USERS.compliance.email, USERS.compliance.password);

    const res = await api.createTransfer(complianceToken, {
      recipientName: 'Unauthorized Target',
      recipientIban: VALID_IBAN,
      amount: 100,
    });
    expect(res.status()).toBe(403);
  });
});
