// WAWIS 15.31 (audyt 17.12.2026, zrzuty z laptopa 1536×715) — trzy błędy wyglądu komputera:
//  1) szczegóły montażu: tytuł „Urządzenia” łamał się na „URZĄDZE / IA” i chował pod przyciskiem
//     „Dodaj / edytuj urządzenia i tabliczki” (przycisk nowrap wychodził w lewo na tytuł);
//  2) lista obok otwartego montażu: tabela min. 720 px w liście ok. 580 px — „Tabliczki” ucięte
//     („NIEPOTWIERDZO…”), FV i data poza listą, filtr ucięty („FILTRUJ K…”);
//  3) Centrum 360: wykres tygodnia zawsze podświetlał poniedziałek (`index === 0`), a nie dzisiejszy dzień.
// Rozmiar liter bez zmian (decyzja właściciela 20.11.2026).
import { expect, test } from '@playwright/test';
import { ADMIN, login } from './mock-helpers.js';

async function openJob(page, { width, height, dark = false, status = /W trakcie:/, row = null }) {
  await page.setViewportSize({ width, height });
  await login(page, ADMIN);
  if (dark) {
    await page.getByRole('button', { name: /Tryb ciemny/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  }
  await page.getByRole('button', { name: /^Montaże$/ }).click();
  await page.getByRole('button', { name: status }).first().click();
  const target = row
    ? page.getByRole('table').getByText(row, { exact: true })
    : page.locator('.desktopJobsTable tbody tr').first();
  await target.click();
  await expect(page.locator('.desktopJobsDetailsPane')).toBeVisible();
}

for (const view of [
  { width: 1536, height: 715, dark: false },
  { width: 1536, height: 715, dark: true },
  { width: 1440, height: 900, dark: false },
]) {
  test(`15.31 szczegóły montażu ${view.width}×${view.height}${view.dark ? ' (ciemny)' : ''}: tytuł „Urządzenia” w jednej linii, nie pod przyciskiem`, async ({ page }) => {
    await openJob(page, { ...view, row: 'Klient Testowy B' });
    const heading = page.locator('.desktopJobDevicesHeadingRow .sectionHeadingWithIcon');
    const button = page.locator('.desktopJobDevicesManageBtn', { hasText: 'Dodaj / edytuj urządzenia i tabliczki' });
    await expect(heading).toBeVisible();
    await expect(button).toBeVisible();
    const geometry = await page.evaluate(() => {
      const headingEl = document.querySelector('.desktopJobDevicesHeadingRow .sectionHeadingWithIcon');
      const buttonEl = document.querySelector('.desktopJobDevicesManageBtn');
      const label = headingEl.querySelector('span');
      const h = headingEl.getBoundingClientRect();
      const b = buttonEl.getBoundingClientRect();
      const labelRect = label.getBoundingClientRect();
      const lineHeight = parseFloat(getComputedStyle(label).lineHeight) || parseFloat(getComputedStyle(label).fontSize) * 1.3;
      const hit = (rect, el) => {
        const found = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        return Boolean(found && el.contains(found));
      };
      return {
        overlap: !(h.right <= b.left || b.top >= h.bottom || h.top >= b.bottom || b.right <= h.left),
        labelLines: Math.round(labelRect.height / lineHeight),
        labelOverflow: label.scrollWidth > label.clientWidth + 1,
        headingHit: hit(labelRect, headingEl),
        buttonHit: hit(b, buttonEl),
        buttonInsidePane: b.right <= document.querySelector('.desktopJobsDetailsPane').getBoundingClientRect().right + 1,
      };
    });
    expect(geometry.overlap, 'przycisk nie zachodzi na tytuł').toBe(false);
    expect(geometry.labelLines, '„Urządzenia” w jednej linii').toBe(1);
    expect(geometry.labelOverflow, 'tytuł nieucięty').toBe(false);
    expect(geometry.headingHit, 'tytuł widoczny na wierzchu').toBe(true);
    expect(geometry.buttonHit, 'przycisk klikalny').toBe(true);
    expect(geometry.buttonInsidePane, 'przycisk w panelu szczegółów').toBe(true);
    await button.click();
    await expect(page.getByRole('dialog')).toBeVisible();
  });
}

async function splitListGeometry(page) {
  return page.evaluate(() => {
    const pane = document.querySelector('.desktopJobsListPane').getBoundingClientRect();
    const table = document.querySelector('.desktopJobsTable');
    const headers = [...table.querySelectorAll('thead th')].filter((th) => th.getBoundingClientRect().width > 0);
    const filter = document.querySelector('.desktopFilterBoxV1494').getBoundingClientRect();
    const badges = [...table.querySelectorAll('.desktopNameplateSummaryBadge')].map((badge) => {
      const cell = badge.closest('td').getBoundingClientRect();
      const rect = badge.getBoundingClientRect();
      return rect.left >= cell.left - 1 && rect.right <= cell.right + 1;
    });
    const lastHeader = headers[headers.length - 1];
    const lastRect = lastHeader.getBoundingClientRect();
    const hitEl = document.elementFromPoint(Math.min(lastRect.left + lastRect.width / 2, pane.right - 2), lastRect.top + lastRect.height / 2);
    return {
      paneRight: Math.round(pane.right),
      tableRight: Math.round(table.getBoundingClientRect().right),
      visibleColumns: headers.map((th) => th.dataset.column),
      cutHeaders: headers.filter((th) => th.getBoundingClientRect().right > pane.right + 1).map((th) => th.dataset.column),
      overflowingHeaders: headers.filter((th) => th.scrollWidth > th.clientWidth + 1).map((th) => th.dataset.column),
      badgesInside: badges.every(Boolean),
      badgeCount: badges.length,
      filterWidth: Math.round(filter.width),
      lastHeaderHit: Boolean(hitEl && lastHeader.contains(hitEl)),
    };
  });
}

test('15.31 lista obok otwartego montażu (1536×715) mieści się w całości: Tabliczki, FV, data i filtr', async ({ page }) => {
  await openJob(page, { width: 1536, height: 715, row: 'Klient Testowy B' });
  const g = await splitListGeometry(page);
  expect(g.tableRight, 'tabela nie wychodzi poza listę').toBeLessThanOrEqual(g.paneRight + 1);
  expect(g.cutHeaders, 'żadna kolumna nie jest ucięta').toEqual([]);
  expect(g.overflowingHeaders, 'nagłówki mieszczą się w kolumnach').toEqual([]);
  expect(g.visibleColumns, 'na laptopie widać wszystkie kolumny').toEqual(['client', 'status', 'installer', 'nameplates', 'vat_invoice', 'date']);
  expect(g.badgeCount).toBeGreaterThan(0);
  expect(g.badgesInside, 'znacznik tabliczek w swojej kolumnie').toBe(true);
  expect(g.filterWidth, 'filtr na całą szerokość listy').toBeGreaterThanOrEqual(300);
  expect(g.lastHeaderHit, 'ostatnia kolumna na wierzchu, nie pod panelem szczegółów').toBe(true);
  // Opis stanu tabliczek nadal dostępny w podpowiedzi.
  await expect(page.locator('.desktopJobsTable .desktopNameplateSummaryBadge').first()).toHaveAttribute('title', /tabliczek/);
});

test('15.31 węższa lista (1440×900): chowa FV i datę zamiast je ucinać; Zakończone na laptopie z FV i datą', async ({ page }) => {
  await openJob(page, { width: 1440, height: 900, row: 'Klient Testowy B' });
  let g = await splitListGeometry(page);
  expect(g.tableRight).toBeLessThanOrEqual(g.paneRight + 1);
  expect(g.cutHeaders).toEqual([]);
  expect(g.overflowingHeaders).toEqual([]);
  expect(g.visibleColumns).toEqual(['client', 'status', 'installer', 'nameplates']);

  await openJob(page, { width: 1536, height: 715, status: /Zakończone:/ });
  g = await splitListGeometry(page);
  expect(g.tableRight).toBeLessThanOrEqual(g.paneRight + 1);
  expect(g.cutHeaders).toEqual([]);
  expect(g.overflowingHeaders, '„DATA ZAKOŃCZENIA” mieści się w nagłówku').toEqual([]);
  expect(g.visibleColumns, 'widok faktur: FV i data zostają').toEqual(['client', 'status', 'nameplates', 'vat_invoice', 'date']);
});

test('15.31 lista bez otwartego montażu bez zmian (15.26): wszystkie kolumny z pełnymi opisami tabliczek', async ({ page }) => {
  await page.setViewportSize({ width: 1536, height: 715 });
  await login(page, ADMIN);
  await page.getByRole('button', { name: /^Montaże$/ }).click();
  await page.getByRole('button', { name: /W trakcie:/ }).first().click();
  await expect(page.locator('.desktopJobsDetailsPane')).toHaveCount(0);
  const visible = await page.evaluate(() => [...document.querySelectorAll('.desktopJobsTable thead th')]
    .filter((th) => th.getBoundingClientRect().width > 0).map((th) => th.dataset.column));
  expect(visible).toEqual(['client', 'status', 'installer', 'nameplates', 'vat_invoice', 'date']);
  await expect(page.locator('.desktopJobsTable .desktopNameplateSummaryBadge').first()).toContainText(/Niepotwierdzone/i);
});

for (const day of [
  { iso: '2026-12-17T10:00:00', label: '17.12', name: 'czwartek' },
  { iso: '2026-12-14T10:00:00', label: '14.12', name: 'poniedziałek' },
  { iso: '2026-12-20T10:00:00', label: '20.12', name: 'niedziela' },
]) {
  test(`15.31 Centrum 360 podświetla dzisiejszy dzień tygodnia (${day.name})`, async ({ page }) => {
    await page.clock.setFixedTime(new Date(day.iso));
    await page.setViewportSize({ width: 1536, height: 900 });
    await login(page, ADMIN);
    await page.getByRole('button', { name: /^Centrum 360$/ }).click();
    const bars = page.locator('.centrum360BarItem');
    await expect(bars).toHaveCount(7);
    await expect(page.locator('.centrum360Bar.active'), 'dokładnie jeden podświetlony dzień').toHaveCount(1);
    // Mechanizm błędu: podświetlenie szło za pozycją słupka (pierwszy = poniedziałek), nie za datą.
    await expect(page.locator('.centrum360BarItem:has(.centrum360Bar.active) small'), 'podświetlona data = dziś').toHaveText(day.label);
    const today = page.locator('.centrum360BarItem[aria-current="date"]');
    await expect(today).toHaveCount(1);
    await expect(today.locator('small')).toHaveText(day.label);
    await expect(today.locator('.centrum360Bar')).toHaveClass(/active/);
  });
}
