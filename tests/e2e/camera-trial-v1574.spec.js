// WAWIS 15.74 — strona próbna kamery na iPadzie: sama robi zdjęcie i nigdzie go nie wysyła.
import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 768, height: 1024 } });

test('15.74: w przeglądarce prosi o ikonę; z ikony robi zdjęcie bez dotykania i niczego nie wysyła', async ({ page }) => {
  const sent = [];
  page.on('request', (request) => { if (request.method() !== 'GET' || !request.url().startsWith('http://127.0.0.1')) sent.push(request.url()); });
  await page.goto('/proba-kamery.html');
  const verdict = page.getByTestId('camera-verdict');
  await expect(verdict).toContainText('Dodaj tę stronę do ekranu początkowego');
  await expect(page.getByTestId('camera-results').locator('li')).toHaveCount(0);

  await page.goto('/proba-kamery.html?start=1');
  await expect(verdict).toHaveText('Kamera działa bez pytania: 1 z 1');
  await expect(page.getByTestId('camera-results').locator('li')).toHaveText(/zdjęcie zrobione/);
  const painted = await page.getByTestId('camera-photo').evaluate((canvas) => canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.some((value, index) => index % 4 !== 3 && value > 0));
  expect(painted).toBe(true);
  expect(await page.locator('video').evaluate((node) => node.srcObject)).toBeNull(); // kamera wyłączona po zdjęciu
  expect(sent).toEqual([]);
  expect(await page.evaluate(() => [localStorage.length, document.documentElement.scrollWidth <= window.innerWidth])).toEqual([0, true]);
});

test('15.74: pytanie o zgodę i odmowa są pokazane jako niepowodzenie', async ({ page }) => {
  await page.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => new Promise((_, reject) => setTimeout(() => reject(Object.assign(new Error('x'), { name: 'NotAllowedError' })), 7000)); });
  await page.goto('/proba-kamery.html?start=1');
  await expect(page.getByTestId('camera-verdict')).toHaveText('iPad pyta o zgodę na kamerę');
  await expect(page.getByTestId('camera-verdict')).toHaveText('Kamera pyta albo nie działa: 1 z 1');
  await expect(page.getByTestId('camera-results').locator('li')).toHaveText(/brak zgody na kamerę/);
});
