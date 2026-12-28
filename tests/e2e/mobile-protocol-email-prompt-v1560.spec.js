import { devices, expect, test } from '@playwright/test';
import { ADMIN, WORKER, loginWithoutReset, resetMockSupabase } from './mock-helpers.js';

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
const prompt = (page) => page.locator('.wawisProtocolEmailPrompt1560');
const statusLine = (page) => page.getByTestId('protocol-email-status');

// Montaż po „Zakończ” zostaje wybrany — na liście „Zakończone” jest od razu rozwinięty.
async function openFinished(page) {
  await page.locator('.statusActionButton[title="Zakończone"]').click();
  await expect(page.locator('.mobileInlineJobDetails')).toBeVisible();
}

const sentEntry = (extra = {}) => ({
  id: 'mock-log-1', request_key: 'k1', job_id: JOB, protocol_id: 'mock-email-protocol', recipient_email: EMAIL,
  sender_email: 'biuro@wawis.pl', provider: 'mock-resend', status: 'sent', sent_by: 'mock-worker-1',
  protocol_storage_path: `${JOB}/protocol-b.pdf`, protocol_signed_at: '2026-12-28T10:35:00.000Z',
  sent_at: '2026-12-28T10:37:39.000Z', created_at: '2026-12-28T10:37:38.000Z', ...extra,
});

