// WAWIS 15.12 (decyzja właściciela 15.12.2026): w module SMS czwarty kafelek „Po okresie przypomnień” —
// klienci, którym skończyło się 5 lat przypomnień, z przyciskiem „Przedłuż o 5 lat” (kolejne rocznice montażu).
import { expect, test } from '@playwright/test';
import { ADMIN, resetMockSupabase } from './mock-helpers.js';

test('15.12 komputer: lista klientów po okresie przypomnień i przedłużenie o 5 lat', async ({ page }) => {
  await resetMockSupabase(page);
  // Atrapa trzyma dane w pamięci strony: montaż z 2021 r. (ostatnie przypomnienie 10.02.2026) przed logowaniem.
  await page.evaluate(() => {
    window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      const job = store.jobs.find((item) => item.id === 'mock-job-001');
      job.installation_date = '2021-03-10';
      job.service_reminder_years = 5;
      job.sms_consent = true;
      job.sms_reminder_enabled = true;
      // 15.37: atrapa zwraca katalog urządzeń (lista v2) jak produkcja — urządzenie z tego montażu ma te same daty.
      store.devices.filter((item) => item.source_job_id === job.id)
        .forEach((item) => Object.assign(item, { installation_date: job.installation_date, service_reminder_years: job.service_reminder_years }));
    });
  });
  await page.locator('input[name="email"]').fill(ADMIN.email);
  await page.locator('input[name="password"]').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Zaloguj' }).click();
  await page.getByRole('button', { name: /^SMS$/ }).click();
  await expect(page.getByRole('heading', { name: 'SMS – przypomnienia serwisowe', exact: true })).toBeVisible();

  const cards = page.locator('.smsDesktopSummaryGrid4 .smsDesktopMetricCard');
  await expect(cards).toHaveCount(4);
  const endedCard = cards.nth(3);
  await expect(endedCard).toContainText('Po okresie przypomnień');
  await expect(endedCard.locator('.smsDesktopMetricValue')).toHaveText('1');
  // Cztery kafelki w jednym rzędzie (1280 px), bez zawijania (15.16: bez „Brak telefonu”).
  const boxes = await Promise.all([0, 3].map((index) => cards.nth(index).boundingBox()));
  expect(Math.abs(boxes[0].y - boxes[1].y)).toBeLessThan(2);

  await endedCard.click();
  const table = page.locator('.smsDesktopTableCard');
  const row = table.locator('tr', { hasText: 'Klient Testowy A' });
  await expect(row).toBeVisible();
  await expect(row).toContainText('10.03.2021');
  await expect(row).toContainText('10.02.2026');
  await expect(row).toContainText('Po 5 latach przypomnień');

  const dialogs = [];
  page.on('dialog', async (dialog) => { dialogs.push(dialog.message()); await dialog.accept(); });
  await row.getByRole('button', { name: 'Przedłuż o 5 lat' }).click();
  await expect(page.locator('.successBox')).toContainText('Przedłużono przypomnienia SMS dla: Klient Testowy A');
  await expect(page.locator('.successBox')).toContainText('Najbliższe przypomnienie: 10.02.2027.');
  expect(dialogs[0]).toContain('o kolejne 5 lat');
  expect(dialogs[0]).toContain('najbliższe 10.02.2027');
});

// 15.13 (decyzja właściciela 15.12.2026): drugi przycisk — przedłużenie i SMS od razu.
test('15.13 komputer: „Przedłuż i wyślij SMS teraz” wysyła SMS od razu', async ({ page }) => {
  await resetMockSupabase(page);
  await page.evaluate(() => {
    window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      const job = store.jobs.find((item) => item.id === 'mock-job-001');
      job.installation_date = '2021-03-10';
      job.service_reminder_years = 5;
      job.sms_consent = true;
      job.sms_reminder_enabled = true;
      // 15.37: atrapa zwraca katalog urządzeń (lista v2) jak produkcja — urządzenie z tego montażu ma te same daty.
      store.devices.filter((item) => item.source_job_id === job.id)
        .forEach((item) => Object.assign(item, { installation_date: job.installation_date, service_reminder_years: job.service_reminder_years }));
    });
  });
  await page.locator('input[name="email"]').fill(ADMIN.email);
  await page.locator('input[name="password"]').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Zaloguj' }).click();
  await page.getByRole('button', { name: /^SMS$/ }).click();
  await page.locator('.smsDesktopSummaryGrid4 .smsDesktopMetricCard').nth(3).click();

  const row = page.locator('.smsDesktopTableCard tr', { hasText: 'Klient Testowy A' });
  await expect(row.getByRole('button', { name: 'Przedłuż o 5 lat' })).toBeVisible();
  const sendNow = row.getByRole('button', { name: 'Przedłuż i wyślij SMS teraz' });
  await expect(sendNow).toBeVisible();
  // Przyciski jeden pod drugim, w granicach kolumny.
  const plainBox = await row.getByRole('button', { name: 'Przedłuż o 5 lat' }).boundingBox();
  const nowBox = await sendNow.boundingBox();
  expect(nowBox.y).toBeGreaterThan(plainBox.y + plainBox.height - 1);

  const dialogs = [];
  page.on('dialog', async (dialog) => { dialogs.push(dialog.message()); await dialog.accept(); });
  await sendNow.click();
  await expect(page.locator('.successBox')).toContainText('Przedłużono przypomnienia SMS dla: Klient Testowy A');
  await expect(page.locator('.successBox')).toContainText('SMS wysłany teraz.');
  expect(dialogs[0]).toContain('od razu wysłać SMS na numer 500100200');
  expect(dialogs[0]).toContain('Wysyłki nie można cofnąć');
  expect(dialogs[0]).toContain('następne 10.02.2027');
});

