import { test, expect } from '../fixtures/test';
import { USERS, VALID_IBAN } from '../data/users';

test.describe('E2E: Compliance AML Review Workflow (REQ-05) @e2e @regression', () => {
  test('TC-28: High-value transfer goes to PENDING_REVIEW, Compliance rejects, user gets full refund', async ({
    loginPage,
    dashboardPage,
  }) => {
    // 1. Standard user sends 3,500 EUR external transfer (> 3,000 AML threshold)
    await loginPage.goto();
    await loginPage.login(USERS.standard.email, USERS.standard.password);

    await dashboardPage.submitTransfer({
      recipientName: 'Offshore Holdings',
      recipientIban: VALID_IBAN,
      transferType: 'EXTERNAL',
      fromCurrency: 'EUR',
      toCurrency: 'EUR',
      amount: '3500',
    });

    await expect(dashboardPage.transferSuccess).toContainText('Compliance review (AML hold)');
    // 3,500 + 52.50 fee = 3,552.50 reserved -> balance drops to 8,447.50
    await expect(dashboardPage.balanceEur).toHaveText('€8447.50');
    await expect(dashboardPage.txStatus('TX-1002')).toHaveText('PENDING_REVIEW');

    // 2. Compliance officer logs in and rejects TX-1002
    await dashboardPage.logout();
    await loginPage.login(USERS.compliance.email, USERS.compliance.password);

    await expect(dashboardPage.complianceBanner).toBeVisible();
    await dashboardPage.rejectButton('TX-1002').click();
    await expect(dashboardPage.txStatus('TX-1002')).toHaveText('REJECTED');

    // 3. Standard user logs back in and verifies full refund (principal + fee)
    await dashboardPage.logout();
    await loginPage.login(USERS.standard.email, USERS.standard.password);

    await expect(dashboardPage.balanceEur).toHaveText('€12000.00');
    await expect(dashboardPage.txStatus('TX-1002')).toHaveText('REJECTED');
  });

  test('TC-29: Compliance approves API-seeded held transfer in UI', async ({ api, loginPage, dashboardPage }) => {
    // Seed a PENDING_REVIEW transfer via API so the UI test focuses purely on Compliance approval
    const userToken = await api.loginAs(USERS.standard.email, USERS.standard.password);
    const res = await api.createTransfer(userToken, {
      recipientName: 'Verified Equipment Supplier',
      recipientIban: VALID_IBAN,
      transferType: 'INTERNAL',
      fromCurrency: 'EUR',
      toCurrency: 'EUR',
      amount: 4000,
    });
    const { transfer } = await res.json();

    await loginPage.goto();
    await loginPage.login(USERS.compliance.email, USERS.compliance.password);

    await dashboardPage.approveButton(transfer.id).click();
    await expect(dashboardPage.txStatus(transfer.id)).toHaveText('COMPLETED');
  });
});
