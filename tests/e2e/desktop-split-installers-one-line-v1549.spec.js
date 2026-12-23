// WAWIS 15.49 (zgłoszenia właściciela 23.12.2026) — lista obok otwartego montażu: monterzy zawsze w jednej linii
// (kosztem nazwy klienta), a licznik w Tabliczkach na wysokości kropki, także przy czcionce Windows (Bahnschrift),
// której cyfry leżą wyżej niż środek wiersza. W CI tej czcionki nie ma, więc test podstawia taką samą metrykę.
import { expect, test } from '@playwright/test';
import { ADMIN, resetMockSupabase } from './mock-helpers.js';

const CREWS = [2, 3, 4];

async function open(page, { width, height, filter }) {
  await page.setViewportSize({ width, height });
  await resetMockSupabase(page);
  await page.evaluate((crews) => {
    window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      const base = store.jobs.find((item) => item.id === 'mock-job-003');
      const person = store.profiles.find((item) => item.role !== 'Administrator') || store.profiles[0];
      const ids = [1, 2, 3, 4].map((n) => {
        const id = `mock-ekipa-${n}`;
        store.profiles.push({ ...person, id, full_name: `Monter Próbny${n}`, email: `ekipa${n}@example.test` });
        return id;
      });
      for (const status of ['Zakończone', 'W trakcie']) {
        for (const size of crews) store.jobs.push({ ...base, id: `mock-1549-${status === 'Zakończone' ? 'z' : 't'}-${size}`, status, vat_invoice_issued: false, client: `Przykładowa Spółka z Ograniczoną Odpowiedzialnością ${size}`, installer_ids: ids.slice(0, size), main_technician_id: ids[0] });
      }
    });
  }, CREWS);
  await page.locator('input[name="email"]').fill(ADMIN.email);
  await page.locator('input[name="password"]').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Zaloguj' }).click();
  await page.addStyleTag({ content: '@font-face{font-family:"Bahnschrift";src:local("Inter"),local("Liberation Sans"),local("DejaVu Sans"),local("Arial");font-weight:100 900;ascent-override:75%;descent-override:45%;line-gap-override:0%}' });
  await page.getByRole('button', { name: /^Montaże$/ }).click();
  await page.getByRole('button', { name: new RegExp(`^${filter}:`) }).click();
  await page.getByRole('table').getByText('Przykładowa Spółka z Ograniczoną Odpowiedzialnością 3', { exact: true }).click();
  await expect(page.locator('.desktopJobsDetailsPane')).toBeVisible();
}

for (const view of [
  { width: 1920, height: 1000, filter: 'Zakończone' },
  { width: 1920, height: 1000, filter: 'W trakcie' },
  { width: 1536, height: 715, filter: 'W trakcie' },
  { width: 1366, height: 768, filter: 'W trakcie' },
]) {
  test(`15.49 ${view.filter} ${view.width}×${view.height}: monterzy w jednej linii, licznik równo z kropką`, async ({ page }) => {
    await open(page, view);
    await page.screenshot({ path: test.info().outputPath('lista.png') });
    const result = await page.locator('.desktopJobsTable').evaluate((el) => {
      const problems = [];
      const crews = [];
      const pane = document.querySelector('.desktopJobsListPane').getBoundingClientRect();
      if (el.getBoundingClientRect().right > pane.right + 1) problems.push('tabela szersza niż lista');
      for (const row of el.querySelectorAll('tbody tr')) {
        const cellNode = row.querySelector('td[data-column="installer"]');
        const cell = cellNode.getBoundingClientRect();
        const badges = [...cellNode.querySelectorAll('.initialBadge')].map((node) => node.getBoundingClientRect());
        if (!badges.length) continue;
        crews.push(badges.length);
        if (Math.max(...badges.map((r) => r.top)) - Math.min(...badges.map((r) => r.top)) > 0.5) problems.push(`${badges.length} monterów w kilku liniach`);
        if (badges.some((r) => r.left < cell.left - 0.5 || r.right > cell.right + 0.5)) problems.push(`${badges.length} monterów: kółko poza kolumną`);
        if (badges.some((r) => Math.abs(r.width - 30) > 0.5)) problems.push('zmieniony rozmiar kółka');
        for (let i = 1; i < badges.length; i += 1) if (badges[i].left - badges[i - 1].left < 24) problems.push(`${badges.length} monterów: inicjały zasłonięte`);
        const client = row.querySelector('td[data-column="client"]').getBoundingClientRect();
        if (client.width < 131) problems.push(`nazwa klienta ma tylko ${Math.round(client.width)} px`);
        const badge = row.querySelector('.desktopNameplateSummaryBadge');
        const count = badge?.querySelector('small');
        if (count) {
          const middle = (r) => r.top + r.height / 2;
          const box = count.getBoundingClientRect();
          const size = parseFloat(getComputedStyle(count).fontSize);
          if (box.height > size * 0.8) problems.push('pudełko licznika obejmuje puste miejsce czcionki');
          if (Math.abs(middle(box) - middle(badge.querySelector('.desktopNameplateSummaryDot').getBoundingClientRect())) > 0.6) problems.push('licznik nie na wysokości kropki');
          if (Math.abs(middle(box) - middle(badge.getBoundingClientRect())) > 0.6) problems.push('licznik nie na środku etykiety');
        }
      }
      return { problems, crews: [...new Set(crews)].sort() };
    });
    expect(result.problems).toEqual([]);
    expect(result.crews).toEqual(expect.arrayContaining(CREWS));
  });
}
