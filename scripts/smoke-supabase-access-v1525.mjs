// WAWIS 15.25 — każde wywołanie bazy w kodzie aplikacji zgodne z produkcją i z atrapą testową.
// Lekcja z 15.19: „permission denied for table service_requests” przeszło wszystkie testy, bo atrapa pozwalała na
// odczyt tabeli, której konto aplikacji na produkcji nie może czytać. Lekcja z 15.22: atrapa nie znała funkcji
// listy urządzeń, więc testy Urządzeń sprawdzały tylko ścieżkę awaryjną.
// Test bez sieci: porównuje kod z zapisem uprawnień produkcji (src/lib/supabaseProductionAccess.js, odświeżany
// zapytaniem tylko do odczytu — scripts/supabase-access-snapshot.sql) i z obiema atrapami.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import assert from 'node:assert/strict';
import {
  PRODUCTION_EDGE_FUNCTIONS, PRODUCTION_RPC_ANON, PRODUCTION_RPC_AUTHENTICATED, PRODUCTION_STORAGE_BUCKETS, PRODUCTION_TABLE_ACCESS,
  productionTableAccessError,
} from '../src/lib/supabaseProductionAccess.js';

const root = new URL('..', import.meta.url).pathname;
const read = (path) => readFileSync(join(root, path), 'utf8');
let checks = 0;
const ok = (cond, message) => { assert.ok(cond, message); checks += 1; };

// ---------- Znane wyjątki (każdy z uzasadnieniem) ----------
// Tabela, której nie ma na produkcji, a kod iPhone'a obsługuje jej brak (potwierdzenia synchronizacji offline —
// isMissingReceiptsInfrastructure w job-offline-sync.js). Atrapa zwraca ten sam błąd co produkcja.
const TABLES_TOLERATED_MISSING = new Set(['mobile_sync_receipts']);
// Funkcja bazy, której nie ma na produkcji, a kod obsługuje jej brak: Diagnostyka → kopie plików
// (loadStorageBackupOverview pokazuje „niedostępne”; kopie zapasowe działają w R2 przez GitHub Actions).
const RPC_TOLERATED_MISSING = new Set(['get_storage_backup_overview']);
// Funkcje bazy, których nie zna żadna atrapa — stan wyjściowy 17.12.2026 (zgłoszony właścicielowi). Testy tych
// funkcji sprawdzają tylko logikę, nie przejście przez ekran. Nowe wywołanie bez obsługi w atrapie = NO-GO:
// dopisz obsługę w atrapie (wtedy usuń wpis — test tego pilnuje) albo dodaj wpis z powodem.
const RPC_NOT_IN_MOCKS = new Map([
  ['service_visit_admin_cancel', 'Wizyty serwisowe — panel administratora (testowane tylko testami logiki, bez E2E)'],
  ['service_visit_admin_complete', 'Wizyty serwisowe — panel administratora (testowane tylko testami logiki, bez E2E)'],
  ['service_visit_admin_create', 'Wizyty serwisowe — panel administratora (testowane tylko testami logiki, bez E2E)'],
  ['service_visit_admin_delete_photo', 'Wizyty serwisowe — panel administratora (testowane tylko testami logiki, bez E2E)'],
  ['service_visit_admin_restore', 'Wizyty serwisowe — panel administratora (testowane tylko testami logiki, bez E2E)'],
  ['service_visit_admin_save_item', 'Wizyty serwisowe — panel administratora (testowane tylko testami logiki, bez E2E)'],
  ['service_visit_admin_search', 'Wizyty serwisowe — panel administratora (testowane tylko testami logiki, bez E2E)'],
  ['service_visit_admin_trash', 'Wizyty serwisowe — panel administratora (testowane tylko testami logiki, bez E2E)'],
  ['service_visit_admin_wait_for_signature', 'Wizyty serwisowe — panel administratora (testowane tylko testami logiki, bez E2E)'],
  ['qr_sticker_assign_service_device_v1423', 'Wizyty serwisowe — panel administratora (testowane tylko testami logiki, bez E2E)'],
  ['qr_stickers_for_service_visit_v1423', 'Wizyty serwisowe — panel administratora (testowane tylko testami logiki, bez E2E)'],
  ['get_mobile_change_batch', 'iPhone — synchronizacja przyrostowa (w atrapie zawsze pełne odświeżenie)'],
  ['get_mobile_change_head', 'iPhone — synchronizacja przyrostowa (w atrapie zawsze pełne odświeżenie)'],
  ['push_subscription_disable_self', 'Powiadomienia push — rejestracja telefonu (w testach bez push)'],
  ['push_subscription_sync_self', 'Powiadomienia push — rejestracja telefonu (w testach bez push)'],
  ['admin_confirm_job_vat_invoice_fakturownia', 'Faktury VAT (Fakturownia) — oznaczenie wystawienia'],
  ['admin_set_job_vat_invoice_issued', 'Faktury VAT (Fakturownia) — oznaczenie wystawienia'],
  ['admin_import_nameplate_products', 'Katalog produktów tabliczek — import i edycja przez administratora'],
  ['admin_upsert_nameplate_product', 'Katalog produktów tabliczek — import i edycja przez administratora'],
  ['admin_delete_job_device', 'Usuwanie urządzenia i jednostki wewnętrznej z montażu'],
  ['admin_delete_job_indoor_unit', 'Usuwanie urządzenia i jednostki wewnętrznej z montażu'],
  ['admin_get_device_sms_history_page', 'Historia SMS stronami (atrapa obsługuje wersje bez stron)'],
  ['admin_get_sms_history_page', 'Historia SMS stronami (atrapa obsługuje wersje bez stron)'],
]);

