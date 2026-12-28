import { expect, test } from '@playwright/test';
import { ADMIN, login, resetMockSupabase } from './mock-helpers.js';

// WAWIS 15.60: na komputerze przy protokole widać, czy poszedł do klienta mailem.
async function openFinished(page) {
  await page.getByRole('button', { name: /^Montaże$/ }).click();
  await page.getByRole('button', { name: /Zakończone:/ }).click();
  await page.getByRole('table').getByText('Klient Testowy C Zakończony', { exact: true }).click();
  return page.locator('[data-desktop-protocol="9.96"]');
}

for (const view of [{ width: 1366, height: 768 }, { width: 1920, height: 1000 }]) {
  test(`15.60 protokół na komputerze ${view.width}: „niewysłany” → po wysłaniu „wysłany” z datą i adresem`, async ({ page }) => {
    await page.setViewportSize(view);
    await login(page, ADMIN);
    const card = await openFinished(page);
    const line = card.getByTestId('protocol-email-status');
    await expect(line).toHaveText('E-mail do klienta: niewysłany');
    await expect(line).toHaveClass(/missing/);

    await card.getByRole('button', { name: 'Wyślij klientowi' }).click();
    await expect(line).toContainText('E-mail do klienta: wysłany');
    await expect(line).toContainText('klient.c@example.test');
    await expect(line).toHaveClass(/sent/);
    const [lineBox, cardBox] = await Promise.all([line.boundingBox(), card.boundingBox()]);
    expect(lineBox.x + lineBox.width).toBeLessThanOrEqual(cardBox.x + cardBox.width);
    await card.screenshot({ path: test.info().outputPath('karta.png') });

    // 15.61: „Wyślij ponownie” dopiero po potwierdzeniu i naprawdę drugi mail.
    page.once('dialog', (dialog) => dialog.dismiss());
    await card.getByRole('button', { name: 'Wyślij ponownie' }).click();
    const count = async () => Math.max(...(await readStores(page, 'Klient Testowy C Zakończony')).map((row) => row.mails.length));
    expect(await count()).toBe(1);
    page.once('dialog', (dialog) => dialog.accept());
    await card.getByRole('button', { name: 'Wyślij ponownie' }).click();
    await expect.poll(count).toBe(2);
  });
}

test('15.60 protokół na komputerze: klient ma wersję sprzed ponownego podpisu — widać to wprost', async ({ page }) => {
  await login(page, ADMIN);
  await page.evaluate(() => {
    window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      const job = store.jobs.find((item) => item.client === 'Klient Testowy C Zakończony');
      const protocol = store.job_protocols.find((item) => item.job_id === job.id);
      store.job_protocol_email_log = [{
        id: 'mock-older', request_key: 'k-old', job_id: job.id, protocol_id: protocol.id, recipient_email: job.email, status: 'sent',
        protocol_storage_path: `${job.id}/stary.pdf`, protocol_signed_at: '2026-01-05T09:00:00.000Z',
        sent_at: '2026-01-05T09:10:00.000Z', created_at: '2026-01-05T09:10:00.000Z',
      }];
    });
  });
  const card = await openFinished(page);
  await expect(card.getByTestId('protocol-email-status')).toHaveText('E-mail do klienta: niewysłany — klient ma wcześniejszą wersję z 05.01.2026, 10:10');
});

