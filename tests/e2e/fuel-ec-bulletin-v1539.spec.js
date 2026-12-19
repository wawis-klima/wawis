import { expect, test } from '@playwright/test';
import { ADMIN, login } from './mock-helpers.js';

// WAWIS 15.39 (decyzja właściciela 19.12.2026): gdy brak średnich dla Śląska (AutoCentrum od 26.11, zapaliwo.pl
// z przerwami), cena na stacji ze średniej dla całej Polski z biuletynu Komisji Europejskiej — zawsze opisanej jako
// krajowa, ze źródłem (CC BY 4.0). Dotąd w takie dni zostawała tylko urzędowa cena maksymalna.

test.describe('Tankowania → Oszczędności: średnia krajowa z biuletynu KE', () => {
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

  async function seed(page, { withZapaliwoToday = false } = {}) {
    await page.evaluate(({ withZapaliwoToday: zapaliwoToday }) => {
      window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
        const DAY = 86400000;
        const key = (offset) => new Date(Date.now() - offset * DAY).toISOString().slice(0, 10);
        const monday = (offset) => {
          const date = new Date(Date.now() - offset * DAY);
          return new Date(date.getTime() - ((date.getUTCDay() + 6) % 7) * DAY).toISOString().slice(0, 10);
        };
        const plusDays = (iso, days) => new Date(Date.parse(`${iso}T12:00:00Z`) + days * DAY).toISOString().slice(0, 10);
        const ecWeek = (offset, gross) => ({
          source: 'ec_oil_bulletin', region: 'polska', period_start: monday(offset), period_end: plusDays(monday(offset), 6),
          diesel_gross: gross, label: `Polska, ceny z ${monday(offset)}`, source_url: 'https://energy.ec.europa.eu/data-and-analysis/weekly-oil-bulletin_en',
          fetched_at: new Date().toISOString(),
        });
        store.fuel_market_prices = [
          { source: 'autocentrum', region: 'slaskie', period_start: key(41), period_end: key(35), diesel_gross: 6.1, label: 'tydzień', source_url: 'https://www.autocentrum.pl/paliwa/ceny-paliw/slaskie/on/', fetched_at: new Date().toISOString() },
          { source: 'zapaliwo', region: 'slaskie', period_start: key(22), period_end: key(22), diesel_gross: 5.95, label: 'dzień', source_url: 'https://zapaliwo.pl/', fetched_at: new Date().toISOString() },
          ...(zapaliwoToday ? [{ source: 'zapaliwo', region: 'slaskie', period_start: key(0), period_end: key(0), diesel_gross: 5.9, label: 'dzień', source_url: 'https://zapaliwo.pl/', fetched_at: new Date().toISOString() }] : []),
          ecWeek(14, 5.98),
          ecWeek(7, 5.96),
          ecWeek(0, 5.92),
        ];
        const openedAt = new Date(Date.now() - 45 * DAY).toISOString();
        store.fuel_tank_movements = [
          {
            id: 'mock-1539-opening', movement_type: 'opening', delta_liters: 5000, fuel_entry_id: null, note: 'Dostawa 5000 l',
            happened_at: openedAt, created_by: null, created_at: openedAt, purchase_gross_per_liter: 5.5, purchase_vat_rate: 8, purchase_net_per_liter: 5.093,
          },
          {
            id: 'mock-1539-refuel', movement_type: 'refuel', delta_liters: -40, fuel_entry_id: null, note: '',
            happened_at: new Date(Date.now() - 2 * 3600000).toISOString(), created_by: null, created_at: new Date().toISOString(),
          },
        ];
      });
    }, { withZapaliwoToday });
  }

  test('brak średnich dla Śląska: cena ze średniej krajowej KE, opisana jako krajowa, ze źródłem', async ({ page }) => {
    await login(page, ADMIN);
    await seed(page);
    const panel = await openSavings(page);
    const notice = panel.getByTestId('fuel-savings-source-stale');
    await expect(notice).toContainText('AutoCentrum bez danych');
    await expect(notice).toContainText('średniej dla całej Polski z biuletynu Komisji Europejskiej (nie dla Śląska)');
    await expect(panel).toContainText('Polska — średnia tygodniowa (Komisja Europejska)');
    await expect(panel.getByTestId('fuel-savings-source').first()).toHaveText('średnia krajowa (KE)');
    const attribution = panel.getByTestId('fuel-savings-ec-attribution');
    await expect(attribution).toContainText('CC BY 4.0');
    await expect(attribution).toContainText('kursie NBP');
    await expect(attribution.locator('a')).toHaveAttribute('href', 'https://energy.ec.europa.eu/data-and-analysis/weekly-oil-bulletin_en');
    await expect(panel.locator('.fuelSavingsChart')).toContainText('tygodnie bez danych: cała Polska (KE)');
    // Oszczędność policzona (wcześniej przy braku obwieszczenia — „Brak ceny ze stacji z tego dnia”).
    await expect(panel.getByTestId('fuel-savings-table')).not.toContainText('Brak ceny ze stacji z tego dnia');
  });

  test('aktualne zapaliwo.pl: Śląsk przed średnią krajową, bez informacji o KE', async ({ page }) => {
    await login(page, ADMIN);
    await seed(page, { withZapaliwoToday: true });
    const panel = await openSavings(page);
    await expect(panel.getByTestId('fuel-savings-source').first()).toHaveText('zapaliwo.pl');
    await expect(panel.getByTestId('fuel-savings-source-stale')).toContainText('średniej dziennej zapaliwo.pl');
    await expect(panel.getByTestId('fuel-savings-source-stale')).not.toContainText('Komisji Europejskiej');
    await expect(panel).toContainText('Śląsk — średnia dzienna (zapaliwo.pl)');
  });
});
