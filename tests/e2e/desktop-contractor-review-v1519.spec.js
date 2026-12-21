import { expect, test } from '@playwright/test';
import { ADMIN, resetMockSupabase } from './mock-helpers.js';

// WAWIS 15.19 — Kontrahenci: bez importu/eksportu XLSX, w ich miejscu „Do poprawienia” (prośba właściciela 16.12.2026).
// Pełny przepływ: przycisk → lista → edycja i powrót → „To nie duplikat” → „Połącz” (urządzenie przechodzi, duplikat znika).
// 15.20: atrapa odmawia bezpośredniego odczytu `service_requests` jak produkcja; po połączeniu karta „Po połączeniu”.

const now = '2026-12-16T12:00:00.000Z';
const contractor = (id, patch) => ({
  id, company_name: id, contact_person: '', phone: '', email: '', city: '42-400 Zawiercie', street: 'Testowa 1',
  addresses: [], notes: '', nip: '', is_active: true, created_at: now, updated_at: now, ...patch,
});

async function seed(page) {
  await page.evaluate((rows) => {
    window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      store.contractors.push(...rows.contractors);
      store.devices.push(...rows.devices);
    });
  }, {
    contractors: [
      contractor('rev-wzorek-1', { company_name: 'WZOREK ADAM 1519', phone: '500100701', street: 'Debowa 41' }),
      contractor('rev-wzorek-2', { company_name: 'ADAM WZOREK 1519', phone: '500 100 701', street: 'Ul.dębowa 41', email: 'wzorek1519@example.pl' }),
      contractor('rev-family-1', { company_name: 'SZYMON RODZINNY 1519', phone: '502100709' }),
      contractor('rev-family-2', { company_name: 'RODFARM MARTA 1519', phone: '502100709' }),
      contractor('rev-email', { company_name: 'Artur Próbny 1519', phone: '501000001', email: 'artur probny@example.pl' }),
      contractor('rev-street', { company_name: 'Przykładowa 3', street: 'Przykładowa 3', phone: '609100705' }),
      // 15.20: pusta karta-duplikat do „Usuń” (literówka w nazwie, ten sam numer).
      contractor('rev-stal-1', { company_name: 'JAN STALOWSKI 1519', phone: '511100710', street: 'Polanka 21A' }),
      contractor('rev-stal-2', { company_name: 'JAN STOLOWSKI 1519', phone: '511100710', street: 'Polanka 21a' }),
    ],
    devices: [
      { id: 'rev-device-1', contractor_id: 'rev-wzorek-2', model: 'Rotenso 1519', serial_number: 'R1519', installation_date: '2023-01-26', status: 'aktywne', source_job_id: null, source_kind: 'manual_import', created_at: now, updated_at: now },
      { id: 'rev-device-2', contractor_id: 'rev-stal-1', model: 'Rotenso 1520', serial_number: 'R1520', installation_date: '2024-08-06', status: 'aktywne', source_job_id: null, source_kind: 'manual_import', created_at: now, updated_at: now },
    ],
  });
}

async function loginOnCurrentPage(page) {
  await page.locator('input[name="email"]').fill(ADMIN.email);
  await page.locator('input[name="password"]').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Zaloguj' }).click();
}

async function expectClickable(locator) {
  const hit = await locator.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    const top = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return Boolean(top && (top === el || el.contains(top)));
  });
  expect(hit, 'element nie jest zasłonięty').toBe(true);
}

