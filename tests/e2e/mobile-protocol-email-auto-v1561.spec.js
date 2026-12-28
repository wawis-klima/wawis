import { devices, expect, test } from '@playwright/test';
import { ADMIN, WORKER, loginWithoutReset, resetMockSupabase } from './mock-helpers.js';

// WAWIS 15.61 (właściciel 28.12.2026): montaż zakończony → protokół sam idzie do klienta mailem, a na ekranie widać wynik.
const { defaultBrowserType: _unused, ...iphone14 } = devices['iPhone 14'];
test.use(iphone14);

const KEY = 'klima-mock-supabase-store-v3';
const QUEUE = 'wawis-protocol-email-queue-v1561';
const JOB = 'mock-job-002';
const EMAIL = 'klient.b@example.test';

const sentEntry = (extra = {}) => ({
  id: 'mock-log-1', request_key: 'k1', job_id: JOB, protocol_id: 'mock-email-protocol', recipient_email: EMAIL,
  sender_email: 'biuro@wawis.pl', provider: 'mock-resend', status: 'sent', sent_by: 'mock-worker-1',
  protocol_storage_path: `${JOB}/protocol-b.pdf`, protocol_signed_at: '2026-12-28T10:35:00.000Z',
  sent_at: '2026-12-28T10:37:39.000Z', created_at: '2026-12-28T10:37:38.000Z', ...extra,
});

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
const storedQueue = (page) => page.evaluate((prefix) => Object.entries(localStorage).filter(([key]) => key.startsWith(prefix)).map(([, value]) => value), QUEUE);
const emailWindow = (page) => page.locator('.wawisProtocolEmailWindow1561');
const heading = (page, name) => emailWindow(page).getByRole('heading', { name });
const statusLine = (page) => page.getByTestId('protocol-email-status');
const setMock = (page, values) => page.evaluate((next) => Object.assign(window, next), values);

// Po „Zakończ” montaż znika z listy „W trakcie”, a jego karta się zwija. Otwieramy go tak jak człowiek — z „Zakończone”.
// (Znikająca karta jest widoczna jeszcze ok. 0,6 s; czekamy, aż zniknie, inaczej test sprawdzałby zamykany ekran).
async function openFinished(page) {
  const card = page.locator('.mobileJobClient', { hasText: 'Klient Testowy B' });
  const details = page.locator('.mobileInlineJobDetails');
  await expect(card).toHaveCount(0);
  await page.locator('.statusActionButton[title="Zakończone"]').click();
  await expect(card).toBeVisible();
  await expect(details).toHaveCount(0);
  await card.click();
  await expect(details).toBeVisible();
}

