import { test as base, expect } from '@playwright/test';
import { FinFlowApi } from '../api/finflow-api';
import { LoginPage } from '../pages/LoginPage';
import { DashboardPage } from '../pages/DashboardPage';

interface FinFlowFixtures {
  resetSut: void;
  api: FinFlowApi;
  loginPage: LoginPage;
  dashboardPage: DashboardPage;
}

export const test = base.extend<FinFlowFixtures>({
  // Runs automatically before every test, even tests that only inject `request`
  resetSut: [
    async ({ request }, use) => {
      const api = new FinFlowApi(request);
      await api.resetState();
      await use();
    },
    { auto: true },
  ],
  api: async ({ request }, use) => {
    await use(new FinFlowApi(request));
  },
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },
});

export { expect };
