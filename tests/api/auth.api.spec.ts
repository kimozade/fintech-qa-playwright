import { test, expect } from '../fixtures/test';
import { USERS } from '../data/users';

test.describe('API: Authentication & Lockout (REQ-01) @api', () => {
  test('TC-01: Valid credentials return token and user profile @smoke', async ({ api }) => {
    const res = await api.login(USERS.standard.email, USERS.standard.password);
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body.token).toBeTruthy();
    expect(body.user.email).toBe(USERS.standard.email);
    expect(body.user.tier).toBe('STANDARD');
  });

  test('TC-02: Wrong password returns 401 with remaining attempts', async ({ api }) => {
    const res = await api.login(USERS.standard.email, 'WrongPass!');
    expect(res.status()).toBe(401);

    const body = await res.json();
    expect(body.remainingAttempts).toBe(2);
  });

  test('TC-03: Account locks after 3 failed attempts and blocks valid login @smoke', async ({ api }) => {
    await api.login(USERS.standard.email, 'Wrong1');
    await api.login(USERS.standard.email, 'Wrong2');
    const thirdRes = await api.login(USERS.standard.email, 'Wrong3');
    expect(thirdRes.status()).toBe(423);

    // Even with the right password, a locked account must stay locked
    const validAfterLock = await api.login(USERS.standard.email, USERS.standard.password);
    expect(validAfterLock.status()).toBe(423);
  });

  test('TC-04: Unauthenticated request to /api/me is rejected with 401', async ({ request }) => {
    const res = await request.get('/api/me');
    expect(res.status()).toBe(401);
  });
});
