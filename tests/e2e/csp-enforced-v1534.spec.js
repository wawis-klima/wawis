import fs from 'node:fs';
import path from 'node:path';
import { devices, expect, test } from '@playwright/test';
import { ADMIN, WORKER, login, loginWithoutReset, resetMockSupabase } from './mock-helpers.js';

// WAWIS 15.34 (decyzja właściciela 18.12.2026): polityka CSP przestaje tylko raportować i zaczyna blokować.
// Test na ZBUDOWANEJ aplikacji: każda odpowiedź z naszego serwera dostaje nagłówek Content-Security-Policy dokładnie
// z vercel.json (jak na Vercel, reguła "/(.*)"), a adres /u/<KOD> dostaje 404.html (jak na Vercel). Jedyny dodatek:
// adres atrapy bazy (mock-supabase.invalid) dopuszczony tam, gdzie produkcja dopuszcza adres Supabase.
// Wymóg: zero naruszeń CSP (zdarzenia securitypolicyviolation i komunikaty konsoli) na stronach bez logowania
// (naklejka QR aparatem → 404.html → formularz klienta, wycena dla klienta) i po zalogowaniu (komputer: wszystkie
// moduły i szczegóły montażu; telefon: odczyt tabliczki — OCR i czytnik kodów w WebAssembly, zdjęcie montażu).
// RED na 15.33 (polityka bez skrótu skryptu 404.html): naklejka QR zeskanowana aparatem kończy się na „Nie znaleziono”.
const vercel = JSON.parse(fs.readFileSync(path.resolve('vercel.json'), 'utf8'));
const cspHeader = vercel.headers.flatMap((rule) => rule.headers).find((header) => header.key === 'Content-Security-Policy');
const PRODUCTION_SUPABASE = 'https://uohziyaudbpwmupvljyd.supabase.co';
const MOCK_SUPABASE = 'https://mock-supabase.invalid';
const CSP = String(cspHeader?.value || '').replaceAll(PRODUCTION_SUPABASE, `${PRODUCTION_SUPABASE} ${MOCK_SUPABASE}`);
// public/404.html trafia do builda bez zmian (katalog public) — ten sam plik, który Vercel podaje dla /u/<KOD>.
const NOT_FOUND_HTML = fs.readFileSync(path.resolve('public/404.html'), 'utf8');

test.use({ serviceWorkers: 'block' });

// Tylko zbudowana aplikacja (playwright.built.config.js, playwright.webkit-built.config.js): serwer deweloperski
// Vite wstrzykuje własne skrypty i połączenia (HMR), których produkcja nie ma.
async function skipUnlessBuilt(request) {
  // Serwer deweloperski odpowiada stroną HTML na każdy adres — liczy się tylko prawdziwy plik JSON z budowy.
  const manifest = await request.get('/precache-manifest.json')
    .then((response) => response.ok() && /json/i.test(response.headers()['content-type'] || ''))
    .catch(() => false);
  test.skip(!manifest, 'Test wymaga budowy produkcyjnej (playwright.built.config.js).');
}

async function enforceCsp(context, baseURL) {
  const origin = new URL(baseURL).origin;
  // Tylko http(s): WebKit przepuszcza tu też adresy blob: tej strony (podgląd zdjęcia, PDF), których route.fetch nie pobierze.
  await context.route((url) => /^https?:$/.test(url.protocol) && url.origin === origin, async (route) => {
    const { pathname } = new URL(route.request().url());
    if (/^\/u\/[0-9A-Za-z-]{8,9}\/?$/.test(pathname)) {
      return route.fulfill({ status: 404, contentType: 'text/html; charset=utf-8', headers: { 'content-security-policy': CSP }, body: NOT_FOUND_HTML });
    }
    const response = await route.fetch();
    return route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': CSP } });
  });
  await context.addInitScript(() => {
    window.__WAWIS_CSP_VIOLATIONS__ = [];
    document.addEventListener('securitypolicyviolation', (event) => {
      window.__WAWIS_CSP_VIOLATIONS__.push(`${event.effectiveDirective || event.violatedDirective} ← ${event.blockedURI || 'inline'} (${event.sourceFile || ''}:${event.lineNumber || 0})`);
    });
  });
}

function collectConsoleViolations(page) {
  const messages = [];
  page.on('console', (message) => {
    const text = message.text();
    if (/Content Security Policy|Refused to (load|execute|connect|apply|create|evaluate|compile|frame)/i.test(text)) messages.push(text);
  });
  return messages;
}

async function expectNoViolations(page, consoleMessages) {
  const fromPage = await page.evaluate(() => window.__WAWIS_CSP_VIOLATIONS__ || []).catch(() => []);
  expect([...fromPage, ...consoleMessages], 'naruszenia CSP').toEqual([]);
}

