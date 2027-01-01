// WAWIS 15.62 — „Godziny” na komputerze administratora: miesiąc w tabeli, wydruk i uruchomienie rejestratora na iPadzie.
import { expect, test } from '@playwright/test';
import { ADMIN, login } from './mock-helpers.js';
import { NOW, seedWorkTime } from './work-time-helpers.js';

const open = (page) => page.locator('.adminDesktopNavItem', { hasText: 'Godziny' }).click();
const modal = (page) => page.getByTestId('work-time-entry-modal');

test.beforeEach(async ({ page }) => { await page.clock.setFixedTime(new Date(NOW)); });

test('miesiąc: tabela dni i osób, poprawka z tabeli, wydruk na jednej stronie bez spóźnień', async ({ page }) => {
  // Skrypt działa także w ramce wydruku — zapisuje, co naprawdę poszłoby na drukarkę.
  await page.addInitScript(() => { window.print = () => { window.top.__printed = [...(window.top.__printed || []), document.documentElement.outerHTML]; }; });
  await login(page, ADMIN);
  await expect(page.locator('.adminDesktopNavItem', { hasText: 'Godziny' })).toBeVisible();
  await seedWorkTime(page);
  await open(page);
  await expect(page.getByRole('heading', { name: 'Godziny pracy' })).toBeVisible();
  await expect(page.getByTestId('work-time-at-work')).toHaveText('W pracy: 1 z 2');
  await page.getByRole('tab', { name: 'Miesiąc' }).click();
  const sheet = page.getByTestId('work-time-sheet');
  await expect(sheet.locator('tbody tr')).toHaveCount(31);
  await expect(sheet.locator('thead th')).toHaveText(['Dzień', 'Ewa Testowa Karta', 'Jan Próbny Karta']); // 15.80: bez kolumny osoby bez breloka i godzin
  const day = (number) => sheet.locator('tbody tr').nth(number - 1);
  await expect(day(23)).toContainText('6:55–15:31');
  await expect(day(23)).toContainText('8 h 31 min'); // 15.85: od 7:00 (przyjście 6:55), wyjście co do minuty
  await expect(day(23)).toContainText('7:00–brak wyjścia');
  await expect(day(28)).toContainText('7:12–12:05');
  await expect(day(28)).toContainText('4 h 53 min');
  await expect(page.getByText(/spóźnieni/i)).toHaveCount(0);
  await expect(sheet.locator('tfoot')).toContainText('13 h 24 min');
  // 15.69: święta w tabeli i norma od pierwszego dnia pracownika (święto w sobotę 26.12 zmniejsza ją o 8 godzin).
  await expect(day(24).locator('td')).toHaveText(['Święto', 'Święto']);
  await expect(page.getByTestId('work-time-norm')).toContainText('Norma miesiąca: 160 h (20 dni po 8 h). Święta: 24.12 Wigilia, 25.12 Boże Narodzenie');
  await expect(sheet.locator('tfoot')).toContainText('Norma 8 h (23.12–28.12), nadgodziny 5 h 24 min');
  // 15.85: podsumowanie nad tabelą — wynik każdej osoby i z czego się bierze.
  await expect(page.getByTestId('work-time-summary-row').filter({ hasText: 'Ewa Testowa' })).toHaveText(/Ewa Testowa.*nadwyżki 0 h 31 min, braki 3 h 07 min, święto w sobotę 8 h 00 min.*\+5 h 24 min/);

  await day(23).getByRole('button', { name: /Jan Próbny/ }).click();
  await modal(page).getByLabel('Do', { exact: true }).fill('15:00');
  await modal(page).getByLabel('Powód poprawki').fill('Brak odbicia');
  await modal(page).getByRole('button', { name: 'Zapisz' }).click();
  await expect(modal(page)).toHaveCount(0);
  await expect(day(23)).toContainText('7:00–15:00 *');
  await expect(sheet.locator('tfoot')).toContainText('16 h 00 min');

  await page.getByTestId('desktop-theme-toggle').click();
  await page.getByRole('button', { name: 'Drukuj zestawienie' }).click();
  await expect.poll(() => page.evaluate(() => window.__printed?.length || 0)).toBe(1);
  const html = await page.evaluate(() => window.__printed[0]);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const paper = await page.context().newPage();
  await paper.setContent(html);
  await expect(paper.getByRole('heading')).toHaveText('Zestawienie godzin: grudzień 2026');
  await expect(paper.locator('tbody tr')).toHaveCount(31);
  await expect(paper.locator('tbody tr').nth(22)).toContainText('7:00–15:00 * 8 h 00 min');
  await expect(paper.locator('tfoot')).toContainText('16 h 00 min');
  await expect(paper.locator('tfoot')).toContainText('+5 h 24 min');
  await expect(paper.locator('tbody tr').nth(24)).toContainText('święto');
  await expect(paper.locator('body')).toContainText('* godziny poprawione ręcznie');
  await expect(paper.locator('body')).not.toContainText('późnieni');
  const pages = async () => ((await paper.pdf({ preferCSSPageSize: true, printBackground: true })).toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  expect(await pages()).toBe(1);

  // 15.80: karta ewidencji — każdy na osobnej stronie, a jedna osoba bez godzin pozostałych.
  await page.getByRole('button', { name: 'Drukuj karty' }).click();
  await expect.poll(() => page.evaluate(() => window.__printed.length)).toBe(2);
  await paper.setContent(await page.evaluate(() => window.__printed[1]));
  await expect(paper.locator('h2')).toHaveText(['Ewa Testowa', 'Jan Próbny']);
  expect(await pages()).toBe(2);
  await page.getByRole('button', { name: 'Drukuj kartę: Jan Próbny' }).click();
  await expect.poll(() => page.evaluate(() => window.__printed.length)).toBe(3);
  await paper.setContent(await page.evaluate(() => window.__printed[2]));
  await expect(paper.getByRole('heading', { level: 1 })).toHaveText('Karta ewidencji czasu pracy: grudzień 2026');
  await expect(paper.locator('h2')).toHaveText('Jan Próbny');
  await expect(paper.locator('tbody tr').nth(22).locator('td')).toHaveText(['7:00–15:00 *', '8 h 00 min', '', '', '']);
  await expect(paper.locator('body')).not.toContainText(/Ewa|późnieni/);
  expect(await pages()).toBe(1);
});

test('zwykły komputer: bez przycisku uruchamiania, iPad można odłączyć', async ({ page }) => {
  await login(page, ADMIN);
  await seedWorkTime(page);
  await open(page);
  await page.getByRole('tab', { name: 'Breloki i iPad' }).click();
  const device = page.getByTestId('work-time-device');
  await expect(device).toContainText('ostatnio połączony 28.12 o 12:29');
  await expect(page.getByRole('button', { name: /Uruchom rejestrator/ })).toHaveCount(0);
  await device.getByRole('button', { name: 'Odłącz' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Anuluj' }).click();
  await expect(device).toHaveCount(1);
  await device.getByRole('button', { name: 'Odłącz' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Odłącz' }).click();
  await expect(device).toHaveCount(0);
});
