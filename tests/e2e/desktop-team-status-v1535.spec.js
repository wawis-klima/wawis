// WAWIS 15.35 (audyt 17.12.2026, decyzja właściciela 18.12.2026) — karta „Zespół” w Centrum 360.
// Przypadek z audytu: Krystian ma aktywną subskrypcję PUSH, serwer wysłał 12 powiadomień, telefon nie wyświetlił
// żadnego — problem był niewidoczny przez dwa miesiące. Karta pokazuje go na czerwono od razu.
// RED na 15.34: w Centrum 360 nie ma karty „Zespół”.
import { expect, test } from '@playwright/test';
import { ADMIN, login } from './mock-helpers.js';

const DAY = 24 * 60 * 60 * 1000;

function teamRows(now) {
  const iso = (days) => new Date(now - days * DAY).toISOString();
  return [
    { user_id: 'u-krystian', full_name: 'Krystian Serwisant', role: 'Pracownik', phone_version: '15.08', phone_seen_at: iso(9), queue_pending: null, queue_errors: null, last_activity_at: iso(9), push_active_subscriptions: 1, push_sent_30d: 12, push_displayed_30d: 0, nameplate_issues_7d: 0 },
    { user_id: 'u-michal', full_name: 'Michał Instalator', role: 'Pracownik', phone_version: '15.16', phone_seen_at: iso(2), queue_pending: 2, queue_errors: 0, last_activity_at: iso(2), push_active_subscriptions: 2, push_sent_30d: 13, push_displayed_30d: 12, nameplate_issues_7d: 1 },
    { user_id: 'u-pawel', full_name: 'Paweł Technik', role: 'Pracownik', phone_version: '99.99', phone_seen_at: iso(0.1), queue_pending: 0, queue_errors: 0, last_activity_at: iso(0.1), push_active_subscriptions: 1, push_sent_30d: 14, push_displayed_30d: 14, nameplate_issues_7d: 0 },
  ];
}

async function openCentrum(page, { width = 1536, height = 715, dark = false, rows = null, error = '' } = {}) {
  await page.setViewportSize({ width, height });
  await login(page, ADMIN);
  if (dark) {
    await page.getByRole('button', { name: /Tryb ciemny/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  }
  await page.evaluate(({ rows: mockRows, error: mockError }) => {
    window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      store.mockTeamStatusRows = mockRows;
      store.mockTeamStatusError = mockError;
    });
  }, { rows, error });
  await page.locator('.adminDesktopNav').getByRole('button', { name: 'Centrum 360' }).click();
  const panel = page.getByTestId('center360-team');
  await expect(panel).toBeVisible();
  await panel.getByRole('button', { name: 'Odśwież' }).click();
  return panel;
}

for (const view of [{ width: 1536, height: 715, dark: false }, { width: 1366, height: 768, dark: true }]) {
  test(`15.35 karta „Zespół” ${view.width}×${view.height}${view.dark ? ' (ciemny)' : ''}: PUSH 0/12 na czerwono, starsza wersja, kolejka zdjęć`, async ({ page }) => {
    const now = Date.now();
    const panel = await openCentrum(page, { ...view, rows: teamRows(now) });
    const rows = panel.getByTestId('center360-team-row');
    await expect(rows).toHaveCount(3);
    await expect(panel).toContainText('Do sprawdzenia: 2 z 3');

    const krystian = rows.filter({ hasText: 'Krystian Serwisant' });
    const push = krystian.locator('td[data-column="push"] .teamStatusChip');
    await expect(push).toHaveText('Nie wyświetlają się (0/12)');
    await expect(push).toHaveAttribute('data-tone', 'bad');
    await expect(push).toHaveAttribute('title', /żadne się nie wyświetliło/);
    await expect(krystian).toHaveClass(/teamStatusRowCritical/);
    await expect(krystian.locator('td[data-column="version"] .teamStatusChip')).toHaveText('15.08 (starsza)');
    await expect(krystian.locator('td[data-column="queue"] .teamStatusChip')).toHaveText('—');

    const michal = rows.filter({ hasText: 'Michał Instalator' });
    await expect(michal.locator('td[data-column="queue"] .teamStatusChip')).toHaveText('2 czeka');
    await expect(michal.locator('td[data-column="push"] .teamStatusChip')).toHaveAttribute('data-tone', 'ok');
    await expect(michal.locator('td[data-column="nameplates"] .teamStatusChip')).toHaveAttribute('data-tone', 'warn');

    const pawel = rows.filter({ hasText: 'Paweł Technik' });
    await expect(pawel.locator('td[data-column="queue"] .teamStatusChip')).toHaveText('Pusta');
    await expect(pawel).not.toHaveClass(/teamStatusRowCritical/);

    // Geometria: karta mieści się bez poziomego przewijania strony i tabeli; żółty i czerwony różnią się od zielonego.
    await krystian.locator('td[data-column="push"] .teamStatusChip').scrollIntoViewIfNeeded();
    const geometry = await page.evaluate(() => {
      const wrap = document.querySelector('.teamStatusTableWrap');
      const chip = (tone) => getComputedStyle(document.querySelector(`.teamStatusChip-${tone}`)).backgroundColor;
      const pushChip = document.querySelector('[data-testid="center360-team-row"] td[data-column="push"] .teamStatusChip');
      const box = pushChip.getBoundingClientRect();
      const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      return {
        pageScroll: document.documentElement.scrollWidth > window.innerWidth,
        tableScroll: wrap.scrollWidth > wrap.clientWidth + 1,
        colors: new Set([chip('ok'), chip('warn'), chip('bad')]).size,
        chipVisible: Boolean(hit && pushChip.contains(hit)),
      };
    });
    expect(geometry.chipVisible, 'czerwony stan PUSH widoczny na wierzchu (hit-test)').toBe(true);
    expect(geometry.pageScroll, 'bez poziomego przewijania strony').toBe(false);
    expect(geometry.tableScroll, 'tabela mieści się w karcie').toBe(false);
    expect(geometry.colors, 'trzy różne kolory stanów').toBe(3);
  });
}

test('15.35 karta „Zespół”: błąd odczytu to komunikat, nie „Wszystko w porządku”; „Odśwież” ponawia', async ({ page }) => {
  const panel = await openCentrum(page, { rows: null, error: 'connection reset' });
  await expect(panel.getByRole('alert')).toContainText('Nie udało się odczytać stanu zespołu');
  await expect(panel).not.toContainText('Wszystko w porządku');
  await expect(panel.getByTestId('center360-team-row')).toHaveCount(0);

  await page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => { store.mockTeamStatusError = ''; store.mockTeamStatusRows = null; }));
  await panel.getByRole('button', { name: 'Odśwież' }).click();
  await expect(panel.getByRole('alert')).toHaveCount(0);
  await expect(panel.getByTestId('center360-team-row')).not.toHaveCount(0);
});