test('15.34 sanity: polityka z vercel.json jest wymuszana (nagłówek Content-Security-Policy, bez Report-Only)', async () => {
  expect(cspHeader, 'nagłówek Content-Security-Policy w vercel.json').toBeTruthy();
  for (const directive of ["default-src 'self'", 'script-src', "object-src 'none'", "frame-ancestors 'self'"]) expect(CSP).toContain(directive);
  const reportOnly = vercel.headers.flatMap((rule) => rule.headers).find((header) => header.key === 'Content-Security-Policy-Report-Only');
  expect(reportOnly, 'bez osobnej polityki Report-Only').toBeUndefined();
});

test.describe('@mobile 15.34 CSP wymuszone — strony bez logowania', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('naklejka QR zeskanowana aparatem: /u/<KOD> → 404.html przekierowuje → formularz klienta wysyła zgłoszenie', async ({ page, context, baseURL, request }) => {
    await skipUnlessBuilt(request);
    await enforceCsp(context, baseURL);
    const consoleMessages = collectConsoleViolations(page);
    const submitted = [];
    await page.route(`${MOCK_SUPABASE}/functions/v1/qr-service-request`, async (route) => {
      const request = route.request();
      const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type', 'Content-Type': 'application/json' };
      if (request.method() === 'OPTIONS') return route.fulfill({ status: 200, headers });
      const body = JSON.parse(request.postData() || '{}');
      if (body.action === 'info') return route.fulfill({ status: 200, headers, body: JSON.stringify({ ok: true, code: 'UYE8EYCQ', company: 'WaWis-Klima', phone: '606 553 984', phoneHref: '+48606553984', assigned: true, model: 'Rotenso Imoto 3.5 kW', installationDate: '20.11.2025', nextInspection: '20.10.2026', inspectionDueNow: true }) });
      submitted.push(body);
      return route.fulfill({ status: 200, headers, body: JSON.stringify({ ok: true }) });
    });

    await page.goto('/u/UYE8EYCQ');
    await expect(page).toHaveURL(/\/\?qr=UYE8EYCQ$/);
    await expect(page.getByTestId('public-qr-page')).toContainText('Rotenso Imoto 3.5 kW');
    await page.getByRole('button', { name: 'Zgłoś awarię' }).click();
    const form = page.getByTestId('public-qr-form');
    await form.getByLabel('Twój numer telefonu').fill('600 100 200');
    await form.getByLabel('Co się dzieje z klimatyzatorem?').fill('Nie chłodzi.');
    await form.getByRole('button', { name: 'Wyślij zgłoszenie' }).click();
    await expect(page.getByTestId('public-qr-sent')).toContainText('Dziękujemy');
    expect(submitted).toHaveLength(1);
    await expectNoViolations(page, consoleMessages);
  });

  test('wycena dla klienta: treść i „Akceptuję”', async ({ page, context, baseURL, request }) => {
    await skipUnlessBuilt(request);
    await enforceCsp(context, baseURL);
    const consoleMessages = collectConsoleViolations(page);
    await page.route(`${MOCK_SUPABASE}/functions/v1/quote-public`, async (route) => {
      const request = route.request();
      const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type', 'Content-Type': 'application/json' };
      if (request.method() === 'OPTIONS') return route.fulfill({ status: 200, headers });
      const body = JSON.parse(request.postData() || '{}');
      if (body.action === 'info') {
        return route.fulfill({ status: 200, headers, body: JSON.stringify({
          ok: true, state: 'open',
          company: { name: 'WaWis Chłodnictwo i Klimatyzacja Piotr Wasik', street: 'ul. Rolnicza 40', city: '42-400 Zawiercie', email: 'biuro@wawis.pl', www: 'www.wawis.pl', phone: '606 553 984', phoneHref: '+48606553984' },
          quote: { number: 'W/12/2026/07', issue_date: '2026-12-06', valid_until: '2099-12-20', client_name: 'Jan Kowalski', client_street: 'Leśna 1', client_city: 'Zawiercie', vat_mode: 'oba', intro: '', scope: 'Montaż', discount_note: '', client_notes: '', accepted_at: null, accept_note: '' },
          items: [{ section_index: 0, section_title: 'ETAP I', name: 'Rotenso Mirai 3,5 kW', quantity: 1, unit: 'szt.', price_net: 3900 }],
        }) });
      }
      return route.fulfill({ status: 200, headers, body: JSON.stringify({ ok: true, acceptedAt: '2026-12-18T10:00:00Z' }) });
    });

    await page.goto('/?w=mockQuoteToken_abcdefghijklmnopqrstuv');
    await expect(page.getByTestId('public-quote-page')).toContainText('Wycena W/12/2026/07');
    await expect(page.getByTestId('public-quote-page')).toContainText('Jan Kowalski');
    await expectNoViolations(page, consoleMessages);
  });
});

