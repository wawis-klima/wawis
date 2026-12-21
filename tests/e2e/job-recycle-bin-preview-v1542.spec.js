import { expect, test } from '@playwright/test';
import { ADMIN, login } from './mock-helpers.js';

// WAWIS 15.42 — Kosz zleceń: podgląd karty przed decyzją i zaznaczanie wielu kart do usunięcia naraz
// (prośba właściciela 21.12.2026). Dane fikcyjne; zdjęcia z atrapy funkcji serwera (linki „data:”).
test.use({ viewport: { width: 1440, height: 1000 } });

async function deleteJobFromList(page, client) {
  await page.getByRole('button', { name: /^Montaże$/ }).click();
  await page.getByRole('button', { name: /W trakcie:/ }).click();
  const row = page.getByRole('table').getByText(client, { exact: true });
  await expect(row).toBeVisible();
  await row.click();
  await page.getByRole('button', { name: 'Usuń kartę' }).click();
  await page.getByRole('button', { name: 'Usuń do kosza' }).click();
  await expect(page.getByRole('table').getByText(client, { exact: true })).toHaveCount(0);
}

async function openRecycleBin(page) {
  await page.getByRole('button', { name: 'Diagnostyka' }).click();
  const card = page.getByTestId('desktop-job-recycle-bin-card');
  await expect(card).toBeVisible();
  await card.getByTestId('desktop-job-recycle-bin-card-toggle').click();
  return card;
}

test('15.42: podgląd karty z kosza — dane, zdjęcia i usunięcie z okna podglądu', async ({ page }) => {
  await login(page, ADMIN);
  await page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
    const job = store.jobs.find((item) => item.client === 'Klient Testowy B');
    job.phone = '500 600 700';
    store.photos.push(
      { id: 'mock-1542-photo-1', job_id: job.id, storage_path: `${job.id}/a.jpg`, image_url: '', photo_kind: '', created_at: '2026-12-01T10:00:00Z' },
      { id: 'mock-1542-photo-2', job_id: job.id, storage_path: `${job.id}/tab.jpg`, image_url: '', photo_kind: 'nameplate', created_at: '2026-12-01T10:05:00Z' },
    );
    if (!Array.isArray(store.comments)) store.comments = [];
    store.comments.push({ id: 'mock-1542-comment', job_id: job.id, text: 'Klient prosi o telefon przed przyjazdem', created_at: '2026-12-01T09:00:00Z', author_id: null });
  }));
  await deleteJobFromList(page, 'Klient Testowy B');
  const card = await openRecycleBin(page);
  await card.getByTestId('desktop-job-recycle-bin-row').getByRole('button', { name: 'Podgląd' }).click();

  const preview = page.getByRole('dialog');
  await expect(preview.getByTestId('job-recycle-bin-preview')).toBeVisible();
  const details = preview.getByTestId('job-recycle-bin-preview-details');
  await expect(details).toContainText('Klient Testowy B');
  await expect(details).toContainText('500 600 700');
  const photos = preview.getByTestId('job-recycle-bin-preview-photos');
  await expect(photos).toContainText('Zdjęcia (2)');
  await expect(photos.locator('img')).toHaveCount(2);
  await expect(photos).toContainText('tabliczka znamionowa');
  await expect(preview).toContainText('Klient prosi o telefon przed przyjazdem');

  await preview.getByRole('button', { name: 'Zamknij' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(card.getByTestId('desktop-job-recycle-bin-row')).toHaveCount(1, { timeout: 5000 });

  await card.getByTestId('desktop-job-recycle-bin-row').getByRole('button', { name: 'Podgląd' }).click();
  page.once('dialog', (dialog) => {
    expect(dialog.message()).toContain('Usunąć na zawsze kartę');
    void dialog.accept();
  });
  await page.getByRole('dialog').getByRole('button', { name: 'Usuń na zawsze' }).click();
  await expect(card.getByTestId('desktop-job-recycle-bin-notice')).toContainText('Usunięto na zawsze kartę');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(card.getByTestId('desktop-job-recycle-bin-empty')).toBeVisible();
});

test('15.42: zaznaczenie kilku kart i usunięcie ich naraz', async ({ page }) => {
  await login(page, ADMIN);
  await deleteJobFromList(page, 'Klient Testowy B');
  await deleteJobFromList(page, 'Klient Testowy D Cudzy');
  const card = await openRecycleBin(page);
  await expect(card.getByTestId('desktop-job-recycle-bin-row')).toHaveCount(2);
  const deleteSelected = card.getByTestId('desktop-job-recycle-bin-delete-selected');
  await expect(deleteSelected).toBeDisabled();
  await expect(deleteSelected).toHaveText('Usuń zaznaczone (0)');

  await card.getByTestId('desktop-job-recycle-bin-row').filter({ hasText: 'Klient Testowy D Cudzy' }).getByRole('checkbox').check();
  await expect(deleteSelected).toHaveText('Usuń zaznaczone (1)');
  await card.getByTestId('desktop-job-recycle-bin-select-all').check();
  await expect(deleteSelected).toHaveText('Usuń zaznaczone (2)');

  page.once('dialog', (dialog) => void dialog.dismiss());
  await deleteSelected.click();
  await expect(card.getByTestId('desktop-job-recycle-bin-row')).toHaveCount(2);

  page.once('dialog', (dialog) => {
    expect(dialog.message()).toContain('Usunąć na zawsze 2 karty?');
    expect(dialog.message()).toContain('• Montaż testowy — W trakcie');
    expect(dialog.message()).toContain('• Montaż testowy — Cudzy');
    void dialog.accept();
  });
  await deleteSelected.click();
  await expect(card.getByTestId('desktop-job-recycle-bin-notice')).toContainText('Usunięto na zawsze 2 karty');
  await expect(card.getByTestId('desktop-job-recycle-bin-empty')).toBeVisible();
});
