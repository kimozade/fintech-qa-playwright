import { test, expect } from '../fixtures/test';
import { USERS, VALID_IBAN } from '../data/users';

test.describe('E2E: Sending Transfers & Live Fee Preview (REQ-02, REQ-03, REQ-04) @e2e', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.login(USERS.standard.email, USERS.standard.password);
  });

  test('TC-05: Live fee quote and cross-currency transfer updates balance and history @smoke', async ({ dashboardPage }) => {
    await dashboardPage.fillTransferForm({
      recipientName: 'Berlin Tech Labs',
      recipientIban: VALID_IBAN,
      transferType: 'EXTERNAL',
      fromCurrency: 'EUR',
      toCurrency: 'USD',
      amount: '200',
      reference: 'Q4 Invoice',
    });

    // Live quote preview: 1.5% base (3.00) + 0.5% FX (1.00) = 4.00 EUR fee, 204.00 total debit, 220.00 USD received
    await expect(dashboardPage.feePreview).toBeVisible();
    await expect(dashboardPage.quoteFee).toHaveText('€4.00');
    await expect(dashboardPage.quoteRate).toHaveText('1.10');
    await expect(dashboardPage.quoteConverted).toHaveText('$220.00');
    await expect(dashboardPage.quoteTotal).toHaveText('€204.00');

    await dashboardPage.sendTransferButton.click();

    await expect(dashboardPage.transferSuccess).toContainText('completed successfully');
    await expect(dashboardPage.balanceEur).toHaveText('€11796.00');
    await expect(dashboardPage.transactionsTable).toContainText('Berlin Tech Labs');
  });

  test('TC-12: Shows clear validation error when exceeding per-transaction limit @regression', async ({ dashboardPage }) => {
    await dashboardPage.submitTransfer({
      recipientName: 'Over Limit Vendor',
      recipientIban: VALID_IBAN,
      transferType: 'EXTERNAL',
      fromCurrency: 'EUR',
      toCurrency: 'EUR',
      amount: '5500',
    });

    await expect(dashboardPage.transferError).toContainText('exceeds per-transaction limit');
    await expect(dashboardPage.balanceEur).toHaveText('€12000.00');
  });
});
