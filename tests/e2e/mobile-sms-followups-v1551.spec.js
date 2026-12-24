// WAWIS 15.51 — „Serwisy → Po SMS” na telefonie administratora: co wyszło z przypomnień SMS.
import { devices, expect, test } from '@playwright/test';
import { ADMIN, WORKER, login } from './mock-helpers.js';

const { defaultBrowserType: _defaultBrowserType, ...iphone14 } = devices['iPhone 14'];
test.use(iphone14);

const DAY = 86400000;
// SMS-y względem dzisiejszego dnia; atrapa liczy je od 1.11.2026 tak jak baza.
async function seedSms(page, entries) {
  await page.evaluate(({ entries: list, day }) => {
    window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      list.forEach(([deviceId, daysAgo], index) => store.sms_log.push({
        id: `e2e-sms-${index}`, device_id: deviceId, job_id: null, phone: '500000000', sms_type: 'service_reminder', status: 'delivered',
        sent_at: new Date(Date.now() - daysAgo * day).toISOString(), created_at: new Date(Date.now() - daysAgo * day).toISOString(),
      }));
    });
  }, { entries, day: DAY });
}
const openServices = (page) => page.locator('.moduleSwitcherMobile button[data-module="devices"]').click();
const card = (page, name) => page.getByTestId('sms-followup-card').filter({ hasText: name });
const tile = (page, name) => page.locator('.smsFollowupTile').filter({ has: page.getByText(name, { exact: true }) });

