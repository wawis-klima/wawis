// WAWIS 15.48 (zgłoszenie właściciela 23.12.2026) — lista obok otwartego montażu: status jako kolorowa kropka,
// kółka monterów nie wchodzą na Tabliczki, zawartość wąskich kolumn na środku pod nagłówkiem. Rozmiar liter bez zmian.
import { expect, test } from '@playwright/test';
import { ADMIN, resetMockSupabase } from './mock-helpers.js';

async function openCompleted(page, { width, height, dark }) {
  await page.setViewportSize({ width, height });
  await resetMockSupabase(page);
  await page.evaluate(() => {
    window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      const base = store.jobs.find((item) => item.id === 'mock-job-003');
      const people = store.profiles.map((item) => item.id);
      base.vat_invoice_issued = false;
      base.installer_ids = people.slice(0, 2);
      store.jobs.push({ ...base, id: 'mock-job-1548', client: 'Przykładowa Spółka z Ograniczoną Odpowiedzialnością', installer_ids: people.slice(0, 3) });
    });
  });
  await page.locator('input[name="email"]').fill(ADMIN.email);
  await page.locator('input[name="password"]').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Zaloguj' }).click();
  if (dark) await page.getByRole('button', { name: /Tryb ciemny/i }).click();
  await page.getByRole('button', { name: /^Montaże$/ }).click();
  await page.getByRole('button', { name: /^Zakończone:/ }).click();
}

for (const view of [
  { width: 1366, height: 768, dark: true },
  { width: 1536, height: 715, dark: false },
  { width: 1920, height: 1000, dark: true },
  { width: 1920, height: 1000, dark: false },
]) {
  test(`15.48 lista obok montażu ${view.width}×${view.height}${view.dark ? ' (ciemny)' : ''}: kropka statusu, kolumny na środku, nic nie nachodzi`, async ({ page }) => {
    await openCompleted(page, view);
    const table = page.locator('.desktopJobsTable');
    // Lista na całą szerokość: pełny napis, bez kropki.
    await expect(table.locator('td[data-column="status"] .desktopJobTypeTag').first()).toBeVisible();
    await expect(table.locator('.desktopStatusDotV1548').first()).toBeHidden();

    await table.getByText('Klient Testowy C Zakończony', { exact: true }).click();
    await expect(page.locator('.desktopJobsDetailsPane')).toBeVisible();
    await expect(table.locator('td[data-column="status"] .desktopJobTypeTag').first()).toBeHidden();
    const dot = table.getByRole('img', { name: 'Zakończone' }).first();
    await expect(dot).toBeVisible();
    await expect(dot).toHaveAttribute('title', 'Zakończone');
    await page.screenshot({ path: test.info().outputPath('lista.png') });

    const result = await table.evaluate((el) => {
      const pane = document.querySelector('.desktopJobsListPane').getBoundingClientRect();
      const textRect = (node) => { const range = document.createRange(); range.selectNodeContents(node); return range.getBoundingClientRect(); };
      const visible = (node) => node.getBoundingClientRect().width > 0;
      const problems = [];
      const headers = [...el.querySelectorAll('thead th')].filter(visible);
      for (const th of headers) {
        const cell = th.getBoundingClientRect();
        const text = textRect(th);
        if (text.left < cell.left - 1 || text.right > cell.right + 1) problems.push(`nagłówek ${th.dataset.column} wychodzi z kolumny`);
      }
      for (const row of el.querySelectorAll('tbody tr')) {
        for (const td of [...row.querySelectorAll('td[data-column]')].filter(visible)) {
          const column = td.dataset.column;
          const cell = td.getBoundingClientRect();
          const items = [...td.querySelectorAll('.desktopStatusDotV1548, .initialBadge, .desktopNameplateSummaryBadge, [data-invoice-status], div.desktopDateCell')].filter(visible).map((item) => item.getBoundingClientRect());
          for (const item of items) if (item.left < cell.left - 0.5 || item.right > cell.right + 0.5 || item.top < cell.top - 0.5 || item.bottom > cell.bottom + 0.5) problems.push(`${column}: element poza komórką`);
          if (column === 'client' || !items.length) continue;
          const center = (Math.min(...items.map((r) => r.left)) + Math.max(...items.map((r) => r.right))) / 2;
          const head = headers.find((th) => th.dataset.column === column).getBoundingClientRect();
          if (Math.abs(center - (head.left + head.width / 2)) > 2) problems.push(`${column}: nie na środku (${Math.round(center)} / ${Math.round(head.left + head.width / 2)})`);
        }
      }
      if (el.getBoundingClientRect().right > pane.right + 1) problems.push('tabela szersza niż lista');
      const dotRect = el.querySelector('.desktopStatusDotV1548').getBoundingClientRect();
      const hit = document.elementFromPoint(dotRect.left + dotRect.width / 2, dotRect.top + dotRect.height / 2);
      return { problems, dot: [dotRect.width, dotRect.height], dotOnTop: Boolean(hit?.classList.contains('desktopStatusDotV1548')), columns: headers.map((th) => th.dataset.column) };
    });
    expect(result.problems).toEqual([]);
    expect(result.dot).toEqual([14, 14]);
    expect(result.dotOnTop).toBe(true);
    if (view.width >= 1920) expect(result.columns).toEqual(['client', 'status', 'installer', 'nameplates', 'vat_invoice', 'date']);
  });
}
