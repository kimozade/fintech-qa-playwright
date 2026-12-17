import { test, expect } from '../fixtures/test';
import { USERS } from '../data/users';

interface FeeCase {
  id: string;
  userKey: 'standard' | 'vip';
  transferType: 'EXTERNAL' | 'INTERNAL';
  fromCurrency: 'EUR' | 'USD';
  toCurrency: 'EUR' | 'USD';
  amount: number;
  expectedBaseFee: number;
  expectedFxFee: number;
  expectedTotalFee: number;
  expectedTotalDebited: number;
}

const DECISION_TABLE_CASES: FeeCase[] = [
  {
    id: 'R1: Standard + External + Same currency',
    userKey: 'standard',
    transferType: 'EXTERNAL',
    fromCurrency: 'EUR',
    toCurrency: 'EUR',
    amount: 100,
    expectedBaseFee: 1.5,
    expectedFxFee: 0,
    expectedTotalFee: 1.5,
    expectedTotalDebited: 101.5,
  },
  {
    id: 'R2: Standard + External + Cross-currency',
    userKey: 'standard',
    transferType: 'EXTERNAL',
    fromCurrency: 'EUR',
    toCurrency: 'USD',
    amount: 100,
    expectedBaseFee: 1.5,
    expectedFxFee: 0.5,
    expectedTotalFee: 2.0,
    expectedTotalDebited: 102.0,
  },
  {
    id: 'R3: Standard + Internal + Same currency',
    userKey: 'standard',
    transferType: 'INTERNAL',
    fromCurrency: 'EUR',
    toCurrency: 'EUR',
    amount: 100,
    expectedBaseFee: 0,
    expectedFxFee: 0,
    expectedTotalFee: 0,
    expectedTotalDebited: 100,
  },
  {
    id: 'R4: Standard + Internal + Cross-currency',
    userKey: 'standard',
    transferType: 'INTERNAL',
    fromCurrency: 'EUR',
    toCurrency: 'USD',
    amount: 100,
    expectedBaseFee: 0,
    expectedFxFee: 0.5,
    expectedTotalFee: 0.5,
    expectedTotalDebited: 100.5,
  },
  {
    id: 'R5: VIP + External + Same currency',
    userKey: 'vip',
    transferType: 'EXTERNAL',
    fromCurrency: 'EUR',
    toCurrency: 'EUR',
    amount: 100,
    expectedBaseFee: 0,
    expectedFxFee: 0,
    expectedTotalFee: 0,
    expectedTotalDebited: 100,
  },
  {
    id: 'R6: VIP + External + Cross-currency',
    userKey: 'vip',
    transferType: 'EXTERNAL',
    fromCurrency: 'EUR',
    toCurrency: 'USD',
    amount: 100,
    expectedBaseFee: 0,
    expectedFxFee: 0.5,
    expectedTotalFee: 0.5,
    expectedTotalDebited: 100.5,
  },
  {
    id: 'R7: VIP + Internal + Same currency',
    userKey: 'vip',
    transferType: 'INTERNAL',
    fromCurrency: 'USD',
    toCurrency: 'USD',
    amount: 100,
    expectedBaseFee: 0,
    expectedFxFee: 0,
    expectedTotalFee: 0,
    expectedTotalDebited: 100,
  },
  {
    id: 'R8: VIP + Internal + Cross-currency',
    userKey: 'vip',
    transferType: 'INTERNAL',
    fromCurrency: 'USD',
    toCurrency: 'EUR',
    amount: 100,
    expectedBaseFee: 0,
    expectedFxFee: 0.5,
    expectedTotalFee: 0.5,
    expectedTotalDebited: 100.5,
  },
  {
    id: 'Edge: Minimum 1.00 base fee floor for small Standard External transfer',
    userKey: 'standard',
    transferType: 'EXTERNAL',
    fromCurrency: 'EUR',
    toCurrency: 'EUR',
    amount: 20,
    expectedBaseFee: 1.0,
    expectedFxFee: 0,
    expectedTotalFee: 1.0,
    expectedTotalDebited: 21.0,
  },
];

test.describe('API: Fee Calculation Decision Table (REQ-04) @api @regression', () => {
  for (const tc of DECISION_TABLE_CASES) {
    test(tc.id, async ({ api }) => {
      const user = USERS[tc.userKey];
      const token = await api.loginAs(user.email, user.password);

      const res = await api.getQuote(token, {
        amount: tc.amount,
        transferType: tc.transferType,
        fromCurrency: tc.fromCurrency,
        toCurrency: tc.toCurrency,
      });

      expect(res.status()).toBe(200);
      const quote = await res.json();

      expect(quote.baseFee).toBe(tc.expectedBaseFee);
      expect(quote.fxFee).toBe(tc.expectedFxFee);
      expect(quote.totalFee).toBe(tc.expectedTotalFee);
      expect(quote.totalDebited).toBe(tc.expectedTotalDebited);
    });
  }
});
