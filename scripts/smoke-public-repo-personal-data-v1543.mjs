// WAWIS 15.43 — strażnik publicznego repozytorium: żadnych prawdziwych danych osobowych w plikach.
// Repozytorium wawis-klima/wawis jest publiczne (decyzja właściciela 21.12.2026, wariant B): dane klientów
// i pracowników z produkcji (imiona i nazwiska, telefony, e-maile, NIP-y, adresy), które trafiły do testów,
// CHANGELOG i dokumentacji, zostały zastąpione fikcyjnymi. Ten test nie pozwala ich dodać ponownie.
// Lista zawiera wyłącznie skróty SHA-256 (z solą) — nie jawne dane. Sprawdzane są: frazy 1–5 słów
// (małe litery, bez interpunkcji), numery telefonów (ostatnie 9 cyfr), adresy e-mail i NIP-y.
// Uwaga: historia Git nadal zawiera stare wersje plików — ten test chroni tylko bieżące pliki.
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const H = (kind, value) => crypto.createHash('sha256').update(`wawis-pii-v1543:${kind}:${value}`, 'utf8').digest('hex').slice(0, 16);
const norm = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

const MAX_TOKENS = 5;
const DENY_PHRASES = new Set([
  '7953be1cf5faea4e', 'a0f4f3e8d2773f55', 'd62be528af544630', 'd77e8d44b8792f62', '84633a92db1d062d', 'efcf4bc08c6111c8', 
  '1a175c763aa64f62', '9a73a0bb9c713bd3', '8caaedf772eac18d', '69829a290389e53b', 'fd491071b1e3cb6f', 'e83c11496fe6203c', 
  'ce416d3c60b9a7de', 'fef6c26cf0911cf9', '940871b82abf16a5', '12c03b022f5b78fd', 'f1db9e0b786166d8', 'f897e1e595794d49', 
  'a9091e74d098e6f8', 'a8c4beb2a67a948f', '257c2e18384e765f', '612790e10363d940', '76e6d8fca4a2366e', '36bd7e79113866fb', 
  'fe7df81c3bf820d3', '40ea8df477381c17', '01a6bf437e213baa', 'b13785ecc1b917ba', '078e7ce53613536d', '3c7ae3d3d22fce3d', 
  '8c66af3362234d42', '13ef66ddb7b62ffc', 'ed59142cb83e406a', '82cb6be154bbb6e0', 'e715a5875c37f7ea', 'b574b960e8e8cbd8', 
  '2039b594279f8e03', '15010c3113cf6071', 'd3b94521e958984f', '48bbef74f0a79c95', '0a53efe5a56e34c5', 'b60219d93d1da180', 
  '5f5e880eb7b8d2af', '14cfb64247cc1b93', '43a22cda7645bfff', '6d60b25b3530c2c4', '09906b17c8042ae2', 'fff0374fb0c9fd09', 
  'e5b53459d032caee', 'b657ddf5077d4e68', '4877a8faf7b8826a', 'a94832aa3b19f539', 'c414ee9b9a55e9d3', '6cf79585305b386a', 
  'f5cd1be410568209', 'da5f78261573755e', '84de02e203006a82', '506bb89eb29c295c', '33823bf0e61cdfc4', 'dfa7b46d306213b8', 
  '5b478528ecbd51df', '1bea63c40d2ee7d1'
]);
const DENY_PHONES = new Set([
  'd981dcea24252dc3', 'ec7744292ad4d967', 'ab2d47f1bd549d4c', '6b1e18ee8dcfc4fa', 'bd65c931533959a2', '00b06d1d2a1bffd1', 
  '6cab6e34e212bfe1', '2b482080eb1d7522', 'cf159f6b3944196a', '5b2209109c04d4ae', 'e675bf9ac7aaea93', '008860cfd61f97ef', 
  '347caccc24e8d765'
]);
const DENY_EMAILS = new Set([
  '58a1328d297c0888', '0920c0940c65618d', 'c649ad22643491d9', '020de183772e632a', '13b4266ff297476d', '9b011d79159f7064'
]);
const DENY_NIPS = new Set([
  '0f0b1be8abc90580', '8807236b4de0f380', '4d34bd6ffa44b99b', '09a6800fc396faaa'
]);
// Wyjątek do decyzji właściciela: zamrożony bramką wyglądu (smoke-css-tokens) arkusz paliwa ma w selektorach
// imiona i nazwiska czterech pracowników. Zmiana tego pliku wymaga zgody właściciela (bez zmiany wyglądu).
const ALLOWED = new Map([
  ['src/components/fuel/FuelPanelV1034.css', new Set([
    '2039b594279f8e03', '15010c3113cf6071', 'd3b94521e958984f', '0a53efe5a56e34c5', 'b60219d93d1da180', '5f5e880eb7b8d2af', 
  '14cfb64247cc1b93'
  ])],
]);

