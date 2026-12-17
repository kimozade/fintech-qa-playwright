import { test, expect } from '../fixtures/test';
import { USERS } from '../data/users';

test.describe('E2E: Authentication (REQ-01) @e2e', () => {
  test('TC-01: Standard user logs in, sees balances, and logs out @smoke', async ({ loginPage, dashboardPage }) => {
    await loginPage.goto();
    await loginPage.login(USERS.standard.email, USERS.standard.password);

    await expect(dashboardPage.userBadge).toContainText('Alex Morgan (STANDARD)');
    await expect(dashboardPage.balanceEur).toHaveText('€12000.00');
    await expect(dashboardPage.balanceUsd).toHaveText('$4000.00');

    await dashboardPage.logout();
    await expect(loginPage.submitButton).toBeVisible();
  });

  test('TC-03: Three failed password attempts lock the account in UI', async ({ loginPage }) => {
    await loginPage.goto();

    await loginPage.login(USERS.standard.email, 'Wrong1');
    await expect(loginPage.errorAlert).toContainText('Invalid email or password');

    await loginPage.login(USERS.standard.email, 'Wrong2');
    await expect(loginPage.errorAlert).toContainText('Invalid email or password');

    await loginPage.login(USERS.standard.email, 'Wrong3');
    await expect(loginPage.errorAlert).toContainText('Account is locked');
  });
});
