// WAWIS 15.53 — telefon administratora: jedno wyszukiwanie w „Serwisach” i protokół bez planowania wizyty
// (uwagi właściciela 24.12.2026: „żeby było tylko jedno wyszukiwanie”; „albo wystawiam protokół, albo nie, albo wysyłam na maila”).
import { devices, expect, test } from '@playwright/test';
import { ADMIN, login } from './mock-helpers.js';

const { defaultBrowserType: _defaultBrowserType, ...iphone14 } = devices['iPhone 14'];
test.use(iphone14);

const openServices = (page) => page.locator('.moduleSwitcherMobile button[data-module="devices"]').click();
const search = (page) => page.getByLabel('Szukaj klienta');
const card = (page, name) => page.getByTestId('sms-followup-card').filter({ hasText: name });
const tile = (page, name) => page.locator('.smsFollowupTile').filter({ has: page.getByText(name, { exact: true }) });
// Atrapa telefonu nie ma tabeli wycen — tak odróżniamy ją od atrapy komputera, gdy obie są wczytane.
const phoneStore = (page) => page.evaluate(() => {
  let found = null;
  window.__KLIMA_MOCK_SUPABASE__.mutate((store) => { if (!Array.isArray(store.quotes)) found = JSON.parse(JSON.stringify({
    visits: store.service_visits || [], protocols: store.service_visit_protocols || [], emails: store.service_visit_protocol_email_log || [],
    contractors: store.contractors, marks: store.sms_service_followups || [] })); });
  return found;
});
async function sign(page) {
  await page.getByRole('button', { name: /Zrób podpis/ }).click();
  const canvas = page.getByLabel('Pole podpisu klienta');
  await expect(canvas).toBeVisible();
  const box = await canvas.boundingBox();
  await page.mouse.move(box.x + 30, box.y + box.height / 2);
  await page.mouse.down();
  for (let step = 1; step <= 10; step += 1) await page.mouse.move(box.x + 30 + step * 20, box.y + box.height / 2 + (step % 2 ? 14 : -14));
  await page.mouse.up();
  await page.getByRole('button', { name: 'Zatwierdź podpis' }).click();
}