test.describe('desktop 15.19: Kontrahenci — Do poprawienia', () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test('lista, edycja z powrotem, „To nie duplikat” i łączenie', async ({ page }, testInfo) => {
    const dialogs = [];
    page.on('dialog', async (dialog) => { dialogs.push(dialog.message()); await dialog.accept(); });
    await resetMockSupabase(page);
    await seed(page);
    await loginOnCurrentPage(page);

    await page.locator('.adminDesktopNavItem', { hasText: /^Kontrahenci$/ }).click();
    await expect(page.getByRole('heading', { name: 'Kontrahenci', exact: true })).toBeVisible();
    // Import i eksport XLSX usunięte.
    await expect(page.getByRole('button', { name: /Import XLSX|Export XLSX/ })).toHaveCount(0);

    const reviewButton = page.getByTestId('contractors-review-button');
    await expect(reviewButton).toContainText('Do poprawienia');
    await expect(reviewButton.locator('strong')).toHaveText('5');
    await expectClickable(reviewButton);
    await reviewButton.click();

    const panel = page.getByTestId('contractor-review-panel');
    await expect(panel).toBeVisible();
    await expect(page.getByTestId('contractor-review-tab-duplicate')).toContainText('3');
    await expect(page.getByTestId('contractor-review-tab-bad_email')).toContainText('1');
    await expect(page.getByTestId('contractor-review-tab-name_is_address')).toContainText('1');
    const groups = page.getByTestId('contractor-review-group');
    await expect(groups).toHaveCount(3);
    await expect(groups.filter({ hasText: 'ADAM WZOREK 1519' })).toContainText('1 urządzenie');
    await page.screenshot({ path: testInfo.outputPath('do-poprawienia.png') });
    expect(await panel.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);

    // Edycja błędnego e-maila i powrót do „Do poprawienia”.
    await page.getByTestId('contractor-review-tab-bad_email').click();
    const emailRow = page.getByTestId('contractor-review-row').filter({ hasText: 'Artur Próbny 1519' });
    await expect(emailRow).toContainText('artur probny@example.pl');
    await emailRow.getByRole('button', { name: 'Edytuj' }).click();
    await page.getByPlaceholder('adres@email.pl').fill('artur.probny@example.pl');
    await page.getByRole('button', { name: 'Zapisz kontrahenta' }).click();
    await expect(panel).toBeVisible();
    await expect(page.getByTestId('contractor-review-tab-bad_email')).toContainText('0');
    await expect(reviewButton.locator('strong')).toHaveText('4');

    // 15.20: „Usuń” — pusta karta z literówką znika; karta z urządzeniem ma „Usuń” zablokowane.
    await page.getByTestId('contractor-review-tab-duplicate').click();
    const stalGroup = groups.filter({ hasText: 'JAN STOLOWSKI 1519' });
    const usedRow = stalGroup.locator('.contractorReviewMember').filter({ hasText: 'JAN STALOWSKI 1519' });
    const emptyRow = stalGroup.locator('.contractorReviewMember').filter({ hasText: 'JAN STOLOWSKI 1519' });
    await expect(usedRow.getByTestId('contractor-review-delete')).toBeDisabled();
    const deleteButton = emptyRow.getByTestId('contractor-review-delete');
    await expect(deleteButton).toBeEnabled();
    await expectClickable(deleteButton);
    await deleteButton.click();
    await expect(page.getByText('Usunięto kartę „JAN STOLOWSKI 1519”.')).toBeVisible();
    await expect(groups.filter({ hasText: 'JAN STALOWSKI 1519' })).toHaveCount(0);
    await expect(groups).toHaveCount(2);
    expect(dialogs.some((text) => text.includes('Usunąć kartę „JAN STOLOWSKI 1519”'))).toBe(true);

    // „To nie duplikat” — rodzina z jednym numerem.
    await page.getByTestId('contractor-review-tab-duplicate').click();
    await groups.filter({ hasText: 'SZYMON RODZINNY 1519' }).getByRole('button', { name: 'To nie duplikat' }).click();
    await expect(groups).toHaveCount(1);
    await expect(page.getByTestId('contractor-review-tab-duplicate')).toContainText('1');

    // Łączenie: zostaje „WZOREK ADAM 1519”, urządzenie i e-mail przechodzą z duplikatu, duplikat znika.
    const wzorekGroup = groups.filter({ hasText: 'WZOREK ADAM 1519' });
    const keepRow = wzorekGroup.locator('.contractorReviewMember').filter({ hasText: 'WZOREK ADAM 1519' }).filter({ hasNotText: 'ADAM WZOREK 1519' });
    const mergeButton = keepRow.getByRole('button', { name: 'Zostaw tę, połącz resztę' });
    await expect(mergeButton).toBeEnabled();
    await expectClickable(mergeButton);
    await mergeButton.click();
    await expect(page.getByText('Połączono z kartą „WZOREK ADAM 1519”', { exact: false })).toBeVisible();
    await expect(groups).toHaveCount(0);
    // 15.20: po połączeniu karta z aktualnymi danymi klienta, który został (prośba właściciela).
    const mergeResult = page.getByTestId('contractor-review-merge-result');
    await expect(mergeResult).toBeVisible();
    await expect(mergeResult).toContainText('Po połączeniu');
    await expect(mergeResult).toContainText('WZOREK ADAM 1519');
    await expect(mergeResult).toContainText('wzorek1519@example.pl');
    await expect(mergeResult).toContainText('500100701');
    await expect(mergeResult).toContainText('1 urządzenie, 0 montaży, 0 wycen');
    await expect(mergeResult).toContainText('uzupełniono: e-mail');
    // 15.21: adres duplikatu dopisany do karty, która została (jeden numer, dwa adresy).
    await expect(mergeResult).toContainText('dopisano 1 adres');
    await expect(mergeResult).toContainText('Adresy');
    await expect(mergeResult).toContainText('Debowa 41');
    await expect(mergeResult).toContainText('ADAM WZOREK 1519: 42-400 Zawiercie, Ul.dębowa 41');
    await expect(mergeResult).toContainText('Teraz przy tej karcie');
    await expect(mergeResult).toContainText('1 urządzenie');
    await expect(page.getByText(/permission denied/i)).toHaveCount(0);
    await page.screenshot({ path: testInfo.outputPath('po-polaczeniu.png') });
    await expect(page.getByTestId('contractor-review-empty')).toBeVisible();
    expect(dialogs.some((text) => text.includes('Zostaje karta „WZOREK ADAM 1519”'))).toBe(true);

    // Atrap może być kilka (komputer i moduły współdzielone) — odczyt z tej, w której zapisała aplikacja (ma kartę WZOREK).
    const store = await page.evaluate(() => {
      let found = null;
      window.__KLIMA_MOCK_SUPABASE__.mutate((candidate) => {
        if (candidate.contractors.some((row) => row.id === 'rev-wzorek-1')) found = JSON.parse(JSON.stringify(candidate));
      });
      return found;
    });
    expect(store.contractors.some((row) => row.id === 'rev-wzorek-2')).toBe(false);
    expect(store.devices.find((row) => row.id === 'rev-device-1').contractor_id).toBe('rev-wzorek-1');
    expect(store.contractors.find((row) => row.id === 'rev-wzorek-1').email).toBe('wzorek1519@example.pl');
    expect(store.contractors.find((row) => row.id === 'rev-wzorek-1').addresses.map((row) => row.street)).toEqual(['Debowa 41', 'Ul.dębowa 41']);
    expect(store.contractors.find((row) => row.id === 'rev-wzorek-1').notes).toContain('Połączono z kartą „ADAM WZOREK 1519”');
    expect(store.contractors.some((row) => row.id === 'rev-stal-2')).toBe(false);
    expect(store.contractors.some((row) => row.id === 'rev-stal-1')).toBe(true);
    expect(store.devices.find((row) => row.id === 'rev-device-2').contractor_id).toBe('rev-stal-1');

    // „Pokaż kartę klienta” — lista kontrahentów z tą kartą.
    const showCard = mergeResult.getByRole('button', { name: 'Pokaż kartę klienta' });
    await expectClickable(showCard);
    await showCard.click();
    await expect(page.getByRole('heading', { name: 'Wszyscy kontrahenci' })).toBeVisible();
    await expect(page.locator('.contractorsTable').getByText('WZOREK ADAM 1519')).toBeVisible();

    // „To nie duplikat” zostaje po ponownym otwarciu modułu (ta przeglądarka).
    await page.locator('.adminDesktopNavItem', { hasText: /^Centrum 360$/ }).click();
    await page.locator('.adminDesktopNavItem', { hasText: /^Kontrahenci$/ }).click();
    await page.getByTestId('contractors-review-button').click();
    await expect(page.getByTestId('contractor-review-tab-duplicate')).toContainText('0');
    await expect(page.getByTestId('contractor-review-tab-name_is_address')).toContainText('1');
  });
});
