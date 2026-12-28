import { expect, test } from '@playwright/test';
import { ADMIN, login, resetMockSupabase } from './mock-helpers.js';

// WAWIS 15.16 — numer telefonu obowiązkowy przy nowym montażu (decyzja właściciela 15.12.2026).
test.describe('desktop 15.16: numer telefonu przy nowym montażu', () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test('bez numeru montaż się nie zapisuje, z numerem — tak', async ({ page }) => {
    await resetMockSupabase(page);
    const dialogs = [];
    page.on('dialog', async (dialog) => {
      dialogs.push(dialog.message());
      await dialog.accept();
    });
    await login(page, ADMIN);
    await page.getByRole('button', { name: /^Montaże$/ }).click();

    await page.locator('button.desktopActionBtn.primary[title="Dodaj"]').click();
    const dialog = page.getByRole('dialog');
    await expect(page.getByRole('heading', { name: 'Nowy montaż / zlecenie' })).toBeVisible();
    await page.getByRole('textbox', { name: 'Klient', exact: true }).fill('Klient E2E Bez Numeru 1516');
    await page.getByPlaceholder('Miejscowość', { exact: true }).fill('Zawiercie');
    await page.getByPlaceholder('Ulica i numer', { exact: true }).fill('Testowa 15');
    await dialog.locator('input[type="date"]').fill('2026-12-20');
    await page.getByRole('button', { name: 'Zapisz zlecenie' }).click();

    await expect.poll(() => dialogs.join(' | ')).toContain('Podaj numer telefonu klienta');
    // Formularz zostaje otwarty — montaż się nie zapisał.
    await expect(page.getByRole('heading', { name: 'Nowy montaż / zlecenie' })).toBeVisible();

    await page.getByPlaceholder('Telefon klienta / SMS', { exact: true }).fill('12345');
    await page.getByRole('button', { name: 'Zapisz zlecenie' }).click();
    await expect.poll(() => dialogs.length).toBe(2);
    expect(dialogs[1]).toContain('Podaj numer telefonu klienta');

    // 15.59: numer skopiowany z kontaktów telefonu ma niewidoczne znaki — ma przejść i zapisać się bez nich.
    await page.getByPlaceholder('Telefon klienta / SMS', { exact: true }).fill('\u202a600 100 200\u202c');
    await expect(page.getByPlaceholder('Telefon klienta / SMS', { exact: true })).toHaveValue('600 100 200');
    await page.getByRole('button', { name: 'Zapisz zlecenie' }).click();
    await expect(page.getByRole('heading', { name: 'Nowy montaż / zlecenie' })).toHaveCount(0);
    await expect(page.getByText('Klient E2E Bez Numeru 1516', { exact: true })).toBeVisible();
    expect(dialogs).toHaveLength(2);
  });
});
