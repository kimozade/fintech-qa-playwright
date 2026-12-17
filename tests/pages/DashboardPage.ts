import { Locator, Page } from '@playwright/test';

export interface TransferFormInput {
  recipientName: string;
  recipientIban: string;
  transferType?: 'EXTERNAL' | 'INTERNAL';
  fromCurrency?: 'EUR' | 'USD';
  toCurrency?: 'EUR' | 'USD';
  amount: string;
  reference?: string;
}

export class DashboardPage {
  readonly userBadge: Locator;
  readonly logoutButton: Locator;
  readonly balanceEur: Locator;
  readonly balanceUsd: Locator;
  readonly dailyLimitInfo: Locator;

  // Transfer form
  readonly recipientNameInput: Locator;
  readonly recipientIbanInput: Locator;
  readonly transferTypeSelect: Locator;
  readonly fromCurrencySelect: Locator;
  readonly toCurrencySelect: Locator;
  readonly amountInput: Locator;
  readonly referenceInput: Locator;
  readonly sendTransferButton: Locator;

  // Live quote & feedback
  readonly feePreview: Locator;
  readonly quoteFee: Locator;
  readonly quoteRate: Locator;
  readonly quoteConverted: Locator;
  readonly quoteTotal: Locator;
  readonly transferError: Locator;
  readonly transferSuccess: Locator;

  // Compliance & History
  readonly complianceBanner: Locator;
  readonly statusFilter: Locator;
  readonly searchInput: Locator;
  readonly transactionsTable: Locator;
  readonly emptyHistory: Locator;

  // Receipt modal
  readonly receiptModal: Locator;
  readonly closeReceiptButton: Locator;

  constructor(private readonly page: Page) {
    this.userBadge = page.getByTestId('user-badge');
    this.logoutButton = page.getByTestId('logout-btn');
    this.balanceEur = page.getByTestId('balance-EUR');
    this.balanceUsd = page.getByTestId('balance-USD');
    this.dailyLimitInfo = page.getByTestId('daily-limit-info');

    this.recipientNameInput = page.getByLabel('Recipient Name');
    this.recipientIbanInput = page.getByLabel('Recipient IBAN');
    this.transferTypeSelect = page.getByLabel('Transfer Type');
    this.fromCurrencySelect = page.getByLabel('From Account');
    this.toCurrencySelect = page.getByLabel('Recipient Currency');
    this.amountInput = page.getByLabel('Amount');
    this.referenceInput = page.getByLabel('Payment Reference (optional)');
    this.sendTransferButton = page.getByTestId('send-transfer-btn');

    this.feePreview = page.getByTestId('fee-preview');
    this.quoteFee = page.getByTestId('quote-fee');
    this.quoteRate = page.getByTestId('quote-rate');
    this.quoteConverted = page.getByTestId('quote-converted');
    this.quoteTotal = page.getByTestId('quote-total');
    this.transferError = page.getByTestId('transfer-error');
    this.transferSuccess = page.getByTestId('transfer-success');

    this.complianceBanner = page.getByTestId('compliance-banner');
    this.statusFilter = page.getByTestId('status-filter');
    this.searchInput = page.getByTestId('search-input');
    this.transactionsTable = page.getByTestId('transactions-table');
    this.emptyHistory = page.getByTestId('empty-history');

    this.receiptModal = page.getByTestId('receipt-modal');
    this.closeReceiptButton = page.getByTestId('close-receipt-btn');
  }

  async fillTransferForm(input: TransferFormInput): Promise<void> {
    await this.recipientNameInput.fill(input.recipientName);
    await this.recipientIbanInput.fill(input.recipientIban);
    if (input.transferType) {
      await this.transferTypeSelect.selectOption(input.transferType);
    }
    if (input.fromCurrency) {
      await this.fromCurrencySelect.selectOption(input.fromCurrency);
    }
    if (input.toCurrency) {
      await this.toCurrencySelect.selectOption(input.toCurrency);
    }
    await this.amountInput.fill(input.amount);
    if (input.reference) {
      await this.referenceInput.fill(input.reference);
    }
  }

  async submitTransfer(input: TransferFormInput): Promise<void> {
    await this.fillTransferForm(input);
    await this.sendTransferButton.click();
  }

  txRow(txId: string): Locator {
    return this.page.getByTestId(`tx-row-${txId}`);
  }

  txStatus(txId: string): Locator {
    return this.page.getByTestId(`tx-status-${txId}`);
  }

  approveButton(txId: string): Locator {
    return this.page.getByTestId(`approve-btn-${txId}`);
  }

  rejectButton(txId: string): Locator {
    return this.page.getByTestId(`reject-btn-${txId}`);
  }

  receiptButton(txId: string): Locator {
    return this.page.getByTestId(`receipt-btn-${txId}`);
  }

  async logout(): Promise<void> {
    await this.logoutButton.click();
  }
}
