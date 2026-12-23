// WAWIS 15.25 — wszystkie główne listy na komputerze przy ekranie laptopa właściciela i dużej liczbie danych.
// Lekcja z 15.22: lista Kontrahentów nie przewijała się, a „Edytuj” chował się pod panelem szczegółów — od wersji
// 8.27, bo testy działały na dużym ekranie i kilku rekordach. Ten test dla każdej listy (jasny i ciemny tryb):
//  1) przewija kółkiem myszy (jak użytkownik) do ostatniego wiersza — nie programowo, bo scrollIntoView
//     przewija też kontenery bez paska przewijania i ukryłby błąd z 15.22;
//  2) ostatni wiersz jest widoczny i niczym nie zasłonięty;
//  3) każda komórka i każdy przycisk wiersza mieszczą się bez przewijania w bok, przyciski nie są ucięte
//     i dają się kliknąć (nic na nich nie leży).
import { expect, test } from '@playwright/test';
import { ADMIN, resetMockSupabase } from './mock-helpers.js';

const VIEWPORT = { width: 1536, height: 730 }; // 1080p ze skalą 125% i paskami przeglądarki (laptop właściciela)
const ROWS = 300;

function seedStore({ rows, now }) {
  window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
    store.mockDevicesRpcV2 = true;
    const cloneRows = (table, make) => {
      const list = store[table] || (store[table] = []);
      const base = list[0];
      for (let i = 0; i < rows; i += 1) list.push(make(base ? JSON.parse(JSON.stringify(base)) : {}, i));
    };
    // Długie, realistyczne treści — żeby wyszło ucinanie i zawijanie.
    cloneRows('jobs', (job, i) => Object.assign(job, {
      id: `laptop-job-${i}`, client: `Przedsiębiorstwo Usługowo-Handlowe Klient ${i}`, title: `Montaż ${i}`,
      city: 'Zawiercie', street: `Długa nazwa ulicy Kardynała Stefana Wyszyńskiego ${i}`,
      created_at: now, updated_at: now,
    }));
    cloneRows('contractors', (contractor, i) => Object.assign(contractor, {
      id: `laptop-contractor-${i}`, company_name: `Przedsiębiorstwo Usługowo-Handlowe Kontrahent ${i}`,
      email: `bardzo.dlugi.adres.email.kontrahenta.${i}@przyklad-firmy.pl`, phone: `600${String(100000 + i)}`,
      city: 'Zawiercie', street: `Długa nazwa ulicy ${i}`, created_at: now, updated_at: now,
    }));
    cloneRows('devices', (device, i) => Object.assign(device, {
      id: `laptop-device-${i}`, model: `Rotenso Imoto 3,5 kW jednostka ścienna ${i}`, serial_number: `SN-LAPTOP-${String(i).padStart(6, '0')}`,
      created_at: now, updated_at: now,
    }));
    cloneRows('service_requests', (request, i) => Object.assign(request, {
      id: `laptop-request-${i}`, created_at: now, message: `Nie chłodzi, z jednostki kapie woda — zgłoszenie ${i}.`,
    }));
    store.fuel_entries = Array.from({ length: rows }, (_, i) => ({
      id: `laptop-fuel-${i}`, vehicle_id: 'mock-fuel-vehicle-001', liters: 40 + (i % 20), odometer_km: 100000 + i * 50,
      fueled_at: new Date(Date.parse(now) - i * 3600_000).toISOString(), created_at: now, created_by: 'mock-admin-1',
      odometer_read_source: 'manual',
    }));
  });
}

