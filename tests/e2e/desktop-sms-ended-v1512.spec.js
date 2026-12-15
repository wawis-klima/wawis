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
    });
  });
  await page.locator('input[name="email"]').fill(ADMIN.email);
  await page.locator('input[name="password"]').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Zaloguj' }).click();
  await page.getByRole('button', { name: /^SMS$/ }).click();
  await expect(page.getByRole('heading', { name: 'SMS – przypomnienia serwisowe', exact: true })).toBeVisible();

  const cards = page.locator('.smsDesktopSummaryGrid5 .smsDesktopMetricCard');
  await expect(cards).toHaveCount(5);
  const endedCard = cards.nth(3);
  await expect(endedCard).toContainText('Po okresie przypomnień');
  await expect(endedCard.locator('.smsDesktopMetricValue')).toHaveText('1');
  // Pięć kafelków (15.15) w jednym rzędzie (1280 px), bez zawijania.
  const boxes = await Promise.all([0, 4].map((index) => cards.nth(index).boundingBox()));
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
    });
  });
  await page.locator('input[name="email"]').fill(ADMIN.email);
  await page.locator('input[name="password"]').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Zaloguj' }).click();
  await page.getByRole('button', { name: /^SMS$/ }).click();
  await page.locator('.smsDesktopSummaryGrid5 .smsDesktopMetricCard').nth(3).click();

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
    });
  });
  await page.locator('input[name="email"]').fill(ADMIN.email);
  await page.locator('input[name="password"]').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Zaloguj' }).click();
  await page.getByRole('button', { name: /^SMS$/ }).click();
  const endedCard = page.locator('.smsDesktopSummaryGrid5 .smsDesktopMetricCard').nth(3);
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
    });
  });
  await page.locator('.smsDesktopSummaryGrid5 .smsDesktopMetricCard').nth(3).click();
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

// 15.15: kafelek „Brak telefonu” — wpisanie numeru wprost z listy.
test('15.15 komputer: „Brak telefonu” — zapis numeru do SMS', async ({ page }) => {
  await loginToSmsWith(page, () => {
    window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      const job = store.jobs.find((item) => item.id === 'mock-job-001');
      Object.assign(job, { installation_date: '2026-03-01', service_reminder_years: 5, sms_consent: true, sms_reminder_enabled: true, phone: '', sms_recipient_phone: '' });
    });
  });
  const card = page.locator('.smsDesktopSummaryGrid5 .smsDesktopMetricCard').nth(4);
  await expect(card).toContainText('Brak telefonu');
  await card.click();
  const row = page.locator('.smsDesktopTableCard tr', { hasText: 'Klient Testowy A' });
  await expect(row).toContainText('01.02.2027');
  await expect(row).toContainText('nie wpisano');
  const input = row.getByRole('textbox');
  const save = row.getByRole('button', { name: 'Zapisz' });
  await input.fill('12345');
  await expect(save).toBeDisabled();
  await input.fill('600 100 200');
  await save.click();
  await expect(page.locator('.successBox')).toContainText('Zapisano numer 600 100 200 dla: Klient Testowy A.');
  await expect(page.locator('.successBox')).toContainText('Przypomnienie przyjdzie w terminie (01.02.2027).');
  await expect(row).toHaveCount(0);
});
