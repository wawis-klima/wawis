// WAWIS 15.28 — usunięcie urządzenia z montażu i przełącznik faktury VAT przechodzą przez funkcje atrapy
// wzorowane na produkcji (wcześniej atrapa ich nie znała — testy sprawdzały tylko ścieżkę błędu).
import { expect, test } from '@playwright/test';
import { ADMIN, resetMockSupabase } from './mock-helpers.js';

const desktopJob = (page, id) => page.evaluate((jobId) => {
  let found = null;
  window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
    if (!Array.isArray(store.quotes)) return; // atrapa komputerowa
    const job = store.jobs.find((item) => item.id === jobId);
    if (job) found = JSON.parse(JSON.stringify({ job, photos: store.photos.filter((photo) => photo.job_id === jobId) }));
  });
  return found;
}, id);

async function login(page, seed) {
  await resetMockSupabase(page);
  await page.evaluate(seed);
  await page.locator('input[name="email"]').fill(ADMIN.email);
  await page.locator('input[name="password"]').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Zaloguj' }).click();
  await page.getByRole('button', { name: /^Montaże$/ }).first().click();
}

test('15.28 komputer: usunięcie urządzenia 2 z montażu — dane i tabliczki przenumerowane', async ({ page }) => {
  await login(page, () => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
    const job = store.jobs.find((item) => item.id === 'mock-job-001');
    Object.assign(job, { device_model: 'Daikin Mock 3.5 kW\nGree Mock 2.5 kW\nLG Mock 5 kW', device_serial_number: 'SN-1\nSN-2\nSN-3', devices: [] });
    store.photos = store.photos.filter((photo) => photo.job_id !== 'mock-job-001');
    store.photos.push(
      { id: 'np-2', job_id: 'mock-job-001', storage_path: 'mock-job-001/nameplates/device-2_jz_x.jpg', photo_kind: 'nameplate', device_index: 2, unit_ref: 'jz', created_at: '2026-05-04T10:00:00Z' },
      { id: 'np-3', job_id: 'mock-job-001', storage_path: 'mock-job-001/nameplates/device-3_jz_y.jpg', photo_kind: 'nameplate', device_index: 3, unit_ref: 'jz', created_at: '2026-05-04T10:01:00Z' },
    );
  }));
  await page.locator('.desktopJobsTable tbody tr', { hasText: 'Klient Testowy A' }).locator('td').first().click();
  const details = page.locator('.desktopJobsDetailsPane');
  await expect(details).toBeVisible();
  const deleteButtons = details.getByRole('button', { name: 'Usuń urządzenie' });
  await expect(deleteButtons).toHaveCount(3);
  await deleteButtons.nth(1).click();
  await expect(page.getByText('Usunąć urządzenie 2?')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Usuń urządzenie' }).click();
  await expect.poll(async () => (await desktopJob(page, 'mock-job-001'))?.job?.device_model).toBe('Daikin Mock 3.5 kW\nLG Mock 5 kW');
  const state = await desktopJob(page, 'mock-job-001');
  expect(state.job.device_serial_number).toBe('SN-1\nSN-3');
  expect(state.photos.map((photo) => `${photo.id}:${photo.device_index}`)).toEqual(['np-3:2']);
  await expect(details.getByRole('button', { name: 'Usuń urządzenie' })).toHaveCount(2);
});

test('15.28 komputer: faktura VAT — przełącznik zapisuje i cofa stan w bazie', async ({ page }) => {
  await login(page, () => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
    const job = store.jobs.find((item) => item.id === 'mock-job-003');
    Object.assign(job, { vat_invoice_issued: false, vat_invoice_fakturownia_confirmed: false });
  }));
  await page.getByRole('button', { name: /^Zakończone:/ }).click();
  await page.locator('.desktopJobsTable tbody tr', { hasText: 'Klient Testowy C Zakończony' }).locator('td').first().click();
  const toggle = page.locator('.desktopJobsDetailsPane .desktopVatInvoiceHeaderToggle');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => (await desktopJob(page, 'mock-job-003'))?.job?.vat_invoice_issued).toBe(true);
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(async () => (await desktopJob(page, 'mock-job-003'))?.job?.vat_invoice_issued).toBe(false);
});
