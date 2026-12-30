// WAWIS 15.75 — zdjęcie przy odbiciu na iPadzie (właściciel 30.12.2026). Kamerę udaje Chromium; prawdziwą sprawdził właściciel
// stroną próbną 15.74. Najważniejsze: odbicie działa tak samo z kamerą, bez kamery i bez internetu.
import { expect, test } from '@playwright/test';
import { resetMockSupabase } from './mock-helpers.js';
import { NOW } from './work-time-helpers.js';

test.use({ viewport: { width: 768, height: 1024 }, hasTouch: true, userAgent: 'Mozilla/5.0 (iPad; CPU OS 15_8_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148' });
const KEY = 'a1b2c3d4'.repeat(8);
const NAMES = { '0011112222': 'Jan', '0033334444': 'Ewa' };

async function open(page, { photos = true, camera = 'ok' } = {}) {
  const server = { photos, mode: 'ok', photoMode: 'ok', log: [], images: [], open: new Set() };
  await page.route('https://mock-supabase.invalid/functions/v1/time-clock', async (route) => {
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' };
    if (server.mode === 'offline') { await route.abort('internetdisconnected'); return; }
    if (route.request().method() === 'OPTIONS') { await route.fulfill({ status: 200, headers, body: 'ok' }); return; }
    const body = route.request().postDataJSON();
    if (body.action === 'state') { await route.fulfill({ headers, json: { device: 'iPad', device_id: 'x', server_time: new Date(NOW).toISOString(), photos: server.photos, cards: [] } }); return; }
    if (body.action === 'photo') {
      if (server.photoMode === 'broken') { await route.fulfill({ status: 503, headers, json: { error: 'Usługa chwilowo niedostępna.', retry: true } }); return; }
      server.log.push(['photo', body.clientId]); server.images.push(body.image);
      await route.fulfill({ headers, json: { ok: true, saved: true } });
      return;
    }
    const name = NAMES[body.card];
    const outcome = !name ? 'unknown' : server.open.has(body.card) ? 'repeat' : 'start';
    if (name) server.open.add(body.card);
    server.log.push([outcome, body.clientId]);
    await route.fulfill({ headers, json: { outcome, name, at: new Date(NOW).toISOString(), previous: 'start', card_tail: body.card.slice(-4) } });
  });
  await page.addInitScript((mode) => {
    window.__camera = { calls: 0, tracks: [], mode };
    const media = navigator.mediaDevices;
    const real = media.getUserMedia.bind(media);
    media.getUserMedia = async (constraints) => {
      window.__camera.calls += 1;
      if (window.__camera.mode === 'denied') throw Object.assign(new Error('x'), { name: 'NotAllowedError' });
      const stream = await real(constraints);
      window.__camera.tracks.push(...stream.getTracks());
      return stream;
    };
  }, camera);
  await page.clock.setFixedTime(new Date(NOW));
  await resetMockSupabase(page);
  await page.evaluate((key) => window.localStorage.setItem('wawis-time-clock-device-v1562', JSON.stringify({ key, name: 'iPad' })), KEY);
  await page.goto('/');
  await expect(page.getByTestId('time-clock-clock')).toHaveText('12:30');
  return server;
}
const tap = async (page, card) => { await page.keyboard.type(card, { delay: 4 }); await page.keyboard.press('Enter'); };
const camera = (page) => page.evaluate(() => ({ calls: window.__camera.calls, live: window.__camera.tracks.filter((track) => track.readyState === 'live').length }));
const cameraReady = (page) => expect.poll(async () => (await camera(page)).calls).toBeGreaterThan(0); // iPad wie już, że zdjęcia są włączone
const title = (page) => page.getByTestId('time-clock-title');

test('wyłączone: kamera się nie włącza', async ({ page }) => {
  const server = await open(page, { photos: false });
  await tap(page, '0011112222');
  await expect(title(page)).toHaveText('Dzień dobry, Jan');
  await page.waitForTimeout(1500);
  expect(await camera(page)).toEqual({ calls: 0, live: 0 });
  expect(server.log.map(([what]) => what)).toEqual(['start']);
});