test.describe('@mobile protokół idzie do klienta po zakończeniu montażu (15.61)', () => {
  for (const [name, credentials] of [['pracownik', WORKER], ['administrator', ADMIN]]) {
    test(`${name}: adres widać przed zakończeniem, po „Zakończ” mail wychodzi sam raz, ekran i montaż to potwierdzają`, async ({ page }) => {
      await openJobWithProtocol(page, credentials);
      await expect(statusLine(page)).toHaveText(`E-mail do klienta: wyjdzie sam po zakończeniu montażu na ${EMAIL}`);
      expect(await mails(page)).toHaveLength(0);

      await page.locator('.finishJobBtn').click();
      await expect(heading(page, 'Protokół wysłany do klienta')).toBeVisible();
      await expect(emailWindow(page)).toContainText('Klient Testowy B');
      await expect(page.getByTestId('protocol-email-address')).toHaveText(EMAIL);
      expect(await jobStatus(page)).toBe('Zakończone');
      const sent = await mails(page);
      expect(sent).toHaveLength(1);
      expect(sent[0].recipient_email).toBe(EMAIL);
      expect(await storedQueue(page)).toEqual([]);
      const box = await emailWindow(page).boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(390);
      await page.screenshot({ path: test.info().outputPath('wyslany.png') });

      await emailWindow(page).getByRole('button', { name: 'OK' }).click();
      await expect(emailWindow(page)).toHaveCount(0);
      await openFinished(page);
      await expect(statusLine(page)).toContainText('E-mail do klienta: wysłany');
      await expect(statusLine(page)).toHaveClass(/sent/);
      expect(await mails(page)).toHaveLength(1);
    });
  }

  test('przed zakończeniem w protokole jest samo „Drukuj” i nic nie wychodzi', async ({ page }) => {
    await openJobWithProtocol(page, WORKER);
    await page.locator('.mobileInlineJobDetails .workerActionProtocolV1295').click();
    await expect(page.getByRole('button', { name: 'Drukuj lub wyślij' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Drukuj', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Drukuj protokół' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Zapisz PDF w telefonie' })).toBeVisible();
    await expect(page.locator('.protocolEmailAction')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Wyślij/ })).toHaveCount(0);
    await page.locator('.mobileDeviceWizardClose').click();
    await page.waitForTimeout(1200);
    await expect(emailWindow(page)).toHaveCount(0);
    expect(await mails(page)).toHaveLength(0);
  });

  test('brak adresu: widać to przed zakończeniem i po nim, nic nie wychodzi', async ({ page }) => {
    await openJobWithProtocol(page, WORKER, { email: '' });
    await expect(statusLine(page)).toHaveText('E-mail do klienta: brak adresu, protokół nie wyjdzie po zakończeniu');
    await page.locator('.finishJobBtn').click();
    await expect(heading(page, 'Protokół nie został wysłany')).toBeVisible();
    await expect(emailWindow(page)).toContainText('W montażu nie ma adresu e-mail klienta.');
    await emailWindow(page).getByRole('button', { name: 'OK' }).click();
    await openFinished(page);
    await expect(statusLine(page)).toHaveText('E-mail do klienta: brak adresu e-mail');
    expect(await mails(page)).toHaveLength(0);
    expect(await storedQueue(page)).toEqual([]);
  });

  test('ponowne zakończenie: wysłany albo niepotwierdzony protokół nie idzie drugi raz', async ({ page }) => {
    await openJobWithProtocol(page, WORKER, { log: [sentEntry()] });
    await page.locator('.finishJobBtn').click();
    await openFinished(page);
    await expect(statusLine(page)).toContainText('wysłany 28.12.2026, 11:37');
    await expect.poll(() => storedQueue(page)).toEqual([]);
    await expect(emailWindow(page)).toHaveCount(0);
    expect(await mails(page)).toHaveLength(1);

    await openJobWithProtocol(page, WORKER, { log: [sentEntry({ status: 'sending', sent_at: null })] });
    await page.locator('.finishJobBtn').click();
    await openFinished(page);
    await expect(statusLine(page)).toContainText('niepotwierdzona');
    await expect.poll(() => storedQueue(page)).toEqual([]);
    await expect(emailWindow(page)).toHaveCount(0);
    expect(await mails(page)).toHaveLength(1);
  });

  test('klient ma wcześniejszą wersję: aplikacja pyta, a „Nie teraz” niczego nie wysyła', async ({ page }) => {
    const older = sentEntry({ protocol_storage_path: `${JOB}/stary.pdf`, protocol_signed_at: '2026-12-20T09:00:00.000Z' });
    await openJobWithProtocol(page, WORKER, { log: [older] });
    await page.locator('.finishJobBtn').click();
    await expect(heading(page, 'Wysłać poprawiony protokół?')).toBeVisible();
    await expect(emailWindow(page)).toContainText('28.12.2026, 11:37');
    await emailWindow(page).getByRole('button', { name: 'Nie teraz' }).click();
    await expect(emailWindow(page)).toHaveCount(0);
    expect(await mails(page)).toHaveLength(1);

    await openJobWithProtocol(page, WORKER, { log: [older] });
    await page.locator('.finishJobBtn').click();
    await emailWindow(page).getByRole('button', { name: 'Wyślij', exact: true }).click();
    await expect(heading(page, 'Protokół wysłany do klienta')).toBeVisible();
    expect(await mails(page)).toHaveLength(2);
  });

  test('odrzucona wysyłka: widać powód, „Spróbuj ponownie” wysyła nową próbą', async ({ page }) => {
    await openJobWithProtocol(page, WORKER);
    await setMock(page, { __KLIMA_MOCK_PROTOCOL_EMAIL_REJECT__: 'Serwer pocztowy odrzucił wysyłkę (422).' });
    await page.locator('.finishJobBtn').click();
    await expect(heading(page, 'Protokół nie został wysłany')).toBeVisible();
    await expect(emailWindow(page).getByRole('alert')).toHaveText('Serwer pocztowy odrzucił wysyłkę (422).');
    await setMock(page, { __KLIMA_MOCK_PROTOCOL_EMAIL_REJECT__: '' });
    await emailWindow(page).getByRole('button', { name: 'Spróbuj ponownie' }).click();
    await expect(heading(page, 'Protokół wysłany do klienta')).toBeVisible();
    const log = await mails(page);
    expect(log.map((entry) => entry.status)).toEqual(['failed', 'sent']);
    expect(log[0].request_key).not.toBe(log[1].request_key);
  });

  test('zerwane połączenie: protokół czeka i wychodzi sam po powrocie internetu — jeden mail', async ({ page }) => {
    await openJobWithProtocol(page, WORKER);
    await setMock(page, { __KLIMA_MOCK_PROTOCOL_EMAIL_OFFLINE__: true });
    await page.locator('.finishJobBtn').click();
    await expect(heading(page, 'Protokół czeka na wysłanie')).toBeVisible();
    await expect(emailWindow(page)).toContainText('Protokół wyjdzie sam, gdy wróci internet.');
    await emailWindow(page).getByRole('button', { name: 'OK' }).click();
    await expect(emailWindow(page)).toHaveCount(0);
    expect(await mails(page)).toHaveLength(0);
    expect(await storedQueue(page)).toEqual([JSON.stringify([JOB])]);

    await setMock(page, { __KLIMA_MOCK_PROTOCOL_EMAIL_OFFLINE__: false });
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect.poll(async () => (await mails(page)).length).toBe(1);
    await expect.poll(() => storedQueue(page)).toEqual([]);
    await expect(emailWindow(page)).toHaveCount(0);
    await openFinished(page);
    await expect(statusLine(page)).toContainText('E-mail do klienta: wysłany');
  });

  test('aplikacja zamknięta przed wysyłką: po ponownym otwarciu protokół wychodzi sam', async ({ page }) => {
    await openJobWithProtocol(page, WORKER);
    await setMock(page, { __KLIMA_MOCK_PROTOCOL_EMAIL_OFFLINE__: true });
    await page.locator('.finishJobBtn').click();
    await expect(heading(page, 'Protokół czeka na wysłanie')).toBeVisible();
    await page.reload();
    await page.waitForFunction(() => Boolean(window.__KLIMA_MOCK_SUPABASE__?.getStore));
    await expect.poll(async () => (await mails(page)).length, { timeout: 15_000 }).toBe(1);
    await expect.poll(() => storedQueue(page)).toEqual([]);
    await page.waitForTimeout(500);
    await expect(emailWindow(page)).toHaveCount(0);
  });

  test('administrator kończy montaż przez „Edytuj” — protokół też wychodzi', async ({ page }) => {
    await openJobWithProtocol(page, ADMIN);
    await page.locator('.mobileInlineJobDetails').getByRole('button', { name: 'Edytuj', exact: true }).click();
    await page.locator('.appModalOverlay select.input').filter({ hasText: 'Niezrealizowane' }).selectOption('Zakończone');
    await page.locator('.appModalOverlay').getByRole('button', { name: /^Zapisz/ }).click();
    await expect(heading(page, 'Protokół wysłany do klienta')).toBeVisible();
    expect(await jobStatus(page)).toBe('Zakończone');
    expect(await mails(page)).toHaveLength(1);
  });

  test('okno nie wchodzi na inne okno — czeka, aż ekran będzie wolny', async ({ page }) => {
    await openJobWithProtocol(page, WORKER);
    // Kliknięcie z „force” nie czeka, aż przycisk się odblokuje po wczytaniu szczegółów — czekamy sami.
    await expect(page.locator('.finishJobBtn')).toBeEnabled();
    await page.evaluate(() => {
      const other = document.createElement('div');
      other.className = 'appModalOverlay'; other.id = 'inne-okno';
      document.body.append(other);
    });
    await page.locator('.finishJobBtn').click({ force: true });
    await expect.poll(async () => (await mails(page)).length).toBe(1);
    await page.waitForTimeout(1500);
    await expect(emailWindow(page)).toHaveCount(0);
    await page.evaluate(() => document.getElementById('inne-okno').remove());
    await expect(heading(page, 'Protokół wysłany do klienta')).toBeVisible();
  });

  test('zakończony montaż: „Wyślij ponownie” pyta i naprawdę wysyła drugi raz', async ({ page }) => {
    await openJobWithProtocol(page, WORKER, { status: 'Zakończone' });
    await expect(statusLine(page)).toHaveText('E-mail do klienta: niewysłany');
    await page.locator('.mobileInlineJobDetails .workerActionProtocolV1295').click();
    await page.getByRole('button', { name: 'Drukuj lub wyślij' }).click();
    await page.getByRole('button', { name: 'Wyślij z biuro@wawis.pl' }).click();
    await expect(page.getByText(`Protokół został wysłany z biuro@wawis.pl do ${EMAIL}.`)).toBeVisible();
    const resend = page.getByRole('button', { name: 'Wyślij ponownie' });
    await expect(resend).toBeVisible();

    let question = '';
    page.once('dialog', (dialog) => { question = dialog.message(); return dialog.dismiss(); });
    await resend.click();
    expect(question).toContain(`Wysłać jeszcze raz na ${EMAIL}?`);
    expect(await mails(page)).toHaveLength(1);

    page.once('dialog', (dialog) => dialog.accept());
    await resend.click();
    await expect.poll(async () => (await mails(page)).length).toBe(2);
    const log = await mails(page);
    expect(log.map((entry) => entry.status)).toEqual(['sent', 'sent']);
    expect(log[0].request_key).not.toBe(log[1].request_key);

    await page.locator('.mobileDeviceWizardClose').click();
    await expect(statusLine(page)).toContainText('E-mail do klienta: wysłany');
    await expect(emailWindow(page)).toHaveCount(0);
  });
});