test.describe('@mobile 15.51: przeglądy po SMS', () => {
  test('menu „Serwisy”, nieumówiony → umówiony → zrobiony, cofnięcie i „Nie chce”', async ({ page }) => {
    await login(page, ADMIN);
    await expect(page.locator('.moduleSwitcherMobile button[data-module="devices"]')).toHaveText('Serwisy');
    await seedSms(page, [['mock-device-001', 20], ['mock-device-002', 16], ['mock-device-004', 3]]);
    await openServices(page);
    await expect(page.getByRole('heading', { name: 'Serwisy', exact: true })).toBeVisible();
    await expect(tile(page, 'Nieumówione')).toContainText('2');
    await expect(tile(page, 'Świeży SMS')).toContainText('1');
    await expect(page.getByTestId('sms-followup-card')).toHaveCount(2);
    // Najdłużej czekający pierwszy; telefon od razu do wybrania.
    await expect(page.getByTestId('sms-followup-card').first()).toContainText('Klient Testowy A');
    await expect(card(page, 'Klient Testowy A')).toContainText('SMS 20 dni temu · 1 urządzenie');
    await expect(card(page, 'Klient Testowy A').getByRole('link', { name: 'Zadzwoń' })).toHaveAttribute('href', 'tel:500100200');

    // Umówiony spontanicznie — bez terminu.
    await card(page, 'Klient Testowy A').getByRole('button', { name: 'Umówiony' }).click();
    await card(page, 'Klient Testowy A').getByRole('button', { name: 'Bez terminu' }).click();
    await expect(page.getByRole('status')).toContainText('Klient Testowy A: umówiony, bez terminu');
    await expect(tile(page, 'Nieumówione')).toContainText('1');
    await tile(page, 'Umówione').click();
    await expect(card(page, 'Klient Testowy A')).toContainText('Umówiony, bez terminu');

    // Zmiana terminu: jutro, potem konkretna data.
    await card(page, 'Klient Testowy A').getByRole('button', { name: 'Zmień termin' }).click();
    await card(page, 'Klient Testowy A').getByRole('button', { name: 'Jutro' }).click();
    await expect(card(page, 'Klient Testowy A')).toContainText('Jutro, ');
    await card(page, 'Klient Testowy A').getByRole('button', { name: 'Zmień termin' }).click();
    await card(page, 'Klient Testowy A').getByLabel('Wybierz datę').fill('2031-05-06');
    await card(page, 'Klient Testowy A').getByRole('button', { name: 'Zapisz datę' }).click();
    await expect(card(page, 'Klient Testowy A')).toContainText('06.05.2031');

    // Zrobiony jednym kliknięciem, zapamiętany po ponownym wejściu.
    await card(page, 'Klient Testowy A').getByRole('button', { name: 'Zrobiony' }).click();
    await tile(page, 'Zakończone').click();
    await expect(card(page, 'Klient Testowy A')).toContainText(/Zrobiony \d{2}\.\d{2}\.\d{4}/);
    await page.locator('.moduleSwitcherMobile button[data-module="jobs"]').click();
    await openServices(page);
    await expect(tile(page, 'Zakończone')).toContainText('1');
    await expect(tile(page, 'Nieumówione')).toContainText('1');

    // „Nie chce” znika z list; cofnięcie z paska i przywrócenie z listy na dole.
    await card(page, 'Klient Testowy B').getByRole('button', { name: 'Nie chce' }).click();
    await expect(page.getByText('Nikt nie czeka na telefon.')).toBeVisible();
    await page.getByRole('status').getByRole('button', { name: 'Cofnij' }).click();
    await expect(card(page, 'Klient Testowy B')).toBeVisible();
    await card(page, 'Klient Testowy B').getByRole('button', { name: 'Nie chce' }).click();
    await page.getByRole('button', { name: /Nie chcą przeglądu: 1/ }).click();
    await expect(page.getByText('SMS z przypomnieniem dostaną też za rok — wtedy wrócą na listę.')).toBeVisible();
    await card(page, 'Klient Testowy B').getByRole('button', { name: 'Przywróć na listę' }).click();
    await expect(tile(page, 'Nieumówione')).toContainText('1');

    // Dzwoni klient: szukanie na wszystkich listach naraz.
    await page.getByLabel('Szukaj klienta').fill('500700');
    await expect(page.getByTestId('sms-followup-card')).toHaveCount(1);
    await expect(card(page, 'Klient Testowy D')).toContainText('Świeży SMS');
  });

  test('naklejka QR z listy: jedno urządzenie od razu skaner, klient z karty i powrót na listę', async ({ page }) => {
    await login(page, ADMIN);
    await seedSms(page, [['mock-device-005', 20]]);
    await openServices(page);
    await expect(card(page, 'Multi-Split')).toContainText('Naklejka QR: brak');
    await card(page, 'Multi-Split').getByRole('button', { name: 'Zrobiony' }).click();
    await tile(page, 'Zakończone').click();
    await card(page, 'Multi-Split').getByRole('button', { name: 'Dodaj naklejkę QR' }).click();
    const dialog = page.locator('.qrScannerModal');
    await dialog.getByLabel('Albo wpisz numer spod kodu').fill('UYE8-EYCQ');
    await dialog.getByRole('button', { name: 'Zatwierdź' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(card(page, 'Multi-Split')).toContainText('Naklejka QR: jest');
    await expect(card(page, 'Multi-Split').getByRole('button', { name: 'Dodaj naklejkę QR' })).toHaveCount(0);

    // Klient z listy → karta z urządzeniami i historią → powrót na tę samą listę.
    await card(page, 'Multi-Split').locator('.smsFollowupClient').click();
    await expect(page.getByText('Urządzenia klienta (1)')).toBeVisible();
    await page.getByRole('button', { name: '← Wróć do listy' }).click();
    await expect(tile(page, 'Zakończone')).toHaveAttribute('aria-pressed', 'true');
    await expect(card(page, 'Multi-Split')).toBeVisible();
  });

  test('układ na iPhonie: bez przewijania w bok, przyciski co najmniej 44 px, błąd zapisu nie udaje sukcesu', async ({ page }) => {
    await login(page, ADMIN);
    await seedSms(page, [['mock-device-001', 20], ['mock-device-005', 16]]);
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 780 });
      await openServices(page);
      await expect(page.getByTestId('sms-followup-card')).toHaveCount(2);
      if (!(await page.getByTestId('sms-followup-term').count())) await card(page, 'Klient Testowy A').getByRole('button', { name: 'Umówiony' }).click();
      const layout = await page.evaluate(() => {
        const box = document.querySelector('.serviceAdminPage');
        const small = [...box.querySelectorAll('button, a.btn')].filter((item) => item.offsetParent && item.getBoundingClientRect().height < 43.5 && !item.matches('.smsFollowupClient')).map((item) => item.textContent);
        const clipped = [...box.querySelectorAll('.serviceAdminNav .btn, .smsFollowupTile, .smsFollowupActions .btn, .smsFollowupTermButtons .btn')].filter((item) => item.scrollWidth > item.clientWidth + 1).map((item) => item.textContent);
        return { overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, small, clipped };
      });
      expect(layout, `szerokość ${width}`).toEqual({ overflow: 0, small: [], clipped: [] });
    }
    // Brak internetu: komunikat, klient zostaje na liście.
    await page.context().setOffline(true);
    await card(page, 'Klient Testowy A').getByRole('button', { name: 'Bez terminu' }).click();
    await expect(page.locator('.smsFollowups [role="alert"]')).toContainText('Brak internetu. Nic nie zapisano');
    await expect(tile(page, 'Nieumówione')).toContainText('2');
    await page.context().setOffline(false);
  });

  test('pracownik nie ma „Serwisów”', async ({ page }) => {
    await login(page, WORKER);
    await expect(page.locator('.moduleSwitcherMobile button[data-module="jobs"]')).toBeVisible();
    await expect(page.locator('.moduleSwitcherMobile button[data-module="devices"]')).toHaveCount(0);
  });
});
