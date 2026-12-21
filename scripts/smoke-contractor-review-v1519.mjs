// WAWIS 15.19 — Kontrahenci „Do poprawienia”: wykonuje prawdziwy kod modułu (bez regexów po źródle jako dowodu).
// Regresja: audyt kontrahentów 16.12.2026 — duplikaty (np. „WZOREK ADAM” / „ADAM WZOREK”, „Lipa Paulina Próbka” /
// „Lipa, paulina próbka”), błędne e-maile, numery nie do SMS, kontrahent o nazwie „Przykładowa 3”, karta bez numeru
// przy montażu z numerem. Usunięcie duplikatu z urządzeniami zostawiało urządzenia bez kontrahenta (ON DELETE SET NULL)
// → „Połącz” najpierw przenosi powiązania, sprawdza, i dopiero potem usuwa.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CONTRACTOR_REVIEW_KINDS, DISMISSED_DUPLICATES_STORAGE_KEY, buildContractorReview, dismissDuplicateGroup, duplicatePairKey,
  deleteUnusedContractor, mergeContractorAddresses, isBadEmail, isBadPhone, isForeignPhone, isNameAnAddress, loadDeviceCountsByContractor, mergeContractors, nameKey,
  normalizeReviewPhone, readDismissedDuplicatePairs,
} from '../src/modules/contractor-review.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// 1. Reguły pojedynczych pól.
assert.equal(normalizeReviewPhone('500 100 701'), '48500100701');
assert.equal(normalizeReviewPhone('+48 535 100 702'), '48535100702');
assert.equal(normalizeReviewPhone('0048535100702'), '48535100702');
assert.equal(isBadPhone('503100703       /   515100704'), true, 'dwa numery w jednym polu');
assert.equal(isBadPhone('00606100708'), true, '„00” przed polskim numerem');
assert.equal(isBadPhone('12345'), true);
assert.equal(isBadPhone(''), false, 'brak numeru to nie błędny numer');
assert.equal(isForeignPhone('+31612345670'), true);
assert.equal(isForeignPhone('0031612345670'), true);
assert.equal(isBadPhone('0031612345670'), false, 'numer zagraniczny jest świadomym wyjątkiem (decyzja właściciela)');
assert.equal(isBadEmail('artur probny@example.pl'), true);
assert.equal(isBadEmail('rafal.przyklad1994@gmail@com'), true);
assert.equal(isBadEmail('sklep@biuro@example.com'), true);
assert.equal(isBadEmail('klient@example.pl'), false);
assert.equal(isBadEmail(''), false);
assert.equal(nameKey('Lipa, paulina próbka'), nameKey('Lipa Paulina Próbka'));
assert.equal(nameKey('WZOREK ADAM'), nameKey('ADAM WZOREK'));
assert.equal(isNameAnAddress({ company_name: 'Przykładowa 3', street: 'Przykładowa 3' }), true);
assert.equal(isNameAnAddress({ company_name: 'Jan Kowalski', street: 'Przykładowa 3' }), false);

