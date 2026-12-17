import { test, expect } from '../fixtures/test';
import { USERS, VALID_IBAN } from '../data/users';

test.describe('E2E: Transaction History, Filters & Receipt (REQ-07) @e2e @regression', () => {
  test.beforeEach(async ({ api, loginPage }) => {
    // Seed one PENDING_REVIEW transfer via API alongside the default COMPLETED TX-1001
    const token = await api.loginAs(USERS.standard.email, USERS.standard.password);
    await api.createTransfer(token, {
      recipientName: 'Alpha Logistics',
      recipientIban: VALID_IBAN,
      transferType: 'EXTERNAL',
      fromCurrency: 'EUR',
      toCurrency: 'EUR',
      amount: 3200,
      reference: 'Container #88',
    });

    await loginPage.goto();
    await loginPage.login(USERS.standard.email, USERS.standard.password);
  });

  test('TC-28: Filter by status shows only matching transactions', async ({ dashboardPage }) => {
    await dashboardPage.statusFilter.selectOption('PENDING_REVIEW');
    await expect(dashboardPage.txRow('TX-1002')).toBeVisible();
    await expect(dashboardPage.txRow('TX-1001')).toBeHidden();

    await dashboardPage.statusFilter.selectOption('COMPLETED');
    await expect(dashboardPage.txRow('TX-1001')).toBeVisible();
    await expect(dashboardPage.txRow('TX-1002')).toBeHidden();
  });

  test('TC-29: Search by recipient name and handle empty results', async ({ dashboardPage }) => {
    await dashboardPage.searchInput.fill('Alpha Logistics');
    await expect(dashboardPage.txRow('TX-1002')).toBeVisible();
    await expect(dashboardPage.txRow('TX-1001')).toBeHidden();

    await dashboardPage.searchInput.fill('NonExistentCompanyXYZ');
    await expect(dashboardPage.emptyHistory).toBeVisible();
  });

  test('TC-30: Receipt modal displays full fee breakdown and reference', async ({ dashboardPage }) => {
    await dashboardPage.receiptButton('TX-1002').click();

    await expect(dashboardPage.receiptModal).toBeVisible();
    await expect(dashboardPage.receiptModal).toContainText('Alpha Logistics');
    await expect(dashboardPage.receiptModal).toContainText('€3200.00');
    await expect(dashboardPage.receiptModal).toContainText('€48.00'); // 1.5% base fee
    await expect(dashboardPage.receiptModal).toContainText('Container #88');

    await dashboardPage.closeReceiptButton.click();
    await expect(dashboardPage.receiptModal).toBeHidden();
  });
});
