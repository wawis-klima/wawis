// WAWIS 15.04 (decyzja właściciela 05.12.2026): w „Zakończone” i „FV” kolumna Status pokazuje stan faktury VAT —
// Fakturownia / Ręcznie / Brak. Pozostałe statusy bez zmian. Tylko komputer.
import { expect, test } from '@playwright/test';
import { ADMIN, resetMockSupabase } from './mock-helpers.js';

test('15.04 komputer: Zakończone — kolumna „Faktura VAT”: Fakturownia, Ręcznie, Brak', async ({ page }) => {
  await resetMockSupabase(page);
  // Atrapa trzyma dane w pamięci strony: dopisujemy montaże i logujemy się bez przeładowania.
  await page.evaluate(() => {
    window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      const base = store.jobs.find((item) => item.id === 'mock-job-003');
      base.vat_invoice_issued = false;
      store.jobs.push(
        { ...base, id: 'mock-job-fv-manual', client: 'Klient FV Ręcznie', vat_invoice_issued: true, vat_invoice_fakturownia_confirmed: false },
        { ...base, id: 'mock-job-fv-auto', client: 'Klient FV Fakturownia', vat_invoice_issued: true, vat_invoice_fakturownia_confirmed: true, vat_invoice_fakturownia_invoice_number: '7/12/2026' },
      );
    });
  });
  await page.locator('input[name="email"]').fill(ADMIN.email);
  await page.locator('input[name="password"]').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Zaloguj' }).click();
  await page.getByRole('button', { name: /^Montaże$/ }).click();

  const table = page.getByRole('table');
  // Inne statusy: kolumna Status bez zmian.
  await expect(table.locator('th[data-column="status"]')).toHaveText(/^Status$/i);
  await expect(table.locator('[data-invoice-status]')).toHaveCount(0);

  await page.getByRole('button', { name: /^Zakończone:/ }).click();
  await expect(table.locator('th[data-column="status"]')).toHaveText(/^Faktura VAT$/i);
  const statusOf = (client) => table.locator('tr', { hasText: client }).locator('[data-invoice-status]');
  await expect(statusOf('Klient Testowy C Zakończony')).toHaveText('Brak');
  await expect(statusOf('Klient Testowy C Zakończony')).toHaveAttribute('data-invoice-status', 'missing');
  await expect(statusOf('Klient FV Ręcznie')).toHaveText('Ręcznie');
  await expect(statusOf('Klient FV Fakturownia')).toHaveText('Fakturownia');
  await expect(statusOf('Klient FV Fakturownia')).toHaveAttribute('title', /7\/12\/2026/);

  // FV: tylko bez faktury, z „Brak”.
  await page.locator('.desktopMissingInvoiceButtonV1503').click();
  await expect(table.locator('th[data-column="status"]')).toHaveText(/^Faktura VAT$/i);
  await expect(table.locator('[data-invoice-status]')).toHaveCount(1);
  await expect(statusOf('Klient Testowy C Zakończony')).toHaveText('Brak');
});
