// WAWIS 15.03 (decyzja właściciela 05.12.2026): piąta ikona „FV” w rzędzie statusów na komputerze —
// zakończone montaże bez faktury VAT. Tylko administrator; telefon bez zmian.
import { expect, test } from '@playwright/test';
import { ADMIN, WORKER, loginWithoutReset, resetMockSupabase } from './mock-helpers.js';

async function seedInvoices(page) {
  await page.evaluate(() => {
    window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      const base = store.jobs.find((item) => item.id === 'mock-job-003');
      store.jobs.push(
        { ...base, id: 'mock-job-fv-1', client: 'Klient FV Wystawiona', vat_invoice_issued: true },
        { ...base, id: 'mock-job-fv-2', client: 'Klient FV Brak', vat_invoice_issued: false },
      );
      base.vat_invoice_issued = false;
    });
    // Odświeżenie danych jak po powrocie do okna (atrapa trzyma dane w pamięci strony).
    window.dispatchEvent(new Event('focus'));
  });
}

test('15.03 komputer: ikona „Bez faktury VAT” pokazuje tylko zakończone montaże bez faktury', async ({ page }) => {
  await resetMockSupabase(page);
  await loginWithoutReset(page, ADMIN);
  await page.getByRole('button', { name: /^Montaże$/ }).click();
  await seedInvoices(page);

  const statusIcons = page.locator('.desktopStatusInlineInner .desktopInlineStatusButton');
  await expect(statusIcons).toHaveCount(5);
  // Piąta, po „Zakończone”.
  await expect(statusIcons.nth(3)).toHaveAttribute('aria-label', /^Zakończone:/);
  const invoiceButton = statusIcons.nth(4);
  await expect(invoiceButton).toHaveAttribute('aria-label', 'Bez faktury VAT: 2', { timeout: 15000 });
  await expect(invoiceButton.locator('img')).toHaveAttribute('src', '/status-buttons/status-red-invoice.png');
  const box = await invoiceButton.boundingBox();
  expect(Math.round(box.width)).toBe(72);

  await invoiceButton.click();
  await expect(invoiceButton).toHaveClass(/activeStatusActionButton/);
  const table = page.getByRole('table');
  await expect(table.getByText('Klient Testowy C Zakończony', { exact: true })).toBeVisible();
  await expect(table.getByText('Klient FV Brak', { exact: true })).toBeVisible();
  await expect(table.getByText('Klient FV Wystawiona', { exact: true })).toHaveCount(0);
  await expect(table.getByText('Klient Testowy A', { exact: true })).toHaveCount(0);

  // „Zakończone” nadal pokazuje wszystkie zakończone, także z fakturą.
  await statusIcons.nth(3).click();
  await expect(table.getByText('Klient FV Wystawiona', { exact: true })).toBeVisible();
  await expect(table.getByText('Klient FV Brak', { exact: true })).toBeVisible();
});

test('15.03 komputer: pracownik nie widzi ikony „Bez faktury VAT”', async ({ page }) => {
  await resetMockSupabase(page);
  await loginWithoutReset(page, WORKER);
  await expect(page.locator('.desktopStatusInlineInner .desktopInlineStatusButton').first()).toBeVisible();
  await expect(page.locator('.desktopMissingInvoiceButtonV1503')).toHaveCount(0);
});
