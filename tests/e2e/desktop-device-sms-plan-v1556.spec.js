// WAWIS 15.56 — komputer: SMS urządzenia spoza montaży w kolejce modułu SMS i wybór w „Serwisach”.
// Treść SMS-a (bez gwarancji) sprawdza smoke-device-sms-plan-v1556 na prawdziwych funkcjach serwera.
import { expect, test } from '@playwright/test';
import { ADMIN, resetMockSupabase } from './mock-helpers.js';

test('15.56 komputer: SMS z wybranym okresem w kolejce, wyłączenie zdejmuje go z listy', async ({ page }) => {
  await resetMockSupabase(page);
  await page.evaluate(() => {
    // Ostatni serwis 11 miesięcy i kilka dni temu — SMS jest właśnie do zatwierdzenia.
    const [year, month] = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date()).split('-').map(Number);
    const total = year * 12 + month - 1 - 12;
    const base = `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}-28`;
    window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      store.contractors.push({ id: 'plan-c', company_name: 'Klient Spoza Montaży', phone: '601 602 622', city: 'Próbno', street: 'Leśna 2', is_active: true });
      store.devices.push({ id: 'plan-d', contractor_id: 'plan-c', model: 'Obcy Biurowy', serial_number: 'OB-1', source_kind: 'manual', source_job_id: null, installation_date: null, status: 'aktywne',
        sms_consent: true, sms_reminder_enabled: true, service_reminder_years: 5, sms_plan_base_date: base, sms_plan_first_cycle: 1, sms_plan_years: 2 });
      store.contractors.push({ id: 'own-c', company_name: 'Klient Własny', phone: '601 602 633', city: 'Próbno', street: 'Leśna 3', is_active: true });
      store.devices.push({ id: 'own-d', contractor_id: 'own-c', model: 'Montowany', serial_number: 'WL-1', source_kind: 'manual_import', source_job_id: null, installation_date: base, status: 'aktywne',
        sms_consent: true, sms_reminder_enabled: true, service_reminder_years: 5 });
    });
  });
  await page.locator('input[name="email"]').fill(ADMIN.email);
  await page.locator('input[name="password"]').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Zaloguj' }).click();
  await page.getByRole('button', { name: /^SMS$/ }).click();
  const row = page.locator('.smsDesktopTableCard tr', { hasText: 'Klient Spoza Montaży' });
  await expect(row).toContainText('Obcy Biurowy');
  const own = page.locator('.smsDesktopTableCard tr', { hasText: 'Klient Własny' });
  await expect(own).toBeVisible();

  await page.locator('.adminDesktopNavItem', { hasText: /^Serwisy$/ }).click();
  await page.getByLabel('Szukaj klienta').fill('Spoza Montaży');
  await page.getByTestId('sms-followup-card').locator('.smsFollowupClient').first().click();
  const plan = page.getByTestId('device-sms-plan');
  await expect(plan).toContainText('SMS z przypomnieniem: do');
  await plan.getByRole('button', { name: 'Zmień' }).click();
  await plan.getByRole('button', { name: 'Bez SMS' }).click();
  await plan.getByRole('button', { name: 'Zapisz' }).click();
  await expect(plan).toContainText('SMS z przypomnieniem: nie');
  await page.getByRole('button', { name: /^SMS$/ }).click();
  await expect(own).toBeVisible();
  await expect(row).toHaveCount(0);
});