// 2. Lista poprawek — wszystkie rodzaje, kontrprzykłady i wpisy „z montażu” bez kontrahenta.
const contractors = [
  { id: 'wzorek-1', company_name: 'WZOREK ADAM', phone: '500100701', city: '42-400 Zawiercie', street: 'Debowa 41' },
  { id: 'wzorek-2', company_name: 'ADAM WZOREK', phone: '500 100 701', city: '42-400 Zawiercie', street: 'Ul.dębowa 41' },
  { id: 'nip-1', company_name: 'Firma A', nip: '649-100-21-00', phone: '' },
  { id: 'nip-2', company_name: 'Firma A Oddział', nip: '6491002100' },
  { id: 'mail-1', company_name: 'Próbka Marek', email: 'Probka@example.pl' },
  { id: 'mail-2', company_name: 'OMEGA Józef', email: 'probka@example.pl ' },
  { id: 'street', company_name: 'Przykładowa 3', street: 'Przykładowa 3', phone: '609100705' },
  { id: 'bad-mail', company_name: 'Artur Próbny', email: 'artur probny@example.pl', phone: '501000001' },
  { id: 'bad-phone', company_name: 'Monika Wzorcowa', phone: '503100703       /   515100704' },
  { id: 'foreign', company_name: 'Grzesiek Zagraniczny', phone: '0031612345670' },
  { id: 'no-phone', company_name: 'Przedszkole 99' },
  { id: 'single-word', company_name: 'Piotr', phone: '501000002' },
  { id: 'single-word-2', company_name: 'piotr.', phone: '501000003' },
  { id: 'job-derived', company_name: 'Z montażu', phone: '500100701', is_job_derived: true },
];
const jobs = [
  { contractor_id: 'no-phone', phone: '517100706' },
  { contractor_id: 'street', phone: '661100707' },
];
const review = buildContractorReview({ contractors, jobs });
const groups = review.duplicates.map((group) => group.members.map((member) => member.id).sort().join(','));
assert.deepEqual(groups.sort(), ['mail-1,mail-2', 'nip-1,nip-2', 'wzorek-1,wzorek-2']);
assert.deepEqual(review.duplicates.find((g) => g.members.some((m) => m.id === 'wzorek-1')).reasons.sort(), ['nazwa', 'telefon']);
assert.deepEqual(review.bad_email.map((row) => row.contractor.id), ['bad-mail']);
assert.deepEqual(review.bad_phone.map((row) => row.contractor.id), ['bad-phone']);
assert.deepEqual(review.name_is_address.map((row) => row.contractor.id), ['street']);
assert.deepEqual(review.missing_phone.map((row) => row.contractor.id), ['no-phone']);
assert.equal(review.missing_phone[0].detail, '517100706');
assert.deepEqual(review.counts, { duplicate: 3, bad_email: 1, bad_phone: 1, name_is_address: 1, missing_phone: 1 });
assert.equal(review.total, 7);
assert.deepEqual(CONTRACTOR_REVIEW_KINDS.map((kind) => kind.key), ['duplicate', 'bad_email', 'bad_phone', 'name_is_address', 'missing_phone']);

// 3. Grupa przechodnia (A~B po telefonie, B~C po NIP) to jedna grupa; „To nie duplikat” zapamiętane w przeglądarce.
{
  const chain = [
    { id: 'a', company_name: 'Alfa', phone: '600000001' },
    { id: 'b', company_name: 'Beta', phone: '600000001', nip: '1234561047' },
    { id: 'c', company_name: 'Gamma', nip: '123 456 10 47' },
  ];
  const result = buildContractorReview({ contractors: chain });
  assert.equal(result.duplicates.length, 1);
  assert.deepEqual(result.duplicates[0].members.map((m) => m.id), ['a', 'b', 'c']);

  const memory = new Map();
  const storage = { getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) };
  const dismissed = dismissDuplicateGroup(storage, result.duplicates[0].members);
  assert.ok(memory.has(DISMISSED_DUPLICATES_STORAGE_KEY));
  assert.deepEqual(readDismissedDuplicatePairs(storage).sort(), dismissed.sort());
  assert.ok(dismissed.includes(duplicatePairKey('c', 'a')));
  assert.equal(buildContractorReview({ contractors: chain, dismissedPairs: dismissed }).duplicates.length, 0);
  // Uszkodzony zapis albo brak dostępu do pamięci przeglądarki nie psuje listy.
  assert.deepEqual(readDismissedDuplicatePairs({ getItem: () => '{zły json' }), []);
  assert.deepEqual(readDismissedDuplicatePairs({ getItem: () => { throw new Error('SecurityError'); } }), []);
  assert.doesNotThrow(() => dismissDuplicateGroup({ getItem: () => null, setItem: () => { throw new Error('QuotaExceeded'); } }, chain));
}