test('włączone: zdjęcie tylko do startu i końca, po zapisaniu odbicia; kamera sama gaśnie', async ({ page }) => {
  test.setTimeout(60_000);
  const server = await open(page);
  await cameraReady(page);
  await expect(page.getByText(/zdjęci/i)).toHaveCount(0); // 15.77: bez napisu na ekranie (decyzja właściciela)
  expect(await page.evaluate(() => [document.documentElement.scrollWidth <= window.innerWidth, document.documentElement.scrollHeight <= window.innerHeight])).toEqual([true, true]);
  await tap(page, '0011112222');
  await expect(title(page)).toHaveText('Dzień dobry, Jan');
  await expect.poll(() => server.images.length).toBe(1);
  expect(server.log).toEqual([['start', server.log[0][1]], ['photo', server.log[0][1]]]);
  const bytes = Buffer.from(server.images[0], 'base64');
  expect([bytes[0], bytes[1], bytes[2]]).toEqual([0xff, 0xd8, 0xff]);
  expect(bytes.length).toBeLessThan(280_000);
  const size = await page.evaluate(async (image) => { const picture = new Image(); picture.src = `data:image/jpeg;base64,${image}`; await picture.decode(); return [picture.naturalWidth, picture.naturalHeight]; }, server.images[0]);
  expect(size).toEqual([480, 640]);
  // Dwie osoby jedna za drugą, potem pomyłkowe przyłożenie i nieznany brelok.
  await tap(page, '0033334444');
  await expect(title(page)).toHaveText('Dzień dobry, Ewa');
  await tap(page, '0011112222');
  await tap(page, '0099998888');
  await expect(title(page)).toHaveText('Nieznany brelok');
  await expect.poll(() => server.images.length).toBe(2);
  await page.waitForTimeout(2000);
  expect(server.log.filter(([what]) => what === 'photo').map(([, id]) => id)).toEqual(server.log.filter(([what]) => what === 'start').map(([, id]) => id));
  await expect.poll(async () => (await camera(page)).live, { timeout: 12_000 }).toBe(0);
  // Czytnik dalej ma zaznaczone pole — kamera go nie odłącza.
  await expect(page.getByTestId('time-clock-reader')).toBeFocused();
});

test('bez internetu: odbicie i zdjęcie czekają, także po ponownym otwarciu; najpierw idzie odbicie', async ({ page }) => {
  test.setTimeout(60_000);
  const server = await open(page);
  await cameraReady(page);
  server.mode = 'offline';
  await tap(page, '0011112222');
  await expect(title(page)).toHaveText('Zapisano');
  const saved = () => page.evaluate(() => new Promise((resolve) => { const opened = indexedDB.open('wawis-time-clock-photos-v1575'); opened.onsuccess = () => { const all = opened.result.transaction('photos').objectStore('photos').getAll(); all.onsuccess = () => { opened.result.close(); resolve(all.result.length); }; }; }));
  await expect.poll(saved).toBe(1);
  await page.reload();
  await expect(page.getByTestId('time-clock-waiting')).toHaveText('Czeka na wysłanie: 1');
  server.photoMode = 'broken';
  server.mode = 'ok';
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.getByTestId('time-clock-waiting')).toHaveCount(0);
  expect(server.log.map(([what]) => what)).toEqual(['start']);
  expect(await saved()).toBe(1); // serwer plików chwilowo nie działa: zdjęcie zostaje do następnej próby
  server.photoMode = 'ok';
  await expect.poll(() => server.log.map(([what]) => what), { timeout: 20_000 }).toEqual(['start', 'photo']);
  expect(server.log[1][1]).toBe(server.log[0][1]);
  await expect.poll(saved).toBe(0);
});

test('brak zgody na kamerę: odbicia działają, ekran o tym mówi i nie pyta przy każdym breloku', async ({ page }) => {
  const server = await open(page, { camera: 'denied' });
  await expect(page.getByTestId('time-clock-camera')).toContainText('Kamera nie działa');
  await tap(page, '0011112222');
  await expect(title(page)).toHaveText('Dzień dobry, Jan');
  await tap(page, '0033334444');
  await expect(title(page)).toHaveText('Dzień dobry, Ewa');
  expect((await camera(page)).calls).toBe(1);
  expect(server.log.map(([what]) => what)).toEqual(['start', 'start']);
  // Po naprawieniu ustawień wystarczy dotknąć ekranu.
  await page.evaluate(() => { window.__camera.mode = 'ok'; });
  await page.touchscreen.tap(380, 500);
  await expect(page.getByTestId('time-clock-camera')).toHaveCount(0);
});
