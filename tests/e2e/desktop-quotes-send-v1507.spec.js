import { expect, test } from '@playwright/test';
import { ADMIN, login } from './mock-helpers.js';

// WAWIS 15.07 — wysyłka wyceny do klienta z komputera (SMS + e-mail z PDF), link, historia, przypomnienie.
test.describe('15.07: wysyłka wyceny — komputer', () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test('wyślij SMS i e-mail, link do wyceny, historia, potem przypomnienie', async ({ page }) => {
    await login(page, ADMIN);
    await page.getByRole('button', { name: /^Wyceny$/ }).click();
    const panel = page.getByTestId('quotes-panel');
    await panel.getByTestId('quote-new').click();
    const editor = page.getByTestId('quote-editor');
    await editor.getByTestId('quote-contractor').selectOption('mock-contractor-001');
    await editor.getByTestId('quote-add-from-price-list').first().selectOption('mock-price-1');

    const box = editor.getByTestId('quote-send-box');
    await expect(box.getByTestId('quote-send-sms')).toBeChecked();
    await expect(box.getByTestId('quote-send-email')).toBeChecked();
    await expect(box).toContainText('500100200');
    await expect(box).toContainText('klient.a@example.test');
    await box.getByTestId('quote-send').click();

    await expect(box.getByTestId('quote-send-results')).toContainText('SMS: wysłano');
    await expect(box.getByTestId('quote-send-results')).toContainText('E-mail: wysłano');
    await expect(editor.getByTestId('quote-editor-status')).toHaveText('Wysłana');
    await expect(box.getByTestId('quote-public-link')).toHaveValue('https://serwis.wawis.pl/?w=mockQuoteToken_abcdefghijklmnopqrstuv');
    await expect(editor.getByTestId('quote-event')).toHaveCount(2);
    await expect(editor.getByTestId('quote-history')).toContainText('Wysłano — SMS');
    await expect(box.getByTestId('quote-send')).toHaveText('Przypomnij klientowi');

    // Przypomnienie (tylko SMS).
    await box.getByTestId('quote-send-email').uncheck();
    await box.getByTestId('quote-send').click();
    await expect(box.getByTestId('quote-send-results')).toContainText('SMS: wysłano');
    await expect(editor.getByTestId('quote-event')).toHaveCount(3);
    await expect(editor.getByTestId('quote-history')).toContainText('Przypomnienie — SMS');

    // Lista: wysłana, nieotwarta.
    await editor.getByRole('button', { name: '← Wyceny' }).click();
    const row = panel.getByTestId('quote-row');
    await expect(row.locator('[data-quote-status]')).toHaveText('Wysłana');
    await expect(row).toContainText('nieotwarta');
  });

  test('klient bez telefonu i e-maila — wysyłka niedostępna, czytelny komunikat', async ({ page }) => {
    await login(page, ADMIN);
    await page.getByRole('button', { name: /^Wyceny$/ }).click();
    await page.getByTestId('quote-new').click();
    const editor = page.getByTestId('quote-editor');
    await editor.getByTestId('quote-client-name').fill('Bez kontaktu');
    await editor.getByTestId('quote-add-item').first().click();
    await editor.getByTestId('quote-item').first().getByLabel('Nazwa pozycji').fill('Montaż');
    const box = editor.getByTestId('quote-send-box');
    await expect(box.getByTestId('quote-send-sms')).toBeDisabled();
    await expect(box.getByTestId('quote-send-email')).toBeDisabled();
    await box.getByTestId('quote-send').click();
    await expect(editor.getByRole('alert')).toHaveText('Zaznacz SMS albo e-mail.');
  });
});
