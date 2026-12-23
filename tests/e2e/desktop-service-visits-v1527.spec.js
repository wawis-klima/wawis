// WAWIS 15.27 — panel „Przeglądy serwisowe” (Serwisy) przechodzi przez atrapę z tymi samymi zasadami co
// funkcje produkcji. Wcześniej (stan 17.12.2026) atrapa nie znała żadnej z 11 funkcji wizyt serwisowych, więc
// ten panel był sprawdzany tylko testami logiki, bez przejścia przez ekrany.
import { expect, test } from '@playwright/test';
import { ADMIN, resetMockSupabase } from './mock-helpers.js';

async function openServicePanel(page) {
  await resetMockSupabase(page);
  await page.locator('input[name="email"]').fill(ADMIN.email);
  await page.locator('input[name="password"]').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Zaloguj' }).click();
  await page.getByRole('button', { name: /^Serwisy$/ }).first().click();
  await page.getByRole('button', { name: 'Przeglądy serwisowe' }).click();
  await expect(page.getByLabel('Serwisy — administrator')).toBeVisible();
  await page.locator('.serviceAdminNav').getByRole('button', { name: 'Szukaj', exact: true }).click(); // 15.51: moduł zaczyna się od „Po SMS”
}

// Aplikacja na komputerze ładuje obie atrapy (komputer i telefon); `mutate` trafia do obu. Panel serwisu na komputerze
// używa atrapy komputerowej — rozpoznajemy ją po tabeli wycen (atrapa telefonu jej nie ma).
const visitsInStore = (page) => page.evaluate(() => {
  let found = null;
  window.__KLIMA_MOCK_SUPABASE__.mutate((store) => { if (Array.isArray(store.quotes)) found = JSON.parse(JSON.stringify({ visits: store.service_visits || [], items: store.service_visit_devices || [] })); });
  return found || { visits: [], items: [] };
});

test('15.27 komputer: przegląd serwisowy — wyszukanie, umówienie, zmiana terminu, odwołanie, kosz i przywrócenie', async ({ page }) => {
  await openServicePanel(page);
  const panel = page.getByLabel('Serwisy — administrator');
  const dialogs = [];
  page.on('dialog', async (dialog) => { dialogs.push(dialog.message()); await dialog.accept(); });

  // Wyszukiwarka (service_visit_admin_search) — po nazwie klienta.
  await panel.getByLabel('Wyszukaj urządzenie lub klienta').fill('Testowy A');
  const clientRow = panel.locator('.serviceAdminClientRow', { hasText: 'Klient Testowy A' });
  await expect(clientRow).toBeVisible();
  await expect(clientRow).toContainText('Pasujące urządzenia: 1');
  await clientRow.click();
  await expect(panel.getByText('Urządzenia klienta (1)')).toBeVisible();

  // Umówienie (service_visit_admin_create).
  await panel.getByRole('button', { name: 'Zaplanuj przegląd' }).click();
  const deviceBox = panel.locator('.serviceAdminCheck', { hasText: 'Daikin Mock 3.5 kW' }).locator('input[type="checkbox"]');
  if (!(await deviceBox.isChecked())) await deviceBox.check();
  await panel.getByLabel('Data').first().fill('2027-01-15');
  await panel.getByLabel('Godzina').first().fill('09:30');
  await panel.getByPlaceholder('Ustalenia z rozmowy telefonicznej…').fill('Klient prosi o telefon przed przyjazdem.');
  await panel.getByRole('button', { name: 'Zapisz umówiony przegląd' }).click();
  await expect.poll(async () => (await visitsInStore(page)).visits.length).toBe(1);
  let state = await visitsInStore(page);
  expect(state.visits[0]).toMatchObject({ contractor_id: 'mock-contractor-001', scheduled_date: '2027-01-15', status: 'zaplanowany', deleted_at: null });
  expect(state.items.map((item) => item.device_id)).toEqual(['mock-device-001']);

  // Lista „Zaplanowane” (odczyt z dołączonym klientem i urządzeniami).
  await panel.getByRole('button', { name: 'Zaplanowane', exact: true }).click();
  const visitRow = panel.locator('.serviceAdminVisitRow', { hasText: 'Klient Testowy A' });
  await expect(visitRow).toContainText('15.01.2027');
  await expect(visitRow).toContainText('1 urządzeń');
  await visitRow.click();
  await expect(panel.getByText('Status: Zaplanowany, bez przydziału')).toBeVisible();

  // Zmiana terminu i uwag (UPDATE tylko dozwolonych kolumn — jak uprawnienia produkcji).
  await panel.getByLabel('Data').first().fill('2027-01-20');
  await panel.locator('form textarea').first().fill('Nowy termin uzgodniony telefonicznie.');
  await panel.getByRole('button', { name: 'Zapisz zmiany' }).click();
  await expect(panel.getByText('Zmiany terminu i przydziału zapisano.')).toBeVisible();
  state = await visitsInStore(page);
  expect(state.visits[0]).toMatchObject({ scheduled_date: '2027-01-20', notes: 'Nowy termin uzgodniony telefonicznie.' });

  // Odwołanie (service_visit_admin_cancel).
  await panel.getByRole('button', { name: 'Odwołaj wizytę' }).click();
  await expect(panel.getByText('Wizyta została odwołana.')).toBeVisible();
  await expect(panel.getByText(/Status: Odwołany/)).toBeVisible();
  expect((await visitsInStore(page)).visits[0].status).toBe('odwolany');

  // Kosz i przywrócenie (service_visit_admin_trash / _restore).
  await panel.getByRole('button', { name: 'Usuń serwis' }).click();
  await expect(panel.getByText('Przegląd przeniesiony do kosza. Możesz go przywrócić.')).toBeVisible();
  expect((await visitsInStore(page)).visits[0].deleted_at).not.toBeNull();
  await panel.getByRole('button', { name: 'Kosz', exact: true }).click();
  const trashed = panel.locator('.serviceAdminVisitRow', { hasText: 'Klient Testowy A' });
  await expect(trashed).toBeVisible();
  await trashed.click();
  await panel.getByRole('button', { name: 'Przywróć serwis z kosza' }).click();
  await expect.poll(async () => (await visitsInStore(page)).visits[0].deleted_at).toBeNull();
  expect(dialogs.some((text) => text.includes('Odwołać tę umówioną wizytę'))).toBe(true);
  expect(dialogs.some((text) => text.includes('do kosza'))).toBe(true);
});