const BINARY = /\.(png|jpe?g|webp|gif|ico|pdf|xlsx|wasm|woff2?|ttf|gz|traineddata)$/i;
const SKIP = /^(public\/ocr\/|public\/vendor\/)|(^|\/)package-lock\.json$/;
const files = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean)
  .filter((file) => !BINARY.test(file) && !SKIP.test(file));

// Samokontrola: wykrywanie działa na przykładach z listy (fikcyjne wartości tej samej postaci są czyste).
function findings(file, text) {
  const out = [];
  const allowed = ALLOWED.get(file) || new Set();
  const tokens = norm(text).split(' ').filter(Boolean);
  const seen = new Set();
  for (let i = 0; i < tokens.length; i += 1) {
    let phrase = '';
    for (let n = 0; n < MAX_TOKENS && i + n < tokens.length; n += 1) {
      phrase = n ? `${phrase} ${tokens[i + n]}` : tokens[i];
      if (seen.has(phrase)) continue;
      seen.add(phrase);
      const hash = H('t', phrase);
      if (DENY_PHRASES.has(hash) && !allowed.has(hash)) out.push({ kind: 'nazwa/adres', hash, at: i });
    }
  }
  for (const match of text.matchAll(/\d[\d \-]{7,18}\d/g)) {
    const digits = match[0].replace(/\D/g, '');
    if (digits.length >= 9 && digits.length <= 13 && DENY_PHONES.has(H('p', digits.slice(-9)))) out.push({ kind: 'telefon', hash: H('p', digits.slice(-9)) });
    if (digits.length === 10 && DENY_NIPS.has(H('n', digits))) out.push({ kind: 'NIP', hash: H('n', digits) });
  }
  for (const match of text.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)) {
    const hash = H('e', match[0].toLowerCase());
    if (DENY_EMAILS.has(hash)) out.push({ kind: 'e-mail', hash });
  }
  return out;
}

let problems = 0;
let scanned = 0;
for (const file of files) {
  let text;
  try { text = fs.readFileSync(path.join(root, file), 'utf8'); } catch { continue; }
  if (text.length > 4_000_000) continue;
  scanned += 1;
  for (const finding of findings(file, text)) {
    problems += 1;
    console.error(`NIE: ${file}: ${finding.kind} z listy danych osobowych (skrót ${finding.hash}). Użyj danych fikcyjnych.`);
  }
}

// Wykrywacz musi działać: fikcyjne zamienniki przechodzą, a sztucznie dodany skrót jest wykrywany.
const probe = 'Klient Jan Testowy, tel. 600 100 200, jan.testowy@example.test, NIP 123-456-32-18';
if (findings('probe.txt', probe).length) { problems += 1; console.error('NIE: fikcyjne dane w próbie uznane za prawdziwe'); }
DENY_PHRASES.add(H('t', 'jan testowy'));
DENY_PHONES.add(H('p', '600100200'));
const caught = findings('probe.txt', probe).map((f) => f.kind).sort();
if (caught.join() !== 'nazwa/adres,telefon') { problems += 1; console.error(`NIE: wykrywacz nie działa na próbie: ${caught.join()}`); }

if (problems) {
  console.error(`smoke-public-repo-personal-data-v1543: ${problems} problemów`);
  process.exit(1);
}
console.log(`PASS: WAWIS 15.43 publiczne repozytorium bez znanych danych osobowych (${scanned} plików, ${DENY_PHRASES.size - 1} fraz, ${DENY_PHONES.size - 1} telefonów, ${DENY_EMAILS.size} e-maili, ${DENY_NIPS.size} NIP-ów; 1 wyjątek do decyzji właściciela)`);
