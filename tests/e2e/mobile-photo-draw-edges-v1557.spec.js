// WAWIS 15.57 — rysowanie po zdjęciu: przypadki brzegowe na telefonie (cofanie, porzucenie, brak internetu, drugi palec, role).
import { devices, expect, test } from '@playwright/test';
import { ADMIN, WORKER, login } from './mock-helpers.js';
import { addWallPhoto, canvasPoint, drawWithFinger, openJobB } from './photo-draw-helpers.js';

const { defaultBrowserType: _defaultBrowserType, ...iphone14 } = devices['iPhone 14'];
test.use(iphone14);

const editor = (page) => page.locator('.photoDrawEditor');
const canvas = (page) => page.getByTestId('photo-draw-canvas');
const tool = (page, name) => editor(page).getByRole('button', { name, exact: true });
const openEditor = async (page, index = 0) => {
  await page.locator('.thumbCard .thumbBtn').nth(index).click();
  await page.locator('.mobilePhotoZoomControls').getByRole('button', { name: 'Rysuj' }).click();
  await expect(canvas(page)).toBeVisible();
};

test.describe('@mobile 15.57: rysowanie po zdjęciu — przypadki brzegowe', () => {
  test('cofanie, porzucenie, puste rysunki i brak internetu niczego nie gubią ani nie zapisują', async ({ page, context }) => {
    await login(page, ADMIN);
    await openJobB(page);
    await addWallPhoto(page);
    await openEditor(page);
    await tool(page, 'Zapisz').click();
    await expect(editor(page)).toContainText('Najpierw coś narysuj.');
    // Samo dotknięcie narzędziem do linii nie zostawia kropki; pusty napis też nie.
    await page.touchscreen.tap(...Object.values(await canvasPoint(canvas(page), 0.5, 0.5)));
    await expect(editor(page)).toContainText('Przytrzymaj i przeciągnij');
    await tool(page, 'Napis').click();
    await page.touchscreen.tap(...Object.values(await canvasPoint(canvas(page), 0.5, 0.5)));
    await expect(page.getByPlaceholder('Najpierw wpisz napis')).toBeVisible();
    await expect(canvas(page)).toHaveAttribute('data-shapes', '0');

    await tool(page, 'Prąd').click();
    await drawWithFinger(page, canvas(page), [[0.2, 0.2], [0.8, 0.2]]);
    await drawWithFinger(page, canvas(page), [[0.2, 0.4], [0.8, 0.4]]);
    await expect(canvas(page)).toHaveAttribute('data-shapes', '2');
    await tool(page, 'Cofnij').click();
    await expect(canvas(page)).toHaveAttribute('data-shapes', '1');

    await context.setOffline(true);
    await tool(page, 'Zapisz').click();
    await expect(editor(page)).toContainText('Brak internetu.');
    await expect(canvas(page)).toHaveAttribute('data-shapes', '1');
    await context.setOffline(false);

    await tool(page, 'Anuluj').click();
    await expect(editor(page)).toContainText('Porzucić rysunek?');
    await tool(page, 'Rysuj dalej').click();
    await expect(canvas(page)).toHaveAttribute('data-shapes', '1');
    await tool(page, 'Anuluj').click();
    await tool(page, 'Porzuć').click();
    await expect(editor(page)).toHaveCount(0);
    await expect(page.locator('.thumbCard')).toHaveCount(1);
    await expect.poll(() => page.evaluate(() => document.body.style.position)).not.toBe('fixed');
  });

  test('drugi palec w trakcie rysowania nie psuje linii', async ({ page }) => {
    await login(page, ADMIN);
    await openJobB(page);
    await addWallPhoto(page);
    await openEditor(page);
    await drawWithFinger(page, canvas(page), [[0.1, 0.5], [0.5, 0.5], [0.9, 0.5]], { secondFinger: true });
    await expect(canvas(page)).toHaveAttribute('data-shapes', '1');
  });

  test('pracownik rysuje przy otwartym montażu, a w zakończonym nie; administrator może w obu', async ({ page }) => {
    await login(page, WORKER);
    await openJobB(page);
    await addWallPhoto(page);
    await openEditor(page);
    await tool(page, 'Anuluj').click();
    await expect(editor(page)).toHaveCount(0);
    for (const [who, buttons] of [[WORKER, 0], [ADMIN, 1]]) {
      await login(page, who);
      await page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
        const job = store.jobs.find((row) => row.client === 'Klient Testowy C Zakończony');
        store.photos.push({ id: 'photo-done', job_id: job.id, storage_path: `${job.id}/gotowe.jpg`, image_url: '', photo_kind: '', uploaded_by: null, created_at: '2026-04-22T10:00:00Z' });
      }));
      await page.locator('.statusActionButton[title="Zakończone"]').click();
      await page.getByText('Klient Testowy C Zakończony', { exact: true }).click();
      await page.getByRole('button', { name: 'Rozwiń zdjęcia' }).click();
      await page.locator('.thumbCard .thumbBtn').first().click();
      await expect(page.locator('.mobilePhotoZoomControls')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Rysuj' })).toHaveCount(buttons);
    }
    // Zdjęcie, którego nie da się pobrać: komunikat i ponowienie zamiast pustego ekranu.
    await page.getByRole('button', { name: 'Rysuj' }).click();
    await expect(editor(page)).toContainText('Nie udało się wczytać zdjęcia.');
    await expect(tool(page, 'Spróbuj ponownie')).toBeVisible();
    await tool(page, 'Anuluj').click();
    await expect(editor(page)).toHaveCount(0);
  });
});
