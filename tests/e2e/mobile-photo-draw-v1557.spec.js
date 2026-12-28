// WAWIS 15.57 — telefon: rysowanie palcem po zdjęciu montażu (właściciel 27.12.2026: „Tylko rysowanie”).
// Prawdziwe płótno i prawdziwy plik JPG: kolory sprawdzane są w zapisanym zdjęciu, nie na ekranie.
// Ten plik idzie też w silniku Safari (playwright.webkit-built.config.js); przypadki brzegowe: mobile-photo-draw-edges-v1557.
import { devices, expect, test } from '@playwright/test';
import { ADMIN, login } from './mock-helpers.js';
import { addWallPhoto, canvasPoint, drawWithFinger, isDrawnAt, openJobB, photoPixels } from './photo-draw-helpers.js';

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

test.describe('@mobile 15.57: rysowanie po zdjęciu', () => {
  test('rura, otwór, jednostka i napis trafiają do nowego zdjęcia, a oryginał zostaje', async ({ page }) => {
    await login(page, ADMIN);
    await openJobB(page);
    await addWallPhoto(page);
    // Styl przycisku dociera do telefonu także po zbudowaniu aplikacji (regresja 14.29).
    await page.locator('.thumbCard .thumbBtn').first().click();
    const button = page.locator('.mobilePhotoZoomControls').getByRole('button', { name: 'Rysuj' });
    await expect(button).toHaveCSS('padding-left', '16px');
    expect(await button.evaluate((item) => { const box = item.getBoundingClientRect(); return box.height >= 40 && box.right <= window.innerWidth && item.scrollWidth <= item.clientWidth + 1; })).toBe(true);
    await button.click();
    await expect(canvas(page)).toBeVisible();
    await expect(page.locator('.previewOverlay')).toHaveCount(0);

    await drawWithFinger(page, canvas(page), [[0.3, 0.3], [0.31, 0.42], [0.295, 0.55], [0.3, 0.7], [0.45, 0.705], [0.6, 0.695], [0.75, 0.7]]);
    await expect(canvas(page)).toHaveAttribute('data-shapes', '1');
    await tool(page, 'Skropliny').click();
    await drawWithFinger(page, canvas(page), [[0.9, 0.2], [0.9, 0.5], [0.9, 0.85]]);
    await tool(page, 'Jednostka').click();
    await page.touchscreen.tap(...Object.values(await canvasPoint(canvas(page), 0.3, 0.2)));
    await tool(page, 'Otwór').click();
    await page.touchscreen.tap(...Object.values(await canvasPoint(canvas(page), 0.75, 0.7)));
    await tool(page, 'Agregat').click();
    await drawWithFinger(page, canvas(page), [[0.6, 0.78], [0.65, 0.8], [0.7, 0.85]]);
    await tool(page, 'Napis').click();
    await expect(page.getByLabel('Treść napisu')).toBeFocused();
    await page.getByLabel('Treść napisu').fill('2 m w dół');
    await page.touchscreen.tap(...Object.values(await canvasPoint(canvas(page), 0.5, 0.5)));
    await expect(canvas(page)).toHaveAttribute('data-shapes', '6');
    await expect(page.getByLabel('Treść napisu')).toHaveCount(0); // 15.58: po postawieniu ekran przechodzi w „Przesuń”
    // Każdy element widać od razu, także po krótkim dotknięciu.
    for (const [name, x, y] of [['rura', 0.3, 0.55], ['skropliny', 0.9, 0.5], ['jednostka', 0.3, 0.2], ['otwór', 0.75, 0.7], ['agregat', 0.7, 0.8], ['napis', 0.5, 0.5]]) {
      expect(await isDrawnAt(canvas(page), x, y), name).toBe(true);
    }
    expect(await isDrawnAt(canvas(page), 0.05, 0.05)).toBe(false);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/telefon-rysunek.png` });

    await tool(page, 'Zapisz').click();
    await expect(editor(page)).toHaveCount(0);
    await expect(page.locator('.thumbCard')).toHaveCount(2);
    await expect(page.locator('.photoUploadStatus')).toHaveCount(0, { timeout: 15_000 });

    const at = [[0.3, 0.55], [0.5, 0.7], [0.9, 0.5], [0.05, 0.05]];
    await openEditor(page, 0);
    const original = await photoPixels(page, at);
    expect(original.every((pixel) => pixel.kind === 'inny'), JSON.stringify(original)).toBe(true);
    await tool(page, 'Anuluj').click();
    await openEditor(page, 1);
    const drawn = await photoPixels(page, at);
    expect(drawn.map((pixel) => pixel.kind)).toEqual(['czerwony', 'czerwony', 'niebieski', 'inny']);
  });

  test('mieści się na wąskim telefonie i po obrocie', async ({ page }) => {
    await login(page, ADMIN);
    await openJobB(page);
    await addWallPhoto(page, { width: 1600, height: 1200 });
    await openEditor(page);
    await drawWithFinger(page, canvas(page), [[0.1, 0.5], [0.5, 0.5], [0.9, 0.5]]);
    await tool(page, 'Jednostka').click();
    await page.touchscreen.tap(...Object.values(await canvasPoint(canvas(page), 0.3, 0.3)));
    await expect(canvas(page)).toHaveAttribute('data-shapes', '2');
    await expect(tool(page, 'Usuń')).toBeVisible(); // 15.58: podpowiedź i „Usuń” w jednym wierszu
    for (const [width, height] of [[320, 568], [390, 844], [844, 390]]) {
      await page.setViewportSize({ width, height });
      await expect.poll(() => page.evaluate(() => {
        const inside = (item) => { const box = item.getBoundingClientRect(); return box.left >= -0.5 && box.top >= -0.5 && box.right <= window.innerWidth + 0.5 && box.bottom <= window.innerHeight + 0.5; };
        const buttons = [...document.querySelectorAll('.photoDrawEditor .btn')];
        const photo = document.querySelector('.photoDrawPhoto').getBoundingClientRect();
        return {
          outside: buttons.filter((item) => !inside(item)).map((item) => item.textContent),
          small: buttons.filter((item) => item.getBoundingClientRect().height < 44).map((item) => item.textContent),
          clipped: buttons.filter((item) => item.scrollWidth > item.clientWidth + 1).map((item) => item.textContent),
          ratio: Math.abs(photo.width / photo.height - 4 / 3) < 0.02, visible: photo.height > 80,
        };
      }), { message: `${width}×${height}` }).toEqual({ outside: [], small: [], clipped: [], ratio: true, visible: true });
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/telefon-${width}.png` });
    }
  });
});
