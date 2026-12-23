import { expect, test } from '@playwright/test';
import { ADMIN, resetMockSupabase } from './mock-helpers.js';

// WAWIS 15.22 — zgłoszenie właściciela 16.12.2026 (zrzut z laptopa, tryb ciemny): listy Kontrahentów nie da się
// przewijać, a „Edytuj” jest ucięty. Przyczyna: `.contractorsTableCard/.devicesTableCard{overflow:hidden !important}`
// (8.27) nadpisywało przewijanie panelu listy (8.22); tabela min. 920 px przy liście ok. 590 px — akcje pod panelem szczegółów.
// Ekran jak u właściciela: 1536×730 (1080p, skala 125%, paski przeglądarki), >1000 kontrahentów.

const now = '2026-01-01T00:00:00.000Z';

async function seedAndLogin(page, { theme = 'light', contractors = 0, devices = 0 } = {}) {
  await resetMockSupabase(page);
  await page.evaluate(({ theme, contractors, devices, now }) => {
    window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      for (let i = 0; i < contractors; i += 1) {
        store.contractors.push({
          id: `scroll-c-${i}`, company_name: `"FIRMA ${String(i).padStart(4, '0')}" SPÓŁKA Z OGRANICZONĄ ODPOWIEDZIALNOŚCIĄ ODDZIAŁ`,
          phone: i % 3 ? '' : `50${1000000 + i}`, email: '', city: '42-400 Zawiercie', street: `Długa ${i}`, addresses: [], is_active: true, created_at: now, updated_at: now,
        });
      }
      if (devices) store.mockDevicesRpcV2 = true;
      for (let i = 0; i < devices; i += 1) {
        store.devices.push({
          id: `scroll-d-${String(i).padStart(4, '0')}`, contractor_id: 'mock-contractor-001', model: `Model przewijania ${i}`, serial_number: `SCR${i}`,
          installation_date: '2024-05-01', status: 'aktywne', source_job_id: null, source_kind: 'manual_import', created_at: now, updated_at: now,
        });
      }
    });
  }, { theme, contractors, devices, now });
  await page.locator('input[name="email"]').fill(ADMIN.email);
  await page.locator('input[name="password"]').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Zaloguj' }).click();
  // 15.25: motyw czytany przy starcie aplikacji — przełączamy przyciskiem (wcześniejszy zapis w pamięci przeglądarki
  // po starcie nie działał i wariant „dark” sprawdzał w praktyce tryb jasny).
  if (theme === 'dark') {
    await page.getByRole('button', { name: /Tryb ciemny/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  }
}

async function wheelScrolls(page, scroller) {
  const box = await scroller.boundingBox();
  expect(box).not.toBeNull();
  const before = await scroller.evaluate((el) => el.scrollTop);
  await page.mouse.move(box.x + box.width / 2, box.y + Math.min(box.height / 2, 200));
  await page.mouse.wheel(0, 1500);
  await expect.poll(() => scroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(before);
}

async function isOnTop(locator) {
  return locator.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    const top = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return Boolean(top && (top === el || el.contains(top)));
  });
}