// 15.14 (decyzja właściciela 15.12.2026): „Usuń” — bez przedłużenia i bez SMS, pozycja znika z listy.
test('15.14 komputer: „Usuń” zdejmuje klienta z listy po okresie przypomnień', async ({ page }) => {
  await resetMockSupabase(page);
  await page.evaluate(() => {
    window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      const job = store.jobs.find((item) => item.id === 'mock-job-001');
      job.installation_date = '2021-03-10';
      job.service_reminder_years = 5;
      job.sms_consent = true;
      job.sms_reminder_enabled = true;
      // 15.37: atrapa zwraca katalog urządzeń (lista v2) jak produkcja — urządzenie z tego montażu ma te same daty.
      // „Usuń” zapisuje w bazie id urządzenia (na produkcji zawsze UUID) — urządzenie atrapy dostaje takie id.
      store.devices.filter((item) => item.source_job_id === job.id)
        .forEach((item) => Object.assign(item, { id: '0d5c7a1e-1512-4b14-9c37-000000000001', installation_date: job.installation_date, service_reminder_years: job.service_reminder_years }));
    });
  });
  await page.locator('input[name="email"]').fill(ADMIN.email);
  await page.locator('input[name="password"]').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Zaloguj' }).click();
  await page.getByRole('button', { name: /^SMS$/ }).click();
  const endedCard = page.locator('.smsDesktopSummaryGrid4 .smsDesktopMetricCard').nth(3);
  await expect(endedCard.locator('.smsDesktopMetricValue')).toHaveText('1');
  await endedCard.click();

  const row = page.locator('.smsDesktopTableCard tr', { hasText: 'Klient Testowy A' });
  const dialogs = [];
  page.on('dialog', async (dialog) => { dialogs.push(dialog.message()); await dialog.accept(); });
  await row.getByRole('button', { name: 'Usuń', exact: true }).click();
  await expect(page.locator('.successBox')).toContainText('Usunięto z listy „Po okresie przypomnień”: Klient Testowy A.');
  await expect(row).toHaveCount(0);
  await expect(endedCard.locator('.smsDesktopMetricValue')).toHaveText('0');
  expect(dialogs[0]).toContain('Bez przedłużenia i bez SMS');
  // Nic nie wysłano i nic nie przedłużono.
  const state = await page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => ({
    years: store.jobs.find((item) => item.id === 'mock-job-001')?.service_reminder_years,
    extendLogs: store.sms_log.filter((log) => String(log.id).startsWith('mock-sms-extend-')).length,
  })));
  if (state && typeof state.years === 'number') {
    expect(state.years).toBe(5);
    expect(state.extendLogs).toBe(0);
  }
});

async function loginToSmsWith(page, mutateStore) {
  await resetMockSupabase(page);
  await page.evaluate(mutateStore);
  await page.locator('input[name="email"]').fill(ADMIN.email);
  await page.locator('input[name="password"]').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Zaloguj' }).click();
  await page.getByRole('button', { name: /^SMS$/ }).click();
  await expect(page.getByRole('heading', { name: 'SMS – przypomnienia serwisowe', exact: true })).toBeVisible();
}

