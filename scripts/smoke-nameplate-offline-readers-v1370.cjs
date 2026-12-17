// WAWIS 13.70: czytniki tabliczek muszą działać bez internetu (iPhone, tryb samolotowy).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const sw = read('public/push-sw.js');
assert.match(sw, /const NAMEPLATE_READER_CACHE = "wawis-nameplate-readers-v1";/);
assert.match(sw, /url\.pathname\.startsWith\("\/ocr\/"\)/, 'OCR files must be cached');
// 15.33: czytnik Code 128 / QR (skrypt i zxing WASM) z własnego serwera /ocr/ — ta sama reguła cache co OCR.
const assets = read('src/modules/barcode-reader-assets.js');
assert.match(assets, /'\/ocr\/barcode-detector-3\.2\.1\/ponyfill\.js'/, 'Code 128 reader must be cached (/ocr/)');
assert.match(assets, /'\/ocr\/zxing-wasm-3\.1\.1\/zxing_reader\.wasm'/, 'zxing WASM must be cached (/ocr/)');
assert.doesNotMatch(sw, /jsdelivr/, 'no CDN reader in the service worker');
// Cache czytników nie może być kasowany przy aktualizacji wersji (usuwamy tylko wawis-app-shell-*).
assert.match(sw, /key\.startsWith\("wawis-app-shell-"\)/);
assert.ok(!/wawis-app-shell-v[\d.]+.*NAMEPLATE_READER_CACHE/.test(sw));
// Obsługa czytników przed odrzuceniem zapytań spoza domeny.
assert.ok(sw.indexOf('isNameplateReaderAsset(url)') < sw.indexOf('if (url.origin !== self.location.origin || request.headers.has("range")) return;'));

const ocr = read('src/modules/desktop-nameplate-model-ocr.js');
assert.match(ocr, /workerBlobURL: false/, 'OCR worker must load from /ocr/ so the service worker can serve it offline');
assert.match(ocr, /if \(warmupOnlyWorker\) await cancelDesktopNameplateModelOcr\(\);/, 'Warm-up must not kill a worker used by a real read');

const warm = read('src/mobile791/modules/nameplate-reader-warmup.js');
assert.match(warm, /navigator\.onLine === false/);
assert.match(warm, /navigator\.serviceWorker\.controller/);
assert.match(read('src/mobile791/App.jsx'), /scheduleNameplateReaderWarmup\(\)/);
// 14.77: karta „Odczyt tabliczek bez internetu” usunięta z Diagnostyki (decyzja właściciela 22.11.2026);
// czytniki pobierają się same przy starcie aplikacji (scheduleNameplateReaderWarmup powyżej).
assert.match(warm, /export async function prepareNameplateReadersNow/);
assert.match(read('src/modules/desktop-nameplate-barcode.js'), /export async function warmUniversalBarcodeReader/);

console.log('smoke-nameplate-offline-readers-v1370: OK');
