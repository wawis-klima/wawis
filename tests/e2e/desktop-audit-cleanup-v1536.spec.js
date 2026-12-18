// WAWIS 15.36 (audyt 17.12.2026, decyzja właściciela 18.12.2026 „pierwszą grupę zróbmy dziś”):
//  1) Centrum 360: falujące linie przy kafelkach były stałym rysunkiem (rosnąca linia przy wartości 0) — usunięte;
//  2) atrapa bazy: ekran Urządzeń działa jak produkcja (lista urządzeń v2), nie w trybie awaryjnym z montaży.
// RED na 15.35: 3 linie w kafelkach; Urządzenia „Źródło awaryjne: montaże”.
// Narzędzie „Podpis instalatora w starszych protokołach” zwinięte pod „Narzędzia” — installer-signature-backfill-v1439.
import { expect, test } from '@playwright/test';
import { ADMIN, login } from './mock-helpers.js';

test.use({ viewport: { width: 1536, height: 715 } });

test('15.36 Centrum 360: kafelki bez stałego rysunku „trendu”', async ({ page }) => {
  await login(page, ADMIN);
  await page.locator('.adminDesktopNav').getByRole('button', { name: 'Centrum 360' }).click();
  await expect(page.locator('.centrum360MetricCard')).toHaveCount(3);
  await expect(page.locator('.centrum360MetricCard svg.centrum360Sparkline')).toHaveCount(0);
  // Prawdziwy wykres tygodnia zostaje.
  await expect(page.locator('.centrum360Bars .centrum360BarItem')).toHaveCount(7);
});

test('15.36 Urządzenia: atrapa jak produkcja — lista z tabeli urządzeń, bez trybu awaryjnego', async ({ page }) => {
  await login(page, ADMIN);
  await page.locator('.adminDesktopNav').getByRole('button', { name: 'Urządzenia' }).click();
  await expect(page.getByText('Źródło: tabela devices')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Źródło awaryjne: montaże')).toHaveCount(0);
});
