import { devices, expect, test } from '@playwright/test';
import { WORKER, loginWithoutReset, resetMockSupabase } from './mock-helpers.js';

// WAWIS 15.61: montaż zakończony BEZ internetu — mail z protokołem wychodzi po synchronizacji zakończenia.
// Osobny plik, poza silnikiem Safari w CI: emulacja offline Playwrighta w WebKit jest niewiarygodna (jak w innych testach offline).
const { defaultBrowserType: _unused, ...iphone14 } = devices['iPhone 14'];
test.use(iphone14);

const KEY = 'klima-mock-supabase-store-v3';
const JOB = 'mock-job-002';
const EMAIL = 'klient.b@example.test';

async function openJobWithProtocol(page, credentials, { email = EMAIL, log = [], status = 'W trakcie' } = {}) {
  await resetMockSupabase(page);
  await page.evaluate(({ key, jobId, address, entries, jobStatus }) => {
    const store = JSON.parse(localStorage.getItem(key) || '{}');
    for (const unitRef of ['jz', 'jw-1']) {
      store.photos.push({
        id: `mock-email-plate-${unitRef}`, job_id: jobId, photo_kind: 'nameplate', device_index: 1, unit_ref: unitRef,
        storage_path: `${jobId}/nameplates/device-1_${unitRef}_email.jpg`, ocr_status: 'approved',
        ocr_checked_at: '2026-12-28T10:00:00.000Z', upload_status: 'uploaded', created_at: '2026-12-28T10:00:00.000Z',
      });
    }
    store.job_protocols = [{
      id: 'mock-email-protocol', job_id: jobId, storage_path: `${jobId}/protocol-b.pdf`, file_name: 'protocol-b.pdf',
      file_size_bytes: 65578, signed_at: '2026-12-28T10:35:00.000Z', created_at: '2026-12-28T10:35:00.000Z',
      created_by: 'mock-worker-1', note: '',
    }];
    store.job_protocol_email_log = entries;
    store.jobs = store.jobs.map((job) => (job.id === jobId ? { ...job, email: address, status: jobStatus } : job));
    localStorage.setItem(key, JSON.stringify(store));
  }, { key: KEY, jobId: JOB, address: email, entries: log, jobStatus: status });
  await loginWithoutReset(page, credentials);
  await page.locator(`.statusActionButton[title="${status}"]`).click();
  await page.getByText('Klient Testowy B', { exact: true }).click();
}

const store = (page) => page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__.getStore());
const mails = async (page) => (await store(page)).job_protocol_email_log;
const jobStatus = async (page) => (await store(page)).jobs.find((job) => job.id === 'mock-job-002').status;
const emailWindow = (page) => page.locator('.wawisProtocolEmailWindow1561');
const heading = (page, name) => emailWindow(page).getByRole('heading', { name });
test.describe('@mobile protokół po zakończeniu bez internetu (15.61)', () => {
  test('montaż zakończony bez internetu: po powrocie zasięgu kończy się w systemie i mail wychodzi sam', async ({ page, context }) => {
    await openJobWithProtocol(page, WORKER);
    await expect(page.locator('.finishJobBtn')).toBeEnabled();
    page.on('dialog', (dialog) => dialog.accept());
    await context.setOffline(true);
    await page.locator('.finishJobBtn').click();
    await page.waitForTimeout(800);
    expect(await jobStatus(page)).toBe('W trakcie');
    expect(await mails(page)).toHaveLength(0);
    await expect(emailWindow(page)).toHaveCount(0);
    await context.setOffline(false);
    await expect.poll(() => jobStatus(page), { timeout: 20_000 }).toBe('Zakończone');
    await expect.poll(async () => (await mails(page)).length, { timeout: 20_000 }).toBe(1);
    await expect(heading(page, 'Protokół wysłany do klienta')).toBeVisible();
  });
});
