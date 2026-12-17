import { test as base, expect } from '@playwright/test';
import { FinFlowApi } from '../api/finflow-api';
import { LoginPage } from '../pages/LoginPage';
import { DashboardPage } from '../pages/DashboardPage';

interface FinFlowFixtures {
  api: FinFlowApi;
  loginPage: LoginPage;
  dashboardPage: DashboardPage;
}

export const test = base.extend<FinFlowFixtures>({
  api: async ({ request }, use) => {
    const api = new FinFlowApi(request);
    await api.resetState();
    await use(api);
  },
  loginPage: async ({ page, api }, use) => {
    void api; // ensures state reset runs before UI tests
    await use(new LoginPage(page));
  },
  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },
});

export { expect };