test.describe('@mobile pytanie o wysłanie protokołu (15.60)', () => {
  for (const [name, credentials] of [['pracownik', WORKER], ['administrator', ADMIN]]) {
    test(`${name}: po „Zakończ” pyta z adresem, wysyła dopiero po kliknięciu, montaż pokazuje „wysłany”`, async ({ page }) => {
      await openJobWithProtocol(page, credentials);
      await page.locator('.finishJobBtn').click();
      await expect(prompt(page).getByRole('heading', { name: 'Wysłać protokół do klienta?' })).toBeVisible();
      await expect(page.getByTestId('protocol-email-address')).toHaveText(EMAIL);
      expect(await jobStatus(page)).toBe('Zakończone');
      expect(await mails(page)).toHaveLength(0);
      const box = await prompt(page).boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(390);
      expect(box.height).toBeLessThan(260);

      await page.screenshot({ path: test.info().outputPath('pytanie.png') });
      await prompt(page).getByRole('button', { name: 'Wyślij', exact: true }).click();
      await expect(prompt(page).getByRole('heading', { name: 'Protokół wysłany' })).toBeVisible();
      const sent = await mails(page);
      expect(sent).toHaveLength(1);
      expect(sent[0].recipient_email).toBe(EMAIL);
      await prompt(page).getByRole('button', { name: 'OK' }).click();
      await expect(prompt(page)).toHaveCount(0);

      await openFinished(page);
      await expect(statusLine(page)).toContainText(`E-mail do klienta: wysłany`);
      await expect(statusLine(page)).toContainText(EMAIL);
      await expect(statusLine(page)).toHaveClass(/sent/);
    });
  }

  test('„Nie teraz” niczego nie wysyła, a montaż pokazuje „niewysłany”', async ({ page }) => {
    await openJobWithProtocol(page, WORKER);
    await page.locator('.finishJobBtn').click();
    await prompt(page).getByRole('button', { name: 'Nie teraz' }).click();
    await expect(prompt(page)).toHaveCount(0);
    await openFinished(page);
    await expect(statusLine(page)).toHaveText('E-mail do klienta: niewysłany');
    expect(await mails(page)).toHaveLength(0);
    // Ponowne otwarcie zakończonego montażu nie pyta drugi raz.
    await expect(prompt(page)).toHaveCount(0);
  });

  test('bez adresu e-mail nie pyta; montaż mówi „brak adresu e-mail”', async ({ page }) => {
    await openJobWithProtocol(page, WORKER, { email: '' });
    await page.locator('.finishJobBtn').click();
    await expect.poll(() => jobStatus(page)).toBe('Zakończone');
    await openFinished(page);
    await expect(statusLine(page)).toHaveText('E-mail do klienta: brak adresu e-mail');
    await expect(prompt(page)).toHaveCount(0);
  });

  test('protokół już wysłany albo niepotwierdzony — bez pytania, żeby nie poszedł drugi raz', async ({ page }) => {
    await openJobWithProtocol(page, WORKER, { log: [sentEntry()] });
    await page.locator('.finishJobBtn').click();
    await expect.poll(() => jobStatus(page)).toBe('Zakończone');
    await openFinished(page);
    await expect(statusLine(page)).toContainText('wysłany 28.12.2026, 11:37');
    await expect(prompt(page)).toHaveCount(0);

    await openJobWithProtocol(page, WORKER, { log: [sentEntry({ status: 'sending', sent_at: null })] });
    await page.locator('.finishJobBtn').click();
    await expect.poll(() => jobStatus(page)).toBe('Zakończone');
    await openFinished(page);
    await expect(statusLine(page)).toContainText('niepotwierdzona');
    await expect(prompt(page)).toHaveCount(0);
  });

  test('odrzucona wysyłka: widać powód, „Spróbuj ponownie” wysyła nową próbą', async ({ page }) => {
    await openJobWithProtocol(page, WORKER);
    await page.evaluate(() => { window.__KLIMA_MOCK_PROTOCOL_EMAIL_REJECT__ = 'Serwer pocztowy odrzucił wysyłkę (422).'; });
    await page.locator('.finishJobBtn').click();
    await prompt(page).getByRole('button', { name: 'Wyślij', exact: true }).click();
    await expect(prompt(page).getByRole('alert')).toHaveText('Serwer pocztowy odrzucił wysyłkę (422).');
    await page.evaluate(() => { window.__KLIMA_MOCK_PROTOCOL_EMAIL_REJECT__ = ''; });
    await prompt(page).getByRole('button', { name: 'Spróbuj ponownie' }).click();
    await expect(prompt(page).getByRole('heading', { name: 'Protokół wysłany' })).toBeVisible();
    const log = await mails(page);
    expect(log.map((entry) => entry.status)).toEqual(['failed', 'sent']);
    expect(log[0].request_key).not.toBe(log[1].request_key);
  });

  test('zakończony montaż: drugie kliknięcie wysyłki mówi wprost, że mail już poszedł', async ({ page }) => {
    await openJobWithProtocol(page, WORKER, { status: 'Zakończone' });
    await expect(statusLine(page)).toHaveText('E-mail do klienta: niewysłany');
    await page.locator('.mobileInlineJobDetails .workerActionProtocolV1295').click();
    await page.getByRole('button', { name: 'Drukuj lub wyślij' }).click();
    const send = page.getByRole('button', { name: 'Wyślij z biuro@wawis.pl' });
    await send.click();
    await expect(page.getByText(`Protokół został wysłany z biuro@wawis.pl do ${EMAIL}.`)).toBeVisible();
    await send.click();
    await expect(page.getByText(/Ten protokół był już wysłany do .* Nie wysłano go drugi raz\./)).toBeVisible();
    expect(await mails(page)).toHaveLength(1);
    await page.locator('.mobileDeviceWizardClose').click();
    await expect(statusLine(page)).toContainText('E-mail do klienta: wysłany');
    await expect(prompt(page)).toHaveCount(0);
  });

  test('przed zakończeniem przycisk maila w protokole jest wyłączony i mówi, co dalej', async ({ page }) => {
    await openJobWithProtocol(page, WORKER);
    await page.locator('.mobileInlineJobDetails .workerActionProtocolV1295').click();
    await page.getByRole('button', { name: 'Drukuj lub wyślij' }).click();
    const action = page.locator('.protocolEmailAction');
    await expect(action.getByRole('button')).toBeDisabled();
    await expect(action).toContainText('Wyślesz po zakończeniu montażu');
    await expect(statusLine(page)).toHaveCount(0);
  });
});
