import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import { ADMIN, login } from './mock-helpers.js';

// WAWIS 15.05 — moduł „Wyceny”, etap 1 (komputer, administrator): wycena z cennika i własnych pozycji,
// kwoty netto i brutto (8% dom / 23% firma), numer W/MM/RRRR/NN, etapy, stany, PDF, cennik. Dane fikcyjne (mock).
test.describe('15.05: wyceny — komputer', () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test('nowa wycena: klient, pozycje z cennika, kwoty, zapis, stan i PDF', async ({ page }, testInfo) => {
    await login(page, ADMIN);
    await page.getByRole('button', { name: /^Wyceny$/ }).click();
    const panel = page.getByTestId('quotes-panel');
    await expect(panel.getByText('Brak aktywnych wycen.', { exact: false })).toBeVisible();

    await panel.getByTestId('quote-new').click();
    const editor = page.getByTestId('quote-editor');
    await expect(editor.getByRole('heading', { name: 'Nowa wycena' })).toBeVisible();

    // Bez klienta i pozycji — nie zapisze.
    await editor.getByTestId('quote-save').click();
    await expect(editor.getByRole('alert')).toHaveText('Wpisz klienta.');

    await editor.getByTestId('quote-contractor').selectOption('mock-contractor-001');
    await expect(editor.getByTestId('quote-client-name')).toHaveValue('Klient Testowy A');

    const add = editor.getByTestId('quote-add-from-price-list').first();
    await add.selectOption('mock-price-1');
    await add.selectOption('mock-price-4');
    const rows = editor.getByTestId('quote-item');
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0).getByLabel('Nazwa pozycji')).toHaveValue('Rotenso Ukura H 2,6 kW');
    await rows.nth(0).getByLabel('Ilość').fill('2');
    await expect(rows.nth(0).getByTestId('quote-item-value')).toHaveText('4 300,00 zł');

    // Własna pozycja z groszami.
    await editor.getByTestId('quote-add-item').first().click();
    await rows.nth(2).getByLabel('Nazwa pozycji').fill('Pompka skroplin');
    await rows.nth(2).getByLabel('Cena netto').fill('250,50');
    await expect(editor.getByTestId('quote-total-net')).toHaveText('6 050,50 zł');
    await expect(editor.getByTestId('quote-total-gross8')).toHaveText('6 534,54 zł');
    await expect(editor.getByTestId('quote-total-gross23')).toHaveText('7 442,12 zł');
    await editor.getByTestId('quote-vat-mode').selectOption('firma');
    await expect(editor.getByTestId('quote-total-gross8')).toHaveCount(0);
    await expect(editor.getByTestId('quote-total-gross23')).toBeVisible();

    await editor.getByTestId('quote-save').click();
    await expect(editor.getByRole('status')).toContainText(/Zapisano wycenę W\/\d{2}\/\d{4}\/01\./);
    await expect(editor.getByRole('heading', { name: /^Wycena W\/\d{2}\/\d{4}\/01$/ })).toBeVisible();

    // Stan: wysłana.
    await editor.getByTestId('quote-status-wyslana').click();
    await expect(editor.getByTestId('quote-editor-status')).toHaveText('Wysłana');

    // PDF w karcie (blob:) albo pobrany.
    const popupPromise = page.waitForEvent('popup');
    await editor.getByTestId('quote-pdf').click();
    const popup = await popupPromise;
    const downloadPromise = popup.waitForEvent('download', { timeout: 20_000 }).catch(() => null);
    const outcome = await Promise.race([
      expect.poll(() => popup.url(), { timeout: 20_000 }).toMatch(/^blob:/).then(() => 'tab').catch(() => null),
      downloadPromise,
    ]);
    let head = '';
    if (outcome === 'tab') {
      head = await popup.evaluate(async () => {
        const res = await fetch(window.location.href);
        return new TextDecoder().decode((await res.arrayBuffer()).slice(0, 5));
      });
    } else {
      const download = outcome || await downloadPromise;
      expect(download, 'PDF w karcie albo pobrany').toBeTruthy();
      const target = testInfo.outputPath('wycena.pdf');
      await download.saveAs(target);
      head = fs.readFileSync(target).subarray(0, 5).toString();
    }
    expect(head).toBe('%PDF-');
    await popup.close().catch(() => {});

    // Lista: wycena z kwotą netto i stanem; po otwarciu pozycje wracają z bazy.
    await editor.getByRole('button', { name: '← Wyceny' }).click();
    const row = panel.getByTestId('quote-row');
    await expect(row).toHaveCount(1);
    await expect(row).toContainText('Klient Testowy A');
    await expect(row).toContainText('6 050,50 zł');
    await expect(row.locator('[data-quote-status]')).toHaveText('Wysłana');
    await row.click();
    await expect(page.getByTestId('quote-item')).toHaveCount(3);
    await expect(page.getByTestId('quote-item').nth(2).getByLabel('Nazwa pozycji')).toHaveValue('Pompka skroplin');
    await expect(page.getByTestId('quote-total-net')).toHaveText('6 050,50 zł');

    // Zaakceptowana → znika z „Aktywne”, jest w „Zaakceptowane”.
    await page.getByTestId('quote-status-zaakceptowana').click();
    await expect(page.getByTestId('quote-editor-status')).toHaveText('Zaakceptowana');
    await page.getByRole('button', { name: '← Wyceny' }).click();
    await expect(panel.getByTestId('quote-row')).toHaveCount(0);
    await panel.getByRole('tab', { name: 'Zaakceptowane' }).click();
    await expect(panel.getByTestId('quote-row')).toHaveCount(1);
  });

  test('etapy z osobnymi sumami i cennik', async ({ page }) => {
    await login(page, ADMIN);
    await page.getByRole('button', { name: /^Wyceny$/ }).click();
    const panel = page.getByTestId('quotes-panel');
    await panel.getByTestId('quote-new').click();
    const editor = page.getByTestId('quote-editor');
    await editor.getByTestId('quote-client-name').fill('Jan Nowak');
    await editor.getByTestId('quote-add-from-price-list').first().selectOption('mock-price-5');
    await editor.getByTestId('quote-item').first().getByLabel('Ilość').fill('20');
    // 15.08: etapy przez „Rodzaj oferty” (przycisk „+ Dodaj etap” jest tylko w ofercie z etapami).
    await editor.getByTestId('quote-layout').selectOption('etapy');
    const sections = editor.getByTestId('quote-section');
    await expect(sections).toHaveCount(2);
    await expect(sections.nth(0).getByLabel('Nazwa etapu')).toHaveValue('ETAP I');
    await expect(sections.nth(1).getByLabel('Nazwa etapu')).toHaveValue('ETAP II');
    await sections.nth(1).getByTestId('quote-add-from-price-list').selectOption('mock-price-3');
    await expect(sections.nth(0).getByTestId('quote-section-net')).toHaveText('Razem etap: 3 000,00 zł netto');
    await expect(sections.nth(1).getByTestId('quote-section-net')).toHaveText('Razem etap: 3 200,00 zł netto');
    await expect(editor.getByTestId('quote-total-net')).toHaveText('6 200,00 zł');
    await editor.getByTestId('quote-save').click();
    await expect(editor.getByRole('status')).toContainText('Zapisano wycenę');

    // Cennik: zmiana ceny.
    await editor.getByRole('button', { name: '← Wyceny' }).click();
    await panel.getByRole('tab', { name: 'Cennik' }).click();
    const priceRow = page.getByTestId('price-row').filter({ has: page.locator('input[value="Rotenso Ukura H 2,6 kW"]') });
    await priceRow.getByLabel('Cena netto').fill('2200');
    await priceRow.getByRole('button', { name: 'Zapisz' }).click();
    await expect(priceRow).toContainText('Zapisano');
    // Po ponownym wczytaniu cennika nowa cena zostaje.
    await panel.getByRole('tab', { name: 'Wyceny' }).click();
    await panel.getByRole('tab', { name: 'Cennik' }).click();
    const reloaded = page.getByTestId('price-row').filter({ has: page.locator('input[value="Rotenso Ukura H 2,6 kW"]') });
    await expect(reloaded).toContainText('2\u00a0200,00\u00a0zł');
  });
});
