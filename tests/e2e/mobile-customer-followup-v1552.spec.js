// WAWIS 15.52 — telefon administratora: „Umówiony” i „Zrobiony” na karcie klienta, także bez SMS-a.
import { devices, expect, test } from '@playwright/test';
import { ADMIN, login } from './mock-helpers.js';

const { defaultBrowserType: _defaultBrowserType, ...iphone14 } = devices['iPhone 14'];
test.use(iphone14);

const openServices = (page) => page.locator('.moduleSwitcherMobile button[data-module="devices"]').click();
const card = (page, name) => page.getByTestId('sms-followup-card').filter({ hasText: name });
const tile = (page, name) => page.locator('.smsFollowupTile').filter({ has: page.getByText(name, { exact: true }) });

test.describe('@mobile 15.52: umówienie klienta bez SMS-a', () => {
  test('z listy po SMS do wszystkich klientów: umówiony bez terminu, zmiana terminu, zrobiony, cofnięcie', async ({ page }) => {
    await login(page, ADMIN);
    await openServices(page);
    await expect(tile(page, 'Umówione')).toContainText('0');
    // Klienta nie ma na listach po SMS → jednym kliknięciem ta sama fraza w wyszukiwarce wszystkich klientów.
    await page.getByLabel('Szukaj klienta na listach po SMS').fill('Testowy A');
    await page.getByRole('button', { name: 'Szukaj wśród wszystkich klientów' }).click();
    await expect(page.locator('#service-device-search')).toHaveValue('Testowy A');
    await page.locator('.serviceAdminClientRow').filter({ hasText: 'Klient Testowy A' }).click();

    const box = page.getByTestId('customer-followup');
    await box.getByRole('button', { name: 'Umówiony' }).click();
    await box.getByRole('button', { name: 'Bez terminu' }).click();
    await expect(box.getByRole('status')).toContainText('Zapisano: umówiony, bez terminu.');
    await expect(box).toContainText('Umówiony, bez terminu');
    await box.getByRole('button', { name: 'Zmień termin' }).click();
    await box.getByLabel('Wybierz datę').fill('2031-05-06');
    await box.getByRole('button', { name: 'Zapisz datę' }).click();
    await expect(box.getByRole('status')).toContainText('umówiony na 06.05.2031');

    // Ten sam klient na liście „Umówione”, bez zmyślonego SMS-a, ze stanem naklejki QR.
    await box.getByRole('button', { name: 'Pokaż listę' }).click();
    await expect(tile(page, 'Umówione')).toHaveAttribute('aria-pressed', 'true');
    await expect(card(page, 'Klient Testowy A')).toContainText('06.05.2031');
    await expect(card(page, 'Klient Testowy A')).toContainText('Dodany ręcznie · 1 urządzenie');
    await expect(card(page, 'Klient Testowy A')).toContainText('Naklejka QR: jest');
    await expect(tile(page, 'Nieumówione')).toContainText('0');

    await card(page, 'Klient Testowy A').getByRole('button', { name: 'Zrobiony' }).click();
    await expect(tile(page, 'Zakończone')).toContainText('1');
    await tile(page, 'Zakończone').click();
    // Cofnięcie oznaczenia klienta bez SMS-a zdejmuje go z list, a nie wrzuca do „Nieumówionych”.
    await card(page, 'Klient Testowy A').getByRole('button', { name: 'Cofnij' }).click();
    await expect(tile(page, 'Zakończone')).toContainText('0');
    await expect(tile(page, 'Nieumówione')).toContainText('0');
    await page.getByRole('status').getByRole('button', { name: 'Cofnij' }).click();
    await expect(tile(page, 'Zakończone')).toContainText('1');
  });

  test('„Zrobiony” od razu z karty klienta, bez internetu nic nie udaje, układ bez przewijania w bok', async ({ page }) => {
    await login(page, ADMIN);
    await openServices(page);
    await page.locator('.serviceAdminNav').getByRole('button', { name: 'Szukaj', exact: true }).click();
    await page.locator('#service-device-search').fill('Testowy B');
    await page.locator('.serviceAdminClientRow').filter({ hasText: 'Klient Testowy B' }).click();
    const box = page.getByTestId('customer-followup');
    await expect(box.getByRole('button', { name: 'Umówiony' })).toBeEnabled();

    await page.context().setOffline(true);
    await box.getByRole('button', { name: 'Zrobiony' }).click();
    await expect(box.getByRole('alert')).toContainText('Brak internetu. Nic nie zapisano');
    await page.context().setOffline(false);
    await box.getByRole('button', { name: 'Zrobiony' }).click();
    await expect(box).toContainText(/Zrobiony \d{2}\.\d{2}\.\d{4}/);

    await box.getByRole('button', { name: 'Umówiony' }).click();
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 780 });
      const layout = await box.evaluate((element) => ({
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        small: [...element.querySelectorAll('button')].filter((item) => item.getBoundingClientRect().height < 43.5).map((item) => item.textContent),
        clipped: [...element.querySelectorAll('.btn')].filter((item) => item.scrollWidth > item.clientWidth + 1).map((item) => item.textContent),
      }));
      expect(layout, `szerokość ${width}`).toEqual({ overflow: 0, small: [], clipped: [] });
    }
    // Zwykłe umawianie przeglądu z protokołem bez zmian.
    await expect(page.getByRole('button', { name: 'Zaplanuj przegląd z protokołem' })).toBeEnabled();
  });
});
