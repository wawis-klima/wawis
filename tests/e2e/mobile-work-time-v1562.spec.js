// WAWIS 15.62 — godziny pracy na telefonie: zegar i menu tylko u administratora, u pracownika nic się nie zmienia.
import { devices, expect, test } from '@playwright/test';
import { ADMIN, WORKER, login } from './mock-helpers.js';
import { NOW, entry, seedWorkTime } from './work-time-helpers.js';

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
    await expect(row(page, 'Ewa Testowa')).toContainText('7:12–12:05');
    await expect(row(page, 'Ewa Testowa')).toContainText('4 h 53 min');
    await expect(row(page, 'Ewa Testowa')).not.toContainText('liczone'); // 15.85: po 7:00 co do minuty
    await expect(page.getByText(/spóźnieni/i)).toHaveCount(0);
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
    await expect(jan).toContainText('3 dni');
    await expect(page.getByText(/spóźnieni/i)).toHaveCount(0);
    // 15.85: podsumowanie na górze miesiąca, po jednym wierszu na osobę; zmienia się razem z poprawkami.
    await expect(page.getByTestId('work-time-summary-row').filter({ hasText: 'Jan Próbny' })).toContainText(/nadwyżki 0 h 10 min/);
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
    await expect(ewa).toContainText('15 h 24 min');
    await ewa.locator('summary').click();
    await ewa.getByRole('button', { name: /21\.12\.2026/ }).click();
    await modal(page).getByRole('button', { name: 'Usuń ten wpis' }).click();
    await modal(page).getByLabel('Powód (niewymagany)').fill('Pomyłka');
    await modal(page).getByRole('button', { name: 'Tak, usuń' }).click();
    await expect(modal(page)).toHaveCount(0);
    await expect(ewa).toContainText('13 h 24 min');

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

  test('15.80: podpowiedzi o pomyłkach — pomyłkowy koniec, zapomniane rano i ranek bez odbić; poprawka jednym dotknięciem', async ({ page }) => {
    await login(page, ADMIN);
    await seedWorkTime(page);
    await page.clock.setFixedTime(new Date('2026-12-28T16:00:00+01:00'));
    const change = (id, values) => page.evaluate(([key, next]) => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => Object.assign(store.work_time_entries.find((item) => item.id === key), next)), [id, values]);
    await change('e-1', { started_at: '2026-12-28T14:32:10.000Z' }); // Jan: pierwsze odbicie o 15:32
    await change('e-2', { again: '2026-12-28T14:31:00.000Z' }); // Ewa: 7:12–12:05, a brelok jeszcze o 15:31
    await page.getByTestId('work-time-open').click();
    await expect(row(page, 'Jan Próbny').getByTestId('work-time-hint')).toHaveText('Pierwsze odbicie dopiero o 15:32. Brak odbicia rano?');
    await expect(row(page, 'Ewa Testowa').getByTestId('work-time-hint')).toHaveText('Brelok przyłożony jeszcze o 15:31');
    await expect(page.getByTestId('work-time-nobody')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    await row(page, 'Ewa Testowa').getByRole('button', { name: /7:12–12:05/ }).click();
    await modal(page).getByRole('button', { name: 'Ustaw 7:12–15:31' }).click();
    await expect(modal(page).getByLabel('Powód poprawki')).toHaveValue('Pomyłkowe odbicie w ciągu dnia');
    await modal(page).getByRole('button', { name: 'Zapisz' }).click();
    await expect(modal(page)).toHaveCount(0);
    await expect(row(page, 'Ewa Testowa')).toContainText('7:12–15:31');
    await row(page, 'Jan Próbny').getByRole('button', { name: /15:32/ }).click();
    await modal(page).getByRole('button', { name: 'Ustaw 7:00–15:32' }).click();
    await modal(page).getByRole('button', { name: 'Zapisz' }).click();
    await expect(modal(page)).toHaveCount(0);
    await expect(row(page, 'Jan Próbny')).toContainText('7:00–15:32');
    await expect(row(page, 'Jan Próbny').getByTestId('work-time-hint')).toHaveCount(0);

    // Wtorek 7:30: iPad się łączy, ale nikt się nie odbił.
    await page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => { store.work_time_devices[0].last_seen_at = '2026-12-29T06:29:00Z'; }));
    await page.clock.setFixedTime(new Date('2026-12-29T07:30:00+01:00'));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect(page.getByTestId('work-time-nobody')).toContainText('Dziś jeszcze nikt się nie odbił. Sprawdź ładowarkę iPada i czytnik.');
  });

  test('15.69: urlop i L4 — dodanie, norma miesiąca, poprawka, nakładka i usunięcie', async ({ page }) => {
    await login(page, ADMIN);
    await seedWorkTime(page);
    await page.getByTestId('work-time-open').click();
    await page.getByRole('button', { name: 'Dodaj wolne' }).click();
    const modal = page.getByTestId('work-time-absence-modal');
    await modal.getByLabel('Pracownik').selectOption({ label: 'Jan Próbny' });
    await modal.getByLabel('Pierwszy dzień').fill('2027-01-04');
    await expect(modal.getByLabel('Ostatni dzień')).toHaveValue('2027-01-04');
    await modal.getByLabel('Ostatni dzień').fill('2027-01-08');
    await expect(page.getByTestId('work-time-absence-days')).toHaveText('Dni robocze: 4'); // 6 stycznia to święto
    await modal.getByRole('button', { name: 'Zapisz' }).click();
    await expect(modal).toHaveCount(0);

    await page.getByRole('tab', { name: 'Miesiąc' }).click();
    await page.getByRole('button', { name: 'Następny miesiąc' }).click();
    await expect(page.getByTestId('work-time-month')).toHaveText('styczeń 2027');
    await expect(page.getByTestId('work-time-norm')).toHaveText('Norma miesiąca: 152 h (19 dni po 8 h). Święta: 01.01 Nowy Rok, 06.01 Trzech Króli.');
    const jan = page.getByTestId('work-time-month-person').filter({ hasText: 'Jan Próbny' });
    await expect(jan).toContainText('Urlop: 4 dni');
    await expect(jan.getByTestId('work-time-balance')).toHaveCount(0); // przyszłość nie jest jeszcze rozliczana
    await jan.locator('summary').click();
    const chip = jan.getByTestId('work-time-absence');
    await expect(chip).toHaveText('Urlop do 08.01');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    await chip.click();
    await expect(modal).toContainText('Popraw wolne: Jan Próbny');
    await modal.getByLabel('Rodzaj').selectOption({ label: 'L4 (zwolnienie lekarskie)' });
    await modal.getByRole('button', { name: 'Zapisz' }).click();
    await expect(chip).toHaveText('L4 do 08.01');
    await page.getByRole('button', { name: 'Dodaj wolne' }).click();
    await modal.getByLabel('Pracownik').selectOption({ label: 'Jan Próbny' });
    await modal.getByLabel('Pierwszy dzień').fill('2027-01-08');
    await modal.getByRole('button', { name: 'Zapisz' }).click();
    await expect(modal.getByRole('alert')).toHaveText('Ta osoba ma już wolne w tych dniach: 04.01.2027–08.01.2027.');
    await modal.getByRole('button', { name: 'Anuluj' }).click();
    await chip.click();
    await modal.getByRole('button', { name: 'Usuń to wolne' }).click();
    await modal.getByRole('button', { name: 'Tak, usuń' }).click();
    await expect(chip).toHaveCount(0);
  });

  test('15.69: limit urlopu — ile zostało z zeszłego roku, ile na ten i ile jeszcze', async ({ page }) => {
    await login(page, ADMIN);
    await seedWorkTime(page);
    await page.getByTestId('work-time-open').click();
    await page.getByRole('tab', { name: 'Urlopy' }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await expect(page.getByTestId('work-time-leave-year')).toHaveText('Urlopy 2026');
    await page.getByRole('button', { name: 'Następny rok' }).click();
    const ewa = page.getByTestId('work-time-leave-person').filter({ hasText: 'Ewa Testowa' });
    await ewa.getByRole('button', { name: 'Wpisz limit' }).click();
    const limit = page.getByTestId('work-time-limit-modal');
    await limit.getByRole('button', { name: 'Zapisz' }).click();
    await expect(limit.getByRole('alert')).toContainText('Zwykle 20 albo 26');
    await limit.getByLabel('Zostało z 2026').fill('3');
    await limit.getByLabel('Na rok 2027').fill('26');
    await limit.getByRole('button', { name: 'Zapisz' }).click();
    await expect(ewa.getByTestId('work-time-leave-left')).toHaveText('zostało 29 dni');
    await expect(ewa).toContainText('Z 2026 zostało 3 dni. Termin: 30.09.2027.');
    await ewa.getByRole('button', { name: 'Dodaj wolne' }).click();
    const modal = page.getByTestId('work-time-absence-modal');
    await expect(modal.getByLabel('Pracownik')).toHaveValue('e2e-ewa');
    await modal.getByLabel('Pierwszy dzień').fill('2027-01-04');
    await modal.getByLabel('Ostatni dzień').fill('2027-01-08');
    await modal.getByRole('button', { name: 'Zapisz' }).click();
    await expect(ewa.getByTestId('work-time-leave-left')).toHaveText('zostało 25 dni');
    await expect(ewa).toContainText('Wykorzystane: 0, zaplanowane: 4.');
    await expect(ewa.getByRole('button', { name: /Popraw urlop/ })).toHaveText('04.01–08.01 (4 dni)');
    await expect(ewa).not.toContainText('Termin');
  });

  test('15.69: „Dziś” z L4 i dzień bez wpisu, który można od razu uzupełnić', async ({ page }) => {
    await login(page, ADMIN);
    await seedWorkTime(page);
    await page.evaluate((entry) => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      store.profiles.push({ id: 'e2e-ola', full_name: 'Ola Chora', email: 'e2e-ola@example.test', role: 'Pracownik' });
      store.work_time_cards.push({ id: 'card-ola', profile_id: 'e2e-ola', person_name: 'Ola Chora', card_uid: '0077778888', created_at: '2026-12-01T08:00:00Z' });
      store.work_time_entries.push(entry);
      store.work_time_absences = [{ id: 'abs-ola', profile_id: 'e2e-ola', person_name: 'Ola Chora', kind: 'sick', date_from: '2026-12-28', date_to: '2026-12-30', note: '' }];
    }), entry('e-9', 'e2e-ola', 'Ola Chora', '2026-12-21', '06:58', '15:02'));
    await page.getByTestId('work-time-open').click();
    await expect(page.getByTestId('work-time-at-work')).toHaveText('W pracy: 1 z 2'); // chora osoba nie jest „do odbicia”
    await expect(row(page, 'Ola Chora')).toContainText('L4 do 30.12');
    await expect(row(page, 'Ola Chora')).not.toContainText('Nie odbił się');
    await page.getByRole('tab', { name: 'Miesiąc' }).click();
    const ola = page.getByTestId('work-time-month-person').filter({ hasText: 'Ola Chora' });
    await expect(ola).toContainText('L4: 3 dni, bez wpisu: 2');
    await ola.locator('summary').click();
    await ola.getByTestId('work-time-blank').first().click();
    const modal = page.getByTestId('work-time-absence-modal');
    await expect(modal.getByLabel('Pierwszy dzień')).toHaveValue('2026-12-22');
    await modal.getByRole('button', { name: 'Był w pracy? Wpisz godziny' }).click();
    const hours = page.getByTestId('work-time-entry-modal');
    await expect(hours.getByLabel('Pracownik')).toHaveValue('e2e-ola');
    await expect(hours.getByLabel('Dzień')).toHaveValue('2026-12-22');
    await hours.getByLabel('Powód poprawki').fill('Zapomniała breloka');
    await hours.getByRole('button', { name: 'Zapisz' }).click();
    await expect(ola).toContainText('bez wpisu: 1');
  });

  test('15.81, 15.82: awaryjny PIN — własny albo losowy, zmiana i usunięcie; brelok i PIN to osobne wiersze', async ({ page }) => {
    await login(page, ADMIN);
    await seedWorkTime(page);
    await page.getByTestId('work-time-open').click();
    await page.getByRole('tab', { name: 'Breloki i iPad' }).click();
    const jan = page.getByTestId('work-time-pin').filter({ hasText: 'Jan Próbny' });
    const ewa = page.getByTestId('work-time-pin').filter({ hasText: 'Ewa Testowa' });
    const cards = () => page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__.getStore().work_time_cards.filter((card) => !card.revoked_at && card.profile_id === 'e2e-jan').map((card) => card.card_uid));
    await expect(jan).toContainText('bez PIN-u');
    const modal = page.getByTestId('work-time-pin-modal');
    const field = modal.getByLabel('4 cyfry');
    const save = () => modal.getByRole('button', { name: 'Zapisz' }).click();
    const first = '1985';
    await jan.getByRole('button', { name: 'Nadaj PIN: Jan Próbny' }).click();
    await field.fill('19');
    await save();
    await expect(modal.getByRole('alert')).toHaveText('Wpisz 4 cyfry.');
    await field.fill('19a-857'); // tylko cyfry i najwyżej cztery
    await expect(field).toHaveValue(first);
    await save();
    await expect(modal).toHaveCount(0);
    await expect(jan).toContainText('PIN 1985');
    const uid = (pin) => `PIN${[...pin].map((digit) => 'GHIJKLMNOP'[digit]).join('')}`;
    expect(await cards()).toEqual(['0011112222', uid(first)]);
    await expect(ewa).toContainText('bez PIN-u');
    await ewa.getByRole('button', { name: 'Nadaj PIN: Ewa Testowa' }).click();
    await field.fill(first);
    await save();
    await expect(modal.getByRole('alert')).toHaveText('Ten PIN ma już: Jan Próbny. Wpisz inny.');
    for (const near of ['1986', '9185']) { // 15.83: jedna pomyłka palca odbiłaby kolegę
      await field.fill(near);
      await save();
      await expect(modal.getByRole('alert')).toHaveText('Za bardzo podobny do PIN-u: Jan Próbny. Jedna pomyłka odbiłaby tę osobę. Wpisz inny.');
    }
    await modal.getByRole('button', { name: 'Anuluj' }).click();
    await expect(page.getByTestId('work-time-card').filter({ hasText: 'Jan Próbny' })).toHaveCount(1); // PIN nie udaje breloka
    await jan.getByRole('button', { name: 'Zmień PIN: Jan Próbny' }).click();
    await modal.getByRole('button', { name: 'Wylosuj' }).click();
    await expect(field).toHaveValue(/^\d{4}$/);
    await save();
    await expect(modal).toHaveCount(0);
    await expect(jan).not.toContainText(first);
    await expect(jan).toContainText(/PIN \d{4}/);
    expect(await cards()).toHaveLength(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    // Zgubiony brelok: PIN działa dalej i ekran o tym mówi.
    await page.getByTestId('work-time-card').filter({ hasText: 'Jan Próbny' }).getByRole('button', { name: 'Wycofaj' }).click();
    await expect(page.getByRole('dialog')).toContainText('PIN tej osoby działa dalej.');
    await page.getByRole('dialog').getByRole('button', { name: 'Anuluj' }).click();
    await jan.getByRole('button', { name: 'Usuń PIN: Jan Próbny' }).click();
    await expect(jan).toContainText('bez PIN-u');
    expect(await cards()).toEqual(['0011112222']);
  });

  test('15.83: „PIN” przy godzinie, a odbicie starym PIN-em bez internetu widać do czasu uzupełnienia godzin', async ({ page }) => {
    await login(page, ADMIN);
    await seedWorkTime(page);
    await page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      store.work_time_entries.find((entry) => entry.id === 'e-1').pins = ['start'];
      store.work_time_entries.find((entry) => entry.id === 'e-4').pins = ['start', 'end'];
      store.work_time_lost_pins = [{ id: 'lost-1', at: '2026-12-23T14:31:00Z', profile_id: 'e2e-jan', person_name: 'Jan Próbny' }];
    }));
    await page.getByTestId('work-time-open').click();
    const row = (name) => page.getByTestId('work-time-today-row').filter({ hasText: name });
    await expect(row('Jan Próbny').getByTestId('work-time-pin-note')).toHaveText('PIN: przyjście');
    await expect(row('Ewa Testowa').getByTestId('work-time-pin-note')).toHaveCount(0);
    const lost = page.getByTestId('work-time-lost-pin');
    await expect(lost).toContainText('Jan Próbny: odbicie starym PIN-em 23.12 o 15:31 nie zapisało się.');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    // Uzupełnienie otwiera wpis z tego dnia (start 7:00 bez wyjścia); po zapisaniu godziny ostrzeżenie znika.
    await lost.getByRole('button', { name: 'Uzupełnij' }).click();
    const modal = page.getByTestId('work-time-entry-modal');
    await expect(modal).toContainText('Popraw godziny: Jan Próbny');
    await modal.getByLabel('Do', { exact: true }).fill('15:30');
    await modal.getByLabel('Powód poprawki').fill('Stary PIN');
    await modal.getByRole('button', { name: 'Zapisz' }).click();
    await expect(modal).toHaveCount(0);
    await expect(lost).toHaveCount(0);
    // Poprawiona ręcznie godzina nie udaje odbicia PIN-em.
    await row('Jan Próbny').getByRole('button', { name: /Popraw godziny/ }).click();
    await expect(modal).toContainText('PIN: przyjście');
    await modal.getByLabel('Od', { exact: true }).fill('07:00');
    await modal.getByLabel('Powód poprawki').fill('Poprawka');
    await modal.getByRole('button', { name: 'Zapisz' }).click();
    await expect(row('Jan Próbny').getByTestId('work-time-pin-note')).toHaveCount(0);
    await page.getByRole('tab', { name: 'Miesiąc' }).click();
    const ewa = page.getByTestId('work-time-month-person').filter({ hasText: 'Ewa Testowa' });
    await ewa.locator('summary').click();
    await expect(ewa.getByTestId('work-time-pin-note')).toHaveText('PIN: przyjście i wyjście');
  });

  test('15.70: osoba bez konta — dodanie, brelok, „Dziś”, urlop, poprawka nazwiska i zdjęcie z listy', async ({ page }) => {
    await login(page, ADMIN);
    await seedWorkTime(page);
    await page.getByTestId('work-time-open').click();
    await page.getByRole('tab', { name: 'Breloki i iPad' }).click();
    await page.getByRole('button', { name: 'Dodaj osobę bez konta' }).click();
    const modal = page.getByTestId('work-time-person-modal');
    await modal.getByRole('button', { name: 'Zapisz' }).click();
    await expect(modal.getByRole('alert')).toHaveText('Wpisz imię i nazwisko.');
    await modal.getByLabel('Imię i nazwisko').fill('Ewa Testowa');
    await modal.getByRole('button', { name: 'Zapisz' }).click();
    await expect(modal.getByRole('alert')).toContainText('już jest na liście');
    await modal.getByLabel('Imię i nazwisko').fill('Gość Bezkontowy');
    await modal.getByRole('button', { name: 'Zapisz' }).click();
    await expect(modal).toHaveCount(0);
    const guest = page.getByTestId('work-time-guest');
    await expect(guest).toContainText('Gość Bezkontowy nie ma jeszcze breloka');
    const unknown = page.getByTestId('work-time-unknown-card').first();
    await unknown.locator('select').selectOption({ label: 'Gość Bezkontowy' });
    await unknown.getByRole('button', { name: 'Przypisz' }).click();
    await expect(guest).toContainText('tylko odbija godziny');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    await page.getByRole('tab', { name: 'Dziś' }).click();
    await expect(row(page, 'Gość Bezkontowy')).toContainText('Nie odbił się');
    await page.getByRole('tab', { name: 'Urlopy' }).click();
    await expect(page.getByTestId('work-time-leave-person').filter({ hasText: 'Gość Bezkontowy' })).toBeVisible();

    await page.getByRole('tab', { name: 'Breloki i iPad' }).click();
    await page.getByRole('button', { name: 'Zmień nazwisko: Gość Bezkontowy' }).click();
    await modal.getByLabel('Imię i nazwisko').fill('Gość Poprawiony');
    await modal.getByRole('button', { name: 'Zapisz' }).click();
    await expect(guest).toContainText('Gość Poprawiony');
    await page.getByRole('button', { name: 'Usuń z listy: Gość Poprawiony' }).click();
    await page.locator('.wtModal').getByRole('button', { name: 'Usuń' }).click();
    await expect(guest).toHaveCount(0);
    await expect(page.getByTestId('work-time-card').filter({ hasText: 'Gość' })).toHaveCount(0);
  });

  test('15.70: osoba bez konta dostała konto — brelok i godziny przechodzą na konto', async ({ page }) => {
    await login(page, ADMIN);
    await seedWorkTime(page);
    await page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      const ewa = store.profiles.find((person) => person.full_name === 'Ewa Testowa');
      store.work_time_people = [{ id: 'gosc-1', name: 'Nowy  bezkontowy' }];
      store.profiles.push({ ...ewa, id: 'konto-nowe', email: 'nowy@example.test', full_name: 'Nowy Bezkontowy', role: 'Pracownik' });
      store.work_time_cards.push({ id: 'karta-gosc', profile_id: 'gosc-1', person_name: 'Nowy bezkontowy', card_uid: '0099990000' });
    }));
    await page.getByTestId('work-time-open').click();
    await page.getByRole('tab', { name: 'Breloki i iPad' }).click();
    const guest = page.getByTestId('work-time-guest');
    await guest.getByRole('button', { name: /^Ma już konto/ }).click();
    const modal = page.getByTestId('work-time-link-modal');
    await expect(modal.getByLabel('Konto w WAWIS')).toHaveValue('konto-nowe');
    await modal.getByLabel('Konto w WAWIS').selectOption('');
    await modal.getByRole('button', { name: 'Połącz' }).click();
    await expect(modal.getByRole('alert')).toHaveText('Wybierz konto.');
    await modal.getByLabel('Konto w WAWIS').selectOption('konto-nowe');
    await modal.getByRole('button', { name: 'Połącz' }).click();
    await expect(modal).toHaveCount(0);
    await expect(guest).toHaveCount(0);
    await expect(page.getByTestId('work-time-card').filter({ hasText: 'Nowy Bezkontowy' })).toContainText('…0000');
  });

  test('15.71: „Załóż konto” przy osobie bez konta — brelok przechodzi na nowe konto', async ({ page }) => {
    await login(page, ADMIN);
    await seedWorkTime(page);
    await page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      store.work_time_people = [{ id: '00000000-0000-4000-8000-0000000000a1', name: 'Gość Bezkontowy' }, { id: '00000000-0000-4000-8000-0000000000a2', name: 'Drugi Bezkonta' }];
      store.work_time_cards.push({ id: 'karta-gosc', profile_id: '00000000-0000-4000-8000-0000000000a1', person_name: 'Gość Bezkontowy', card_uid: '0099990000' });
    }));
    await page.getByTestId('work-time-open').click();
    await page.getByRole('tab', { name: 'Breloki i iPad' }).click();
    const guests = page.getByTestId('work-time-guest');
    await expect(guests).toHaveCount(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const modal = page.getByTestId('create-account-modal');
    const done = page.getByTestId('account-created');
    await page.getByRole('button', { name: 'Załóż konto: Gość Bezkontowy' }).click();
    await expect(modal.getByLabel('Imię i nazwisko')).toHaveValue('Gość Bezkontowy');
    await modal.getByLabel('E-mail (login)').fill('gosc@example.test');
    await modal.getByLabel(/^Hasło/).fill('Klima-2027');
    await modal.getByRole('button', { name: 'Załóż konto' }).click();
    await expect(done).toContainText('są już na tym koncie');
    await done.getByRole('button', { name: 'Gotowe' }).click();
    await expect(guests).toHaveCount(1);
    await expect(page.getByTestId('work-time-card').filter({ hasText: 'Gość Bezkontowy' })).toContainText('…0000');

    // Brak odpowiedzi serwera nie udaje sukcesu; gdy godziny nie przejdą, aplikacja mówi, co zrobić.
    await page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => { store.mockCreateAccountOffline = true; }));
    await page.getByRole('button', { name: 'Załóż konto: Drugi Bezkonta' }).click();
    await modal.getByLabel('E-mail (login)').fill('drugi@example.test');
    await modal.getByLabel(/^Hasło/).fill('Klima-2027');
    await modal.getByRole('button', { name: 'Załóż konto' }).click();
    await expect(modal.getByRole('alert')).toContainText('Brak odpowiedzi serwera');
    await page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => { store.mockCreateAccountOffline = false; store.mockLinkGuestError = true; }));
    await modal.getByRole('button', { name: 'Załóż konto' }).click();
    await expect(done.getByRole('alert')).toContainText('Ma już konto');
  });

  test('15.75: zdjęcia przy odbiciu — włącza je administrator, małe są od razu w „Dziś” (15.84), duże po naciśnięciu godzin', async ({ page }) => {
    await login(page, ADMIN);
    await seedWorkTime(page);
    await page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      store.work_time_entries.find((item) => item.id === 'e-2').photos = [
        { kind: 'start', path: '2026-12-28/a.jpg', at: '2026-12-28T06:12:20.000Z' }, { kind: 'end', path: '2026-12-28/b.jpg', at: '2026-12-28T11:05:40.000Z' }];
    }));
    await page.getByTestId('work-time-open').click();
    const thumbs = row(page, 'Ewa Testowa').getByTestId('work-time-thumb');
    await expect(thumbs).toHaveCount(2);
    await expect(thumbs.first()).toHaveAccessibleName('Zdjęcie: Ewa Testowa, start 7:12');
    await expect(row(page, 'Jan Próbny').getByTestId('work-time-thumb')).toHaveCount(0);
    await expect.poll(async () => { const box = await thumbs.last().locator('img').boundingBox(); return [Math.round(box.width), Math.round(box.height)]; }).toEqual([52, 70]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await thumbs.last().click();
    const pictures = page.getByTestId('work-time-photos');
    await expect(pictures.locator('img')).toHaveCount(2);
    await expect(pictures.locator('figcaption')).toHaveText(['Start 7:12', 'Koniec 12:05']);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByRole('button', { name: 'Anuluj' }).click();

    await page.getByRole('tab', { name: 'Breloki i iPad' }).click();
    const line = page.getByTestId('work-time-device-photos');
    await expect(line).toContainText('wyłączone');
    await line.getByRole('button', { name: 'Włącz' }).click();
    const confirm = page.locator('.wtModal');
    await expect(confirm).toContainText('co najmniej 2 tygodnie wcześniej');
    await confirm.getByRole('button', { name: 'Włącz' }).click();
    await expect(line).toContainText('włączone, kasują się po 30 dniach');
    await line.getByRole('button', { name: 'Wyłącz' }).click();
    await page.locator('.wtModal').getByRole('button', { name: 'Wyłącz' }).click();
    await expect(line).toContainText('wyłączone');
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

  test('15.78: wąski telefon — nic nie ucieka za kartę, a usuwanie to osobne pytanie bez „Zapisz”', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 693 });
    await login(page, ADMIN);
    await seedWorkTime(page);
    await page.getByTestId('work-time-open').click();
    for (const name of ['Miesiąc', 'Urlopy', 'Breloki i iPad', 'Dziś']) {
      await page.getByRole('tab', { name }).click();
      await expect(page.getByRole('tab', { name })).toHaveAttribute('aria-selected', 'true');
      expect(await page.evaluate(() => { const panel = document.querySelector('.wtPanel'); const { right } = panel.getBoundingClientRect(); return [...panel.querySelectorAll('*')].filter((item) => item.getBoundingClientRect().right > right + 0.5).map((item) => item.className); }), name).toEqual([]);
    }
    const store = () => page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__.getStore().work_time_entries.find((item) => item.id === 'e-2'));
    // Powód wpisany, godziny bez zmian: to nie jest poprawka — nic się nie zapisuje, a ekran mówi, jak usunąć.
    await row(page, 'Ewa Testowa').getByRole('button', { name: /7:12–12:05/ }).click();
    await modal(page).getByLabel('Powód poprawki').fill('Test');
    await modal(page).getByRole('button', { name: 'Zapisz' }).click();
    await expect(modal(page).getByRole('alert')).toHaveText('Nic nie zmieniono. Żeby usunąć ten wpis, naciśnij „Usuń ten wpis”.');
    expect((await store()).changes || []).toEqual([]);
    await modal(page).getByRole('button', { name: 'Usuń ten wpis' }).click();
    await expect(modal(page)).toContainText('Usunąć ten wpis?Ewa Testowa, 28.12.2026, 7:12–12:05');
    await expect(modal(page).getByRole('button', { name: 'Zapisz' })).toHaveCount(0);
    await modal(page).getByRole('button', { name: 'Nie' }).click();
    await expect(modal(page).getByLabel('Powód poprawki')).toHaveValue('Test');
    // Powód usunięcia nie jest potrzebny.
    await modal(page).getByLabel('Powód poprawki').fill('');
    await modal(page).getByRole('button', { name: 'Usuń ten wpis' }).click();
    await modal(page).getByRole('button', { name: 'Tak, usuń' }).click();
    await expect(modal(page)).toHaveCount(0);
    await expect(row(page, 'Ewa Testowa')).not.toContainText('7:12');
    expect((await store()).cancelled_at).toBeTruthy();
  });
});