test('15.27 komputer: wykonanie przeglądu — wynik urządzenia, oczekiwanie na podpis, podpis i protokół PDF', async ({ page }) => {
  await openServicePanel(page);
  // Umówiona wizyta przygotowana w atrapie (te same pola co po service_visit_admin_create).
  await page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
    if (!Array.isArray(store.quotes)) return; // tylko atrapa komputerowa
    const now = new Date().toISOString();
    store.service_visits = [{ id: 'mock-visit-exec', create_operation_id: 'op-exec', contractor_id: 'mock-contractor-002', scheduled_date: '2027-01-10', scheduled_time: '10:00', notes: '', status: 'zaplanowany', primary_technician_id: null, additional_technician_ids: [], deleted_at: null, deleted_by: null, purge_started_at: null, performed_at: null, completed_at: null, created_at: now, updated_at: now }];
    store.service_visit_devices = [{ id: 'mock-visit-exec-item-1', service_visit_id: 'mock-visit-exec', device_id: 'mock-device-002', device_ref_id: 'mock-device-002', model_snapshot: 'Mitsubishi Mock 2.5 kW', serial_snapshot: 'MOCK-MIT-002', installation_date_snapshot: '2026-05-05', result: null, checklist: {}, notes: '', performed_at: null, performed_by: null }];
  }));
  const panel = page.getByLabel('Serwisy — administrator');
  const dialogs = [];
  page.on('dialog', async (dialog) => { dialogs.push(dialog.message()); await dialog.accept(); });
  await panel.getByRole('button', { name: 'Zaplanowane', exact: true }).click();
  await panel.locator('.serviceAdminVisitRow', { hasText: 'Klient Testowy B' }).click();
  await panel.getByRole('button', { name: 'Wykonaj przegląd' }).click();

  const execution = page.getByLabel('Wykonanie przeglądu');
  await expect(execution.getByText('Zapisano wyniki: 0 z 1 urządzeń')).toBeVisible();
  const device = execution.locator('.serviceAdminCard', { hasText: 'Urządzenie 1 — Mitsubishi Mock 2.5 kW' });
  // Bez czynności wyniku nie da się zapisać (jak walidacja funkcji bazy).
  await device.getByText('Sprawne, bez zastrzeżeń').click();
  await expect(device.getByRole('button', { name: 'Zapisz wynik urządzenia' })).toBeDisabled();
  await device.locator('.serviceAdminCheck input[type="checkbox"]').first().check();
  await device.getByRole('button', { name: 'Zapisz wynik urządzenia' }).click();
  await expect(execution.getByText('Zapisano wyniki: 1 z 1 urządzeń')).toBeVisible();

  await execution.getByRole('button', { name: 'Zapisz — oczekuje na podpis klienta' }).click();
  await expect.poll(() => page.evaluate(() => {
    let status = null;
    window.__KLIMA_MOCK_SUPABASE__.mutate((store) => { const visit = Array.isArray(store.quotes) && (store.service_visits || []).find((v) => v.id === 'mock-visit-exec'); if (visit) status = visit.status; });
    return status;
  })).toBe('oczekuje_na_podpis');

  // Podpis klienta na polu podpisu.
  await execution.getByRole('button', { name: /Zrób podpis/ }).click();
  const canvas = page.getByLabel('Pole podpisu klienta');
  const box = await canvas.boundingBox();
  await page.mouse.move(box.x + 40, box.y + box.height / 2);
  await page.mouse.down();
  for (let step = 1; step <= 12; step += 1) await page.mouse.move(box.x + 40 + step * 18, box.y + box.height / 2 + (step % 2 ? 14 : -14));
  await page.mouse.up();
  await page.getByRole('button', { name: 'Zatwierdź podpis' }).click();
  await expect(execution.getByText('✓ Podpis klienta został zatwierdzony.')).toBeVisible();

  await execution.getByRole('button', { name: 'Zakończ przegląd i zapisz PDF' }).click();
  await expect(execution.getByText('Podpisany protokół PDF')).toBeVisible({ timeout: 30_000 });
  const done = await page.evaluate(() => {
    let found = null;
    window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      const visit = Array.isArray(store.quotes) && (store.service_visits || []).find((v) => v.id === 'mock-visit-exec');
      if (visit) found = { status: visit.status, protocols: (store.service_visit_protocols || []).filter((p) => p.service_visit_id === visit.id).map((p) => ({ pdf: p.storage_path, size: p.file_size_bytes, items: p.signed_snapshot?.items?.length })) };
    });
    return found;
  });
  expect(done.status).toBe('wykonany');
  expect(done.protocols).toHaveLength(1);
  expect(done.protocols[0].pdf).toMatch(/^mock-visit-exec\/pdf\//);
  expect(done.protocols[0].size).toBeGreaterThan(0);
  expect(done.protocols[0].items).toBe(1);
});
