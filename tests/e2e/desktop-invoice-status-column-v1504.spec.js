// WAWIS 15.04 (decyzja właściciela 05.12.2026): w „Zakończone” i „FV” kolumna FV pokazuje stan faktury VAT —
// FV (Fakturownia) / Ręcznie / Brak. Kolumna Status zostaje. Bez zmniejszania liter i bez poszerzania tabeli. Tylko komputer.
import { expect, test } from '@playwright/test';
import { ADMIN, resetMockSupabase } from './mock-helpers.js';

test('15.04 komputer: Zakończone — kolumna FV: FV, Ręcznie, Brak; tabela tej samej szerokości', async ({ page }) => {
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
  // Inne statusy: bez napisów w kolumnie FV.
  await expect(table.locator('th[data-column="status"]')).toHaveText(/^Status$/i);
  await expect(table.locator('[data-invoice-status]')).toHaveCount(0);
  const widthBefore = await table.evaluate((el) => el.scrollWidth);
  // 15.26: lista Montaży bez wybranego montażu ma całą szerokość (wariant A), więc szerokość kolumny zależy od ekranu —
  // porównujemy z szerokością przed przełączeniem na „Zakończone” zamiast stałych 128 px z wąskiego układu.
  const statusWidthBefore = await table.locator('th[data-column="status"]').evaluate((el) => Math.round(el.getBoundingClientRect().width));

  await page.getByRole('button', { name: /^Zakończone:/ }).click();
  // Kolumna Status zostaje (z „Zakończone”), stan faktury jest w kolumnie FV.
  await expect(table.locator('th[data-column="status"]')).toHaveText(/^Status$/i);
  await expect(table.locator('th[data-column="vat_invoice"]')).toHaveText(/^FV$/i);
  const statusOf = (client) => table.locator('tr', { hasText: client }).locator('td[data-column="vat_invoice"] [data-invoice-status]');
  await expect(statusOf('Klient Testowy C Zakończony')).toHaveText('Brak');
  await expect(statusOf('Klient Testowy C Zakończony')).toHaveAttribute('data-invoice-status', 'missing');
  await expect(statusOf('Klient FV Ręcznie')).toHaveText('Ręcznie');
  await expect(statusOf('Klient FV Fakturownia')).toHaveText('FV');
  await expect(statusOf('Klient FV Fakturownia')).toHaveAttribute('title', /7\/12\/2026/);
  await expect(table.locator('tr', { hasText: 'Klient FV Fakturownia' }).locator('td[data-column="status"]')).toContainText('Zakończone');
  // Status bez zmian szerokości.
  expect(await table.locator('th[data-column="status"]').evaluate((el) => Math.round(el.getBoundingClientRect().width))).toBe(statusWidthBefore);

  // Mieści się: tabela nie szersza niż w innych statusach, litery 12 px, napisy nieucięte i w jednej linii.
  expect(await table.evaluate((el) => el.scrollWidth), 'tabela się nie poszerza').toBeLessThanOrEqual(widthBefore);
  const fits = await table.evaluate((el) => [...el.querySelectorAll('[data-invoice-status]')].map((tag) => {
    const cell = tag.closest('td').getBoundingClientRect();
    const box = tag.getBoundingClientRect();
    return { text: tag.textContent, tagW: Math.round(box.width), cellW: Math.round(cell.width), font: getComputedStyle(tag).fontSize, inside: box.left >= cell.left - 0.5 && box.right <= cell.right + 0.5, oneLine: box.height < 30, clipped: tag.scrollWidth > tag.clientWidth + 0.5 };
  }));
  const headerWidths = await table.evaluate((el) => Object.fromEntries([...el.querySelectorAll('thead th')].map((th) => [th.dataset.column, Math.round(th.getBoundingClientRect().width)])));
  console.log(`WAWIS-1504 ${JSON.stringify({ widthBefore, headerWidths, fits })}`);
  for (const item of fits) {
    expect(item.font, `rozmiar liter „${item.text}”`).toBe('12px');
    expect(item.inside, `„${item.text}” mieści się w komórce`).toBe(true);
    expect(item.oneLine, `„${item.text}” w jednej linii`).toBe(true);
    expect(item.clipped, `„${item.text}” nieucięty`).toBe(false);
  }

  // FV: tylko bez faktury, z „Brak”.
  await page.locator('.desktopMissingInvoiceButtonV1503').click();
  await expect(table.locator('[data-invoice-status]')).toHaveCount(1);
  await expect(statusOf('Klient Testowy C Zakończony')).toHaveText('Brak');
});
