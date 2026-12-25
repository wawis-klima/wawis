// WAWIS 15.53 — jedno wyszukiwanie klientów w „Serwisach” i adres e-mail wpisywany przy protokole
// (uwagi właściciela 24.12.2026). Logika na danych fikcyjnych; ekrany: E2E mobile-one-search-protocol-v1553.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clientSearchTerms, mergeClientSearch, searchServiceClients, smsFollowupDoneLabel, smsFollowupState } from '../src/mobile791/modules/sms-followups.js';
import { saveServiceClientEmail } from '../src/mobile791/modules/service-visit-email.js';

process.env.TZ = 'Europe/Warsaw';
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
let checks = 0;
const eq = (actual, expected, message) => { assert.deepEqual(actual, expected, message); checks += 1; };
const ok = (value, message) => { assert.ok(value, message); checks += 1; };

// Frazy wysyłane do bazy.
eq(clientSearchTerms(' a '), [], 'jeden znak — bez zapytania');
eq(clientSearchTerms('Próbny'), ['Próbny'], 'jedno słowo — jedno zapytanie');
eq(clientSearchTerms('Jan  Testowski'), ['Jan Testowski', 'Testowski'], 'kilka słów — fraza i najdłuższe słowo');
eq(clientSearchTerms('500100200'), ['500100200', '500 100 200'], 'telefon także w zapisie ze spacjami');
eq(clientSearchTerms('500 100'), ['500100', '500 100'], 'początek numeru');
eq(clientSearchTerms('+48 500-100-200'), ['500100200', '500 100 200', '+48 500-100-200'], 'numer z kierunkowym');
eq(clientSearchTerms('48'), ['48'], 'samo „48” to nie kierunkowy');

// Baza szuka ciągłego tekstu (jak service_visit_admin_search) — atrapa RPC z tą samą regułą.
const db = [
  { contractor_id: 'a', contractor_name: 'Testowski Jan', contractor_phone: '500100200', contractor_city: 'Próbno', contractor_street: 'Leśna 1', device_id: 'd1', model: 'M1', serial_number: 'S1' },
  { contractor_id: 'a', contractor_name: 'Testowski Jan', contractor_phone: '500100200', contractor_city: 'Próbno', contractor_street: 'Leśna 1', device_id: 'd2', model: 'M2', serial_number: 'S2' },
  { contractor_id: 'b', contractor_name: 'Testowski Adam', contractor_phone: '600 200 300', contractor_city: 'Inne', contractor_street: 'Polna 2', device_id: 'd3', model: 'M1', serial_number: 'S3' },
];
let calls = 0;
const supabase = { rpc: async (name, { p_query: q }) => { calls += 1; assert.equal(name, 'service_visit_admin_search');
  return { data: db.filter((row) => Object.values(row).join(' ').toLowerCase().includes(q.toLowerCase())), error: null }; } };
const find = async (query) => (await searchServiceClients({ supabase, query })).map((group) => [group.id, group.devices.length]);
eq(await find('Testowski'), [['a', 2], ['b', 1]], 'nazwisko');
eq(await find('jan testowski'), [['a', 2]], 'imię i nazwisko w odwrotnej kolejności — bez drugiego Testowskiego');
eq(await find('Testowski Próbno'), [['a', 2]], 'nazwisko i miejscowość');
eq(await find('600200300'), [['b', 1]], 'telefon zapisany w bazie ze spacjami');
eq(await find('500 100 200'), [['a', 2]], 'telefon wpisany ze spacjami, w bazie bez');
eq(await find('S3'), [['b', 1]], 'numer seryjny');
calls = 0; eq([await find(' '), calls], [[], 0], 'puste pole nie pyta bazy');
await assert.rejects(searchServiceClients({ supabase: { rpc: async () => ({ data: null, error: new Error('brak') }) }, query: 'abc' }), /brak/); checks += 1;

// Stan klienta na wyniku.
const rows = [{ contractor_id: 'b', contractor_name: 'Testowski Adam', last_sms_at: '2026-12-01T06:30:00Z', followup_status: 'umowiony', devices: [{ id: 'd3' }] }, { contractor_id: 'c', contractor_name: 'Bez Urządzenia Testowski', last_sms_at: '2026-12-01T06:30:00Z', devices: [] }];
const merged = mergeClientSearch({ groups: await searchServiceClients({ supabase, query: 'Testowski' }), rows, query: 'Testowski' });
eq(merged.map((row) => [row.contractor_id, smsFollowupState(row, new Date('2026-12-24T12:00:00+01:00')), Boolean(row.outside)]),
  [['b', 'umowione', false], ['a', 'poza', true], ['c', 'nieumowione', false]], 'jeden wynik na klienta: z list ze stanem, pozostali bez; bez urządzenia na końcu (15.55)');
eq(smsFollowupDoneLabel({ followup_at: '2026-12-24T09:00:00Z' }), 'Zrobiony 24.12.2026 · bez protokołu', 'bez protokołu');
eq(smsFollowupDoneLabel({ followup_at: '2026-12-20T09:00:00Z', visit_done_at: '2026-12-24T09:00:00Z' }), 'Zrobiony 24.12.2026 · z protokołem', 'z protokołem');

// Adres e-mail: tylko pole email wskazanego klienta, po potwierdzeniu serwera.
const updates = [];
const contractors = (answer) => ({ from: (table) => ({ update: (payload) => ({ eq: (column, id) => ({ select: () => ({ single: async () => { updates.push([table, payload, column, id]); return answer(payload); } }) }) }) }) });
eq(await saveServiceClientEmail({ supabase: contractors((p) => ({ data: { id: 'a', ...p }, error: null })), contractorId: 'a', email: ' Klient@Example.COM ' }), 'klient@example.com', 'adres znormalizowany');
eq(updates, [['contractors', { email: 'klient@example.com' }, 'id', 'a']], 'zmienia się wyłącznie e-mail tego klienta');
await assert.rejects(saveServiceClientEmail({ supabase: contractors(() => ({ data: null, error: null })), contractorId: 'a', email: 'a@b.pl' }), /nie potwierdził/); checks += 1;
await assert.rejects(saveServiceClientEmail({ supabase: contractors(() => ({ data: null, error: new Error('Ten adres ma już inny klient') })), contractorId: 'a', email: 'a@b.pl' }), /inny klient/); checks += 1;
await assert.rejects(saveServiceClientEmail({ supabase: null, contractorId: 'a', email: 'zły adres' }), /prawidłowy adres/); checks += 1;

// Ekran: jedno pole, protokół dobrowolny.
const admin = read('src/mobile791/components/devices/ServiceAdminPanel.jsx');
const lists = read('src/mobile791/components/devices/SmsFollowupsPanel.jsx');
const execution = read('src/mobile791/components/devices/ServiceExecutionPanel.jsx');
eq([(admin.match(/type="search"/g) || []).length, (lists.match(/type="search"/g) || []).length], [0, 1], 'jedno pole wyszukiwania w całym module');
ok(!/screen==='search'/.test(admin) && !/>Szukaj</.test(admin), 'bez osobnej zakładki „Szukaj”');
ok(/if \(open\) \{ setCurrentVisit\(open\)/.test(admin), 'zaczęty protokół otwieramy dalej, bez tworzenia drugiego');
ok(/if\(!signatureDataUrl\)\{setError\('Klient musi podpisać protokół\.'\)/.test(execution), 'podpis klienta nadal obowiązkowy');
console.log(`PASS: WAWIS 15.53 jedno wyszukiwanie i e-mail przy protokole (${checks} sprawdzeń)`);