// 15.15: zaznaczanie wielu w „Po okresie przypomnień”.
test('15.15 komputer: „Przedłuż zaznaczone” w „Po okresie przypomnień”', async ({ page }) => {
  await loginToSmsWith(page, () => {
    window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      const job = store.jobs.find((item) => item.id === 'mock-job-001');
      Object.assign(job, { installation_date: '2021-03-10', service_reminder_years: 5, sms_consent: true, sms_reminder_enabled: true });
      // 15.37: katalog urządzeń (lista v2) — urządzenie z montażu z tymi samymi datami, jak po synchronizacji w bazie.
      store.devices.filter((item) => item.source_job_id === job.id)
        .forEach((item) => Object.assign(item, { installation_date: job.installation_date, service_reminder_years: job.service_reminder_years }));
    });
  });
  await page.locator('.smsDesktopSummaryGrid4 .smsDesktopMetricCard').nth(3).click();
  const row = page.locator('.smsDesktopTableCard tr', { hasText: 'Klient Testowy A' });
  await row.getByRole('checkbox').check();
  const bar = page.locator('.smsDesktopSelectionBar');
  await expect(bar).toContainText('Zaznaczono 1');
  const dialogs = [];
  page.on('dialog', async (dialog) => { dialogs.push(dialog.message()); await dialog.accept(); });
  await bar.getByRole('button', { name: 'Przedłuż zaznaczone' }).click();
  await expect(page.locator('.successBox')).toContainText('Przedłużono: 1.');
  expect(dialogs[0]).toContain('zaznaczonych klientów (1)');
  await expect(bar).toHaveCount(0);
});

// 15.23 (zgłoszenie właściciela 17.12.2026, ROBERT TESTOWIAK): dwa urządzenia jednego klienta — jeden wiersz,
// jedno „Przedłuż i wyślij SMS teraz” przedłuża oba i wysyła jeden SMS (wcześniej dwa wiersze i błąd przy drugim).
test('15.23 komputer: klient z dwoma urządzeniami — jeden wiersz i jeden SMS', async ({ page }) => {
  await loginToSmsWith(page, () => {
    window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      const job = store.jobs.find((item) => item.id === 'mock-job-001');
      Object.assign(job, { installation_date: '2021-03-10', service_reminder_years: 5, sms_consent: true, sms_reminder_enabled: true, model: 'Rotenso', serial_number: 'Nieznany105' });
      if (!store.jobs.some((item) => item.id === 'mock-job-testowiak-2')) {
        store.jobs.push({ ...JSON.parse(JSON.stringify(job)), id: 'mock-job-testowiak-2', model: 'Rotenso', serial_number: 'Nieznany106', devices: [] });
      }
      // 15.37: katalog urządzeń (lista v2) — dwa urządzenia tego klienta, każde z własnego montażu, jak po synchronizacji.
      const first = store.devices.find((item) => item.source_job_id === job.id);
      Object.assign(first, { installation_date: job.installation_date, service_reminder_years: 5, model: 'Rotenso', serial_number: 'Nieznany105' });
      if (!store.devices.some((item) => item.source_job_id === 'mock-job-testowiak-2')) {
        store.devices.push({ ...JSON.parse(JSON.stringify(first)), id: 'mock-device-testowiak-2', source_job_id: 'mock-job-testowiak-2', serial_number: 'Nieznany106' });
      }
    });
  });
  const endedCard = page.locator('.smsDesktopSummaryGrid4 .smsDesktopMetricCard').nth(3);
  await expect(endedCard.locator('.smsDesktopMetricValue')).toHaveText('1');
  await endedCard.click();

  const rows = page.locator('.smsDesktopTableCard tbody tr', { hasText: 'Klient Testowy A' });
  await expect(rows).toHaveCount(1);
  await expect(rows.getByTestId('sms-ended-devices').locator('button')).toHaveCount(2);

  const dialogs = [];
  page.on('dialog', async (dialog) => { dialogs.push(dialog.message()); await dialog.accept(); });
  await rows.getByRole('button', { name: 'Przedłuż i wyślij SMS teraz' }).click();
  await expect(page.locator('.successBox')).toContainText('Przedłużono przypomnienia SMS dla: Klient Testowy A — 2 urządzenia');
  await expect(page.locator('.successBox')).toContainText('SMS wysłany teraz.');
  await expect(page.locator('.errorBox')).toHaveCount(0);
  expect(dialogs[0]).toContain('(2 urządzenia)');
  expect(dialogs[0]).toContain('klient dostanie jeden SMS');

  let state = null;
  await page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
    window.__wawisSmsState = {
      years: ['mock-job-001', 'mock-job-testowiak-2'].map((id) => store.jobs.find((item) => item.id === id)?.service_reminder_years),
      // Zamówione SMS-y „teraz” (atrapa dopisuje po wysyłce wpis z końcówką „-sent”).
      extendLogs: store.sms_log.filter((log) => /^mock-sms-extend-\d+$/.test(String(log.id))).length,
      sentLogs: store.sms_log.filter((log) => /^mock-sms-extend-\d+-sent$/.test(String(log.id))).length,
    };
  }));
  state = await page.evaluate(() => window.__wawisSmsState);
  expect(state.years).toEqual([10, 10]);
  expect(state.extendLogs).toBe(1);
  expect(state.sentLogs).toBe(1);
});
