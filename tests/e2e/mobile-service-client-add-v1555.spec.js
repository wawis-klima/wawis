// WAWIS 15.55 — telefon administratora: klient i urządzenie niemontowane przez firmę, dodawane w „Serwisach”
// (właściciel 25.12.2026: „serwisuję także czasem zewnętrzne urządzenia, nie montowane przeze mnie”).
import { devices, expect, test } from '@playwright/test';
import { ADMIN, login } from './mock-helpers.js';

const { defaultBrowserType: _defaultBrowserType, ...iphone14 } = devices['iPhone 14'];
test.use(iphone14);

const search = (page) => page.getByLabel('Szukaj klienta');
const card = (page, name) => page.getByTestId('sms-followup-card').filter({ hasText: name });
const form = (page) => page.getByTestId('service-add-form');
const tile = (page, name) => page.locator('.smsFollowupTile').filter({ has: page.getByText(name, { exact: true }) });
const openServices = (page) => page.locator('.moduleSwitcherMobile button[data-module="devices"]').click();
const mutate = (page, contractors) => page.evaluate((rows) => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => rows.forEach((row) => store.contractors.push({
  is_active: true, created_at: '2026-04-10T08:00:00.000Z', email: '', city: 'Próbno', street: 'Leśna 1', ...row }))), contractors);
// Atrapa telefonu nie ma tabeli wycen — tak odróżniamy ją od atrapy komputera, gdy obie są wczytane.
const phoneStore = (page) => page.evaluate(() => {
  let found = null;
  window.__KLIMA_MOCK_SUPABASE__.mutate((store) => { if (!Array.isArray(store.quotes)) found = JSON.parse(JSON.stringify({
    contractors: store.contractors, devices: store.devices, visits: store.service_visits || [] })); });
  return found;
});