test.describe('15.34 CSP wymuszone — komputer administratora', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('wszystkie moduły i szczegóły zakończonego montażu bez naruszeń', async ({ page, context, baseURL, request }) => {
    await skipUnlessBuilt(request);
    test.setTimeout(180_000);
    await enforceCsp(context, baseURL);
    const consoleMessages = collectConsoleViolations(page);
    await login(page, ADMIN);
    const nav = page.locator('.adminDesktopNav');
    await expect(nav).toBeVisible();
    const moduleButtons = nav.getByRole('button');
    const moduleCount = await moduleButtons.count();
    expect(moduleCount).toBeGreaterThan(5);
    for (let index = 0; index < moduleCount; index += 1) {
      await moduleButtons.nth(index).click();
      await page.waitForTimeout(700);
    }
    await nav.getByRole('button', { name: /^Montaże$/ }).click();
    await page.getByRole('button', { name: /Zakończone/ }).first().click();
    await page.getByRole('table').getByText('Klient Testowy C Zakończony', { exact: true }).click();
    await expect(page.locator('.desktopJobsDetailsPane')).toBeVisible();
    // Podgląd PDF protokołu: generator PDF, czcionki, podgląd w ramce blob:.
    await page.getByRole('button', { name: 'Podgląd PDF' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(1500);
    await expectNoViolations(page, consoleMessages);
  });
});

test.describe('@mobile 15.34 CSP wymuszone — telefon pracownika', () => {
  const { defaultBrowserType: _defaultBrowserType, ...iphone14 } = devices['iPhone 14'];
  test.use(iphone14);

  test('zdjęcie montażu i odczyt tabliczki (OCR + czytnik kodów WebAssembly) bez naruszeń', async ({ page, context, baseURL, request }) => {
    await skipUnlessBuilt(request);
    test.setTimeout(200_000);
    await enforceCsp(context, baseURL);
    const consoleMessages = collectConsoleViolations(page);
    await context.route('**/api/read-nameplate-ai', (route) => route.abort());
    await resetMockSupabase(page);
    await loginWithoutReset(page, WORKER);

    await page.locator('.statusActionButton[title="W trakcie"]').click();
    await page.getByText('Klient Testowy B', { exact: true }).click();
    await page.locator('.photoUploadBtnGallery input[type="file"]').first().setInputFiles({
      name: 'zdjecie.png',
      mimeType: 'image/png',
      buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'),
    });
    await expect(page.locator('.thumbCard').first()).toBeVisible({ timeout: 20_000 });

    await page.locator('.statusActionButton[title="W trakcie"]').click();
    await page.getByText('Klient Testowy Multi-Split', { exact: true }).click();
    await page.getByRole('button', { name: 'Tabliczki', exact: true }).click();
    await page.locator('.mobileDeviceOverviewOpen').first().click();
    await page.locator('.mobileMultiIndoorCard').first().click();
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="1600" height="900" fill="#fff"/>'
      + '<g font-family="Arial" font-weight="700"><text x="70" y="130" font-size="76">ROTENSO</text><text x="70" y="240" font-size="56">MODEL: I35Xi R14</text>'
      + '<text x="70" y="330" font-size="48">S/N: IMOTO35XI2400012345</text></g></svg>';
    await page.locator('.nameplateGalleryInput').setInputFiles({ name: 'tabliczka.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg) });
    await expect(page.locator('.nameplateCropModal')).toBeVisible();
    const cropModal = page.locator('.nameplateCropModal');
    await page.getByRole('button', { name: 'Zapisz kadr' }).click();
    const saveAnyway = page.getByRole('button', { name: 'Zapisz mimo to', exact: true });
    const outcome = await Promise.race([
      cropModal.waitFor({ state: 'hidden', timeout: 15_000 }).then(() => 'hidden'),
      saveAnyway.waitFor({ state: 'visible', timeout: 15_000 }).then(() => 'warning'),
    ]);
    if (outcome === 'warning') await saveAnyway.click();
    await expect(page.locator('.nameplateVerifyModal')).toBeVisible();
    await expect(page.locator('.nameplateVerifyMethod')).toBeVisible({ timeout: 130_000 });
    // Model tylko z nadruku (bez kodu kreskowego) — dowód, że OCR (worker + WebAssembly) zadziałał pod wymuszonym CSP.
    await expect(page.getByPlaceholder('Przepisz model z tabliczki')).toHaveValue(/I35Xi R14/i, { timeout: 30_000 });
    await expectNoViolations(page, consoleMessages);
  });
});
