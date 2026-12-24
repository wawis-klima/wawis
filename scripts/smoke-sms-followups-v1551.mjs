// WAWIS 15.51 — „Przeglądy po SMS” (zgoda właściciela 23.12.2026). Prawdziwy PostgreSQL (PGlite) z migracją 15.51,
// logika list (telefon i komputer) oraz zgodność atrapy z SQL. Dane fikcyjne.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import {
  FRESH_SMS_DAYS, buildSmsFollowupLists, devicesLabel, filterSmsFollowups, qrStickerSummary, saveSmsFollowup, smsAgeLabel,
  smsFollowupState, smsFollowupTermLabel, tomorrowKey, weekEndKey,
} from '../src/mobile791/modules/sms-followups.js';
import { mockSmsFollowupRpc } from '../src/lib/mockSmsFollowups.js';

process.env.TZ = 'Europe/Warsaw';
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const MIGRATION = 'supabase/migrations/20261223200000_sms_service_followups_v1551.sql';
const sql = read(MIGRATION);
let checks = 0;
const eq = (actual, expected, message) => { assert.deepEqual(actual, expected, message); checks += 1; };
const ok = (value, message) => { assert.ok(value, message); checks += 1; };

// ---------- 1. Baza ----------
const db = new PGlite();
await db.exec(`
  create schema auth; create schema private;
  create role anon; create role authenticated;
  grant usage on schema public, private to authenticated, anon;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  create function public.current_user_is_admin() returns boolean language sql stable as $$ select coalesce(current_setting('test.admin', true), '') = 'yes' $$;
  create table public.contractors (id uuid primary key, company_name text not null, phone text, city text, street text);
  create table public.devices (id uuid primary key, contractor_id uuid, model text not null, serial_number text not null, source_job_id text);
  create table public.qr_stickers (code text primary key, device_id uuid unique);
  create table public.sms_log (id uuid primary key default gen_random_uuid(), job_id uuid, device_id uuid, phone text not null, sms_type text not null,
    status text not null, sent_at timestamptz);
  create table public.service_visits (id uuid primary key default gen_random_uuid(), contractor_id uuid not null, scheduled_date date not null, scheduled_time time,
    status text not null, performed_at timestamptz, deleted_at timestamptz);
`);
await db.exec(sql);
await db.exec(sql); // ponowne wykonanie bez błędu
const C = (n) => `00000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;
const D = (n) => `00000000-0000-4000-9000-0000000000${String(n).padStart(2, '0')}`;
const JOB = '00000000-0000-4000-a000-000000000001';
const ADMIN = '00000000-0000-4000-b000-000000000001';
const NAMES = ['Alfa', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta', 'Eta'];
for (const [index, name] of NAMES.entries()) {
  await db.query('insert into public.contractors values ($1, $2, $3, $4, $5)', [C(index + 1), name, name === 'Beta' ? ' ' : `50010020${index}`, 'Testowo', `Próbna ${index + 1}`]);
  await db.query('insert into public.devices values ($1, $2, $3, $4, $5)', [D(index + 1), C(index + 1), `Model ${name}`, `SN-${index + 1}`, name === 'Gamma' ? JOB : null]);
}
await db.query('insert into public.devices values ($1, $2, $3, $4, null)', [D(11), C(1), 'Model Alfa 2', 'SN-11']);
await db.query("insert into public.qr_stickers values ('AAAA2222', $1)", [D(11)]);
const ago = (days) => new Date(Date.now() - days * 86400000).toISOString();
const sms = (deviceId, status, sentAt, extra = {}) => db.query('insert into public.sms_log (device_id, job_id, phone, sms_type, status, sent_at) values ($1, $2, $3, $4, $5, $6)',
  [deviceId, extra.job || null, '500999000', extra.type || 'service_reminder', status, sentAt]);
// Zegar testu: SMS-y nie mogą być wcześniejsze niż 1.11.2026, więc granicę sprawdzamy osobno stałymi datami.
await sms(D(1), 'delivered', '2026-11-05T07:30:00Z');
await sms(D(11), 'delivered', '2026-11-05T07:30:00Z');
await sms(D(2), 'sent', '2026-10-31T23:00:00Z');          // 1.11, 0:00 czasu polskiego — już liczony
await sms(null, 'delivered', '2026-11-10T07:30:00Z', { job: JOB }); // SMS z montażu bez wskazanego urządzenia
await sms(D(4), 'delivered', '2026-10-31T22:59:59Z');     // 31.10 — przed startem
await sms(D(5), 'dismissed', '2026-11-12T07:30:00Z');     // pominięty
await sms(D(6), 'delivered', '2026-11-12T07:30:00Z', { type: 'inny' });
await sms(D(7), 'not_sent', null);

const asAdmin = async () => { await db.exec(`reset role; select set_config('test.admin', 'yes', false), set_config('test.uid', '${ADMIN}', false); set role authenticated;`); };
const list = async () => (await db.query('select * from public.admin_sms_followups_v1551()')).rows;
const set = (id, status, date = null, week = false) => db.query('select public.admin_set_sms_followup_v1551($1, $2, $3, $4) as ok', [id, status, date, week]);

await db.exec("select set_config('test.admin', 'no', false); set role authenticated;");
await assert.rejects(list(), /Tylko administrator/); checks += 1;
await assert.rejects(set(C(1), 'zrobiony'), /Tylko administrator/); checks += 1;
await assert.rejects(db.query('select * from private.sms_service_followups_v1551'), /permission denied/); checks += 1;
await assert.rejects(db.query('select * from private.sms_followup_last_sms_v1551'), /permission denied/); checks += 1;
await db.exec('reset role; set role anon;');
await assert.rejects(list(), /permission denied/); checks += 1;

await asAdmin();
let rows = await list();
eq(rows.map((row) => row.contractor_name), ['Gamma', 'Alfa', 'Beta'], 'tylko klienci z wysłanym przypomnieniem od 1.11 (czas polski); SMS z montażu trafia do właściciela urządzenia');
const alfa = rows.find((row) => row.contractor_name === 'Alfa');
eq(alfa.devices.map((device) => [device.model, device.qr_code]), [['Model Alfa', null], ['Model Alfa 2', 'AAAA2222']], 'wszystkie urządzenia klienta z naklejkami');
eq(rows.find((row) => row.contractor_name === 'Beta').phone, '500999000', 'pusty telefon klienta — numer z SMS-a');
eq([alfa.followup_status, alfa.followup_week, alfa.visit_id, alfa.visit_done_at], [null, false, null, null], 'bez oznaczeń na start');

for (const [args, message] of [[[C(1), 'cokolwiek'], /Nieznany stan/], [[C(1), 'zrobiony', '2026-12-30'], /Datę podaje się tylko/], [[C(1), 'umowiony', null, true], /Brakuje tygodnia/], [[C(4), 'zrobiony'], /nie dostał jeszcze SMS-a/]]) {
  await assert.rejects(set(...args), message); checks += 1;
}
const countRows = async () => { await db.exec('reset role;'); const n = (await db.query('select count(*)::int n, count(distinct decided_by)::int who from private.sms_service_followups_v1551')).rows[0]; await db.exec('set role authenticated;'); return n; };
await set(C(1), 'umowiony', '2026-12-27', true);
await set(C(1), 'umowiony');
await set(C(1), 'zrobiony');
eq(await countRows(), { n: 1, who: 1 }, 'jedna sprawa klienta = jeden wiersz, z zapisem kto oznaczył');
rows = await list();
eq(rows.find((row) => row.contractor_name === 'Alfa').followup_status, 'zrobiony', 'ostatnie oznaczenie obowiązuje');
await set(C(1), 'otwarty');
eq((await list()).find((row) => row.contractor_name === 'Alfa').followup_status, null, 'cofnięcie oznaczenia');

// Następny SMS: „zrobiony” obejmuje 60 dni, „nie chce” i „umówiony” 300 dni; później sprawa zaczyna się od nowa.
const agedMark = async (status, daysBefore) => {
  await db.exec('reset role;');
  await db.query('delete from private.sms_service_followups_v1551 where contractor_id = $1', [C(3)]);
  await db.query("insert into private.sms_service_followups_v1551 (contractor_id, status, sms_at, decided_at) values ($1, $2, now(), timestamptz '2026-11-10 07:30+00' - make_interval(days => $3))", [C(3), status, daysBefore]);
  await db.exec('set role authenticated;');
  return (await list()).find((row) => row.contractor_name === 'Gamma').followup_status;
};
eq([await agedMark('zrobiony', 59), await agedMark('zrobiony', 61), await agedMark('nie_chce', 299), await agedMark('nie_chce', 301), await agedMark('umowiony', 299)],
  ['zrobiony', null, 'nie_chce', null, 'umowiony'], 'okres obowiązywania oznaczenia');
await agedMark('nie_chce', 301);
await set(C(3), 'umowiony', '2026-12-28');
await db.exec('reset role;');
eq((await db.query('select status from private.sms_service_followups_v1551 where contractor_id = $1 order by created_at', [C(3)])).rows.length, 2, 'nowa sprawa = nowy wiersz, poprzednia zostaje w historii');

// Przeglądy z protokołem same trafiają na listę (tylko odczyt).
await db.query("insert into public.service_visits (contractor_id, scheduled_date, scheduled_time, status) values ($1, '2026-12-29', '09:30', 'zaplanowany'), ($1, '2026-12-24', null, 'odwolany')", [C(2)]);
await db.query("insert into public.service_visits (contractor_id, scheduled_date, status, deleted_at) values ($1, '2026-12-20', 'zaplanowany', now())", [C(2)]);
await db.query("insert into public.service_visits (contractor_id, scheduled_date, status, performed_at) values ($1, '2026-11-20', 'wykonany', '2026-11-20T10:00:00Z')", [C(1)]);
await asAdmin();
rows = await list();
const beta = rows.find((row) => row.contractor_name === 'Beta');
ok(beta.visit_id && String(beta.visit_time).startsWith('09:30'), 'umówiony przegląd z protokołem (odwołany i z kosza pominięte)');
eq(smsFollowupState(beta), 'umowione', 'przegląd z protokołem → „Umówione”');
eq(smsFollowupState(rows.find((row) => row.contractor_name === 'Alfa')), 'zakonczone', 'wykonany przegląd → „Zakończone”');

// Usunięcie klienta usuwa jego oznaczenia; wycofanie zostawia dane.
await db.exec('reset role;');
await db.query('delete from public.contractors where id = $1', [C(3)]);
eq((await db.query('select count(*)::int n from private.sms_service_followups_v1551 where contractor_id = $1', [C(3)])).rows[0].n, 0, 'klient usunięty razem z oznaczeniem');
await db.exec(read('docs/sms-service-followups-rollback-v1551.sql'));
eq((await db.query("select count(*)::int n from pg_class where relname like '%followup%v1551'")).rows[0].n, 0, 'wycofanie usuwa tylko nowe obiekty');
eq((await db.query('select count(*)::int n from public.sms_log')).rows[0].n, 8, 'SMS-y bez zmian');

const code = sql.replace(/--[^\n]*/g, '');
ok(!/\b(insert into|update|delete from|alter table|drop table)\s+public\./i.test(code), 'migracja nie zmienia istniejących tabel');
eq((code.match(/if not public\.current_user_is_admin\(\) then/g) || []).length, 2, 'obie funkcje tylko dla administratora (z MFA)');
ok(JSON.parse(read('supabase/rebuild/manifest-v1089.json')).files.includes(MIGRATION), 'migracja w manifeście odbudowy');

// ---------- 2. Logika list ----------
const now = new Date('2026-12-23T12:00:00+01:00'); // środa
const row = (name, extra = {}) => ({ contractor_id: name, contractor_name: name, phone: '500 100 200', last_sms_at: '2026-12-01T06:30:00Z', devices: [], ...extra });
eq(FRESH_SMS_DAYS, 14, 'dwa tygodnie');
eq(smsFollowupState(row('a', { last_sms_at: '2026-12-10T06:30:00Z' }), now), 'swieze', '13 dni — świeży');
eq(smsFollowupState(row('a', { last_sms_at: '2026-12-09T22:00:00Z' }), now), 'nieumowione', '14 dni (liczone kalendarzowo) — sam przechodzi do nieumówionych');
eq(smsFollowupState(row('a', { last_sms_at: '2026-12-22T06:30:00Z', followup_status: 'umowiony' }), now), 'umowione', 'umówiony bez daty');
eq(smsFollowupState(row('a', { followup_status: 'nie_chce' }), now), 'nie_chce', '„Nie chce” znika z list');
eq(smsFollowupState(row('a', { followup_status: 'nie_chce', visit_id: 'v', visit_date: '2026-12-30' }), now), 'umowione', 'umówiony przegląd ważniejszy niż „nie chce”');
const built = buildSmsFollowupLists([
  row('Później', { followup_status: 'umowiony', followup_date: '2027-01-10' }), row('Bez terminu', { followup_status: 'umowiony' }),
  row('Zaległy', { followup_status: 'umowiony', followup_date: '2026-12-20' }), row('Nowszy', { last_sms_at: '2026-12-02T06:30:00Z' }), row('Najstarszy', { last_sms_at: '2026-11-03T06:30:00Z' }),
], now);
eq(built.umowione.map((item) => item.contractor_name), ['Zaległy', 'Później', 'Bez terminu'], 'umówione według terminu');
eq(built.nieumowione.map((item) => item.contractor_name), ['Najstarszy', 'Nowszy'], 'najdłużej czekający na górze');
eq([tomorrowKey(now), weekEndKey(now), weekEndKey(new Date('2026-12-27T10:00:00+01:00')), tomorrowKey(new Date('2026-12-31T23:30:00+01:00'))],
  ['2026-12-24', '2026-12-27', '2026-12-27', '2027-01-01'], 'jutro i koniec tygodnia (niedziela)');
const term = (extra) => smsFollowupTermLabel(row('x', { followup_status: 'umowiony', ...extra }), now);
eq(term({}), { text: 'Umówiony, bez terminu', late: false }, 'bez terminu');
eq(term({ followup_date: '2026-12-24' }).text, 'Jutro, 24.12.2026', 'jutro');
eq(term({ followup_date: '2026-12-27', followup_week: true }).text, 'W tym tygodniu (do 27.12.2026)', 'w tym tygodniu');
eq(term({ followup_date: '2026-12-20', followup_week: true }), { text: 'Termin minął 3 dni temu (20.12.2026)', late: true }, 'po terminie');
eq(term({ visit_id: 'v', visit_date: '2026-12-23', visit_time: '09:30:00' }).text, 'Dzisiaj, godz. 09:30', 'przegląd z protokołem');
eq([1, 2, 4, 5, 12, 22, 25].map(devicesLabel), ['1 urządzenie', '2 urządzenia', '4 urządzenia', '5 urządzeń', '12 urządzeń', '22 urządzenia', '25 urządzeń'], 'odmiana');
eq([smsAgeLabel(row('a', { last_sms_at: '2026-12-23T05:30:00Z' }), now), smsAgeLabel(row('a', { last_sms_at: '2026-12-22T22:30:00Z' }), now), smsAgeLabel(row('a'), now)], ['SMS dzisiaj', 'SMS wczoraj', 'SMS 22 dni temu'], 'wiek SMS-a');
eq([qrStickerSummary([{ id: 1 }]).text, qrStickerSummary([{ id: 1, qr_code: 'X' }]).text, qrStickerSummary([{ id: 1, qr_code: 'X' }, { id: 2 }]).text, qrStickerSummary([]).missing.length], ['Naklejka QR: brak', 'Naklejka QR: jest', 'Naklejki QR: 1 z 2', 0], 'naklejki');
const people = [row('Łukasz Testowy', { city: 'Świętochłowice' }), row('Ewa Próbna', { phone: '+48 600-333-444' })];
eq([filterSmsFollowups(people, 'łukasz święto').length, filterSmsFollowups(people, '600333').length, filterSmsFollowups(people, 'nikt').length, filterSmsFollowups(people, ' ').length], [1, 1, 0, 2], 'szukanie na listach');
await assert.rejects(saveSmsFollowup({ supabase: { rpc: async () => ({ data: null, error: null }) }, contractorId: 'x', status: 'zrobiony' }), /nie potwierdził/); checks += 1;

// ---------- 3. Atrapa zgodna z SQL ----------
const store = {
  contractors: [{ id: 'c1', company_name: 'Atrapa' }], devices: [{ id: 'd1', contractor_id: 'c1', model: 'M', serial_number: 'S', source_job_id: 'j1' }],
  sms_log: [{ device_id: null, job_id: 'j1', sms_type: 'service_reminder', status: 'delivered', sent_at: '2026-12-01T06:30:00Z' }],
};
const mock = (name, payload, isAdmin = true) => mockSmsFollowupRpc({ store, name, payload, isAdmin });
eq(mock('admin_sms_followups_v1551', {}, false).error.code, '42501', 'atrapa: pracownik bez dostępu');
eq(mock('admin_set_sms_followup_v1551', { p_contractor_id: 'c1', p_status: 'zrobiony', p_visit_date: '2026-12-30' }).error.code, '22023', 'atrapa: te same odmowy');
eq(mock('admin_set_sms_followup_v1551', { p_contractor_id: 'c1', p_status: 'umowiony', p_visit_date: '2026-12-27', p_visit_week: true }).data, true, 'atrapa: zapis');
eq(Object.keys(mock('admin_sms_followups_v1551').data[0]).sort(), Object.keys(alfa).sort(), 'atrapa zwraca te same pola co SQL');

// ---------- 4. Ekran ----------
const panel = read('src/mobile791/components/devices/ServiceAdminPanel.jsx');
ok(/useState\('followups'\)/.test(panel) && /<h2>Serwisy<\/h2>/.test(panel) && />Klienci<\/button>/.test(panel), '„Serwisy” otwierają się na listach klientów');
ok(/if \(!isAdmin\) return null;/.test(panel), 'ekran tylko dla administratora');
ok(/label: "Serwisy"/.test(read('src/mobile791/components/layout/ModuleSwitcher.jsx')), 'nazwa w menu telefonu');
ok(/key: 'devices', label: 'Serwisy'/.test(read('src/components/layout/AdminDesktopShell.jsx')), 'nazwa w menu komputera');
ok(/SmsFollowupsPanel\.css/.test(read('src/main.jsx')), 'style telefonu ładowane przed pierwszym ekranem');
console.log(`PASS: WAWIS 15.51 „Przeglądy po SMS” — SQL, listy, atrapa i ekran (${checks} sprawdzeń)`);