// WAWIS 15.61: montaż zakończony na komputerze → protokół sam idzie do klienta, okno mówi, czy wyszedł.
// Dane ustawiamy przed logowaniem i bez przeładowania strony (atrapa komputera nie zapisuje bazy między wejściami).
async function openInProgress(page, { protocol = true, email = 'klient.b@example.test' } = {}) {
  await resetMockSupabase(page);
  await page.evaluate(({ withProtocol, address }) => {
    window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      const job = store.jobs.find((item) => item.client === 'Klient Testowy B');
      job.email = address;
      job.device_model = 'JW: Mitsubishi Mock JW 2,5 kW | JZ: Mitsubishi Mock JZ 2,5 kW';
      job.device_serial_number = 'JW: MOCK-JW-2 | JZ: MOCK-JZ-2';
      store.job_protocols = store.job_protocols.filter((item) => item.job_id !== job.id);
      if (withProtocol) {
        store.job_protocols.push({
          id: 'desk-protocol', job_id: job.id, storage_path: `${job.id}/desk.pdf`, file_name: 'desk.pdf', file_size_bytes: 65578,
          signed_at: '2026-12-28T10:35:00.000Z', created_at: '2026-12-28T10:35:00.000Z', created_by: 'mock-worker-1', note: '',
        });
      }
    });
  }, { withProtocol: protocol, address: email });
  await page.locator('input[name="email"]').fill(ADMIN.email);
  await page.locator('input[name="password"]').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Zaloguj' }).click();
  await page.getByRole('button', { name: /^Montaże$/ }).click();
  await page.getByRole('button', { name: /W trakcie:/ }).click();
  await page.getByRole('table').getByText('Klient Testowy B', { exact: true }).click();
}
// Strona ma dwie atrapy (telefon i komputer); getStore oddaje ostatnią, więc czytamy obie i bierzemy tę, na której pracuje komputer.
const readStores = (page, client) => page.evaluate((name) => {
  const rows = [];
  window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
    const job = store.jobs.find((item) => item.client === name);
    rows.push({ status: job.status, mails: (store.job_protocol_email_log || []).filter((entry) => entry.job_id === job.id).map((entry) => entry.recipient_email) });
  });
  return rows;
}, client);
const read = async (page) => {
  const rows = await readStores(page, 'Klient Testowy B');
  return rows.find((row) => row.status === 'Zakończone' || row.mails.length) || rows[0];
};
const emailWindow = (page) => page.locator('.wawisProtocolEmailWindow1561');

test('15.61 komputer: zmiana statusu na „Zakończone” wysyła protokół raz i pokazuje potwierdzenie', async ({ page }) => {
  page.on('dialog', (dialog) => dialog.accept());
  await openInProgress(page);
  await expect(page.getByTestId('finish-email-hint')).toHaveText('Po zakończeniu podpisany protokół wyjdzie sam na klient.b@example.test.');
  expect((await read(page)).mails).toEqual([]);
  await page.getByLabel('Status montażu').selectOption('Zakończone');
  await expect(emailWindow(page).getByRole('heading', { name: 'Protokół wysłany do klienta' })).toBeVisible();
  await expect(emailWindow(page)).toContainText('Klient Testowy B');
  await expect(emailWindow(page)).toContainText('klient.b@example.test');
  await page.screenshot({ path: test.info().outputPath('komputer.png') });
  await emailWindow(page).getByRole('button', { name: 'OK' }).click();
  expect(await read(page)).toEqual({ status: 'Zakończone', mails: ['klient.b@example.test'] });
});

test('15.61 komputer: montaż zakończony bez protokołu — żadnego maila i żadnego okna', async ({ page }) => {
  page.on('dialog', (dialog) => dialog.accept());
  await openInProgress(page, { protocol: false });
  await page.getByLabel('Status montażu').selectOption('Zakończone');
  await expect.poll(async () => (await read(page)).status).toBe('Zakończone');
  await page.waitForTimeout(1500);
  await expect(emailWindow(page)).toHaveCount(0);
  expect((await read(page)).mails).toEqual([]);
});

test('15.61 komputer: zakończenie przez „Edytuj” też wysyła protokół', async ({ page }) => {
  page.on('dialog', (dialog) => dialog.accept());
  await openInProgress(page);
  await page.getByRole('button', { name: 'Edytuj', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Edytuj montaż' })).toBeVisible();
  await page.locator('.appModalOverlay select.input').filter({ hasText: 'Niezrealizowane' }).selectOption('Zakończone');
  await page.getByRole('button', { name: 'Zapisz zmiany' }).click();
  await expect(emailWindow(page).getByRole('heading', { name: 'Protokół wysłany do klienta' })).toBeVisible();
  expect(await read(page)).toEqual({ status: 'Zakończone', mails: ['klient.b@example.test'] });
});
