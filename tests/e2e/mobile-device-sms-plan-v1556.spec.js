// WAWIS 15.56 — telefon administratora: przy urządzeniu spoza montaży sam wybiera, czy klient dostaje SMS-y i ile lat
// (właściciel 26.12.2026: „nie automatycznie, ale powinienem móc decydować odnośnie czy chcą te smsy i na ile czasu”).
import { devices, expect, test } from '@playwright/test';
import { ADMIN, login } from './mock-helpers.js';

const { defaultBrowserType: _defaultBrowserType, ...iphone14 } = devices['iPhone 14'];
test.use(iphone14);

const openServices = (page) => page.locator('.moduleSwitcherMobile button[data-module="devices"]').click();
const form = (page) => page.getByTestId('service-add-form');
const plan = (page) => page.getByTestId('device-sms-plan');
const mutate = (page, body) => page.evaluate((source) => window.__KLIMA_MOCK_SUPABASE__.mutate(new Function('store', source)), body);
const phoneDevice = (page, model) => page.evaluate((name) => {
  let found = null;
  window.__KLIMA_MOCK_SUPABASE__.mutate((store) => { if (!Array.isArray(store.quotes)) found = JSON.parse(JSON.stringify(store.devices.find((row) => row.model === name) || null)); });
  return found;
}, model);
// Dzisiejszy dzień w Warszawie i terminy: 11 miesięcy po ostatnim serwisie, potem co rok.
function plannedDates(years) {
  const [year, month, day] = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date()).split('-').map(Number);
  return Array.from({ length: years }, (_, index) => {
    const total = year * 12 + month - 1 + 11 + index * 12, y = Math.floor(total / 12), m = (total % 12) + 1;
    return `${String(Math.min(day, new Date(Date.UTC(y, m, 0)).getUTCDate())).padStart(2, '0')}.${String(m).padStart(2, '0')}.${y}`;
  });
}

test.describe('@mobile 15.56: SMS-y urządzeń spoza montaży', () => {
  test('przy dodawaniu: domyślnie bez SMS-ów, wybór 2 lat zapisuje się i widać go na karcie; potem wyłączenie', async ({ page }) => {
    await login(page, ADMIN);
    await openServices(page);
    await page.getByLabel('Szukaj klienta').fill('Zewnętrzna Ewa');
    await page.getByRole('button', { name: 'Dodaj nowego klienta' }).click();
    await form(page).getByLabel('Telefon').fill('600 700 811');
    await expect(form(page).getByRole('group', { name: 'SMS z przypomnieniem o przeglądzie' })).toHaveCount(0);
    await form(page).getByLabel('Marka i model').fill('Obcy SMS 1');
    await expect(form(page).getByRole('button', { name: 'Bez SMS' })).toHaveAttribute('aria-pressed', 'true');
    await expect(form(page)).toContainText('Bez wyboru klient nie dostanie żadnych SMS-ów.');
    await form(page).getByRole('button', { name: '2 lata' }).click();
    const [first, last] = plannedDates(2);
    await expect(form(page)).toContainText(`Pierwszy SMS: ${first}, potem co rok do ${last}.`);
    await form(page).getByRole('button', { name: 'Zapisz klienta i urządzenie' }).click();
    await expect(plan(page)).toContainText(`SMS z przypomnieniem: do ${last}`);
    await expect(plan(page)).toContainText(`Następny: ${first}`);
    expect(await phoneDevice(page, 'Obcy SMS 1')).toMatchObject({ sms_consent: true, sms_reminder_enabled: true, sms_plan_first_cycle: 1, sms_plan_years: 2 });

    // Klient jednak nie chce.
    await plan(page).getByRole('button', { name: 'Zmień' }).click();
    await expect(plan(page).getByRole('button', { name: '2 lata' })).toHaveAttribute('aria-pressed', 'true');
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      expect(await page.evaluate(() => {
        const items = [...document.querySelectorAll('.deviceSmsPlan .btn, .deviceSmsPlan .serviceAdminPickerSurface')];
        return { overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          small: items.filter((item) => item.getBoundingClientRect().height < 44).map((item) => item.textContent),
          clipped: items.filter((item) => item.scrollWidth > item.clientWidth + 1).map((item) => item.textContent) };
      }), `szerokość ${width}`).toEqual({ overflow: 0, small: [], clipped: [] });
    }
    await plan(page).getByRole('button', { name: 'Bez SMS' }).click();
    await plan(page).getByRole('button', { name: 'Zapisz' }).click();
    await expect(plan(page)).toContainText('SMS z przypomnieniem: nie');
    expect(await phoneDevice(page, 'Obcy SMS 1')).toMatchObject({ sms_consent: false, sms_reminder_enabled: false, sms_plan_base_date: null });
  });

  test('na karcie: włączenie z datą ostatniego serwisu; urządzenia z montażu wyboru nie mają', async ({ page }) => {
    await login(page, ADMIN);
    await mutate(page, `store.contractors.push({ id: 'sms-plan-c', company_name: 'Klient Planu', phone: '601 602 611', city: 'Próbno', street: 'Leśna 1', is_active: true });
      store.devices.push({ id: 'sms-plan-1', contractor_id: 'sms-plan-c', model: 'Obcy Karta', serial_number: '', source_kind: 'manual', source_job_id: null, sms_consent: false, sms_reminder_enabled: false, status: 'aktywne' });
      store.devices.push({ id: 'sms-plan-2', contractor_id: 'sms-plan-c', model: 'Własny Montaż', serial_number: '', source_kind: 'manual_import', source_job_id: null, installation_date: '2024-05-05', sms_consent: true, sms_reminder_enabled: true, status: 'aktywne' });`);
    await openServices(page);
    await page.getByLabel('Szukaj klienta').fill('Klient Planu');
    await page.getByTestId('sms-followup-card').filter({ hasText: 'Klient Planu' }).locator('.smsFollowupClient').click();
    await expect(page.getByText('Urządzenia klienta (2)')).toBeVisible();
    await expect(plan(page)).toHaveCount(1);
    await expect(page.locator('.serviceAdminDevice').filter({ hasText: 'Własny Montaż' }).getByTestId('device-sms-plan')).toHaveCount(0);
    await plan(page).getByRole('button', { name: 'Włącz' }).click();
    await plan(page).getByRole('button', { name: '1 rok' }).click();
    const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date());
    await expect(plan(page).getByLabel('Ostatni serwis')).toHaveValue(today);
    await plan(page).getByLabel('Ostatni serwis').fill('2020-01-01');
    await plan(page).getByRole('button', { name: 'Zapisz' }).click();
    await expect(plan(page).getByRole('alert')).toContainText('z ostatnich 12 miesięcy');
    await plan(page).getByLabel('Ostatni serwis').fill(today);
    await plan(page).getByRole('button', { name: 'Zapisz' }).click();
    await expect(plan(page)).toContainText(`SMS z przypomnieniem: do ${plannedDates(1)[0]}`);
  });
});
