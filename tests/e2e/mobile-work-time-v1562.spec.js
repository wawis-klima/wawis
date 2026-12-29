// WAWIS 15.62 — godziny pracy na telefonie: zegar i menu tylko u administratora, u pracownika nic się nie zmienia.
import { devices, expect, test } from '@playwright/test';
import { ADMIN, WORKER, login } from './mock-helpers.js';
import { NOW, seedWorkTime } from './work-time-helpers.js';

const { defaultBrowserType: _defaultBrowserType, ...iphone14 } = devices['iPhone 14'];
test.use(iphone14);
const row = (page, name) => page.getByTestId('work-time-today-row').filter({ hasText: name });
const modal = (page) => page.getByTestId('work-time-entry-modal');

test.describe('@mobile 15.62: godziny pracy', () => {
  test.beforeEach(async ({ page }) => { await page.clock.setFixedTime(new Date(NOW)); });

  test('administrator: zegar z liczbą osób, dziś, uzupełnienie wyjścia i miesiąc', async ({ page }) => {
    await login(page, ADMIN);
    const clock = page.getByTestId('work-time-open');
    await expect(clock).toBeVisible();
    await expect(page.getByTestId('work-time-count')).toHaveCount(0);
    await seedWorkTime(page);
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect(page.getByTestId('work-time-count')).toHaveText('1');
    await expect(clock).toHaveAttribute('aria-label', 'Godziny pracy. Teraz w pracy: 1');

    await clock.click();
    await expect(page.getByRole('heading', { name: 'Godziny pracy', exact: true })).toBeVisible();
    await expect(page.getByTestId('work-time-at-work')).toHaveText('W pracy: 1 z 2');
    await expect(row(page, 'Jan Próbny')).toContainText('W pracy');
    await expect(row(page, 'Jan Próbny')).toContainText('od 6:58');
    await expect(row(page, 'Jan Próbny')).toContainText('5 h 30 min, liczone od 7:00');
    await expect(row(page, 'Jan Próbny')).not.toContainText('Spóźnienie');
    await expect(row(page, 'Ewa Testowa')).toContainText('7:12–12:05');
    await expect(row(page, 'Ewa Testowa')).toContainText('4 h 45 min, liczone 7:15–12:00');
    await expect(row(page, 'Ewa Testowa')).toContainText('Spóźnienie 12 min');
    await expect(row(page, 'Administrator Testowy')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    // Zapomniane wyjście z 23.12 → uzupełnienie z powodem.
    const missing = page.getByTestId('work-time-missing');
    await expect(missing).toContainText('Jan Próbny nie odbił wyjścia: 23.12.2026, start 7:00');
    await missing.getByRole('button', { name: 'Uzupełnij' }).click();
    await modal(page).getByLabel('Do', { exact: true }).fill('15:10');
    await expect(page.getByTestId('work-time-entry-total')).toHaveText('Razem 8 h 10 min');
    await modal(page).getByRole('button', { name: 'Zapisz' }).click();
    await expect(modal(page).getByRole('alert')).toHaveText('Wpisz powód poprawki.');
    await modal(page).getByLabel('Powód poprawki').fill('Zapomniał się odbić');
    await modal(page).getByRole('button', { name: 'Zapisz' }).click();
    await expect(modal(page)).toHaveCount(0);
    await expect(missing).toHaveCount(0);
    const saved = await page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__.getStore().work_time_entries.find((item) => item.id === 'e-3'));
    expect(saved.started_at).toBe('2026-12-23T06:00:20.000Z'); // godzina z breloka bez zmian, z sekundami
    expect(saved.ended_at).toBe('2026-12-23T14:10:00.000Z');

    await page.getByRole('tab', { name: 'Miesiąc' }).click();
    await expect(page.getByTestId('work-time-month')).toHaveText('grudzień 2026');
    const jan = page.getByTestId('work-time-month-person').filter({ hasText: 'Jan Próbny' });
    await expect(jan).toContainText('16 h 10 min');
    await expect(jan).toContainText('3 dni, spóźnienia: 1 (20 min)');
    await jan.locator('summary').click();
    await expect(jan.getByRole('button', { name: /23\.12\.2026/ })).toHaveText('7:00–15:10 *');
    await jan.getByRole('button', { name: /23\.12\.2026/ }).click();
    await expect(modal(page)).toContainText('Administrator Testowy: było 23.12 7:00–brak, jest 23.12 7:00–15:10. Powód: Zapomniał się odbić');
    await modal(page).getByRole('button', { name: 'Anuluj' }).click();
    await page.getByRole('button', { name: 'Poprzedni miesiąc' }).click();
    await expect(page.getByTestId('work-time-month')).toHaveText('listopad 2026');

    await page.locator('.moduleSwitcherMobile button[data-module="jobs"]').click();
    await expect(clock).toBeVisible();
  });

  test('administrator: dodanie i usunięcie godzin, nakładanie się, breloki', async ({ page }) => {
    await login(page, ADMIN);
    await seedWorkTime(page);
    await page.getByTestId('work-time-open').click();
    await page.getByRole('button', { name: 'Dodaj godziny' }).click();
    await modal(page).getByLabel('Pracownik').selectOption({ label: 'Ewa Testowa' });
    await modal(page).getByLabel('Dzień').fill('2026-12-23');
    await modal(page).getByLabel('Od', { exact: true }).fill('10:00');
    await modal(page).getByLabel('Do', { exact: true }).fill('12:00');
    await modal(page).getByLabel('Powód poprawki').fill('Szkolenie');
    await modal(page).getByRole('button', { name: 'Zapisz' }).click();
    await expect(modal(page).getByRole('alert')).toHaveText('Te godziny nachodzą na inny wpis tej osoby.');
    await modal(page).getByLabel('Dzień').fill('2026-12-21');
    await modal(page).getByRole('button', { name: 'Zapisz' }).click();
    await expect(modal(page)).toHaveCount(0);
    await page.getByRole('tab', { name: 'Miesiąc' }).click();
    const ewa = page.getByTestId('work-time-month-person').filter({ hasText: 'Ewa Testowa' });
    await expect(ewa).toContainText('15 h 15 min');
    await ewa.locator('summary').click();
    await ewa.getByRole('button', { name: /21\.12\.2026/ }).click();
    await modal(page).getByRole('button', { name: 'Usuń ten wpis' }).click();
    await modal(page).getByRole('button', { name: 'Tak, usuń' }).click();
    await expect(modal(page).getByRole('alert')).toHaveText('Wpisz powód poprawki.');
    await modal(page).getByLabel('Powód poprawki').fill('Pomyłka');
    await modal(page).getByRole('button', { name: 'Tak, usuń' }).click();
    await expect(modal(page)).toHaveCount(0);
    await expect(ewa).toContainText('13 h 15 min');

    await page.getByRole('tab', { name: 'Breloki i iPad' }).click();
    const unknown = page.getByTestId('work-time-unknown-card');
    await expect(unknown).toContainText('Brelok …6789');
    await unknown.getByRole('combobox').selectOption({ label: 'Pracownik Testowy' });
    await unknown.getByRole('button', { name: 'Przypisz' }).click();
    await expect(unknown).toHaveCount(0);
    const card = page.getByTestId('work-time-card').filter({ hasText: 'Pracownik Testowy' });
    await expect(card).toContainText('brelok …6789');
    await card.getByRole('button', { name: 'Wycofaj' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Wycofaj' }).click();
    await expect(card).toHaveCount(0);
    // Uruchamianie rejestratora jest tylko na iPadzie (wersja komputerowa), nie na telefonie.
    await expect(page.getByRole('button', { name: /Uruchom rejestrator/ })).toHaveCount(0);
  });

  test('15.65: dwa breloki prawie jednocześnie — spokojna informacja dziś i podsumowanie par w miesiącu', async ({ page }) => {
    await login(page, ADMIN);
    await seedWorkTime(page);
    await page.getByTestId('work-time-open').click();
    await expect(page.getByTestId('work-time-at-work')).toBeVisible();
    await expect(page.getByTestId('work-time-close-today')).toHaveCount(0);
    await page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      const row = (id) => store.work_time_entries.find((item) => item.id === id);
      row('e-2').started_at = new Date(new Date(row('e-1').started_at).getTime() + 3000).toISOString();
      row('e-4').started_at = new Date(new Date(row('e-3').started_at).getTime() + 2000).toISOString();
    }));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    const today = page.getByTestId('work-time-close-today');
    await expect(today).toContainText('6:58: Ewa Testowa i Jan Próbny (odstęp 3 s)');
    await expect(today).toContainText('Mogli po prostu wejść razem.');
    await page.getByRole('tab', { name: 'Miesiąc' }).click();
    const month = page.getByTestId('work-time-close-month');
    await expect(month.locator('summary')).toContainText('Dwa breloki prawie jednocześnie: 2 razy');
    await month.locator('summary').click();
    await expect(month).toContainText('Ewa Testowa i Jan Próbny: 2 razy');
    await expect(month).toContainText('23.12 o 7:00 (2 s), 28.12 o 6:58 (3 s)');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test('15.67: iPad milczy ponad 15 minut — ostrzeżenie w „Dziś”, znika po połączeniu', async ({ page }) => {
    await login(page, ADMIN);
    await seedWorkTime(page);
    const seen = (at) => page.evaluate((value) => { window.__KLIMA_MOCK_SUPABASE__.mutate((store) => { store.work_time_devices[0].last_seen_at = value; }); document.dispatchEvent(new Event('visibilitychange')); }, at);
    await page.getByTestId('work-time-open').click();
    await expect(page.getByTestId('work-time-at-work')).toBeVisible();
    const warning = page.getByTestId('work-time-device-silent');
    await expect(warning).toHaveCount(0);
    await seen('2026-12-28T07:16:00Z');
    await expect(warning).toContainText('iPad przy wejściu nie łączy się od 8:16.');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await seen('2026-12-27T19:24:00Z');
    await expect(warning).toContainText('nie łączy się od 27.12, 20:24.');
    await seen('2026-12-28T11:29:00Z');
    await expect(warning).toHaveCount(0);
  });

  test('administrator: menu pod inicjałami — tryb ciemny i wylogowanie', async ({ page }) => {
    await login(page, ADMIN);
    const menu = page.getByTestId('user-menu');
    await expect(page.getByTestId('theme-toggle')).toHaveCount(0);
    await menu.click();
    await expect(page.getByRole('menu')).toBeVisible();
    await page.getByRole('menuitemcheckbox', { name: 'Tryb ciemny' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByRole('menuitemcheckbox', { name: 'Tryb ciemny' })).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('menuitemcheckbox', { name: 'Tryb ciemny' }).click();
    await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'dark');
    // Dotknięcie obok zamyka menu bez wylogowania.
    await page.locator('.mobileJobsStatusTitleV959').click();
    await expect(page.getByRole('menu')).toHaveCount(0);
    await menu.click();
    await page.getByRole('menuitem', { name: 'Wyloguj' }).click();
    await expect(page.locator('input[name="email"]')).toBeVisible();
  });

  test('pracownik: księżyc i wylogowanie jednym dotknięciem jak dotąd, bez zegara i godzin', async ({ page }) => {
    const calls = [];
    page.on('request', (request) => { if (/work_time/.test(request.url())) calls.push(request.url()); });
    await login(page, WORKER);
    await expect(page.getByTestId('theme-toggle')).toBeVisible();
    await expect(page.locator('.wawisOneLineToolbar > *')).toHaveCount(6);
    await expect(page.getByTestId('work-time-open')).toHaveCount(0);
    await expect(page.getByTestId('user-menu')).toHaveCount(0);
    await expect(page.locator('.moduleSwitcherMobile button')).toHaveText(['Montaże', 'Paliwo', 'Cennik']);
    await expect(page.getByText(/Godziny/)).toHaveCount(0);
    await page.getByTestId('theme-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(calls).toEqual([]);
    await page.getByRole('button', { name: 'Wyloguj użytkownika Pracownik Testowy' }).click();
    await expect(page.locator('input[name="email"]')).toBeVisible();
  });
});
