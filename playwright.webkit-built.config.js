import { defineConfig } from '@playwright/test';

// WAWIS — E2E zbudowanej aplikacji w silniku WebKit (Safari) z profilem iPhone'a.
// Te same scenariusze co built-photo-queue-e2e i built-nameplate-e2e (Chromium): kolejka zdjęć,
// tabliczki bez internetu, czytniki offline. Uwaga: WebKit na Linuksie to silnik Safari, ale nie Safari na iOS —
// test na fizycznym iPhonie pozostaje obowiązkowy dla zmian zdjęć, offline i service workera.
//
// Świadomie poza WebKit (ograniczenia środowiska testowego, nie aplikacji — sprawdzone 26.10.2026):
// - mobile-nameplate-offline-readers-v1370: w WebKit emulacja offline Playwrighta (context.setOffline) omija
//   service worker — bez sieci nie ładuje się nawet ekran aplikacji, choć pliki są w cache (6/6).
//   Prawdziwy offline sprawdza Chromium (built-nameplate-e2e) i fizyczny iPhone.
// - mobile-nameplate-ai-saving-v1373: WebKit na Linuksie nie dekoduje syntetycznego kodu Code 128 z SVG
//   (EAN dekoduje), więc scenariusz „numer z kodu → bez AI” nie ma tu danych wejściowych.
//   Logikę sprawdza Chromium (built-nameplate-e2e) i smoke-nameplate-ai-saving-v1373; na iPhonie — test właściciela.
// - mobile-precache-offline-v1376: prawdziwy offline (context.setOffline) — jak wyżej, emulacja WebKit omija SW.
//   Pełne pobranie wersji sprawdza Chromium (built-photo-queue-e2e), smoke-sw-precache-v1376 i iPhone.
const PORT = Number(process.env.PLAYWRIGHT_BUILT_PORT || 4176);
const baseURL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: [
    'css-tokens-webkit-v1458.spec.js',
    // 14.84: motyw ciemny — przełącznik, czytelność i zrzuty ekranów w silniku Safari.
    'dark-theme-v1484.spec.js',
    'service-date-time-ios-v1392.spec.js',
    'mobile-photo-queue-repair-v1362.spec.js',
    'mobile-photo-queue-legacy-hold-v1362.spec.js',
    'mobile-offline-nameplates-all-roles-v1363.spec.js',
    'mobile-nameplate-robustness-v1123.spec.js',
    'mobile-device-draft-persistence-v1371.spec.js',
    'mobile-device-draft-save-now-v1372.spec.js',
    'mobile-indexeddb-newer-version-v1376.spec.js',
    // 15.32: lżejsza aktualizacja — kopiowanie niezmienionych plików z poprzedniej wersji (Cache API jak w Safari).
    'mobile-precache-reuse-v1532.spec.js',
    // 15.34: wymuszona CSP w silniku Safari (wasm-unsafe-eval, workery OCR, przekierowanie naklejki QR).
    'csp-enforced-v1534.spec.js',
    'mobile-lazy-screen-fallback-v1376.spec.js',
    'mobile-protocol-signature-offline-v1377.spec.js',
    'mobile-protocol-record-unknown-v1378.spec.js',
    'qr-stickers-v1408.spec.js',
    'qr-stickers-wizard-v1409.spec.js',
    'job-qr-required-v1424.spec.js',
    'leak-test-protocol-v1428.spec.js',
    // 14.46: faktura PDF w karcie Safari (ten sam sposób otwierania co protokół szczelności).
    'mobile-invoice-pdf-v1446.spec.js',
    // 14.33: baner do podpisu usunięty — wzór podpisu w Diagnostyce (palec na iPhonie, WebKit).
    'signature-pattern-v1433.spec.js',
    // 15.57: rysowanie po zdjęciu — płótno, zapis JPG i układ w silniku Safari.
    'mobile-photo-draw-v1557.spec.js',
    // 15.58: przesuwanie, zmiana rozmiaru i usuwanie elementów rysunku.
    'mobile-photo-draw-move-v1558.spec.js',
    // 15.61: protokół sam idzie do klienta po zakończeniu montażu; status wysyłki i „Wyślij ponownie”.
    'mobile-protocol-email-auto-v1561.spec.js',
    // 15.62: godziny pracy — zegar i menu administratora, pracownik bez zmian; rejestrator na iPadzie (Safari).
    'mobile-work-time-v1562.spec.js',
    'time-clock-v1562.spec.js',
  ],
  timeout: 240_000,
  expect: { timeout: 15_000 },
  // Decyzja właściciela 26.10.2026: w CI jedno ponowienie testu, który nie przeszedł (niestabilność serwera testowego).
  // Test zaliczony dopiero za drugim razem jest oznaczany w adnotacjach jako niestabilny; dwa niepowodzenia = NO-GO.
  retries: process.env.CI ? 1 : 0,
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['json', { outputFile: 'playwright-report-webkit/results.json' }], ['html', { open: 'never', outputFolder: 'playwright-report-webkit/html' }]],
  use: {
    baseURL,
    browserName: 'webkit',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `node scripts/playwright-vite-built-server.cjs ${PORT}`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 300_000,
  },
});
