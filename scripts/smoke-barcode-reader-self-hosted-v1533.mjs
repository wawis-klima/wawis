// WAWIS 15.33 — uniwersalny czytnik kodów z własnego serwera (/ocr/) zamiast z jsDelivr.
// Sprawdza: pliki 1:1 z npm (przypięte sumy SHA-256), wersja kodu JS zgodna z plikiem .wasm, biblioteka dostaje
// ścieżkę .wasm z /ocr/ (fail-closed bez tej opcji), gotowość offline rozpoznaje tylko nowe pliki.
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {
  BARCODE_READER_SCRIPT_PATH,
  BARCODE_READER_WASM_PATH,
  BARCODE_READER_SCRIPT_CACHE_PATTERN,
  BARCODE_READER_WASM_CACHE_PATTERN,
} from '../src/modules/barcode-reader-assets.js';
import { configureLocalBarcodeReaderWasm } from '../src/modules/desktop-nameplate-barcode.js';

// Sumy plików z pakietów npm barcode-detector@3.2.1 (dist/iife/ponyfill.js) i zxing-wasm@3.1.1
// (dist/reader/zxing_reader.wasm); archiwa sprawdzone sumą kontrolną rejestru npm 17.12.2026.
const PINNED = {
  [BARCODE_READER_SCRIPT_PATH]: '831600708895a36fe19303750dc0f1cd7bfc88e23351aec83d370e6b44308f1c',
  [BARCODE_READER_WASM_PATH]: '6a858c01e076bab3a1bd413e4f2cf5e5e45f819a0d9441d83c66993bc48ed38f',
};
for (const [assetPath, expected] of Object.entries(PINNED)) {
  assert.ok(assetPath.startsWith('/ocr/'), `${assetPath}: w /ocr/ (trwały cache czytników, poza listą aktualizacji)`);
  const file = `public${assetPath}`;
  assert.ok(fs.existsSync(file), `brak pliku ${file}`);
  const actual = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  assert.equal(actual, expected, `${file}: plik różni się od wersji z npm`);
}
for (const dir of ['public/ocr/barcode-detector-3.2.1', 'public/ocr/zxing-wasm-3.1.1']) {
  assert.match(fs.readFileSync(`${dir}/LICENSE.txt`, 'utf8'), /MIT License/, `${dir}: licencja MIT obok pliku`);
}

// Kod JS czytnika musi pasować do pliku .wasm (inna wersja = błąd uruchomienia na telefonie).
const ponyfill = fs.readFileSync(`public${BARCODE_READER_SCRIPT_PATH}`, 'utf8');
assert.ok(ponyfill.includes('zxing-wasm@3.1.1'), 'ponyfill 3.2.1 zbudowany dla zxing-wasm 3.1.1');
assert.ok(ponyfill.includes('e.prepareZXingModule='), 'ponyfill udostępnia prepareZXingModule');

// Biblioteka dostaje ścieżkę .wasm z /ocr/ — zamiast domyślnego adresu jsDelivr.
const calls = [];
assert.equal(configureLocalBarcodeReaderWasm({ prepareZXingModule: (options) => calls.push(options) }), true);
assert.equal(configureLocalBarcodeReaderWasm({ prepareZXingModule: (options) => calls.push(options) }), true);
const { locateFile } = calls[0].overrides;
assert.equal(locateFile('zxing_reader.wasm', 'https://fastly.jsdelivr.net/npm/zxing-wasm@3.1.1/dist/reader/'), BARCODE_READER_WASM_PATH);
assert.equal(locateFile('inny.js', '/x/'), '/x/inny.js');
assert.equal(calls[0].overrides, calls[1].overrides, 'te same opcje (referencja) — bez przeładowania uruchomionego modułu');
const legacy = [];
assert.equal(configureLocalBarcodeReaderWasm({ setZXingModuleOverrides: (options) => legacy.push(options) }), true);
assert.equal(legacy[0].locateFile('zxing_reader.wasm', ''), BARCODE_READER_WASM_PATH);
assert.equal(configureLocalBarcodeReaderWasm({}), false, 'bez API opcji czytnik nie startuje (fail-closed, bez CDN)');
assert.equal(configureLocalBarcodeReaderWasm(undefined), false);

// Gotowość offline: tylko nowe pliki. Stare wpisy z jsDelivr w cache telefonu nie mogą udawać gotowości.
const origin = 'https://wawis-klima.vercel.app';
assert.ok(BARCODE_READER_SCRIPT_CACHE_PATTERN.test(`${origin}${BARCODE_READER_SCRIPT_PATH}`));
assert.ok(BARCODE_READER_WASM_CACHE_PATTERN.test(`${origin}${BARCODE_READER_WASM_PATH}`));
assert.ok(!BARCODE_READER_SCRIPT_CACHE_PATTERN.test('https://fastly.jsdelivr.net/npm/barcode-detector@3.2.1/dist/iife/ponyfill.min.js'));
assert.ok(!BARCODE_READER_WASM_CACHE_PATTERN.test('https://fastly.jsdelivr.net/npm/zxing-wasm@3.1.1/dist/reader/zxing_reader.wasm'));
const warmup = fs.readFileSync('src/mobile791/modules/nameplate-reader-warmup.js', 'utf8');
assert.ok(warmup.includes('BARCODE_READER_SCRIPT_CACHE_PATTERN.test(url)') && warmup.includes('BARCODE_READER_WASM_CACHE_PATTERN.test(url)'));
assert.doesNotMatch(warmup, /\/npm\//, 'rozgrzewanie nie rozpoznaje już plików z jsDelivr');

// Lista plików aktualizacji pomija /ocr/ (czytniki mają własny, trwały cache).
assert.match(fs.readFileSync('scripts/vite-precache-manifest.mjs', 'utf8'), /EXCLUDED_PREFIXES = \['ocr\/'\]/);

console.log('PASS WAWIS 15.33 — czytnik kodów z /ocr/: pliki 1:1 z npm, .wasm z własnego serwera, gotowość offline tylko dla nowych plików.');
