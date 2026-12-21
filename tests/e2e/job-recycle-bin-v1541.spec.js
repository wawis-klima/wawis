import { expect, test } from '@playwright/test';
import { ADMIN, WORKER, login } from './mock-helpers.js';

// WAWIS 15.41 — Diagnostyka na komputerze: Kosz zleceń (decyzja właściciela 21.12.2026). Dane fikcyjne.
// Usunięta karta czeka w koszu ze zdjęciami: „Przywróć” wraca ją na listę, „Usuń na zawsze” kasuje ją z plikami
// (funkcja serwera job-recycle-bin-purge). Osobny przycisk usuwa pliki, do których nie prowadzi żadna karta.
test.use({ viewport: { width: 1440, height: 1000 } });

async function deleteJobFromList(page, client) {
  await page.getByRole('button', { name: /^Montaże$/ }).click();
  await page.getByRole('button', { name: /W trakcie:/ }).click();
  const row = page.getByRole('table').getByText(client, { exact: true });
  await expect(row).toBeVisible();
  await row.click();
  await page.getByRole('button', { name: 'Usuń kartę' }).click();
  await expect(page.getByText('Karta trafi do kosza zleceń')).toBeVisible();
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

test('15.41: usunięta karta trafia do kosza — przywróć, potem usuń na zawsze', async ({ page }) => {
  await login(page, ADMIN);
  await page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
    const job = store.jobs.find((item) => item.client === 'Klient Testowy B');
    store.photos.push(
      { id: 'mock-1541-photo-1', job_id: job.id, storage_path: `${job.id}/a.jpg`, image_url: '', created_at: '2026-12-01T10:00:00Z' },
      { id: 'mock-1541-photo-2', job_id: job.id, storage_path: `${job.id}/b.jpg`, image_url: '', created_at: '2026-12-01T10:00:00Z' },
    );
  }));
  await deleteJobFromList(page, 'Klient Testowy B');

  let card = await openRecycleBin(page);
  await expect(card.getByTestId('desktop-job-recycle-bin-status')).toContainText('W koszu: 1');
  const entry = card.getByTestId('desktop-job-recycle-bin-row');
  await expect(entry).toHaveCount(1);
  await expect(entry).toContainText('Klient Testowy B');
  await expect(entry.getByTestId('desktop-job-recycle-bin-files')).toContainText('2 zdjęcia, 0 protokołów');

  page.once('dialog', (dialog) => {
    expect(dialog.message()).toContain('Wróci na listę zleceń razem ze zdjęciami i protokołami.');
    void dialog.accept();
  });
  await entry.getByRole('button', { name: 'Przywróć' }).click();
  await expect(card.getByTestId('desktop-job-recycle-bin-notice')).toContainText('Przywrócono kartę');
  await expect(card.getByTestId('desktop-job-recycle-bin-empty')).toBeVisible();
  // Karta wróciła na listę montaży (przywracanie w bazie — istniejąca funkcja admin_restore_deleted_job).
  await page.getByRole('button', { name: /^Montaże$/ }).click();
  await page.getByRole('button', { name: /W trakcie:/ }).click();
  await expect(page.getByRole('table').getByText('Klient Testowy B', { exact: true })).toBeVisible();

  await deleteJobFromList(page, 'Klient Testowy B');
  card = await openRecycleBin(page);
  page.once('dialog', (dialog) => {
    expect(dialog.message()).toContain('Usunąć na zawsze kartę');
    expect(dialog.message()).toContain('Zostaną skasowane: 2 zdjęcia, 0 protokołów');
    expect(dialog.message()).toContain('Karty nie będzie można przywrócić w aplikacji.');
    void dialog.accept();
  });
  await card.getByTestId('desktop-job-recycle-bin-row').getByRole('button', { name: 'Usuń na zawsze' }).click();
  await expect(card.getByTestId('desktop-job-recycle-bin-notice')).toContainText('Usunięto na zawsze kartę');
  await expect(card.getByTestId('desktop-job-recycle-bin-empty')).toBeVisible();
  await expect(card.getByTestId('desktop-job-recycle-bin-status')).toContainText('W koszu: 0');
});

test('15.41: anulowanie nie usuwa, pliki bez karty usuwa osobny przycisk', async ({ page }) => {
  await login(page, ADMIN);
  await page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
    store.mock_orphan_files = [
      { bucket: 'job-photos', path: '1bf4c5fe-c49e-4064-92df-cdc93f38065d/a.jpg', size: 700000, reason: 'deleted_job' },
      { bucket: 'job-photos', path: 'mock-job-001/old.jpg', size: 400000, reason: 'deleted_photo' },
    ];
  }));
  await deleteJobFromList(page, 'Klient Testowy B');
  const card = await openRecycleBin(page);
  await expect(card.getByTestId('desktop-job-recycle-bin-status')).toContainText('W koszu: 1 · pliki bez karty: 2');

  page.once('dialog', (dialog) => void dialog.dismiss());
  await card.getByTestId('desktop-job-recycle-bin-row').getByRole('button', { name: 'Usuń na zawsze' }).click();
  await expect(card.getByTestId('desktop-job-recycle-bin-row')).toHaveCount(1);

  const orphans = card.getByTestId('desktop-job-recycle-bin-orphans');
  await expect(orphans).toContainText('Usuń pliki bez karty (2, 1,0 MB)');
  page.once('dialog', (dialog) => {
    expect(dialog.message()).toContain('pliki kart usuniętych przed powstaniem kosza: 1');
    expect(dialog.message()).toContain('skasowane zdjęcia, których pliki zostały na serwerze: 1');
    void dialog.accept();
  });
  await orphans.click();
  await expect(card.getByTestId('desktop-job-recycle-bin-notice')).toContainText('Usunięto 2 pliki bez karty.');
  await expect(orphans).toHaveCount(0);
  await expect(card.getByTestId('desktop-job-recycle-bin-row')).toHaveCount(1, { timeout: 5000 });
});

test('15.41: pracownik nie widzi kosza zleceń', async ({ page }) => {
  await login(page, WORKER);
  const diag = page.getByRole('button', { name: 'Diagnostyka' });
  if (await diag.count()) {
    await diag.first().click();
    await expect(page.getByRole('heading', { name: 'Diagnostyka', exact: true })).toBeVisible();
  }
  await expect(page.getByTestId('desktop-job-recycle-bin-card')).toHaveCount(0);
});
