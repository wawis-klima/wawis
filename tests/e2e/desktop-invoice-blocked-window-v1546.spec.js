// WAWIS 15.46 — „Wystaw fakturę”: rozszerzenie przeglądarki potrafi zablokować window.open mimo zezwolenia na wyskakujące okna.
// WAWIS ma wtedy przygotować fakturę i pokazać link do formularza, a nie kończyć na komunikacie o błędzie.
// 15.49: formularz otwiera się wtedy sam zwykłym linkiem; link na ekranie zostaje na wypadek, gdyby i to było zablokowane.
import { expect, test } from '@playwright/test';
import { ADMIN, login } from './mock-helpers.js';

const FORM_URL = /^https:\/\/fakturownia\.example\.com\/invoices\/new\?job=/;
const LINK = 'Otwórz formularz w Fakturowni';

async function openCompletedJob(page) {
  await page.context().route('https://fakturownia.example.com/**', (route) => route.fulfill({ contentType: 'text/html', body: '<h1>Formularz testowy</h1>' }));
  await login(page, ADMIN);
  await page.getByRole('button', { name: /^Montaże$/ }).click();
  await page.getByRole('button', { name: /Zakończone/ }).first().click();
  await page.getByRole('table').getByText('Klient Testowy C Zakończony', { exact: true }).click();
  await expect(page.getByRole('button', { name: 'Wystaw fakturę' })).toBeVisible();
}

for (const [name, block] of [
  ['zwraca null', () => { window.open = () => null; }],
  ['rzuca wyjątek', () => { window.open = () => { throw new Error('zablokowane'); }; }],
  ['zwraca zamknięte okno', () => { window.open = () => ({ closed: true, close() {} }); }],
]) {
  test(`zablokowane okno (${name}): formularz otwiera się sam, a link zostaje`, async ({ page }) => {
    const dialogs = [];
    page.on('dialog', async (dialog) => { dialogs.push(dialog.message()); await dialog.dismiss(); });
    await openCompletedJob(page);
    await page.evaluate(block);
    const automaticPromise = page.context().waitForEvent('page');
    await page.getByRole('button', { name: 'Wystaw fakturę' }).click();
    const automatic = await automaticPromise;
    await expect(automatic).toHaveURL(FORM_URL);
    await expect(automatic.getByRole('heading', { name: 'Formularz testowy' })).toBeVisible();
    expect(await automatic.evaluate(() => window.opener)).toBeNull();
    await page.bringToFront();

    const link = page.getByRole('link', { name: LINK });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', FORM_URL);
    expect(dialogs).toEqual([]);

    const popupPromise = page.context().waitForEvent('page');
    await link.click();
    const popup = await popupPromise;
    await expect(popup.getByRole('heading', { name: 'Formularz testowy' })).toBeVisible();

    // Link dotyczy tylko tego montażu.
    await page.bringToFront();
    await page.getByRole('button', { name: 'Zamknij', exact: true }).first().click();
    await expect(page.getByRole('link', { name: LINK })).toHaveCount(0);
  });
}

test('zablokowane okno i link otwierany automatycznie: zostaje link do kliknięcia', async ({ page }) => {
  await openCompletedJob(page);
  await page.evaluate(() => {
    window.open = () => null;
    HTMLAnchorElement.prototype.click = () => { throw new Error('zablokowane'); };
  });
  await page.getByRole('button', { name: 'Wystaw fakturę' }).click();
  const link = page.getByRole('link', { name: LINK });
  await expect(link).toBeVisible();
  expect(page.context().pages()).toHaveLength(1);
  const popupPromise = page.context().waitForEvent('page');
  await link.click();
  await expect(await popupPromise).toHaveURL(FORM_URL);
});

test('okno niezablokowane: formularz otwiera się od razu, bez linku', async ({ page }) => {
  await openCompletedJob(page);
  const popupPromise = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Wystaw fakturę' }).click();
  const popup = await popupPromise;
  await expect(popup).toHaveURL(FORM_URL);
  await expect(page.getByRole('link', { name: LINK })).toHaveCount(0);
  expect(page.context().pages()).toHaveLength(2);
});
