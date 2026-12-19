import { expect, test } from '@playwright/test';
import { ADMIN, resetMockSupabase } from './mock-helpers.js';

// Logowanie bez przeładowania strony — atrapa trzyma przygotowane dane w pamięci strony.
async function loginWithoutResetKeepingStore(page) {
  await page.locator('input[name="email"]').fill(ADMIN.email);
  await page.locator('input[name="password"]').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Zaloguj' }).click();
}

// WAWIS 14.21 — liczniki KOMUNIKACJA, zakładki Awarie/Przeglądy, zgłoszenie → Przeglądy serwisowe.
// Dane testowe: nowe zgłoszenie „Awaria” (Klient Testowy A) i załatwione „Przegląd” (Klient Testowy B).
test.describe('14.21: zgłoszenia — liczniki i przegląd ze zgłoszenia', () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test('licznik w menu, zakładki rodzaju i zaplanowanie przeglądu z wpisanym urządzeniem i uwagami', async ({ page }) => {
    // 15.37: atrapa ma katalog urządzeń (lista v2) jak produkcja, a licznik przy „SMS” = „Klienci na liście” (14.78).
    // Dane jak w prawdziwym poranku: urządzenie Klienta Testowego A ma termin przeglądu (montaż rok temu), poranne
    // zadanie dodało SMS czekający na zatwierdzenie → cyfra „1”. Po wysłaniu SMS-a klient znika z listy → bez znaczka.
    await resetMockSupabase(page);
    await page.evaluate(() => {
      window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
        const day = new Date();
        day.setFullYear(day.getFullYear() - 1);
        const installed = day.toISOString().slice(0, 10);
        const job = store.jobs.find((item) => item.id === 'mock-job-001');
        Object.assign(job, { installation_date: installed, service_reminder_years: 5, sms_consent: true, sms_reminder_enabled: true });
        store.devices.filter((item) => item.source_job_id === job.id)
          .forEach((item) => Object.assign(item, { installation_date: installed, service_reminder_years: 5 }));
        store.sms_log.push({ id: 'pending-1441', sms_type: 'service_reminder', status: 'pending_approval', reminder_group_id: 'g-1441', reminder_group_primary: true, reminder_cycle: 1, job_id: 'mock-job-001', device_id: 'mock-device-001', client: 'Klient Testowy A', phone: '500100200', created_at: new Date().toISOString() });
      });
    });
    await loginWithoutResetKeepingStore(page);
    await expect(page.getByTestId('nav-badge-requests')).toHaveText('1');
    // 14.41: SMS czekający na zatwierdzenie pokazuje cyfrę przy „SMS” (dane z RPC ekranu SMS).
    await expect(page.getByTestId('nav-badge-sms')).toHaveText('1');
    await page.evaluate(() => {
      window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
        const row = store.sms_log.find((item) => item.id === 'pending-1441');
        Object.assign(row, { status: 'sent', sent_at: new Date().toISOString() });
      });
      window.dispatchEvent(new Event('focus'));
    });
    await expect(page.getByTestId('nav-badge-sms')).toHaveCount(0);
    await page.getByRole('button', { name: /^Zgłoszenia$/ }).click();

    const panel = page.getByTestId('service-requests-panel');
    const rows = panel.getByTestId('service-request-row');
    await expect(panel.getByRole('tab', { name: /Awarie/ })).toContainText('1 nowe');
    await expect(panel.getByRole('tab', { name: /Przeglądy/ })).not.toContainText('nowe');

    // Przegląd przywrócony jako nowy: licznik w menu i na zakładce rośnie.
    await panel.getByRole('tab', { name: /Przeglądy/ }).click();
    await panel.getByRole('button', { name: 'Załatwione' }).click();
    await expect(rows).toHaveCount(1);
    await rows.first().getByRole('button', { name: 'Przywróć jako nowe' }).click();
    await panel.getByRole('button', { name: /^Nowe/ }).click();
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('Klient Testowy B');
    await expect(panel.getByRole('tab', { name: /Przeglądy/ })).toContainText('1 nowe');
    await expect(page.getByTestId('nav-badge-requests')).toHaveText('2');

    // Zakładka Awarie pokazuje tylko awarie.
    await panel.getByRole('tab', { name: /Awarie/ }).click();
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('Nie chłodzi');

    // Zaplanuj przegląd → Urządzenia / Przeglądy serwisowe z wybranym urządzeniem i uwagami ze zgłoszenia.
    await panel.getByRole('tab', { name: /Przeglądy/ }).click();
    await rows.first().getByRole('button', { name: 'Zaplanuj przegląd' }).click();
    await expect(page.getByRole('heading', { name: 'Umówiony przegląd' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Przeglądy serwisowe' })).toHaveClass(/primary/);
    const device = page.locator('.serviceAdminCheck').filter({ hasText: 'Mitsubishi Mock 2.5 kW' }).locator('input[type="checkbox"]');
    await expect(device).toBeChecked();
    await expect(page.getByLabel('Uwagi')).toHaveValue(/^Zgłoszenie klienta z naklejki QR \(.+\): Przegląd\. Tel\. klienta: 600 333 444\.$/);

    // 14.22: telefon klienta przy nazwie; kliknięcie w pole daty/godziny myszką otwiera kalendarz (showPicker).
    await expect(page.locator('.serviceAdminCard').filter({ hasText: 'Umówiony przegląd' }).locator('.serviceAdminPhone')).toHaveText('500300400');
    await page.evaluate(() => {
      window.__pickerCalls = [];
      HTMLInputElement.prototype.showPicker = function showPicker() { window.__pickerCalls.push(this.type); };
    });
    await page.getByLabel('Data', { exact: true }).click();
    await page.getByLabel('Godzina', { exact: true }).click();
    expect(await page.evaluate(() => window.__pickerCalls)).toEqual(['date', 'time']);
  });
});
