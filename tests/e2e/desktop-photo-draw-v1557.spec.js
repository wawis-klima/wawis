// WAWIS 15.57 — komputer: ten sam ekran rysowania, myszą; nieudany zapis nie zamyka rysunku.
import { expect, test } from '@playwright/test';
import { ADMIN, login } from './mock-helpers.js';
import { canvasPoint, isDrawnAt, photoPixels, wallPhoto } from './photo-draw-helpers.js';

test('15.57 komputer: rysunek myszą zapisuje się jako drugie zdjęcie, błąd wysyłki zostawia rysunek', async ({ page }) => {
  await login(page, ADMIN);
  await page.locator('.statusActionButton[title="W trakcie"]').click();
  await page.getByRole('table').getByText('Klient Testowy B', { exact: true }).click();
  const thumbs = page.locator('.desktopJobPhotosSection .thumbCard');
  await page.locator('.desktopJobPhotosSection .photoUploadBtnGallery input[type="file"]').setInputFiles(await wallPhoto(page));
  await expect(thumbs).toHaveCount(1);
  const open = async (index) => {
    await thumbs.nth(index).locator('.thumbBtn').click();
    await page.locator('.previewOverlay').getByRole('button', { name: 'Rysuj' }).click();
    await expect(page.getByTestId('photo-draw-canvas')).toBeVisible();
  };
  await open(0);
  const canvas = page.getByTestId('photo-draw-canvas');
  const editor = page.locator('.photoDrawEditor');
  const from = await canvasPoint(canvas, 0.3, 0.3), corner = await canvasPoint(canvas, 0.3, 0.7), to = await canvasPoint(canvas, 0.8, 0.7);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(corner.x, corner.y, { steps: 6 });
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
  await expect(canvas).toHaveAttribute('data-shapes', '1');
  expect(await isDrawnAt(canvas, 0.3, 0.5)).toBe(true);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/komputer-rysunek.png` });

  // Serwer odrzuca plik: komunikat, rysunek zostaje i da się zapisać ponownie.
  const dialogs = [];
  page.on('dialog', (dialog) => { dialogs.push(dialog.message()); void dialog.accept(); });
  await page.evaluate(() => { window.__KLIMA_MOCK_SUPABASE__.failNextUpload('job-photos', 'Awaria testowa'); });
  await editor.getByRole('button', { name: 'Zapisz' }).click();
  await expect(editor).toContainText('Rysunek nie został zapisany.');
  expect(dialogs).toEqual(['Awaria testowa']);
  await expect(canvas).toHaveAttribute('data-shapes', '1');

  // Escape przy niezapisanym rysunku pyta, zamiast go wyrzucić.
  await page.keyboard.press('Escape');
  await expect(editor).toContainText('Porzucić rysunek?');
  await editor.getByRole('button', { name: 'Rysuj dalej' }).click();
  await editor.getByRole('button', { name: 'Zapisz' }).click();
  await expect(editor).toHaveCount(0);
  await expect(thumbs).toHaveCount(2);

  const at = [[0.3, 0.5], [0.6, 0.7], [0.05, 0.05]];
  await open(0);
  expect((await photoPixels(page, at)).map((pixel) => pixel.kind)).toEqual(['inny', 'inny', 'inny']);
  await editor.getByRole('button', { name: 'Anuluj' }).click();
  await open(1);
  expect((await photoPixels(page, at)).map((pixel) => pixel.kind)).toEqual(['czerwony', 'czerwony', 'inny']);
});