// ---------- Skan kodu aplikacji ----------
function listFiles(dir) {
  const out = [];
  for (const name of readdirSync(join(root, dir))) {
    const path = join(dir, name);
    const stat = statSync(join(root, path));
    if (stat.isDirectory()) out.push(...listFiles(path));
    else if (/\.(js|jsx|mjs)$/.test(name) && !/mockSupabaseClient|mockMfa|supabaseProductionAccess/.test(name)) out.push(path);
  }
  return out;
}

const files = listFiles('src');
const constants = new Map();
for (const file of files) {
  for (const match of read(file).matchAll(/(?:export\s+)?const\s+([A-Z][A-Z0-9_]*)\s*=\s*['"]([a-z0-9_-]+)['"]/g)) constants.set(match[1], match[2]);
}
const resolveName = (token) => {
  const literal = token.match(/^['"]([a-z0-9_-]+)['"]$/);
  if (literal) return literal[1];
  return constants.get(token) || null;
};

const rpcUses = [];
const tableUses = [];
const bucketUses = [];
const edgeUses = [];
const unresolved = [];

for (const file of files) {
  const source = read(file);
  const side = file.startsWith('src/mobile791/') ? 'mobile' : 'desktop';
  for (const match of source.matchAll(/\.rpc\(\s*([^,)\s]+)/g)) {
    const name = resolveName(match[1]);
    if (name) rpcUses.push({ name, file, side });
    else if (!(file === 'src/modules/devices-fetch.js' && match[1] === 'rpcName')) unresolved.push(`${file}: .rpc(${match[1]})`);
  }
  // Wywołania przez zmienną `rpcName` (devices-fetch.js: lista urządzeń stronami).
  for (const match of source.matchAll(/rpcName:\s*['"]([a-z0-9_]+)['"]/g)) rpcUses.push({ name: match[1], file, side });

  for (const match of source.matchAll(/(storage\s*\.)?from\(\s*([^,)\s]+)\s*\)([\s\S]{0,700})/g)) {
    const name = resolveName(match[2]);
    if (match[1]) {
      if (name) bucketUses.push({ name, file });
      else unresolved.push(`${file}: storage.from(${match[2]})`);
      continue;
    }
    if (!name || !/^[a-z_]+$/.test(name)) continue;
    // Bez operacji (np. Array.from) — pomijamy; operacja = pierwsza w łańcuchu przed średnikiem.
    const chain = match[3].split(/;\s*\n|\n\s*\n/)[0];
    const op = chain.match(/^\s*\.\s*(select|insert|update|upsert|delete)\s*\(/m)
      || chain.match(/^[\s\S]*?\.(select|insert|update|upsert|delete)\(/);
    if (!op) continue;
    const operation = op[1];
    // upsert z ignoreDuplicates = INSERT … ON CONFLICT DO NOTHING — produkcja wymaga wtedy tylko INSERT
    // (potwierdzone 17.12.2026: app_diagnostic_events ma INSERT bez UPDATE, zdarzenia spływają).
    const ignoreDuplicates = operation === 'upsert' && /ignoreDuplicates:\s*true/.test(chain);
    const ops = operation === 'upsert' ? (ignoreDuplicates ? ['insert'] : ['insert', 'update']) : [operation];
    if (operation !== 'select' && /\.select\(/.test(chain.slice(chain.indexOf(`.${operation}(`) + 1))) ops.push('select');
    tableUses.push({ name, file, ops });
  }

  for (const match of source.matchAll(/functions\.invoke\(\s*([^,)\s]+)|invokeWithFreshSession\(\s*supabase,\s*([^,)\s]+)/g)) {
    const token = match[1] || match[2];
    const name = resolveName(token);
    if (name) edgeUses.push({ name, file });
    else if (!['functionName'].includes(token)) unresolved.push(`${file}: invoke(${token})`);
  }
  for (const match of source.matchAll(/functions\/v1\/([a-z0-9-]+)/g)) edgeUses.push({ name: match[1], file });
}

ok(rpcUses.length > 60 && tableUses.length > 30 && bucketUses.length > 10 && edgeUses.length > 10, `skan znalazł wywołania (${rpcUses.length} funkcji, ${tableUses.length} operacji na tabelach)`);
ok(unresolved.length === 0, `wywołania bazy z nazwą, której test nie rozpoznaje — wpisz nazwę wprost albo stałą:\n  ${unresolved.join('\n  ')}`);

// ---------- Zgodność z produkcją ----------
const rpcProblems = [...new Set(rpcUses.filter((use) => !PRODUCTION_RPC_AUTHENTICATED.includes(use.name) && !RPC_TOLERATED_MISSING.has(use.name)).map((use) => `${use.name} (${use.file})`))];
ok(rpcProblems.length === 0, `funkcje bazy, których konto aplikacji nie może wywołać na produkcji albo których tam nie ma:\n  ${rpcProblems.join('\n  ')}`);

const tableProblems = [];
for (const use of tableUses) {
  if (TABLES_TOLERATED_MISSING.has(use.name)) continue;
  for (const operation of use.ops) {
    const error = productionTableAccessError(use.name, operation);
    if (error) tableProblems.push(`${use.name}.${operation} (${use.file}): ${error.message}`);
  }
}
ok(tableProblems.length === 0, `operacje na tabelach, które produkcja odrzuci:\n  ${[...new Set(tableProblems)].join('\n  ')}`);

const bucketProblems = [...new Set(bucketUses.filter((use) => !PRODUCTION_STORAGE_BUCKETS.includes(use.name)).map((use) => `${use.name} (${use.file})`))];
ok(bucketProblems.length === 0, `miejsca na pliki, których nie ma na produkcji:\n  ${bucketProblems.join('\n  ')}`);

const edgeProblems = [...new Set(edgeUses.filter((use) => !PRODUCTION_EDGE_FUNCTIONS.includes(use.name)).map((use) => `${use.name} (${use.file})`))];
ok(edgeProblems.length === 0, `funkcje serwera, których nie ma na produkcji:\n  ${edgeProblems.join('\n  ')}`);

// ---------- Atrapy znają wywoływane funkcje bazy ----------
function mockRpcNames(path) {
  // Atrapy rozpoznają funkcję porównaniem `name === '…'` (w rpc() albo w funkcjach pomocniczych, np. mockQrStickerRpc).
  const source = read(path);
  assert.ok(/async rpc\(name/.test(source), `${path}: brak obsługi rpc`);
  const names = new Set([...source.matchAll(/\bname\s*===\s*['"]([a-z][a-z0-9_]+)['"]/g)].map((match) => match[1]));
  for (const list of source.matchAll(/\[([^\]]+)\]\.includes\(name\)/g)) {
    for (const match of list[1].matchAll(/['"]([a-z][a-z0-9_]+)['"]/g)) names.add(match[1]);
  }
  return names;
}
const desktopMock = mockRpcNames('src/lib/mockSupabaseClient.js');
const mobileMock = mockRpcNames('src/mobile791/lib/mockSupabaseClient.js');
// Część kodu jest wspólna (np. naklejki QR, wizyty serwisowe), więc wystarczy, że funkcję zna któraś z atrap.
const missingInMocks = [...new Set(rpcUses.filter((use) => !desktopMock.has(use.name) && !mobileMock.has(use.name)
  && !RPC_NOT_IN_MOCKS.has(use.name) && !RPC_TOLERATED_MISSING.has(use.name)).map((use) => use.name))].sort();
if (process.env.WAWIS_ACCESS_REPORT) console.log(JSON.stringify({ missingInMocks }, null, 2));
ok(missingInMocks.length === 0, `funkcje bazy, których nie zna żadna atrapa (testy sprawdzają wtedy tylko ścieżkę błędu) — dopisz obsługę w atrapie albo wyjątek z powodem:\n  ${missingInMocks.join('\n  ')}`);
for (const name of RPC_NOT_IN_MOCKS.keys()) {
  ok(rpcUses.some((use) => use.name === name), `wyjątek „${name}” nie jest już używany — usuń go z listy`);
  ok(!desktopMock.has(name) && !mobileMock.has(name), `„${name}” jest już w atrapie — usuń wyjątek`);
}

// ---------- Atrapy egzekwują uprawnienia produkcji ----------
for (const path of ['src/lib/mockSupabaseClient.js', 'src/mobile791/lib/mockSupabaseClient.js']) {
  const source = read(path);
  ok(/productionTableAccessError/.test(source) && /supabaseProductionAccess\.js/.test(source), `${path}: atrapa sprawdza uprawnienia produkcji`);
}
ok(productionTableAccessError('service_requests', 'select')?.code === '42501', 'service_requests: odczyt odrzucony jak na produkcji (15.19)');
ok(productionTableAccessError('service_visits', 'insert') === null && productionTableAccessError('service_visits', 'delete')?.code === '42501', 'service_visits: dodanie dozwolone, usunięcie odrzucone');
ok(productionTableAccessError('mobile_sync_receipts', 'insert')?.code === 'PGRST205', 'tabela, której nie ma na produkcji — błąd jak z produkcji');
ok(Object.keys(PRODUCTION_TABLE_ACCESS).every((name) => /^[SsIiUu-]{3}[D-]$/.test(PRODUCTION_TABLE_ACCESS[name]) || /^[Ss-][Ii-][Uu-][D-]$/.test(PRODUCTION_TABLE_ACCESS[name])), 'zapis uprawnień w poprawnym formacie');

// 15.26: żadna funkcja bazy nie jest dostępna bez logowania (po odświeżeniu zapisu każda nowa = NO-GO).
ok(PRODUCTION_RPC_ANON.length === 0, `funkcje bazy dostępne bez logowania: ${PRODUCTION_RPC_ANON.join(', ')}`);
ok(/revoke execute on function public\.save_job_with_access\(uuid, jsonb, uuid\[\]\) from public, anon;/.test(read('supabase/migrations/20261217110000_revoke_anon_execute_v1526.sql')), 'migracja 15.26 odbiera dostęp anon i PUBLIC');

console.log(`PASS: WAWIS 15.25 wywołania bazy zgodne z produkcją i atrapami (${checks} sprawdzeń; ${new Set(rpcUses.map((u) => u.name)).size} funkcji, ${new Set(tableUses.map((u) => u.name)).size} tabel, ${new Set(bucketUses.map((u) => u.name)).size} miejsc na pliki, ${new Set(edgeUses.map((u) => u.name)).size} funkcji serwera)`);