test.describe('@mobile 15.53: jedno wyszukiwanie i protokół', () => {
  test('jedno pole znajduje każdego klienta, pokazuje jego stan i pozwala go od razu oznaczyć', async ({ page }) => {
    await login(page, ADMIN);
    await page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => store.sms_log.push({
      id: 'e2e-sms-1', device_id: 'mock-device-002', job_id: null, phone: '500', sms_type: 'service_reminder', status: 'delivered',
      sent_at: new Date(Date.now() - 20 * 86400000).toISOString(), created_at: new Date().toISOString() })));
    await openServices(page);
    await expect(page.locator('.serviceAdminNav button')).toHaveText(['Klienci', 'Zaplanowane', 'Wykonane', 'Kosz']);
    await expect(page.locator('.serviceAdminPage input[type="search"]')).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Skanuj QR' })).toBeVisible();

    await search(page).fill('Klient Testowy');
    await expect(card(page, 'Klient Testowy A')).toContainText('Bez SMS-a od listopada, nieoznaczony');
    await expect(card(page, 'Klient Testowy B')).toContainText('Nieumówione');
    await expect(card(page, 'Klient Testowy B')).toContainText('SMS 20 dni temu');
    // Słowa w dowolnej kolejności i telefon ze spacjami.
    await search(page).fill('Warszawa Testowy A');
    await expect(page.getByTestId('sms-followup-card')).toHaveCount(1);
    await expect(card(page, 'Klient Testowy A')).toBeVisible();
    await search(page).fill('500 100 200');
    await expect(card(page, 'Klient Testowy A')).toBeVisible();
    await expect(page.getByTestId('sms-followup-card')).toHaveCount(1);

    await card(page, 'Klient Testowy A').getByRole('button', { name: 'Umówiony' }).click();
    await card(page, 'Klient Testowy A').getByRole('button', { name: 'Bez terminu' }).click();
    await expect(card(page, 'Klient Testowy A')).toContainText('Umówiony, bez terminu');
    // Wejście w klienta i powrót zostawia wyniki wyszukiwania.
    await card(page, 'Klient Testowy A').locator('.smsFollowupClient').click();
    await page.getByRole('button', { name: '← Wróć do wyników' }).click();
    await expect(search(page)).toHaveValue('500 100 200');
    await expect(card(page, 'Klient Testowy A')).toBeVisible();
    await page.getByRole('button', { name: '← Wróć do list' }).click();
    await expect(tile(page, 'Umówione')).toContainText('1');

    await search(page).fill('nie ma takiego');
    await expect(page.getByText('Nie ma takiego klienta z urządzeniem w katalogu.')).toBeVisible();
    await page.context().setOffline(true);
    await search(page).fill('x');
    await expect(page.getByText('Wpisz przynajmniej dwa znaki.')).toBeVisible();
    await page.context().setOffline(false);
  });

  test('„Zrobiony” → „Wystaw protokół” → podpis → e-mail z wpisaniem adresu', async ({ page }) => {
    const dialogs = [];
    page.on('dialog', async (dialog) => { dialogs.push(dialog.message()); await dialog.accept(); });
    await login(page, ADMIN);
    await page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => { const client = store.contractors.find((item) => item.id === 'mock-contractor-001'); if (client) client.email = ''; }));
    await openServices(page);
    await search(page).fill('Testowy A');
    await card(page, 'Klient Testowy A').getByRole('button', { name: 'Zrobiony' }).click();
    // Bez protokołu wystarczy jedno kliknięcie; protokół jest propozycją.
    await expect(page.getByRole('status')).toContainText('zrobiony, bez protokołu');
    expect((await phoneStore(page)).visits).toHaveLength(0);
    await page.getByRole('status').getByRole('button', { name: 'Wystaw protokół' }).click();

    const start = page.getByTestId('service-protocol-start');
    await expect(start).toContainText('Klient Testowy A');
    await expect(start.locator('input[type="checkbox"]')).toBeChecked();
    expect((await phoneStore(page)).visits).toHaveLength(0); // samo wejście niczego nie tworzy
    await start.getByRole('button', { name: 'Wypełnij protokół' }).click();

    const execution = page.getByLabel('Wykonanie przeglądu');
    await expect(execution.getByText('Zapisano wyniki: 0 z 1 urządzeń')).toBeVisible();
    // Przerwany protokół: klient ma zaczęty dokument, „Wystaw protokół” otwiera ten sam.
    await execution.getByRole('button', { name: '← Wróć do listy' }).click();
    await expect(card(page, 'Klient Testowy A')).toContainText('Protokół zaczęty, niepodpisany');
    await card(page, 'Klient Testowy A').getByRole('button', { name: 'Wystaw protokół' }).click();
    await expect(execution.getByText('Zapisano wyniki: 0 z 1 urządzeń')).toBeVisible();
    expect((await phoneStore(page)).visits).toHaveLength(1);

    await execution.locator('.serviceAdminCheck input[type="checkbox"]').first().check();
    await execution.getByText('Sprawne, bez zastrzeżeń').click();
    await execution.getByRole('button', { name: 'Zapisz wynik urządzenia' }).click();
    await expect(execution.getByText('Zapisano wyniki: 1 z 1 urządzeń')).toBeVisible();
    await sign(page);
    await execution.getByRole('button', { name: 'Zakończ przegląd i zapisz PDF' }).click();
    await expect(execution.getByText('Podpisany protokół PDF')).toBeVisible({ timeout: 30_000 });

    // Klient bez adresu: najpierw jasny komunikat, potem adres wpisany na miejscu zapisuje się u klienta.
    await execution.getByRole('button', { name: 'Wyślij protokół e-mailem' }).click();
    await expect(execution.getByRole('alert')).toContainText('Wpisz adres e-mail klienta.');
    await execution.getByLabel('E-mail klienta').fill('Klient.Testowy@Example.com ');
    await execution.getByRole('button', { name: 'Wyślij protokół e-mailem' }).click();
    await expect(execution.locator('[role="status"], [role="alert"]')).toContainText('Wysłano protokół na klient.testowy@example.com.');
    expect(dialogs.at(-1)).toContain('Adres zostanie zapisany w danych klienta.');
    const stored = await phoneStore(page);
    expect(stored.contractors.find((item) => item.id === 'mock-contractor-001').email).toBe('klient.testowy@example.com');
    expect(stored.emails.map((item) => [item.recipient_email, item.status])).toEqual([['klient.testowy@example.com', 'sent']]);
    expect(stored.visits.map((item) => item.status)).toEqual(['wykonany']);
    expect(stored.protocols[0].file_size_bytes).toBeGreaterThan(0);

    // Po powrocie klient jest w „Zakończone” z protokołem, który można otworzyć ponownie.
    await execution.getByRole('button', { name: '← Wróć do listy' }).click();
    await page.getByRole('button', { name: '← Wróć do list' }).click();
    await tile(page, 'Zakończone').click();
    await expect(card(page, 'Klient Testowy A')).toContainText('z protokołem');
    await expect(card(page, 'Klient Testowy A').getByRole('button', { name: 'Wystaw protokół' })).toHaveCount(0);
    await card(page, 'Klient Testowy A').getByRole('button', { name: 'Otwórz protokół' }).click();
    await expect(execution.getByText('Podpisany protokół PDF')).toBeVisible();
  });

  test('protokół z karty klienta spoza list trafia na „Umówione”, a układ mieści się na małym ekranie', async ({ page }) => {
    await login(page, ADMIN);
    await openServices(page);
    await search(page).fill('Multi-Split');
    await card(page, 'Klient Testowy Multi-Split').locator('.smsFollowupClient').click();
    await page.getByTestId('customer-followup').getByRole('button', { name: 'Wystaw protokół' }).click();
    await expect(page.getByTestId('service-protocol-start')).toContainText('Naklejka QR: brak');
    await page.getByRole('button', { name: 'Wypełnij protokół' }).click();
    // Na telefonie naklejka QR jest wymagana (decyzja 06.11.2026) — protokół mówi o tym i pozwala ją przypisać.
    await expect(page.getByTestId('service-qr-required')).toBeVisible();
    await page.getByRole('button', { name: '← Wróć do klienta' }).click();
    await expect(page.getByTestId('customer-followup')).toContainText('Dzisiaj');
    await page.getByRole('button', { name: '← Wróć do wyników' }).click();
    await page.getByRole('button', { name: '← Wróć do list' }).click();
    await tile(page, 'Umówione').click();
    await expect(card(page, 'Klient Testowy Multi-Split')).toContainText('Dzisiaj');
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 780 });
      const layout = await page.evaluate(() => {
        const box = document.querySelector('.serviceAdminPage');
        return {
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          small: [...box.querySelectorAll('button, a.btn, input')].filter((item) => item.offsetParent && item.getBoundingClientRect().height < 43.5 && !item.matches('.smsFollowupClient')).map((item) => item.textContent || item.id),
          clipped: [...box.querySelectorAll('.btn, .smsFollowupTile')].filter((item) => item.offsetParent && item.scrollWidth > item.clientWidth + 1).map((item) => item.textContent),
        };
      });
      expect(layout, `szerokość ${width}`).toEqual({ overflow: 0, small: [], clipped: [] });
    }
  });
});