test.describe('@mobile 15.55: klient i urządzenie spoza montaży', () => {
  test('nowy klient dzwoni: zapis bez urządzenia, umówienie, na miejscu urządzenie i od razu protokół', async ({ page }) => {
    await login(page, ADMIN);
    await openServices(page);
    await search(page).fill('Zewnętrzny Jan');
    await expect(page.getByText('Nie ma takiego klienta w bazie.')).toBeVisible();
    await page.getByRole('button', { name: 'Dodaj nowego klienta' }).click();
    await expect(form(page).getByLabel('Imię i nazwisko albo firma')).toHaveValue('Zewnętrzny Jan');
    await form(page).getByRole('button', { name: 'Zapisz klienta' }).click();
    await expect(form(page).getByRole('alert')).toContainText('numer telefonu');
    await form(page).getByLabel('Telefon').fill('600 700 800');
    await form(page).getByLabel('Ulica i numer').fill('Krótka 3');
    await form(page).getByLabel('Miejscowość').fill('Próbno');

    // Układ na wąskim i zwykłym telefonie: bez przewijania w bok, pola i przyciski na palec.
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      expect(await page.evaluate(() => {
        const box = document.querySelector('.serviceAdminPage');
        const items = [...box.querySelectorAll('.serviceAddForm .input, .serviceAddForm .btn, .serviceAddForm .serviceAdminPickerSurface')];
        return { overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          small: items.filter((item) => item.getBoundingClientRect().height < 44).map((item) => item.outerHTML.slice(0, 80)),
          clipped: [...box.querySelectorAll('.serviceAddForm .btn')].filter((item) => item.scrollWidth > item.clientWidth + 1).map((item) => item.textContent) };
      }), `szerokość ${width}`).toEqual({ overflow: 0, small: [], clipped: [] });
    }
    await page.setViewportSize({ width: 390, height: 844 });

    await form(page).getByRole('button', { name: 'Zapisz klienta' }).click();
    await expect(page.getByRole('heading', { name: 'Zewnętrzny Jan' })).toBeVisible();
    await expect(page.getByRole('status')).toContainText('Klient zapisany.');
    await expect(page.getByText('Urządzenia klienta (0)')).toBeVisible();
    await page.getByTestId('customer-followup').getByRole('button', { name: 'Umówiony' }).click();
    await page.getByTestId('customer-followup').getByRole('button', { name: 'Jutro' }).click();
    await expect(page.getByTestId('customer-followup')).toContainText('Zapisano');
    await page.getByRole('button', { name: '← Wróć do wyników' }).click();
    await expect(card(page, 'Zewnętrzny Jan')).toContainText('Bez urządzenia w katalogu');
    await page.getByRole('button', { name: '← Wróć do list' }).click();
    await tile(page, 'Umówione').click();
    await expect(card(page, 'Zewnętrzny Jan').getByRole('button', { name: 'Dodaj urządzenie' })).toBeVisible();

    // Na miejscu: „Wystaw protokół” pyta o urządzenie i prowadzi prosto do protokołu.
    await card(page, 'Zewnętrzny Jan').getByRole('button', { name: 'Wystaw protokół' }).click();
    await expect(form(page)).toContainText('Protokół dotyczy konkretnego urządzenia');
    await form(page).getByRole('button', { name: 'Zapisz i wypełnij protokół' }).click();
    await expect(form(page).getByRole('alert')).toContainText('markę i model');
    await form(page).getByLabel('Marka i model').fill('Obcy Model 3,5 kW');
    await form(page).getByLabel('Numer seryjny (jeśli jest)').fill('ZEW-0001');
    await form(page).getByRole('button', { name: 'Zapisz i wypełnij protokół' }).click();
    const start = page.getByTestId('service-protocol-start');
    await expect(start).toContainText('Obcy Model 3,5 kW');
    await expect(start.locator('input[type="checkbox"]')).toBeChecked();
    await start.getByRole('button', { name: 'Wypełnij protokół' }).click();
    await expect(page.getByLabel('Wykonanie przeglądu').getByText('Zapisano wyniki: 0 z 1 urządzeń')).toBeVisible();

    const saved = await phoneStore(page);
    const client = saved.contractors.filter((row) => row.company_name === 'Zewnętrzny Jan');
    expect(client).toHaveLength(1);
    expect(client[0]).toMatchObject({ phone: '600 700 800', street: 'Krótka 3', city: 'Próbno' });
    const own = saved.devices.filter((row) => row.contractor_id === client[0].id);
    expect(own).toHaveLength(1);
    expect(own[0]).toMatchObject({ model: 'Obcy Model 3,5 kW', serial_number: 'ZEW-0001', source_kind: 'manual', sms_consent: false, sms_reminder_enabled: false });
    expect(saved.visits.filter((row) => row.contractor_id === client[0].id)).toHaveLength(1);
  });

  test('klient z bazy bez urządzenia, duplikaty i zajęty numer seryjny', async ({ page }) => {
    await login(page, ADMIN);
    await mutate(page, [{ id: 'e2e-client-1', company_name: 'Dawny Klient', phone: '601 602 603' }]);
    await openServices(page);
    // To samo pole znajduje klienta bez urządzenia — po nazwisku i po telefonie.
    await search(page).fill('601602603');
    await expect(card(page, 'Dawny Klient')).toContainText('Bez urządzenia w katalogu');
    await card(page, 'Dawny Klient').getByRole('button', { name: 'Dodaj urządzenie' }).click();
    await expect(form(page)).toContainText('Dawny Klient');
    await form(page).getByLabel('Marka i model').fill('Pierwszy Model');
    await form(page).getByLabel('Numer seryjny (jeśli jest)').fill('mock-dai-001');
    await form(page).getByLabel('Data montażu').fill('2021-05-06');
    await form(page).getByRole('button', { name: 'Zapisz urządzenie' }).click();
    await expect(form(page).getByRole('alert')).toContainText('jest już w katalogu, u klienta: Klient Testowy A');
    await expect(form(page).getByRole('button', { name: 'Otwórz klienta: Klient Testowy A' })).toBeVisible();
    await form(page).getByLabel('Numer seryjny (jeśli jest)').fill('');
    await form(page).getByRole('button', { name: 'Zapisz urządzenie' }).click();
    await expect(page.getByText('Urządzenia klienta (1)')).toBeVisible();
    await expect(page.getByRole('status')).toContainText('Dodano urządzenie: Pierwszy Model.');
    await expect(page.locator('.serviceAdminDevice')).toContainText('Montaż: 06.05.2021');
    await expect(page.getByRole('button', { name: 'Przypisz naklejkę QR' })).toBeVisible();

    // Kolejne urządzenie z karty klienta; „Wróć” niczego nie zapisuje.
    await page.getByRole('button', { name: 'Dodaj urządzenie' }).click();
    await page.getByRole('button', { name: '← Wróć do klienta' }).click();
    await expect(page.getByText('Urządzenia klienta (1)')).toBeVisible();

    // Ten sam telefon pod inną nazwą: bez duplikatu, urządzenie trafia do klienta z bazy.
    await page.getByRole('button', { name: '← Wróć do wyników' }).click();
    await search(page).fill('Inna Nazwa');
    await page.getByRole('button', { name: 'Dodaj nowego klienta' }).click();
    await form(page).getByLabel('Telefon').fill('+48601602603');
    await form(page).getByLabel('Marka i model').fill('Drugi Model');
    await form(page).getByRole('button', { name: 'Zapisz klienta i urządzenie' }).click();
    await expect(form(page).getByRole('alert')).toContainText('Ten klient jest już w bazie: Dawny Klient');
    await form(page).getByRole('button', { name: 'Dodaj urządzenie temu klientowi' }).click();
    await form(page).getByRole('button', { name: 'Zapisz urządzenie' }).click();
    await expect(page.getByText('Urządzenia klienta (2)')).toBeVisible();

    const saved = await phoneStore(page);
    expect(saved.contractors.filter((row) => /Inna Nazwa|Dawny Klient/.test(row.company_name)).map((row) => row.company_name)).toEqual(['Dawny Klient']);
    expect(saved.devices.filter((row) => row.contractor_id === 'e2e-client-1').map((row) => row.model).sort()).toEqual(['Drugi Model', 'Pierwszy Model']);
  });

  test('bez internetu nic nie znika z formularza i nic się nie zapisuje', async ({ page }) => {
    await login(page, ADMIN);
    await openServices(page);
    await search(page).fill('500 999 111');
    await page.getByRole('button', { name: 'Dodaj nowego klienta' }).click();
    await expect(form(page).getByLabel('Telefon')).toHaveValue('500 999 111');
    await form(page).getByLabel('Imię i nazwisko albo firma').fill('Klient Bez Zasięgu');
    await page.context().setOffline(true);
    await form(page).getByRole('button', { name: 'Zapisz klienta' }).click();
    await expect(form(page).getByRole('alert')).toContainText('Brak internetu');
    await expect(form(page).getByLabel('Imię i nazwisko albo firma')).toHaveValue('Klient Bez Zasięgu');
    expect((await phoneStore(page)).contractors.some((row) => row.company_name === 'Klient Bez Zasięgu')).toBe(false);
    await page.context().setOffline(false);
    await form(page).getByRole('button', { name: 'Zapisz klienta' }).click();
    await expect(page.getByRole('heading', { name: 'Klient Bez Zasięgu' })).toBeVisible();
  });
});
