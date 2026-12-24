// WAWIS 15.51 — „Serwisy” na komputerze: lista „Po SMS”, przegląd z protokołem na tej samej liście, katalog jako druga zakładka.
import { expect, test } from '@playwright/test';
import { ADMIN, login } from './mock-helpers.js';

const card = (page, name) => page.getByTestId('sms-followup-card').filter({ hasText: name });
const tile = (page, name) => page.locator('.smsFollowupTile').filter({ has: page.getByText(name, { exact: true }) });

test('15.51 komputer: Serwisy → Po SMS, umówienie w tym tygodniu, przegląd z protokołem i katalog urządzeń', async ({ page }) => {
  await login(page, ADMIN);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
    [['mock-device-001', 20], ['mock-device-002', 18], ['mock-device-004', 2]].forEach(([deviceId, days], index) => store.sms_log.push({
      id: `e2e-sms-${index}`, device_id: deviceId, job_id: null, phone: '500000000', sms_type: 'service_reminder', status: 'delivered',
      sent_at: new Date(Date.now() - days * 86400000).toISOString(), created_at: new Date().toISOString(),
    }));
  }));
  await page.locator('.adminDesktopNavItem', { hasText: /^Serwisy$/ }).click();
  await expect(page.getByRole('button', { name: 'Przeglądy serwisowe' })).toHaveClass(/primary/);
  await expect(tile(page, 'Nieumówione')).toContainText('2');

  await card(page, 'Klient Testowy A').getByRole('button', { name: 'Umówiony' }).click();
  await card(page, 'Klient Testowy A').getByRole('button', { name: 'W tym tygodniu' }).click();
  await tile(page, 'Umówione').click();
  await expect(card(page, 'Klient Testowy A')).toContainText('W tym tygodniu (do ');

  // Przegląd z protokołem umówiony z karty klienta sam trafia na „Umówione” i otwiera się z listy.
  await tile(page, 'Nieumówione').click();
  await card(page, 'Klient Testowy B').locator('.smsFollowupClient').click();
  await page.getByRole('button', { name: 'Zaplanuj przegląd dla pracownika' }).click();
  await page.locator('.serviceAdminCheck').filter({ hasText: 'Mitsubishi Mock' }).locator('input[type="checkbox"]').check();
  await page.getByRole('textbox', { name: 'Data' }).or(page.getByLabel('Data', { exact: true })).first().fill('2031-03-04');
  await page.getByRole('button', { name: 'Zapisz umówiony przegląd' }).click();
  await expect(page.getByRole('heading', { name: 'Przegląd — 04.03.2031' })).toBeVisible();
  await page.locator('.serviceAdminNav').getByRole('button', { name: 'Klienci', exact: true }).click();
  await tile(page, 'Umówione').click();
  await expect(card(page, 'Klient Testowy B')).toContainText('04.03.2031');
  await expect(card(page, 'Klient Testowy B').getByRole('button', { name: 'Zrobiony' })).toHaveCount(0);
  await card(page, 'Klient Testowy B').getByRole('button', { name: 'Szczegóły wizyty' }).click();
  await expect(page.getByRole('heading', { name: 'Przegląd — 04.03.2031' })).toBeVisible();
  await page.getByRole('button', { name: '← Wróć' }).click();
  await expect(tile(page, 'Umówione')).toHaveAttribute('aria-pressed', 'true');

  // 15.53: napisy na przyciskach mają zapas po bokach (komputer pisze je wielkimi literami).
  await tile(page, 'Umówione').click();
  await card(page, 'Klient Testowy A').getByRole('button', { name: 'Zrobiony' }).click();
  await tile(page, 'Zakończone').click();
  await expect(card(page, 'Klient Testowy A').getByRole('button', { name: 'Wystaw protokół' })).toBeVisible();
  const tight = await page.locator('.smsFollowupActions .btn').evaluateAll((buttons) => buttons.filter((button) => {
    const range = document.createRange(); range.selectNodeContents(button);
    return button.getBoundingClientRect().width - range.getBoundingClientRect().width < 12;
  }).map((button) => button.textContent));
  expect(tight).toEqual([]);

  // Katalog urządzeń jest drugą zakładką; „Serwisy” w menu wraca do przeglądów.
  await page.getByRole('button', { name: 'Katalog urządzeń' }).click();
  await expect(page.locator('.devicesTable')).toBeVisible();
  await page.locator('.adminDesktopNavItem', { hasText: /^Serwisy$/ }).click();
  await expect(tile(page, 'Umówione')).toBeVisible();
  expect(errors).toEqual([]);
});