// 4. „Połącz” na atrapie bazy: przeniesienie, uzupełnienie pustych pól, kontrola i dopiero potem usunięcie.
// 15.20: atrapa odwzorowuje uprawnienia produkcji — bezpośredni odczyt `service_requests` jest zabroniony
// (zgłoszenia tylko przez service_requests_list_v1420), a `service_visits` nie wolno zmieniać.
// Regresja: 15.19 czytało tabelę zgłoszeń wprost → „permission denied for table service_requests” przy każdym „Połącz”.
function createFakeDb(tables) {
  const calls = [];
  const db = {
    calls,
    tables,
    failUpdateOn: null,
    keepLeftoverIn: null,
    async rpc(name, args) {
      calls.push(['rpc', name]);
      if (name !== 'service_requests_list_v1420') return { data: null, error: { message: `brak funkcji ${name}` } };
      const devicesById = new Map((tables.devices || []).map((row) => [row.id, row]));
      const rows = (tables.service_requests || []).slice(0, args?.p_limit || 200).map((row) => ({
        id: row.id, contractor_id: row.contractor_id || devicesById.get(row.device_id)?.contractor_id || null,
      }));
      return { data: rows, error: null };
    },
    from(table) {
      const state = { table, filters: [], update: null };
      const query = {
        select() { return query; },
        update(values) { state.update = values; return query; },
        eq(field, value) { state.filters.push([field, value]); return query; },
        then(resolve, reject) { return Promise.resolve(run()).then(resolve, reject); },
      };
      function run() {
        if (table === 'service_requests') return { data: null, error: { code: '42501', message: 'permission denied for table service_requests' } };
        if (table === 'service_visits' && state.update) return { data: null, error: { code: '42501', message: 'permission denied for table service_visits' } };
        const rows = (tables[table] ||= []).filter((row) => state.filters.every(([field, value]) => String(row[field]) === String(value)));
        if (state.update) {
          calls.push(['update', table, { ...state.update }]);
          if (db.failUpdateOn === table) return { data: null, error: { message: `zablokowano ${table}` } };
          if (db.keepLeftoverIn === table) return { data: [], error: null };
          rows.forEach((row) => Object.assign(row, state.update));
          return { data: rows.map((row) => ({ id: row.id })), error: null };
        }
        calls.push(['select', table]);
        return { data: rows.map((row) => ({ id: row.id })), error: null };
      }
      return query;
    },
  };
  return db;
}
const seed = () => ({
  contractors: [
    { id: 'keep', company_name: 'WZOREK ADAM', phone: '', email: '', nip: '' },
    { id: 'dup', company_name: 'ADAM WZOREK', phone: '500100701', email: 'wzorek@example.pl', nip: '' },
  ],
  devices: [{ id: 'd1', contractor_id: 'dup' }, { id: 'd2', contractor_id: 'keep' }],
  jobs: [{ id: 'j1', contractor_id: 'dup' }],
  quotes: [{ id: 'q1', contractor_id: 'dup' }],
  service_visits: [],
  service_requests: [],
});
{
  const db = createFakeDb(seed());
  const removed = [];
  const result = await mergeContractors({
    supabase: db,
    keep: db.tables.contractors[0],
    remove: db.tables.contractors[1],
    removeContractor: async ({ contractorId }) => { removed.push(contractorId); },
  });
  assert.deepEqual(removed, ['dup']);
  assert.deepEqual(db.tables.devices.map((row) => row.contractor_id), ['keep', 'keep']);
  assert.equal(db.tables.jobs[0].contractor_id, 'keep');
  assert.equal(db.tables.quotes[0].contractor_id, 'keep');
  assert.deepEqual(result.moved, { devices: 1, jobs: 1, quotes: 1 });
  assert.ok(db.calls.some((call) => call[0] === 'rpc' && call[1] === 'service_requests_list_v1420'), 'zgłoszenia sprawdzane funkcją bazy');
  assert.ok(!db.calls.some((call) => call[1] === 'service_requests'), 'bez bezpośredniego odczytu tabeli zgłoszeń');
  assert.deepEqual(result.filled.sort(), ['email', 'phone']);
  assert.equal(db.tables.contractors[0].phone, '500100701');
  // Kolejność: przeniesienia → kontrola → usunięcie (usunięcie zawsze ostatnie).
  const lastSelect = db.calls.map((call) => call[0]).lastIndexOf('select');
  const lastUpdate = db.calls.map((call) => call[0]).lastIndexOf('update');
  assert.ok(lastUpdate < lastSelect, 'kontrola po przeniesieniu');
}
// Kontrprzykłady: zgłoszenia klienta, błąd przeniesienia, pozostałe powiązania — nic nie jest usuwane.
for (const scenario of ['requests', 'request-via-device', 'visits', 'requests-overflow', 'fail', 'leftover']) {
  const tables = seed();
  if (scenario === 'requests') tables.service_requests.push({ id: 'r1', contractor_id: 'dup' });
  if (scenario === 'request-via-device') tables.service_requests.push({ id: 'r2', contractor_id: null, device_id: 'd1' });
  if (scenario === 'visits') tables.service_visits.push({ id: 'v1', contractor_id: 'dup' });
  if (scenario === 'requests-overflow') {
    for (let i = 0; i < 500; i += 1) tables.service_requests.push({ id: `r${i}`, contractor_id: 'someone-else' });
  }
  const db = createFakeDb(tables);
  if (scenario === 'fail') db.failUpdateOn = 'jobs';
  if (scenario === 'leftover') db.keepLeftoverIn = 'quotes';
  const removed = [];
  await assert.rejects(() => mergeContractors({
    supabase: db, keep: tables.contractors[0], remove: tables.contractors[1],
    removeContractor: async ({ contractorId }) => { removed.push(contractorId); },
  }));
  assert.deepEqual(removed, [], `${scenario}: duplikat nie może zostać usunięty`);
  if (['requests', 'request-via-device', 'visits', 'requests-overflow'].includes(scenario)) {
    assert.equal(tables.devices.find((row) => row.id === 'd1').contractor_id, 'dup', `${scenario}: blokada przed jakąkolwiek zmianą`);
  }
}
// Zgłoszenie innego klienta nie blokuje łączenia.
{
  const tables = seed();
  tables.service_requests.push({ id: 'r-other', contractor_id: 'someone-else' });
  const db = createFakeDb(tables);
  const removed = [];
  await mergeContractors({ supabase: db, keep: tables.contractors[0], remove: tables.contractors[1], removeContractor: async ({ contractorId }) => { removed.push(contractorId); } });
  assert.deepEqual(removed, ['dup']);
}
// Powtórzenie po przerwie: drugie „Połącz” kończy pracę bez błędów (operacje idempotentne).
{
  const db = createFakeDb(seed());
  db.keepLeftoverIn = 'quotes';
  await assert.rejects(() => mergeContractors({ supabase: db, keep: db.tables.contractors[0], remove: db.tables.contractors[1], removeContractor: async () => {} }));
  db.keepLeftoverIn = null;
  const removed = [];
  await mergeContractors({ supabase: db, keep: db.tables.contractors[0], remove: db.tables.contractors[1], removeContractor: async ({ contractorId }) => { removed.push(contractorId); } });
  assert.deepEqual(removed, ['dup']);
  assert.equal(db.tables.quotes[0].contractor_id, 'keep');
}
await assert.rejects(() => mergeContractors({ supabase: createFakeDb(seed()), keep: { id: 'x' }, remove: { id: 'x' }, removeContractor: async () => {} }), /dwie różne/);