async function loginAs(page, theme) {
  await page.setViewportSize(VIEWPORT);
  await resetMockSupabase(page);
  await page.evaluate(seedStore, { rows: ROWS, now: new Date().toISOString() });
  await page.locator('input[name="email"]').fill(ADMIN.email);
  await page.locator('input[name="password"]').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Zaloguj' }).click();
  // Motyw czytany przy starcie aplikacji — przełączamy przyciskiem w menu, jak użytkownik.
  if (theme === 'dark') {
    await page.getByRole('button', { name: /Tryb ciemny/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  }
}

// Każda lista: jak do niej wejść i co jest jej wierszem.
// knownProblems — problemy znalezione przy pierwszym uruchomieniu (17.12.2026), czekające na decyzję właściciela
// o układzie ekranu. Tylko te dokładnie opisane są przepuszczane; każdy inny problem = NO-GO. Gdy problem zniknie,
// test każe usunąć wpis (żeby wyjątek nie został na zawsze).
// 15.26 (wariant A): Montaże i Urządzenia bez wybranej pozycji mają listę na całą szerokość — bez znanych problemów.
const LISTS = [
  { name: 'Montaże', nav: 'Montaże', row: '.desktopJobsTable tbody tr', details: '.desktopJobsDetailsPane' },
  { name: 'Kontrahenci', nav: 'Kontrahenci', open: (page) => page.getByRole('button', { name: /Wszyscy kontrahenci/i }).click(), row: '.contractorsTable tbody tr' },
  { name: 'Urządzenia', nav: 'Serwisy', open: (page) => page.getByRole('button', { name: 'Katalog urządzeń' }).click(), row: '.devicesTable tbody tr', details: '.devicesSidePanel', clickInRow: '.devicesRowDetailsButton', close: 'Zamknij' },
  { name: 'Tankowania', nav: 'Tankowania', open: (page) => page.getByText('Wszystkie samochody', { exact: true }).first().click(), row: '.fuelHistoryList .fuelHistoryRow' },
  { name: 'Zgłoszenia', nav: 'Zgłoszenia', row: '[data-testid="service-request-row"]' },
];

function splitKnown(list, problems, seen) {
  const unexpected = [];
  for (const problem of problems) {
    const known = (list.knownProblems || []).find((item) => item.pattern.test(problem));
    if (known) seen.add(known);
    else unexpected.push(problem);
  }
  return unexpected;
}

/** Przewija kółkiem myszy nad listą, aż ostatni wiersz będzie w oknie (albo przewijanie przestanie działać). */
async function wheelToLastRow(page, rows) {
  const first = await rows.first().boundingBox();
  await page.mouse.move(first.x + Math.min(first.width / 2, 200), Math.min(first.y + first.height / 2, VIEWPORT.height - 20));
  let stalled = 0;
  let previous = null;
  for (let step = 0; step < 200 && stalled < 6; step += 1) {
    const box = await rows.last().boundingBox();
    if (box && box.y >= 0 && box.y + box.height <= VIEWPORT.height + 1) return true;
    await page.mouse.wheel(0, 700);
    await page.waitForTimeout(40);
    const after = await rows.last().boundingBox();
    stalled = previous && after && Math.abs(after.y - previous.y) < 1 ? stalled + 1 : 0;
    previous = after;
  }
  const box = await rows.last().boundingBox();
  return Boolean(box && box.y >= 0 && box.y + box.height <= VIEWPORT.height + 1);
}

/** Problemy z widocznością wiersza: ucięte komórki, ucięte albo zasłonięte przyciski. */
function rowProblems(row) {
  const problems = [];
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const clipRightOf = (el) => {
    let right = vw;
    for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.overflowX !== 'visible') {
        const rect = node.getBoundingClientRect();
        right = Math.min(right, rect.left + node.clientLeft + node.clientWidth);
      }
    }
    return right;
  };
  const center = row.getBoundingClientRect();
  const hit = document.elementFromPoint(Math.min(center.left + 40, vw - 2), center.top + center.height / 2);
  if (!hit || !row.contains(hit)) problems.push(`wiersz zasłonięty przez: ${hit?.className || hit?.tagName || 'nic'}`);
  const cells = row.matches('tr') ? [...row.children] : [row];
  for (const cell of cells) {
    const rect = cell.getBoundingClientRect();
    if (!rect.width) continue;
    const clip = clipRightOf(cell);
    if (rect.right > clip + 1) problems.push(`komórka „${cell.textContent.trim().slice(0, 30)}” wychodzi poza widoczny obszar o ${Math.round(rect.right - clip)} px`);
  }
  for (const button of row.querySelectorAll('button, a[role="button"]')) {
    const rect = button.getBoundingClientRect();
    if (!rect.width || getComputedStyle(button).visibility === 'hidden') continue;
    const label = button.textContent.trim().slice(0, 30) || button.getAttribute('aria-label') || 'przycisk';
    if (button.scrollWidth > button.clientWidth + 1) problems.push(`„${label}”: tekst ucięty (${button.scrollWidth} > ${button.clientWidth} px)`);
    const clip = clipRightOf(button);
    if (rect.right > clip + 1 || rect.left < 0) { problems.push(`„${label}”: poza widocznym obszarem`); continue; }
    if (rect.bottom > vh + 1 || rect.top < 0) continue; // wysoki wiersz — przycisk poza oknem, nie jest ucięty
    const target = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    if (!target || !(button === target || button.contains(target))) problems.push(`„${label}”: zasłonięty przez ${target?.className || target?.tagName || 'nic'}`);
  }
  return problems;
}

for (const theme of ['light', 'dark']) {
  for (const list of LISTS) {
    test(`15.25 laptop 1536×730 (${theme}): ${list.name} — przewijanie do końca, wiersze i przyciski w całości`, async ({ page }) => {
      test.setTimeout(90_000);
      await loginAs(page, theme);
      await page.getByRole('button', { name: new RegExp(`^${list.nav}$`) }).first().click();
      if (list.open) await list.open(page);
      const rows = page.locator(list.row);
      await expect(rows.first()).toBeVisible({ timeout: 20_000 });
      expect(await rows.count(), `${list.name}: za mało wierszy do sprawdzenia przewijania`).toBeGreaterThan(5);

      const seen = new Set();
      await rows.first().scrollIntoViewIfNeeded();
      const firstProblems = splitKnown(list, await rows.first().evaluate(rowProblems), seen);
      expect(firstProblems, `${list.name}: pierwszy wiersz`).toEqual([]);

      const reached = await wheelToLastRow(page, rows);
      expect(reached, `${list.name}: kółkiem myszy nie da się dojść do ostatniego wiersza`).toBe(true);
      const lastProblems = splitKnown(list, await rows.last().evaluate(rowProblems), seen);
      expect(lastProblems, `${list.name}: ostatni wiersz`).toEqual([]);
      if (list.details) {
        // Wariant A: lista bez wybranej pozycji na całą szerokość, szczegóły dopiero po kliknięciu.
        await expect(page.locator(list.details)).toHaveCount(0);
        const target = list.clickInRow ? rows.first().locator(list.clickInRow) : rows.first().locator('td').first();
        await rows.first().scrollIntoViewIfNeeded();
        await target.click();
        await expect(page.locator(list.details).first()).toBeVisible();
        if (list.close) {
          await page.locator(list.details).getByRole('button', { name: list.close, exact: true }).first().click();
          await expect(page.locator(list.details)).toHaveCount(0);
        }
      }
      for (const known of list.knownProblems || []) {
        expect(seen.has(known), `${list.name}: znany problem „${known.reason}” już nie występuje — usuń wpis z knownProblems`).toBe(true);
      }
    });
  }
}
