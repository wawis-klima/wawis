import { expect, test } from '@playwright/test';
import { ADMIN, login } from './mock-helpers.js';

// WAWIS 15.38 (audyt 19.12.2026): ekrany komputera na laptopie 1280–1440 px.
// RED na 15.37: Diagnostyka — kolumna tytułu „Raport diagnostyczny” 0 px (litera pod literą); Urządzenia — znaczek
// „Aktywne” 12–29 px pod przyciskami akcji; Centrum 360 — liczby legendy „Status zleceń” poza kartą przy 1280 px.

async function openModule(page, name) {
  await page.locator('aside button, nav button').filter({ hasText: new RegExp(`^\\s*${name}`, 'i') }).first().click();
}

for (const width of [1280, 1366, 1440]) {
  test.describe(`laptop ${width} px`, () => {
    test.use({ viewport: { width, height: 800 } });

    test('Diagnostyka: tytuł karty raportu w jednej kolumnie z tekstem, nagłówek bez łamania słowa', async ({ page }) => {
      await login(page, ADMIN);
      await openModule(page, 'DIAGNOSTYKA');
      const card = page.locator('.diagnosticsActionsCard');
      await expect(card).toBeVisible();
      const m = await card.evaluate((element) => {
        const title = element.querySelector('h2');
        const header = document.querySelector('.diagnosticsHeaderCard h1');
        const lines = (node) => {
          const range = document.createRange();
          range.selectNodeContents(node);
          return new Set([...range.getClientRects()].filter((rect) => rect.width > 1).map((rect) => Math.round(rect.top))).size;
        };
        return {
          titleWidth: title.getBoundingClientRect().width,
          titleLines: lines(title),
          headerLines: lines(header),
          actionsRight: element.querySelector('.diagnosticsActions').getBoundingClientRect().right,
          cardRight: element.getBoundingClientRect().right,
        };
      });
      expect(m.titleWidth).toBeGreaterThanOrEqual(200);
      expect(m.titleLines).toBeLessThanOrEqual(2);
      expect(m.headerLines).toBe(1); // „Diagnostyka” w jednej linii (RED: „DIAGNOSTY-KA”)
      expect(m.actionsRight).toBeLessThanOrEqual(m.cardRight);
    });

    test('Urządzenia: znaczek statusu mieści się w swojej kolumnie', async ({ page }) => {
      await login(page, ADMIN);
      await openModule(page, 'SERWISY');
      await page.getByRole('button', { name: 'Katalog urządzeń' }).click();
      const badge = page.locator('.devicesTable .devicesStatusBadge').first();
      await expect(badge).toBeVisible();
      const overflow = await badge.evaluate((element) => element.getBoundingClientRect().right - element.closest('td').getBoundingClientRect().right);
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test('Centrum 360: liczby legendy „Status zleceń” w karcie, także trzycyfrowe', async ({ page }) => {
      await login(page, ADMIN);
      await openModule(page, 'CENTRUM');
      const panel = page.locator('.centrum360StatusPanel');
      await expect(panel).toBeVisible();
      const overflow = await panel.evaluate((element) => {
        // liczby jak na produkcji (197 zakończonych)
        element.querySelectorAll('.centrum360Legend strong').forEach((strong, index) => { strong.textContent = ['197', '1', '0', '9'][index]; });
        const right = element.getBoundingClientRect().right - parseFloat(getComputedStyle(element).paddingRight);
        return Math.max(...[...element.querySelectorAll('.centrum360Legend strong')].map((strong) => strong.getBoundingClientRect().right - right));
      });
      expect(overflow).toBeLessThanOrEqual(0);
    });
  });
}

test.describe('Tankowania → Oszczędności: źródła cen', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  async function openSavings(page) {
    await page.getByRole('button', { name: /Tankowania|Paliwo/ }).click();
    const section = page.getByTestId('fuel-savings-section');
    await expect(section).toBeVisible({ timeout: 20_000 });
    await section.getByRole('button', { name: 'Rozwiń oszczędności na własnym zbiorniku' }).click();
    const panel = page.getByTestId('fuel-savings-panel');
    await expect(panel).toBeVisible({ timeout: 20_000 });
    return panel;
  }

  test('AutoCentrum bez danych od kilku tygodni: informacja i wykres dalej z zapaliwo.pl', async ({ page }) => {
    await login(page, ADMIN);
    await page.evaluate(() => {
      window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
        const key = (offset) => new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10);
        store.fuel_market_prices = [
          { source: 'autocentrum', region: 'slaskie', period_start: key(48), period_end: key(42), diesel_gross: 6.2, label: 'tydzień', source_url: 'https://www.autocentrum.pl/paliwa/ceny-paliw/slaskie/on/', fetched_at: new Date().toISOString() },
          { source: 'autocentrum', region: 'slaskie', period_start: key(41), period_end: key(35), diesel_gross: 6.1, label: 'tydzień', source_url: 'https://www.autocentrum.pl/paliwa/ceny-paliw/slaskie/on/', fetched_at: new Date().toISOString() },
          ...[30, 22, 15, 8, 1].map((offset) => ({ source: 'zapaliwo', region: 'slaskie', period_start: key(offset), period_end: key(offset), diesel_gross: 5.9, label: 'dzień', source_url: 'https://zapaliwo.pl/', fetched_at: new Date().toISOString() })),
        ];
        const openedAt = new Date(Date.now() - 60 * 86400000).toISOString();
        store.fuel_tank_movements = [{
          id: 'mock-1538-opening', movement_type: 'opening', delta_liters: 5000, fuel_entry_id: null, note: 'Dostawa 5000 l',
          happened_at: openedAt, created_by: null, created_at: openedAt, purchase_gross_per_liter: 5.5, purchase_vat_rate: 8, purchase_net_per_liter: 5.093,
        }];
      });
    });
    const panel = await openSavings(page);
    const notice = panel.getByTestId('fuel-savings-source-stale');
    await expect(notice).toContainText('AutoCentrum bez danych');
    await expect(notice).toContainText('zapaliwo.pl');
    // Linia wykresu: 2 tygodnie AutoCentrum + 5 tygodni z zapaliwo.pl (wcześniej kończyła się na AutoCentrum).
    await expect(panel.locator('.fuelSavingsChart')).toContainText('Średnia na stacjach — Śląsk (netto)');
    const labels = await panel.locator('.fuelSavingsChart svg text').allTextContents();
    const lastLabel = labels.filter((text) => /^\d{2}\.\d{2}$/.test(text)).pop();
    const lastWeek = new Date(Date.now() - 8 * 86400000);
    expect(lastLabel).toBeTruthy();
    const [day, month] = lastLabel.split('.').map(Number);
    const labelDate = new Date(Date.UTC(lastWeek.getUTCFullYear() + (month < lastWeek.getUTCMonth() + 1 - 6 ? 1 : 0), month - 1, day));
    expect(Math.abs(labelDate - Date.UTC(lastWeek.getUTCFullYear(), lastWeek.getUTCMonth(), lastWeek.getUTCDate())) / 86400000).toBeLessThan(10);
  });

  test('aktualne AutoCentrum: bez informacji o braku danych', async ({ page }) => {
    await login(page, ADMIN);
    await page.evaluate(() => {
      window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
        const key = (offset) => new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10);
        store.fuel_market_prices = [
          { source: 'autocentrum', region: 'slaskie', period_start: key(13), period_end: key(7), diesel_gross: 6.2, label: 'tydzień', source_url: 'https://www.autocentrum.pl/paliwa/ceny-paliw/slaskie/on/', fetched_at: new Date().toISOString() },
        ];
      });
    });
    const panel = await openSavings(page);
    await expect(panel).toContainText('Z czego to wynika');
    await expect(panel.getByTestId('fuel-savings-source-stale')).toHaveCount(0);
  });
});