// 4a. 15.21 (prośba właściciela): adresy duplikatu dopisywane do karty, która zostaje — jeden numer, kilka adresów.
{
  const keep = { id: 'keep', company_name: 'Jan Kowalski', addresses: [
    { id: 'address-primary', label: 'Adres główny', city: '42-400 Zawiercie', street: 'Hoża 2', is_primary: true },
  ] };
  const remove = { id: 'dup', company_name: 'Maria Kowalska', addresses: [
    { id: 'address-primary', label: 'Adres główny', city: '42-421 Włodowice', street: 'Różana 6', is_primary: true },
    { id: 'dzialka', label: 'Działka', city: '42-400 zawiercie', street: 'hoża 2' },
    { id: 'garaz', label: 'Garaż', city: '42-400 Zawiercie', street: 'Polna 1' },
  ] };
  const result = mergeContractorAddresses(keep, remove);
  assert.equal(result.addresses.length, 3, 'ten sam adres (inne wielkości liter) nie jest dublowany');
  assert.equal(result.addresses[0].id, 'address-primary');
  assert.equal(result.addresses[0].street, 'Hoża 2');
  assert.deepEqual(result.addresses.map((a) => a.is_primary), [true, false, false], 'adres główny karty, która zostaje, bez zmian');
  const wlodowice = result.addresses.find((a) => a.city === '42-421 Włodowice');
  assert.notEqual(wlodowice.id, 'address-primary', 'kolizja identyfikatora → nowy identyfikator');
  assert.equal(wlodowice.label, 'Maria Kowalska', 'adres główny duplikatu opisany nazwą duplikatu');
  assert.equal(result.addresses.find((a) => a.street === 'Polna 1').label, 'Garaż', 'własna nazwa adresu zostaje');
  assert.deepEqual(result.idMap, { 'address-primary': wlodowice.id, dzialka: 'address-primary', garaz: 'garaz' });
  assert.equal(result.added.length, 2);
  // Stara karta bez listy adresów (tylko miasto i ulica).
  const legacy = mergeContractorAddresses({ city: 'A', street: 'B 1' }, { company_name: 'X', city: 'C', street: 'D 2' });
  assert.deepEqual(legacy.addresses.map((a) => [a.city, a.street, a.is_primary]), [['A', 'B 1', true], ['C', 'D 2', false]]);
  // Karta, która zostaje, bez adresu — pierwszy dopisany adres zostaje głównym.
  const empty = mergeContractorAddresses({}, { company_name: 'X', city: 'C', street: 'D 2' });
  assert.equal(empty.addresses[0].is_primary, true);
}
// Łączenie z adresami: montaże duplikatu wskazują adresy na karcie, która zostaje (także zamiana A↔B), notatka o połączeniu.
{
  const tables = seed();
  tables.contractors[0].addresses = [
    { id: 'a', label: 'Adres główny', city: 'Zawiercie', street: 'Hoża 2', is_primary: true },
    { id: 'b', label: 'Garaż', city: 'Zawiercie', street: 'Polna 1' },
  ];
  tables.contractors[0].notes = 'Stały klient';
  tables.contractors[1].addresses = [
    { id: 'b', label: 'Adres główny', city: 'Zawiercie', street: 'Hoża 2', is_primary: true },
    { id: 'a', label: 'Dom mamy', city: 'Włodowice', street: 'Różana 6' },
  ];
  tables.jobs = [
    { id: 'j-hoza', contractor_id: 'dup', contractor_address_id: 'b' },
    { id: 'j-rozana', contractor_id: 'dup', contractor_address_id: 'a' },
    { id: 'j-keep', contractor_id: 'keep', contractor_address_id: 'b' },
  ];
  const db = createFakeDb(tables);
  const result = await mergeContractors({ supabase: db, keep: { ...tables.contractors[0] }, remove: { ...tables.contractors[1] }, removeContractor: async () => {} });
  const keepRow = tables.contractors[0];
  const rozana = keepRow.addresses.find((a) => a.street === 'Różana 6');
  assert.ok(rozana, 'adres duplikatu dopisany');
  assert.equal(rozana.label, 'Dom mamy');
  assert.notEqual(rozana.id, 'a');
  assert.equal(keepRow.addresses.length, 3);
  const jobsById = Object.fromEntries(tables.jobs.map((job) => [job.id, job]));
  assert.equal(jobsById['j-hoza'].contractor_address_id, 'a', 'montaż „Hoża 2” wskazuje adres Hoża 2 karty, która zostaje');
  assert.equal(jobsById['j-rozana'].contractor_address_id, rozana.id, 'montaż „Różana 6” wskazuje dopisany adres');
  assert.equal(jobsById['j-keep'].contractor_address_id, 'b', 'montaże karty, która zostaje, bez zmian');
  assert.ok(Object.values(jobsById).every((job) => job.contractor_id === 'keep'));
  assert.match(keepRow.notes, /^Stały klient\nPołączono z kartą „ADAM WZOREK” \(\d{2}\.\d{2}\.\d{4}\)\.$/);
  assert.equal(result.addedAddresses, 1);
  assert.equal(result.mergedKeep.addresses.length, 3);
  assert.ok(!result.filled.includes('addresses') && !result.filled.includes('notes'));
}

