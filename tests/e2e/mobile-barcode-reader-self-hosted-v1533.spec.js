import { devices, expect, test } from '@playwright/test';
import { WORKER, loginWithoutReset, resetMockSupabase } from './mock-helpers.js';

// WAWIS 15.33 (audyt 17.12.2026): uniwersalny czytnik kodów (EAN, Code 128, naklejki QR na iPhonie) ładował skrypt
// i plik zxing_reader.wasm z jsDelivr — bez kontroli integralności i z zależnością od cudzego serwera.
// Teraz oba pliki są na naszym serwerze (/ocr/). Test: jsDelivr jest zablokowany, a numer seryjny jest na tabliczce
// WYŁĄCZNIE w kodzie Code 128 (bez wydrukowanego tekstu S/N) — w Chromium na Linuksie odczyta go tylko uniwersalny
// czytnik. Gdy czytnik odczyta numer, AI nie jest wołane (13.73).
// RED na 15.32: skrypt czytnika z jsDelivr się nie ładuje — numer SN pusty, brak żądań do /ocr/.
const { defaultBrowserType: _defaultBrowserType, ...iphone14 } = devices['iPhone 14'];
test.use(iphone14);

const READER_SCRIPT = '/ocr/barcode-detector-3.2.1/ponyfill.js';
const READER_WASM = '/ocr/zxing-wasm-3.1.1/zxing_reader.wasm';
const SERIAL = 'IMOTO35XI2400012345';

// Code 128-B dla SERIAL (start, suma kontrolna i stop) — ten sam wzór co w teście 13.73.
const SERIAL_CODE128_PATTERN = 'BaAbAdBcAcAaAaCaBcAcCaBaBaCcAaAcCaBaBbAaCbBaCbAbCcAaBaBcAcAaAaCaDaCaAbBbBaBbBbBbBaBbCaBaCaAaCaBcBcAcAaBcCaAaB';

function serialCode128Bars() {
  let x = 860;
  const rectangles = [];
  for (const symbol of SERIAL_CODE128_PATTERN) {
    const width = (symbol.toUpperCase().charCodeAt(0) - 64) * 3;
    if (symbol === symbol.toUpperCase()) rectangles.push(`<rect x="${x}" y="365" width="${width}" height="120" fill="#000"/>`);
    x += width;
  }
  return rectangles.join('');
}

function nameplateWithSerialOnlyInBarcode() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1000" viewBox="0 0 1800 1000">
    <rect width="1800" height="1000" fill="#fff"/>
    <rect x="20" y="20" width="1760" height="960" fill="none" stroke="#000" stroke-width="6"/>
    <g fill="#000" font-family="Arial, Helvetica, sans-serif" font-weight="700">
      <text x="70" y="125" font-size="76">ROTENSO</text>
      <text x="70" y="220" font-size="56">MODEL: I35Xi R14</text>
      <text x="70" y="285" font-size="40">INDOOR UNIT   230V ~ 50Hz</text>
      <text x="70" y="350" font-size="40">Cooling capacity: 3.5 kW   Refrigerant: R32</text>
      ${serialCode128Bars()}
      <text x="70" y="875" font-size="42">MADE IN P.R.C.</text>
    </g>
  </svg>`;
  return { name: 'rotenso-sn-tylko-w-kodzie.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg) };
}

test('@mobile 15.33 czytnik kodów z własnego serwera: numer SN z Code 128 bez jsDelivr', async ({ page, context }) => {
  test.setTimeout(200_000);
  const cdnAttempts = [];
  let aiRequests = 0;
  const readerResponses = new Map();
  await context.route(/jsdelivr\.net/i, (route) => { cdnAttempts.push(route.request().url()); return route.abort(); });
  await context.route('**/api/read-nameplate-ai', (route) => { aiRequests += 1; return route.abort(); });
  page.on('response', (response) => {
    const { pathname } = new URL(response.url());
    if (pathname === READER_SCRIPT || pathname === READER_WASM) readerResponses.set(pathname, response.status());
  });

  await resetMockSupabase(page);
  await loginWithoutReset(page, WORKER);
  await page.locator('.statusActionButton[title="W trakcie"]').click();
  await page.getByText('Klient Testowy Multi-Split', { exact: true }).click();
  await page.getByRole('button', { name: 'Tabliczki', exact: true }).click();
  await page.locator('.mobileDeviceOverviewOpen').first().click();
  await page.locator('.mobileMultiIndoorCard').first().click();

  await page.locator('.nameplateGalleryInput').setInputFiles(nameplateWithSerialOnlyInBarcode());
  const cropModal = page.locator('.nameplateCropModal');
  await expect(cropModal).toBeVisible();
  await page.getByRole('button', { name: 'Zapisz kadr' }).click();
  const saveAnyway = page.getByRole('button', { name: 'Zapisz mimo to', exact: true });
  const outcome = await Promise.race([
    cropModal.waitFor({ state: 'hidden', timeout: 15_000 }).then(() => 'hidden'),
    saveAnyway.waitFor({ state: 'visible', timeout: 15_000 }).then(() => 'warning'),
  ]);
  if (outcome === 'warning') await saveAnyway.click();
  await expect(page.locator('.nameplateVerifyModal')).toBeVisible();
  await expect(page.locator('.nameplateVerifyMethod')).toBeVisible({ timeout: 130_000 });

  const serialInput = page.getByPlaceholder('Przepisz numer seryjny');
  try {
    await expect(serialInput).toHaveValue(SERIAL, { timeout: 60_000 });
  } catch (error) {
    const modalText = await page.locator('.nameplateVerifyModal').innerText().catch(() => '');
    throw new Error(`${error.message}\nOkno tabliczki: ${modalText.replace(/\s+/g, ' ').slice(0, 600)}\njsDelivr: ${cdnAttempts.length}, /ocr/: ${JSON.stringify([...readerResponses])}`);
  }
  expect(readerResponses.get(READER_SCRIPT), 'skrypt czytnika z /ocr/').toBe(200);
  expect(readerResponses.get(READER_WASM), 'plik zxing_reader.wasm z /ocr/').toBe(200);
  expect(cdnAttempts, 'żadnego żądania do jsDelivr').toEqual([]);
  expect(aiRequests, 'numer z kodu kreskowego — AI nie jest wołane').toBe(0);
});
