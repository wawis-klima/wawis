import { expect, test } from '@playwright/test';
import { ADMIN, login } from './mock-helpers.js';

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