// 4b. 15.20: „Usuń” jednej karty z grupy — tylko pusta; karta z urządzeniem, montażem, wyceną, wizytą albo zgłoszeniem
// nie jest usuwana (urządzenia ze starej bazy bez kontrahenta wypadają z przypomnień SMS).
{
  const tables = seed();
  tables.contractors.push({ id: 'empty', company_name: 'JAN STOLOWSKI' });
  const db = createFakeDb(tables);
  const removed = [];
  const removeContractor = async ({ contractorId }) => { removed.push(contractorId); };
  await deleteUnusedContractor({ supabase: db, contractor: { id: 'empty' }, removeContractor });
  assert.deepEqual(removed, ['empty']);
  await assert.rejects(() => deleteUnusedContractor({ supabase: db, contractor: { id: 'dup' }, removeContractor }), /urządzenia: 1, montaże: 1, wyceny: 1/);
  for (const link of ['request', 'visit', 'quote-only']) {
    const linked = seed();
    linked.devices = []; linked.jobs = []; linked.quotes = [];
    if (link === 'request') linked.service_requests.push({ id: 'r', contractor_id: 'dup' });
    if (link === 'visit') linked.service_visits.push({ id: 'v', contractor_id: 'dup' });
    if (link === 'quote-only') linked.quotes.push({ id: 'q', contractor_id: 'dup' });
    const linkedRemoved = [];
    await assert.rejects(() => deleteUnusedContractor({ supabase: createFakeDb(linked), contractor: { id: 'dup' }, removeContractor: async ({ contractorId }) => { linkedRemoved.push(contractorId); } }));
    assert.deepEqual(linkedRemoved, [], `${link}: karta z powiązaniem nie jest usuwana`);
  }
}

