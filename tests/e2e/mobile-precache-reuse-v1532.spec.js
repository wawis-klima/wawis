import fs from 'node:fs';
import path from 'node:path';
import { devices, expect, test } from '@playwright/test';
import { resetMockSupabase } from './mock-helpers.js';

// WAWIS 15.32 (audyt 17.12.2026) — lżejsza aktualizacja telefonu w prawdziwej przeglądarce (service worker, Cache API).
// Nowa wersja kopiuje niezmienione pliki /assets/ (skrót treści w nazwie) z poprzedniej wersji zapisanej w telefonie,
// a z serwera pobiera tylko pozostałe. Symulacja „następnej wersji”: ten sam build, inna nazwa cache w push-sw.js.
// Serwer w drugiej fazie odpowiada na /assets/* znacznikiem — jeśli plik w nowej wersji ma oryginalną treść, został
// skopiowany z telefonu. Kontrola, że przechwytywanie działa dla zapytań service workera: /logo.png (zawsze z serwera).
// Bez tagu @mobile: lista plików wersji istnieje tylko w budowie produkcyjnej (playwright.built.config.js).
const { defaultBrowserType: _defaultBrowserType, ...iphone14 } = devices['iPhone 14'];
test.use({ ...iphone14, serviceWorkers: 'allow' });

const NEXT_CACHE = 'wawis-app-shell-v99.99';
const NETWORK_MARKER = '/*Z-SERWERA-15.32*/';

test('15.32: następna wersja kopiuje niezmienione pliki z telefonu, z serwera pobiera resztę', async ({ page, browserName }) => {
  test.setTimeout(240_000);
  await resetMockSupabase(page);
  // WebKit (silnik Safari) uruchamia ten test w webkit-built-e2e — dowód zachowania Cache API jak na iPhonie.
  // Gdyby testowy WebKit nie uruchomił service workera, test jest pomijany (z opisem), a nie zaliczany.
  const controlled = await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller), null, { timeout: 60_000 })
    .then(() => true, () => false);
  test.skip(!controlled && browserName === 'webkit', 'Testowy WebKit nie uruchomił service workera.');
  expect(controlled, 'service worker steruje stroną').toBe(true);
  const manifest = await page.evaluate(async () => {
    try { return await (await fetch('/precache-manifest.json', { cache: 'no-store' })).json(); } catch { return null; }
  });
  test.skip(!manifest, 'Lista plików wersji (precache-manifest.json) jest tylko w budowie produkcyjnej.');

  const version = await page.evaluate(async () => (await (await fetch('/app-version.json', { cache: 'no-store' })).json()).version);
  const currentCache = `wawis-app-shell-v${version}`;
  await expect.poll(async () => page.evaluate(async ({ cacheName, urls }) => {
    if (!(await caches.has(cacheName))) return ['brak cache'];
    const cache = await caches.open(cacheName);
    const missing = [];
    for (const url of urls) if (!(await cache.match(url))) missing.push(url);
    return missing;
  }, { cacheName: currentCache, urls: manifest.critical }), { timeout: 60_000, intervals: [1000] }).toEqual([]);

  const assetUrls = manifest.critical.filter((url) => /^\/assets\/[^/]+-[A-Za-z0-9_-]{8}\.(js|css)$/.test(url));
  expect(assetUrls.length).toBeGreaterThan(5);
  const sample = assetUrls.slice(0, 3);
  const originals = await page.evaluate(async ({ cacheName, urls }) => {
    const cache = await caches.open(cacheName);
    return Promise.all(urls.map(async (url) => (await (await cache.match(url)).text()).slice(0, 200)));
  }, { cacheName: currentCache, urls: sample });

  // Faza 2: „następna wersja” na dysku serwera (ta sama długość plików — serwer zna ich rozmiary).
  const distDir = path.resolve(process.cwd(), 'dist-e2e-built');
  test.skip(!fs.existsSync(path.join(distDir, 'push-sw.js')), 'Test wymaga budowy dist-e2e-built (playwright.built.config.js).');
  const swPath = path.join(distDir, 'push-sw.js');
  const swOriginal = fs.readFileSync(swPath);
  const nextSw = swOriginal.toString('utf8').replace(/wawis-app-shell-v\d+\.\d+"/, `${NEXT_CACHE}"`);
  expect(Buffer.byteLength(nextSw)).toBe(swOriginal.length);
  const swapped = [...sample, '/logo.png'].map((url) => {
    const file = path.join(distDir, url);
    const original = fs.readFileSync(file);
    const marker = Buffer.alloc(original.length, ' ');
    Buffer.from(url === '/logo.png' ? 'LOGO-Z-SERWERA' : NETWORK_MARKER).copy(marker);
    return { file, original, marker };
  });
  try {
    fs.writeFileSync(swPath, nextSw);
    for (const item of swapped) fs.writeFileSync(item.file, item.marker);

    await page.evaluate(async () => { const registration = await navigator.serviceWorker.getRegistration(); await registration.update(); });
    await expect.poll(async () => page.evaluate(async ({ cacheName, urls }) => {
      if (!(await caches.has(cacheName))) return ['brak cache'];
      const cache = await caches.open(cacheName);
      const missing = [];
      for (const url of [...urls, '/logo.png']) if (!(await cache.match(url))) missing.push(url);
      return missing;
    }, { cacheName: NEXT_CACHE, urls: manifest.critical }), { timeout: 90_000, intervals: [1000] }).toEqual([]);
  } finally {
    fs.writeFileSync(swPath, swOriginal);
    for (const item of swapped) fs.writeFileSync(item.file, item.original);
  }

  const next = await page.evaluate(async ({ cacheName, urls }) => {
    const cache = await caches.open(cacheName);
    const assets = await Promise.all(urls.map(async (url) => (await (await cache.match(url)).text()).slice(0, 200)));
    const logo = await (await cache.match('/logo.png')).text();
    return { assets, logo };
  }, { cacheName: NEXT_CACHE, urls: sample });

  // Kontrola: druga faza naprawdę pobierała z serwera (inaczej test nic by nie dowodził).
  expect(next.logo.trim(), 'service worker pobrał /logo.png z serwera (znacznik)').toBe('LOGO-Z-SERWERA');
  for (let index = 0; index < sample.length; index += 1) {
    expect(next.assets[index], `${sample[index]} skopiowany z telefonu, nie z serwera`).toBe(originals[index]);
    expect(next.assets[index]).not.toContain(NETWORK_MARKER);
  }
});
