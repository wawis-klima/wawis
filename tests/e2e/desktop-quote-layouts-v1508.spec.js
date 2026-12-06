import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import { ADMIN, login } from './mock-helpers.js';

// WAWIS 15.08 — trzy rodzaje oferty: zwykła, z etapami (I i II) i uproszczona (bez cen pozycji, jedna kwota).
test.describe('15.08: rodzaje oferty — komputer', () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test('z etapami dodaje ETAP I i II; uproszczona łączy pozycje; zapis i PDF', async ({ page }, testInfo) => {
    await login(page, ADMIN);
    await page.getByRole('button', { name: /^Wyceny$/ }).click();
    await page.getByTestId('quote-new').click();
    const editor = page.getByTestId('quote-editor');
    await expect(editor.getByTestId('quote-layout')).toHaveValue('standard');
    await expect(editor.getByTestId('quote-add-section')).toHaveCount(0);
    await editor.getByTestId('quote-client-name').fill('OSP Parkoszowice');

    await editor.getByTestId('quote-layout').selectOption('etapy');
    const sections = editor.getByTestId('quote-section');
    await expect(sections).toHaveCount(2);
    await expect(sections.nth(0).getByLabel('Nazwa etapu')).toHaveValue('ETAP I');
    await expect(sections.nth(1).getByLabel('Nazwa etapu')).toHaveValue('ETAP II');
    await sections.nth(0).getByTestId('quote-add-from-price-list').selectOption('mock-price-5');
    await sections.nth(1).getByTestId('quote-add-from-price-list').selectOption('mock-price-2');
    await expect(editor.getByTestId('quote-add-section')).toBeVisible();

    await editor.getByTestId('quote-layout').selectOption('uproszczona');
    await expect(sections).toHaveCount(1);
    await expect(editor.getByTestId('quote-item')).toHaveCount(2);
    await expect(editor.getByTestId('quote-layout-hint')).toBeVisible();
    await expect(editor.getByTestId('quote-total-net')).toHaveText('2\u00a0450,00\u00a0zł');

    await editor.getByTestId('quote-save').click();
    await expect(editor.getByRole('status')).toContainText('Zapisano wycenę');
    await editor.getByRole('button', { name: '← Wyceny' }).click();
    await page.getByTestId('quote-row').first().click();
    await expect(page.getByTestId('quote-layout')).toHaveValue('uproszczona');

    const popupPromise = page.waitForEvent('popup');
    await page.getByTestId('quote-pdf').click();
    const popup = await popupPromise;
    const downloadPromise = popup.waitForEvent('download', { timeout: 20_000 }).catch(() => null);
    const outcome = await Promise.race([
      expect.poll(() => popup.url(), { timeout: 20_000 }).toMatch(/^blob:/).then(() => 'tab').catch(() => null),
      downloadPromise,
    ]);
    let head = '';
    if (outcome === 'tab') {
      head = await popup.evaluate(async () => new TextDecoder().decode((await (await fetch(window.location.href)).arrayBuffer()).slice(0, 5)));
    } else {
      const download = outcome || await downloadPromise;
      expect(download, 'PDF w karcie albo pobrany').toBeTruthy();
      const target = testInfo.outputPath('wycena-uproszczona.pdf');
      await download.saveAs(target);
      head = fs.readFileSync(target).subarray(0, 5).toString();
    }
    expect(head).toBe('%PDF-');
  });
});
