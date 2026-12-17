// WAWIS 15.33: uniwersalny czytnik kodów (EAN/Code 128/QR) z własnego serwera zamiast z jsDelivr.
// Pliki są skopiowane 1:1 z pakietów npm (barcode-detector 3.2.1, zxing-wasm 3.1.1 — licencje MIT obok plików)
// i leżą w /ocr/, więc service worker zapisuje je w trwałym cache czytników („wawis-nameplate-readers-v1”),
// a lista plików aktualizacji aplikacji ich nie obejmuje (scripts/vite-precache-manifest.mjs).
// Wersja w ścieżce: nowy plik = nowy adres, bez ryzyka starego pliku w pamięci telefonu.

export const BARCODE_READER_SCRIPT_PATH = '/ocr/barcode-detector-3.2.1/ponyfill.js';
export const BARCODE_READER_WASM_PATH = '/ocr/zxing-wasm-3.1.1/zxing_reader.wasm';

// Rozpoznawanie plików czytnika w trwałym cache (gotowość do pracy bez internetu). Celowo tylko nowe ścieżki:
// stare pliki z jsDelivr w cache nie oznaczają już gotowości, więc telefon raz pobierze czytnik z /ocr/.
export const BARCODE_READER_SCRIPT_CACHE_PATTERN = /\/ocr\/barcode-detector-3\.2\.1\/ponyfill\.js$/;
export const BARCODE_READER_WASM_CACHE_PATTERN = /\/ocr\/zxing-wasm-3\.1\.1\/zxing_reader\.wasm$/;
