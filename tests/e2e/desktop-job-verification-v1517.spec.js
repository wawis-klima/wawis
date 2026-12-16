import { expect, test } from '@playwright/test';
import { ADMIN, WORKER, resetMockSupabase } from './mock-helpers.js';

// WAWIS 15.17 — „Kontrola montaży” (prośba właściciela 16.12.2026 po audycie: 18 zakończonych montaży bez urządzenia,
// montaż bez daty montażu; 15.18: bez zakładki protokołów — decyzja właściciela). Pełny przepływ: Centrum 360 → lista z bazy → filtr → klik → montaż otwarty.
// Bez nowej pozycji w menu bocznym — menu ma się mieścić bez przewijania (decyzja 14.92, test desktop-sidebar-fit-v1492).

const completed = (id, patch) => ({
  id,
  title: `Montaż ${id}`,
  client: `Klient ${id}`,
  phone: '600100200',
  city: 'Zawiercie',
  street: 'Kontrolna 1',
  status: 'Zakończone',
  installation_date: '2026-11-20',
  device_model: null,
  device_serial_number: null,
  created_at: '2026-11-20T08:00:00.000Z',
  completed_at: '2026-11-20T12:00:00.000Z',
  contractor_id: 'mock-contractor-001',
  sms_consent: true,
  sms_reminder_enabled: true,
  ...patch,
});

async function seedVerificationJobs(page) {
  await page.evaluate((jobs) => {
    window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      store.jobs.push(...jobs.list);
      store.devices.push(...jobs.devices);
      store.job_protocols.push(...jobs.protocols);
    });
  }, {
    list: [
      completed('kontrola-bez-urzadzenia', { client: 'Klient Bez Urządzenia 1517' }),
      completed('kontrola-bez-daty', { client: 'Klient Bez Daty 1517', installation_date: null, device_model: 'Rotenso Testowy 3,5 kW' }),
      // 15.18: brak protokołu nie jest już brakiem do kontroli (protokół tylko na iPhonie z podpisem klienta).
      completed('kontrola-bez-protokolu', { client: 'Klient Bez Protokołu 1517', device_model: 'Rotenso Testowy 2,6 kW' }),
      completed('kontrola-komplet', { client: 'Klient Komplet 1517', device_model: 'Rotenso Testowy 5,1 kW' }),
      // Nowy montaż bez niczego — nie jest kontrolowany.
      completed('kontrola-nowy', { client: 'Klient Nowy 1517', status: 'Nowe', completed_at: null, installation_date: null }),
    ],
    devices: [
      { id: 'kontrola-dev-1', contractor_id: 'mock-contractor-001', model: 'Rotenso Testowy 3,5 kW', serial_number: 'K1', installation_date: null, status: 'aktywne', source_job_id: 'kontrola-bez-daty', source_kind: 'job', created_at: '2026-11-20T12:00:00.000Z', updated_at: '2026-11-20T12:00:00.000Z' },
      { id: 'kontrola-dev-2', contractor_id: 'mock-contractor-001', model: 'Rotenso Testowy 2,6 kW', serial_number: 'K2', installation_date: '2026-11-20', status: 'aktywne', source_job_id: 'kontrola-bez-protokolu::1', source_kind: 'job', created_at: '2026-11-20T12:00:00.000Z', updated_at: '2026-11-20T12:00:00.000Z' },
      { id: 'kontrola-dev-3', contractor_id: 'mock-contractor-001', model: 'Rotenso Testowy 5,1 kW', serial_number: 'K3', installation_date: '2026-11-20', status: 'aktywne', source_job_id: 'kontrola-komplet', source_kind: 'job', created_at: '2026-11-20T12:00:00.000Z', updated_at: '2026-11-20T12:00:00.000Z' },
    ],
    protocols: [
      { id: 'kontrola-prot-1', job_id: 'kontrola-bez-urzadzenia', storage_path: 'x/a.pdf', file_name: 'a.pdf', signed_at: '2026-11-20T12:00:00.000Z', created_at: '2026-11-20T12:00:00.000Z' },
      { id: 'kontrola-prot-2', job_id: 'kontrola-bez-daty', storage_path: 'x/b.pdf', file_name: 'b.pdf', signed_at: '2026-11-20T12:00:00.000Z', created_at: '2026-11-20T12:00:00.000Z' },
      { id: 'kontrola-prot-3', job_id: 'kontrola-komplet', storage_path: 'x/c.pdf', file_name: 'c.pdf', signed_at: '2026-11-20T12:00:00.000Z', created_at: '2026-11-20T12:00:00.000Z' },
    ],
  });
}

// Atrapa trzyma dane w pamięci strony — seed przed zalogowaniem, bez przeładowania (loginWithoutReset robi goto).
async function loginOnCurrentPage(page, credentials) {
  await page.locator('input[name="email"]').fill(credentials.email);
  await page.locator('input[name="password"]').fill(credentials.password);
  await page.getByRole('button', { name: 'Zaloguj' }).click();
}

