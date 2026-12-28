// WAWIS 15.58 — zgłoszenie właściciela 28.12.2026: „biorę jednostkę i chcę ją przesunąć, to się powielają”.
// Ten plik idzie też w silniku Safari (playwright.webkit-built.config.js).
import { devices, expect, test } from '@playwright/test';
import { ADMIN, login } from './mock-helpers.js';
import { addWallPhoto, bluePixels, canvasPoint, drawWithFinger, isDrawnAt, openJobB, photoPixels } from './photo-draw-helpers.js';

const { defaultBrowserType: _defaultBrowserType, ...iphone14 } = devices['iPhone 14'];
test.use(iphone14);

const editor = (page) => page.locator('.photoDrawEditor');
const canvas = (page) => page.getByTestId('photo-draw-canvas');
const tool = (page, name) => editor(page).getByRole('button', { name, exact: true });
const tap = async (page, x, y) => page.touchscreen.tap(...Object.values(await canvasPoint(canvas(page), x, y)));
const openEditor = async (page, index = 0) => {
  await page.locator('.thumbCard .thumbBtn').nth(index).click();
  await page.locator('.mobilePhotoZoomControls').getByRole('button', { name: 'Rysuj' }).click();
  await expect(canvas(page)).toBeVisible();
};
const start = async (page) => { await login(page, ADMIN); await openJobB(page); await addWallPhoto(page); await openEditor(page); };
const count = (page, value) => expect(canvas(page)).toHaveAttribute('data-shapes', String(value));
const picked = (page, value) => expect(canvas(page)).toHaveAttribute('data-selected', value);

