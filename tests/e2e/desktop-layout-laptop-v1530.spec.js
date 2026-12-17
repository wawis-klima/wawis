// WAWIS 15.30 (zgłoszenie właściciela 17.12.2026, zdjęcia z laptopa 1080p, skala 125%):
//  1) Montaże z otwartym montażem — lista i szczegóły kończyły się ok. 64 px nad dołem okna (wysokość liczona
//     z wyłączonym górnym paskiem wyszukiwania: 100dvh - 124px), dół listy był ucięty;
//  2) menu boczne przewijało się (okno przeglądarki ok. 710 px; test 14.92 sprawdzał 760 px), a logo
//     nachodziło na „Centrum 360”.
// Rozmiar liter bez zmian (decyzja właściciela 20.11.2026).
import { expect, test } from '@playwright/test';
import { ADMIN, resetMockSupabase } from './mock-helpers.js';

const WIDTH = 1536;

async function loginDark(page, height, extraJobs = 0) {
  await page.setViewportSize({ width: WIDTH, height });
  await resetMockSupabase(page);
  if (extraJobs) {
    await page.evaluate(({ rows, now }) => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      if (!Array.isArray(store.quotes)) return; // tylko atrapa komputera
      const base = store.jobs[0];
      for (let i = 0; i < rows; i += 1) {
        store.jobs.push({ ...JSON.parse(JSON.stringify(base)), id: `layout-1530-${i}`, client: `Klient układu ${i}`, created_at: now, updated_at: now });
      }
    }), { rows: extraJobs, now: new Date().toISOString() });
  }
  await page.locator('input[name="email"]').fill(ADMIN.email);
  await page.locator('input[name="password"]').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Zaloguj' }).click();
  await page.getByRole('button', { name: /Tryb ciemny/i }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
}

test('15.30 Montaże z otwartym montażem sięgają do dołu okna, lista przewija się do ostatniego wiersza', async ({ page }) => {
  await loginDark(page, 715, 60);
  const rows = page.locator('.desktopJobsTable tbody tr');
  await rows.first().waitFor();
  await rows.first().click();
  const listPane = page.locator('.desktopJobsListPane');
  const detailsPane = page.locator('.desktopJobsDetailsPane');
  await expect(detailsPane).toBeVisible();

  const layout = await page.evaluate(() => {
    const box = (selector) => document.querySelector(selector).getBoundingClientRect();
    const workspacePadding = parseFloat(getComputedStyle(document.querySelector('.adminDesktopWorkspace')).paddingBottom);
    return {
      viewport: window.innerHeight,
      listBottom: Math.round(box('.desktopJobsListPane').bottom),
      detailsBottom: Math.round(box('.desktopJobsDetailsPane').bottom),
      workspacePadding,
      documentScroll: document.scrollingElement.scrollHeight - window.innerHeight,
    };
  });
  // Pod listą i szczegółami tylko zwykły odstęp obszaru roboczego (32 px), bez pustego pasa.
  expect(layout.viewport - layout.listBottom, 'dół listy przy dole okna').toBeLessThanOrEqual(layout.workspacePadding + 2);
  expect(layout.viewport - layout.detailsBottom, 'dół szczegółów przy dole okna').toBeLessThanOrEqual(layout.workspacePadding + 2);
  // Ekran się nie przewija — przewijają się lista i szczegóły osobno.
  expect(layout.documentScroll, 'strona bez przewijania całości').toBeLessThanOrEqual(1);

  // Kółkiem myszy do ostatniego wiersza (jak użytkownik) — wiersz widoczny w całości nad dołem listy.
  const paneBox = await listPane.boundingBox();
  await page.mouse.move(paneBox.x + paneBox.width / 2, paneBox.y + paneBox.height / 2);
  for (let i = 0; i < 40; i += 1) await page.mouse.wheel(0, 400);
  const last = rows.last();
  await expect.poll(async () => {
    const lastBox = await last.boundingBox();
    const pane = await listPane.boundingBox();
    return lastBox && lastBox.y + lastBox.height <= pane.y + pane.height + 1 && lastBox.y >= pane.y;
  }, { message: 'ostatni wiersz widoczny po przewinięciu' }).toBe(true);
});

for (const height of [710, 680]) {
  test(`15.30 menu boczne mieści się bez przewijania przy 1536×${height}, logo nie nachodzi na menu`, async ({ page }) => {
    await loginDark(page, height);
    const sidebar = page.locator('.adminDesktopSidebar');
    await expect(sidebar.getByTestId('desktop-theme-toggle')).toBeVisible();
    const fit = await sidebar.evaluate((el) => {
      const logo = el.querySelector('.adminDesktopBrandLogo').getBoundingClientRect();
      const firstItem = el.querySelector('.adminDesktopNavItem').getBoundingClientRect();
      const items = [...el.querySelectorAll('.adminDesktopNavItem')].map((item) => item.getBoundingClientRect()).filter((rect) => rect.height > 0);
      const profile = el.querySelector('.adminDesktopSidebarProfileCard').getBoundingClientRect();
      return {
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
        fontSize: getComputedStyle(el.querySelector('.adminDesktopNavItem')).fontSize,
        logoTop: logo.top,
        logoBottom: logo.bottom,
        firstItemTop: firstItem.top,
        itemCount: items.length,
        lowestItemBottom: Math.max(...items.map((item) => item.bottom)),
        profileBottom: profile.bottom,
        viewport: window.innerHeight,
      };
    });
    expect(fit.scrollHeight, 'menu boczne nie przewija się').toBeLessThanOrEqual(fit.clientHeight + 1);
    expect(fit.fontSize, 'rozmiar liter bez zmian').toBe('17px');
    expect(fit.logoTop, 'logo w całości na ekranie').toBeGreaterThanOrEqual(0);
    expect(fit.logoBottom, 'logo nie nachodzi na pierwszą pozycję menu').toBeLessThanOrEqual(fit.firstItemTop + 1);
    expect(fit.itemCount, 'pozycje menu widoczne').toBeGreaterThanOrEqual(10);
    expect(fit.lowestItemBottom, 'ostatnia pozycja menu na ekranie').toBeLessThanOrEqual(fit.viewport);
    expect(fit.profileBottom, 'profil widoczny w całości').toBeLessThanOrEqual(fit.viewport);
  });
}