test.describe('desktop 15.22: przewijanie list i przyciski akcji', () => {
  test.use({ viewport: { width: 1536, height: 730 } });

  for (const theme of ['dark', 'light']) {
    test(`Kontrahenci (${theme}): lista przewija się do końca, „Edytuj” cały i klikalny`, async ({ page }, testInfo) => {
      await seedAndLogin(page, { theme, contractors: 1200 });
      await page.locator('.adminDesktopNavItem', { hasText: /^Kontrahenci$/ }).click();
      await page.locator('.contractorsHeroStatButton', { hasText: 'Wszyscy kontrahenci' }).click();
      const scroller = page.locator('.contractorsSplitListPane .contractorsTableWrap');
      await expect(page.locator('.contractorsTable tbody tr').first()).toBeVisible();

      const metrics = await scroller.evaluate((el) => ({ sh: el.scrollHeight, ch: el.clientHeight, oy: getComputedStyle(el).overflowY }));
      expect(metrics.oy).toBe('auto');
      expect(metrics.sh).toBeGreaterThan(metrics.ch);
      expect(metrics.ch).toBeGreaterThan(150);
      // Panel listy mieści się w oknie (strona nie ucina dołu listy).
      const paneBottom = await page.locator('.contractorsSplitListPane').evaluate((el) => el.getBoundingClientRect().bottom);
      expect(paneBottom).toBeLessThanOrEqual(730 + 1);

      await wheelScrolls(page, scroller);
      // Nagłówki kolumn zostają widoczne po przewinięciu.
      await expect(page.locator('.contractorsTable thead th').first()).toBeInViewport();

      // Ostatni kontrahent osiągalny i klikalny.
      await scroller.evaluate((el) => { el.scrollTop = el.scrollHeight; });
      const lastRow = page.locator('.contractorsTable tbody tr').last();
      await expect(lastRow).toContainText('Edytuj');
      await expect(lastRow).toBeInViewport();

      // Tabela mieści się w liście (wcześniej min. 920 px — akcje chowały się pod panelem szczegółów).
      const widths = await page.evaluate(() => ({
        table: document.querySelector('.contractorsTable').getBoundingClientRect().right,
        wrap: document.querySelector('.contractorsTableWrap').getBoundingClientRect().right,
        side: document.querySelector('.contractorsSplitWorkspace > :last-child').getBoundingClientRect().left,
      }));
      expect(widths.table).toBeLessThanOrEqual(widths.wrap + 1);
      expect(widths.table).toBeLessThanOrEqual(widths.side);
      // Nazwa kontrahenta widoczna w całości (zawija się, nie jest ucinana).
      const nameClipped = await page.locator('.contractorsTable tbody tr').first().locator('.contractorPrimaryCellTitle').evaluate((el) => el.scrollWidth > el.clientWidth + 1);
      expect(nameClipped).toBe(false);
      // „Edytuj” i „Usuń” w całości w kolumnie akcji i niczym nie zasłonięte.
      const firstRow = page.locator('.contractorsTable tbody tr').first();
      await scroller.evaluate((el) => { el.scrollTop = 0; });
      const geometry = await firstRow.evaluate((row) => {
        const cell = row.querySelector('.contractorRowActions').closest('td').getBoundingClientRect();
        return [...row.querySelectorAll('.contractorsRowBtn')].map((btn) => {
          const r = btn.getBoundingClientRect();
          return { left: r.left - cell.left, right: cell.right - r.right, clipped: btn.scrollWidth > btn.clientWidth + 1 };
        });
      });
      expect(geometry).toHaveLength(2);
      for (const item of geometry) {
        expect(item.left, 'przycisk nie wystaje w lewo z kolumny akcji').toBeGreaterThanOrEqual(0);
        expect(item.right, 'przycisk nie wystaje w prawo').toBeGreaterThanOrEqual(0);
        expect(item.clipped).toBe(false);
      }
      const editButton = firstRow.getByRole('button', { name: 'Edytuj' });
      expect(await isOnTop(editButton)).toBe(true);
      await page.screenshot({ path: testInfo.outputPath(`kontrahenci-${theme}.png`) });
      await editButton.click();
      await expect(page.getByRole('button', { name: 'Zapisz kontrahenta' })).toBeVisible();
    });
  }

  test('Urządzenia: lista przewija się do końca', async ({ page }, testInfo) => {
    await seedAndLogin(page, { devices: 300 });
    await page.locator('.adminDesktopNavItem', { hasText: /^Serwisy$/ }).click();
    await page.getByRole('button', { name: 'Katalog urządzeń' }).click();
    const scroller = page.locator('.devicesSplitListPane .devicesTableWrap');
    await expect(page.locator('.devicesTable tbody tr').first()).toBeVisible();
    const metrics = await scroller.evaluate((el) => ({ sh: el.scrollHeight, ch: el.clientHeight, oy: getComputedStyle(el).overflowY }));
    expect(metrics.oy).toBe('auto');
    expect(metrics.sh).toBeGreaterThan(metrics.ch);
    await wheelScrolls(page, scroller);
    // Nad listą Urządzeń jest więcej elementów niż w Kontrahentach — strona przewija się dodatkowo; ostatnie
    // urządzenie musi dać się pokazać (przewinięcie listy + strony).
    await scroller.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await page.locator('.devicesSplitListPane').evaluate((el) => el.scrollIntoView({ block: 'end' }));
    const lastRow = page.locator('.devicesTable tbody tr').last();
    await expect(lastRow).toBeInViewport();
    // Przyciski akcji w całości w swojej kolumnie (wcześniej „EDY…”, „HISTO…”, „US…”).
    const geometry = await lastRow.evaluate((row) => {
      const cell = row.querySelector('.devicesTableActions').closest('td').getBoundingClientRect();
      return [...row.querySelectorAll('.devicesActionBtn')].map((btn) => {
        const r = btn.getBoundingClientRect();
        return { text: btn.textContent.trim(), left: r.left - cell.left, right: cell.right - r.right, clipped: btn.scrollWidth > btn.clientWidth + 1 };
      });
    });
    expect(geometry.map((item) => item.text)).toEqual(['Edytuj', 'Historia SMS', 'Usuń']);
    for (const item of geometry) {
      expect(item.left, `${item.text}: w kolumnie`).toBeGreaterThanOrEqual(0);
      expect(item.right, `${item.text}: w kolumnie`).toBeGreaterThanOrEqual(0);
      expect(item.clipped, `${item.text}: napis cały`).toBe(false);
    }
    expect(await isOnTop(lastRow.getByRole('button', { name: 'Historia SMS' }))).toBe(true);
    await page.screenshot({ path: testInfo.outputPath('urzadzenia.png') });
  });
});