test.describe('@mobile 15.58: przesuwanie elementów rysunku', () => {
  test('jednostka i agregat przesuwają się zamiast powielać, a do pliku trafia tylko ostatnie miejsce', async ({ page }) => {
    await start(page);
    for (const [name, key, y] of [['Jednostka', 'jednostka', 0.15], ['Agregat', 'agregat', 0.45]]) {
      const before = key === 'jednostka' ? 0 : 1;
      await tool(page, name).click();
      await tap(page, 0.3, y);
      await count(page, before + 1);
      await picked(page, key);
      await expect(tool(page, 'Przesuń')).toHaveAttribute('aria-pressed', 'true');
      // Trzy kolejne próby przesunięcia, jak na zrzutach właściciela.
      await drawWithFinger(page, canvas(page), [[0.3, y], [0.4, y + 0.02]]);
      await drawWithFinger(page, canvas(page), [[0.4, y + 0.02], [0.5, y + 0.1]]);
      await drawWithFinger(page, canvas(page), [[0.5, y + 0.1], [0.7, y + 0.15]]);
      await count(page, before + 1);
      expect(await isDrawnAt(canvas(page), 0.72, y + 0.15), `${name}: nowe miejsce`).toBe(true);
      expect(await isDrawnAt(canvas(page), 0.3, y - 0.02), `${name}: stare miejsce puste`).toBe(false);
    }
    // Nawet z wciśniętym narzędziem „Jednostka” dotknięcie istniejącej jednostki ją chwyta; dotknięcie obok stawia drugą.
    await tool(page, 'Jednostka').click();
    await drawWithFinger(page, canvas(page), [[0.7, 0.3], [0.7, 0.2]]);
    await count(page, 2);
    await tool(page, 'Jednostka').click();
    await tap(page, 0.3, 0.8);
    await count(page, 3);
    await tool(page, 'Cofnij').click();
    await count(page, 2);
    if (process.env.SHOTS) { await tap(page, 0.7, 0.2); await page.screenshot({ path: `${process.env.SHOTS}/telefon-przesun.png` }); }

    await tool(page, 'Zapisz').click();
    await expect(editor(page)).toHaveCount(0);
    await expect(page.locator('.photoUploadStatus')).toHaveCount(0, { timeout: 15_000 });
    await openEditor(page, 1);
    const [unit, outdoor, oldUnit, oldOutdoor] = await photoPixels(page, [[0.7, 0.165], [0.7, 0.54], [0.3, 0.12], [0.3, 0.4]]);
    for (const pixel of [unit, outdoor]) expect(pixel.b, JSON.stringify(pixel)).toBeGreaterThan(225);
    for (const pixel of [oldUnit, oldOutdoor]) expect(pixel.b, JSON.stringify(pixel)).toBeLessThan(212);
    expect(await bluePixels(page), 'zaznaczenie nie trafia do pliku').toBe(0);
  });

  test('róg zmienia rozmiar, „Usuń” usuwa, „Cofnij” cofa także przesunięcie i usunięcie', async ({ page }) => {
    await start(page);
    await tool(page, 'Jednostka').click();
    await tap(page, 0.4, 0.3); // 1200×1600: ramka 0,4×0,1 → x 0,2–0,6, y 0,25–0,35
    const near = async (px, py) => { const box = await canvas(page).boundingBox(); return [px + 7 / box.width, py + 7 / box.height]; };
    const corner = await near(0.6, 0.35);
    await drawWithFinger(page, canvas(page), [corner, [corner[0] + 0.25, corner[1] + 0.2]]);
    await count(page, 1);
    expect(await isDrawnAt(canvas(page), 0.8, 0.5), 'większa ramka').toBe(true);
    expect(await isDrawnAt(canvas(page), 0.25, 0.3), 'lewy górny róg bez zmian').toBe(true);
    // Zmniejszenie „do zera” zostawia ramkę, w której napis jest czytelny.
    const big = [corner[0] + 0.25, corner[1] + 0.2];
    await drawWithFinger(page, canvas(page), [big, [0.05, 0.05]]);
    expect(await isDrawnAt(canvas(page), 0.3, 0.27)).toBe(true);
    expect(await isDrawnAt(canvas(page), 0.6, 0.45)).toBe(false);
    await tool(page, 'Cofnij').click();
    await tool(page, 'Cofnij').click();
    expect(await isDrawnAt(canvas(page), 0.55, 0.3), 'zwykły rozmiar po cofnięciu').toBe(true);
    expect(await isDrawnAt(canvas(page), 0.8, 0.5)).toBe(false);

    await drawWithFinger(page, canvas(page), [[0.4, 0.3], [0.4, 0.7]]);
    expect(await isDrawnAt(canvas(page), 0.4, 0.68)).toBe(true);
    await tool(page, 'Usuń').click();
    await count(page, 0);
    await picked(page, '');
    await expect(tool(page, 'Usuń')).toHaveCount(0);
    await tool(page, 'Cofnij').click();
    await count(page, 1);
    expect(await isDrawnAt(canvas(page), 0.4, 0.68), 'wraca usunięta').toBe(true);
    await tool(page, 'Cofnij').click();
    expect(await isDrawnAt(canvas(page), 0.4, 0.3), 'wraca na miejsce sprzed przesunięcia').toBe(true);
    expect(await isDrawnAt(canvas(page), 0.4, 0.68)).toBe(false);
    await tool(page, 'Cofnij').click();
    await count(page, 0);
    await expect(tool(page, 'Cofnij')).toBeDisabled();
  });

  test('rura zaczyna się na jednostce, otwór da się na niej postawić, a linię, otwór i napis też można przesunąć', async ({ page }) => {
    await start(page);
    await tool(page, 'Jednostka').click();
    await tap(page, 0.4, 0.3);
    await tool(page, 'Rura').click();
    await drawWithFinger(page, canvas(page), [[0.4, 0.3], [0.4, 0.8]]);
    await count(page, 2);
    expect(await isDrawnAt(canvas(page), 0.25, 0.3), 'jednostka została na miejscu').toBe(true);
    await tool(page, 'Otwór').click();
    await tap(page, 0.55, 0.3);
    await count(page, 3);
    await tool(page, 'Napis').click();
    await page.getByLabel('Treść napisu').fill('strych');
    await tap(page, 0.7, 0.6);
    await count(page, 4);

    await picked(page, 'text');
    await drawWithFinger(page, canvas(page), [[0.7, 0.6], [0.7, 0.9]]);
    expect(await isDrawnAt(canvas(page), 0.7, 0.9)).toBe(true);
    expect(await isDrawnAt(canvas(page), 0.7, 0.6)).toBe(false);
    await drawWithFinger(page, canvas(page), [[0.55, 0.3], [0.8, 0.45]]);
    await picked(page, 'hole');
    expect(await isDrawnAt(canvas(page), 0.8, 0.45)).toBe(true);
    await drawWithFinger(page, canvas(page), [[0.4, 0.6], [0.15, 0.6]]);
    await picked(page, 'rura');
    expect(await isDrawnAt(canvas(page), 0.15, 0.7)).toBe(true);
    expect(await isDrawnAt(canvas(page), 0.4, 0.7)).toBe(false);
    await count(page, 4);
    // Dotknięcie pustego miejsca tylko odznacza.
    await tap(page, 0.9, 0.1);
    await count(page, 4);
    await picked(page, '');
  });
});
