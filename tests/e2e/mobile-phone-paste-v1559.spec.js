// WAWIS 15.59 — właściciel 28.12.2026: „nawet jak podam numer telefonu poprawny, to nie mogę zapisać zlecenia”.
// Prawdziwe wklejenie ze schowka numeru w takiej postaci, w jakiej kopiują go kontakty iPhone'a (niewidoczne U+202A…U+202C).
import { devices, expect, test } from '@playwright/test';
import { ADMIN, WORKER, login } from './mock-helpers.js';

const { defaultBrowserType: _defaultBrowserType, ...iphone14 } = devices['iPhone 14'];
test.use({ ...iphone14, permissions: ['clipboard-read', 'clipboard-write'] });

const FROM_CONTACTS = '\u202a+48 600 100 200\u202c';
async function paste(page, field, text) {
  await page.evaluate((value) => navigator.clipboard.writeText(value), text);
  await field.click();
  await page.keyboard.press('ControlOrMeta+V');
}
const savedJob = (page, name) => page.evaluate((client) => {
  const store = window.__KLIMA_MOCK_SUPABASE__.getStore();
  const job = store.jobs.find((item) => item.client === client);
  return job ? { phone: job.phone, sms: job.sms_recipient_phone, klient: store.contractors.find((item) => item.company_name === client)?.phone ?? null } : null;
}, name);

test.describe('@mobile 15.59: numer telefonu wklejony z kontaktów', () => {
  for (const [role, credentials, saveLabel] of [['administrator', ADMIN, 'Zapisz zlecenie'], ['pracownik', WORKER, 'Dodaj klienta']]) {
    test(`${role}: nowy montaż zapisuje się, a do bazy trafia czysty numer`, async ({ page }) => {
      const dialogs = [];
      page.on('dialog', (dialog) => { dialogs.push(dialog.message()); void dialog.accept(); });
      await login(page, credentials);
      await page.getByRole('button', { name: /Dodaj zlecenie|Dodaj nowego klienta/ }).first().click();
      const modal = page.locator('.formModal').first();
      const name = `Klient Wklejony ${role}`;
      const phone = modal.getByPlaceholder('Telefon klienta / SMS');
      await modal.getByPlaceholder('Klient', { exact: true }).fill(name);
      await modal.getByPlaceholder('Ulica i numer').fill('Testowa 59');
      await modal.getByPlaceholder('Miejscowość').fill('Zawiercie');
      await paste(page, phone, FROM_CONTACTS);
      await expect(phone).toHaveValue('+48 600 100 200');
      // Dopisywanie po wklejeniu działa jak zwykle.
      await page.keyboard.press('Backspace');
      await page.keyboard.type('1');
      await expect(phone).toHaveValue('+48 600 100 201');
      await modal.getByRole('button', { name: saveLabel }).click();
      await expect.poll(() => savedJob(page, name), { timeout: 20_000 }).toEqual({ phone: '+48 600 100 201', sms: '+48 600 100 201', klient: '+48 600 100 201' });
      expect(dialogs).toEqual([]);
    });
  }

  test('nowy klient w „Serwisach” przyjmuje wklejony numer', async ({ page }) => {
    await login(page, ADMIN);
    await page.locator('.moduleSwitcherMobile button[data-module="devices"]').click();
    await page.getByLabel('Szukaj klienta').fill('Wklejony Serwis');
    await page.getByRole('button', { name: 'Dodaj nowego klienta' }).click();
    const form = page.getByTestId('service-add-form');
    await paste(page, form.getByLabel('Telefon'), FROM_CONTACTS);
    await expect(form.getByLabel('Telefon')).toHaveValue('+48 600 100 200');
    await form.getByLabel('Ulica i numer').fill('Krótka 3');
    await form.getByLabel('Miejscowość').fill('Próbno');
    await form.getByRole('button', { name: 'Zapisz klienta' }).click();
    await expect(form.getByRole('alert')).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__.getStore().contractors.find((item) => item.company_name === 'Wklejony Serwis')?.phone ?? null)).toBe('+48 600 100 200');
  });
});
