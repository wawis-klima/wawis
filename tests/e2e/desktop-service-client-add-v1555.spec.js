// WAWIS 15.55 — komputer: klient i urządzenie spoza montaży w „Serwisach”, widoczne też w katalogu urządzeń.
import { expect, test } from '@playwright/test';
import { ADMIN, login } from './mock-helpers.js';

const card = (page, name) => page.getByTestId('sms-followup-card').filter({ hasText: name });

test('15.55 komputer: nowy klient z urządzeniem spoza montaży, protokół i katalog', async ({ page }) => {
  await login(page, ADMIN);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.locator('.adminDesktopNavItem', { hasText: /^Serwisy$/ }).click();
  await page.getByLabel('Szukaj klienta').fill('Biuro Zewnętrzne');
  await page.getByRole('button', { name: 'Dodaj nowego klienta' }).click();
  const form = page.getByTestId('service-add-form');
  await form.getByLabel('Telefon').fill('500900901');
  await form.getByLabel('Miejscowość').fill('Próbno');
  await form.getByLabel('Marka i model').fill('Kasetonowy Obcy 5 kW');
  await form.getByRole('button', { name: 'Zapisz klienta i urządzenie' }).click();
  await expect(page.getByText('Urządzenia klienta (1)')).toBeVisible();
  await expect(page.getByRole('status')).toContainText('Klient zapisany. Dodano urządzenie: Kasetonowy Obcy 5 kW.');
  await page.getByTestId('customer-followup').getByRole('button', { name: 'Wystaw protokół' }).click();
  await expect(page.getByTestId('service-protocol-start')).toContainText('Kasetonowy Obcy 5 kW');
  await page.getByRole('button', { name: '← Wróć do klienta' }).click();
  await page.getByRole('button', { name: '← Wróć do wyników' }).click();
  await expect(card(page, 'Biuro Zewnętrzne')).toContainText('Bez SMS-a od listopada');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

  await page.getByRole('button', { name: 'Katalog urządzeń' }).click();
  await expect(page.getByText('Kasetonowy Obcy 5 kW').first()).toBeVisible();
  await expect(page.getByText('Ręcznie').first()).toBeVisible();
  expect(errors).toEqual([]);
});