// 5. Liczniki urządzeń: >1000 rekordów czytane stronami.
{
  const devices = Array.from({ length: 2100 }, (_, i) => ({ id: `d${String(i).padStart(5, '0')}`, contractor_id: i % 2 ? 'c1' : 'c2' }));
  let pages = 0;
  const supabase = {
    from() {
      const query = { select: () => query, order: () => query, range: async (from, to) => { pages += 1; return { data: devices.slice(from, to + 1), error: null }; } };
      return query;
    },
  };
  const counts = await loadDeviceCountsByContractor({ supabase });
  assert.equal(counts.get('c1') + counts.get('c2'), 2100);
  assert.ok(pages >= 3);
}

// 6. Moduł Kontrahenci bez importu/eksportu XLSX; „Do poprawienia” tylko na komputerze.
{
  const panel = fs.readFileSync(path.join(root, 'src/components/contractors/ContractorsPanel.jsx'), 'utf8');
  assert.doesNotMatch(panel, /Import XLSX|Export XLSX|handleExportXlsx|handleImportFileChange|xlsxImport|xlsxExport/);
  assert.match(panel, /Do poprawienia/);
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => (
    entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]));
  for (const file of walk(path.join(root, 'src/mobile791'))) {
    assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /contractor-review|ContractorReviewPanel/, `mobile bez „Do poprawienia”: ${file}`);
  }
}

console.log('WAWIS 15.19/15.20 contractor review smoke OK');
