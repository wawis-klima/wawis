// WAWIS 15.28 — synchronizacja przyrostowa iPhone'a (get_mobile_change_head / _batch). Na produkcji to główna droga
// odświeżania listy montaży; atrapa jej nie znała, więc testy szły zawsze pełnym odświeżeniem. Rejestr zmian jak
// wyzwalacze produkcji (jobs / job_access); włączany tylko w tym teście (store.mockIncrementalSync).
import { devices, expect, test } from '@playwright/test';
import { ADMIN, WORKER, loginWithoutReset, resetMockSupabase } from './mock-helpers.js';

const { defaultBrowserType: _defaultBrowserType, ...iphone14 } = devices['iPhone 14'];
const MOCK_STORE_KEY = 'klima-mock-supabase-store-v3';
test.use(iphone14);

test.describe('@mobile iPhone — synchronizacja przyrostowa', () => {
  test('zmiana statusu u pracownika trafia do administratora drogą przyrostową, bez przeładowania', async ({ browser }) => {
    const context = await browser.newContext(iphone14);
    const workerPage = await context.newPage();
    const adminPage = await context.newPage();

    await resetMockSupabase(workerPage);
    await workerPage.evaluate((key) => {
      const store = JSON.parse(window.localStorage.getItem(key) || '{}');
      store.mockIncrementalSync = true;
      window.localStorage.setItem(key, JSON.stringify(store));
    }, MOCK_STORE_KEY);
    await workerPage.reload();
    await loginWithoutReset(workerPage, WORKER);
    await loginWithoutReset(adminPage, ADMIN);

    // Administrator obserwuje listę „Nowe”; pracownik rozpoczyna montaż u siebie.
    await adminPage.locator('.statusActionButton[title="Nowe"]').click();
    await expect(adminPage.getByText('Klient Testowy A', { exact: true })).toBeVisible();

    await workerPage.locator('.statusActionButton[title="Nowe"]').click();
    await workerPage.getByText('Klient Testowy A', { exact: true }).click();
    await workerPage.getByRole('button', { name: /Rozpocznij/ }).first().click();

    // U administratora montaż znika z „Nowe” i pojawia się w „W trakcie” — bez przeładowania strony.
    await expect(adminPage.getByText('Klient Testowy A', { exact: true })).toHaveCount(0, { timeout: 20_000 });
    await adminPage.locator('.statusActionButton[title="W trakcie"]').click();
    await expect(adminPage.getByText('Klient Testowy A', { exact: true })).toBeVisible();

    const calls = await adminPage.evaluate(() => {
      let count = 0;
      window.__KLIMA_MOCK_SUPABASE__.mutate((store) => { count = Math.max(count, Number(store.mockIncrementalBatchCalls) || 0); });
      return count;
    });
    expect(calls, 'administrator pobrał zmiany przez get_mobile_change_batch').toBeGreaterThan(0);
    await context.close();
  });
});
