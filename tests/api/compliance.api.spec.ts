import { test, expect } from '../fixtures/test';
import { USERS, VALID_IBAN } from '../data/users';

test.describe('API: Compliance AML State Transitions (REQ-05) @api @regression', () => {
  test('TC-27: Compliance approves PENDING_REVIEW transfer -> COMPLETED', async ({ api }) => {
    const userToken = await api.loginAs(USERS.standard.email, USERS.standard.password);
    const complianceToken = await api.loginAs(USERS.compliance.email, USERS.compliance.password);

    const createRes = await api.createTransfer(userToken, {
      recipientName: 'High Value Partner',
      recipientIban: VALID_IBAN,
      transferType: 'EXTERNAL',
      fromCurrency: 'EUR',
      toCurrency: 'EUR',
      amount: 3500,
    });
    const { transfer } = await createRes.json();
    expect(transfer.status).toBe('PENDING_REVIEW');

    const reviewRes = await api.reviewTransfer(complianceToken, transfer.id, 'APPROVE', 'Verified invoice');
    expect(reviewRes.status()).toBe(200);
    const reviewed = await reviewRes.json();
    expect(reviewed.transfer.status).toBe('COMPLETED');
  });

  test('TC-28: Compliance rejects PENDING_REVIEW transfer -> REJECTED and refunds amount + fee', async ({ api }) => {
    const userToken = await api.loginAs(USERS.standard.email, USERS.standard.password);
    const complianceToken = await api.loginAs(USERS.compliance.email, USERS.compliance.password);

    // 3,500 EUR + 1.5% fee (52.50) = 3,552.50 debited -> balance drops to 8,447.50
    const createRes = await api.createTransfer(userToken, {
      recipientName: 'Flagged Entity',
      recipientIban: VALID_IBAN,
      transferType: 'EXTERNAL',
      fromCurrency: 'EUR',
      toCurrency: 'EUR',
      amount: 3500,
    });
    const created = await createRes.json();
    expect(created.accounts.EUR.balance).toBe(8447.5);

    const rejectRes = await api.reviewTransfer(complianceToken, created.transfer.id, 'REJECT', 'AML flag');
    expect(rejectRes.status()).toBe(200);
    expect((await rejectRes.json()).transfer.status).toBe('REJECTED');

    // Full 3,552.50 must be refunded back to 12,000.00
    const meRes = await api.getMe(userToken);
    const me = await meRes.json();
    expect(me.user.accounts.EUR.balance).toBe(12000.0);
  });

  test('TC-30: Cannot review an already COMPLETED transfer (409 Conflict)', async ({ api }) => {
    const complianceToken = await api.loginAs(USERS.compliance.email, USERS.compliance.password);

    const res = await api.reviewTransfer(complianceToken, 'TX-1001', 'REJECT');
    expect(res.status()).toBe(409);
  });

  test('TC-31: Cannot review an already REJECTED transfer (409 Conflict)', async ({ api }) => {
    const userToken = await api.loginAs(USERS.standard.email, USERS.standard.password);
    const complianceToken = await api.loginAs(USERS.compliance.email, USERS.compliance.password);

    const createRes = await api.createTransfer(userToken, {
      recipientName: 'Already Rejected Entity',
      recipientIban: VALID_IBAN,
      amount: 3500,
    });
    const { transfer } = await createRes.json();

    const firstReject = await api.reviewTransfer(complianceToken, transfer.id, 'REJECT');
    expect(firstReject.status()).toBe(200);

    const secondReview = await api.reviewTransfer(complianceToken, transfer.id, 'APPROVE');
    expect(secondReview.status()).toBe(409);
  });

  test('TC-32: Standard user cannot approve their own held transfer (403 Forbidden)', async ({ api }) => {
    const userToken = await api.loginAs(USERS.standard.email, USERS.standard.password);

    const createRes = await api.createTransfer(userToken, {
      recipientName: 'Self Approval Attempt',
      recipientIban: VALID_IBAN,
      amount: 3500,
    });
    const { transfer } = await createRes.json();

    const selfApprove = await api.reviewTransfer(userToken, transfer.id, 'APPROVE');
    expect(selfApprove.status()).toBe(403);
  });
});