async function openFromCenter360(page) {
  await page.locator('.adminDesktopNavItem', { hasText: /^Centrum 360$/ }).click();
  const entry = page.getByTestId('center360-job-verification');
  await expect(entry).toBeVisible();
  return entry;
}

async function expectClickable(locator) {
  const box = await locator.boundingBox();
  expect(box, 'element ma wymiary').not.toBeNull();
  const hit = await locator.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    const top = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return Boolean(top && (top === el || el.contains(top)));
  });
  expect(hit, 'element nie jest zasłonięty').toBe(true);
}

test.describe('desktop 15.17: Kontrola montaży', () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test('lista braków, filtry i przejście do montażu', async ({ page }, testInfo) => {
    await resetMockSupabase(page);
    await seedVerificationJobs(page);
    await loginOnCurrentPage(page, ADMIN);

    // Menu boczne bez nowej pozycji.
    await expect(page.locator('.adminDesktopNavItem', { hasText: /Kontrola/ })).toHaveCount(0);
    const entry = await openFromCenter360(page);
    await expect(entry).toContainText('Montaże do sprawdzenia');
    await expect(entry.locator('strong')).toHaveText('2');
    await expectClickable(entry);
    await page.screenshot({ path: testInfo.outputPath('centrum360.png') });
    await entry.click();

    const panel = page.getByTestId('job-verification-panel');
    await expect(panel).toBeVisible();
    await expect(page.getByTestId('job-verification-total')).toHaveText('Do sprawdzenia: 2');
    const rows = page.getByTestId('job-verification-row');
    await expect(rows).toHaveCount(2);
    await page.screenshot({ path: testInfo.outputPath('kontrola-montazy.png') });
    await expect(panel.getByText('Klient Komplet 1517')).toHaveCount(0);
    await expect(panel.getByText('Klient Nowy 1517')).toHaveCount(0);

    // Liczniki zakładek.
    await expect(page.getByTestId('job-verification-tab-no_device')).toContainText('1');
    await expect(page.getByTestId('job-verification-tab-no_installation_date')).toContainText('1');
    await expect(page.getByTestId('job-verification-tab-no_protocol')).toHaveCount(0);
    await expect(panel.getByRole('tab', { name: /protoko/i })).toHaveCount(0);

    // Urządzenie zapisane jako „<id>::1” należy do montażu, a brak protokołu nie jest brakiem (15.18).
    await expect(panel.getByText('Klient Bez Protokołu 1517')).toHaveCount(0);

    await page.getByTestId('job-verification-tab-no_device').click();
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('Klient Bez Urządzenia 1517');
    await expect(rows.first()).toContainText('bez modelu w montażu');
    await expect(panel.getByText('Klient nie dostanie przypomnienia SMS', { exact: false })).toBeVisible();

    // Brak poziomego przepełnienia modułu.
    const overflow = await panel.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);

    await expectClickable(rows.first());
    await rows.first().click();
    // Montaż otwarty w Montażach (filtr „Zakończone”, szczegóły po prawej).
    await expect(page.locator('.adminDesktopNavItem', { hasText: /^Montaże$/ })).toHaveClass(/active/);
    await expect(page.getByText('Klient Bez Urządzenia 1517').first()).toBeVisible();
  });

  test('błąd odczytu nie wygląda jak pusta lista', async ({ page }) => {
    await resetMockSupabase(page);
    await page.evaluate(() => {
      window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
        // Odczyt listy (sortowanie przez iterator) rzuca błąd jak niedostępna tabela; kopia atrapy (JSON) działa dalej.
        store.devices = new Proxy([], {
          get(target, prop, receiver) {
            if (prop === Symbol.iterator) throw new Error('mock: odczyt urządzeń niedostępny');
            return Reflect.get(target, prop, receiver);
          },
        });
      });
    });
    await loginOnCurrentPage(page, ADMIN);
    const entry = await openFromCenter360(page);
    // Licznik w Centrum 360 nie udaje zera.
    await expect(entry.locator('strong')).toHaveText('—');
    await entry.click();
    await expect(page.getByTestId('job-verification-panel').getByRole('alert')).toBeVisible();
    await expect(page.getByTestId('job-verification-empty')).toHaveCount(0);
    await expect(page.getByTestId('job-verification-row')).toHaveCount(0);
  });

  test('pracownik nie ma kontroli montaży', async ({ page }) => {
    await resetMockSupabase(page);
    await loginOnCurrentPage(page, WORKER);
    await expect(page.locator('input[name="email"]')).toHaveCount(0);
    // Komputer jest tylko dla administratora — pracownik nie dochodzi do Centrum 360 ani do kontroli.
    await expect(page.getByText(/Aplikacja dla pracownika jest dostępna tylko na telefonie/i)).toBeVisible();
    await expect(page.getByTestId('center360-job-verification')).toHaveCount(0);
    await expect(page.getByTestId('job-verification-panel')).toHaveCount(0);
  });
});
