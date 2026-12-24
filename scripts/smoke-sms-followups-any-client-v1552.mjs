// WAWIS 15.52 — „Umówiony” i „Zrobiony” także dla klienta bez SMS-a (prośba właściciela 24.12.2026).
// Prawdziwy PostgreSQL (PGlite): migracja 15.51 z oznaczeniami, potem 15.52. Dane fikcyjne.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { bookedLabel, buildSmsFollowupLists, smsAgeLabel, smsFollowupState } from '../src/mobile791/modules/sms-followups.js';
import { mockSmsFollowupRpc } from '../src/lib/mockSmsFollowups.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const V1551 = 'supabase/migrations/20261223200000_sms_service_followups_v1551.sql';
const V1552 = 'supabase/migrations/20261224110000_sms_followups_any_client_v1552.sql';
let checks = 0;
const eq = (actual, expected, message) => { assert.deepEqual(actual, expected, message); checks += 1; };
const ok = (value, message) => { assert.ok(value, message); checks += 1; };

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
await db.exec(read(V1551));
const C = (n) => `00000000-0000-4000-8000-00000000000${n}`;
const D = (n) => `00000000-0000-4000-9000-00000000000${n}`;
for (const [index, name] of ['Z SMS-em', 'Bez SMS-a', 'Letni SMS', 'Trzeci'].entries()) {
  await db.query('insert into public.contractors values ($1, $2, $3, $4, $5)', [C(index + 1), name, `50010020${index}`, 'Testowo', 'Próbna 1']);
  await db.query('insert into public.devices values ($1, $2, $3, $4, null)', [D(index + 1), C(index + 1), `Model ${index}`, `SN-${index}`]);
}
const sms = (device, at) => db.query("insert into public.sms_log (device_id, phone, sms_type, status, sent_at) values ($1, '500', 'service_reminder', 'delivered', $2)", [device, at]);
await sms(D(1), '2026-11-10T07:30:00Z');
await sms(D(3), '2026-06-10T07:30:00Z');

const role = (admin) => db.exec(`reset role; select set_config('test.admin', '${admin ? 'yes' : 'no'}', false), set_config('test.uid', '00000000-0000-4000-b000-000000000001', false); set role authenticated;`);
const owner = async (query, params) => { await db.exec('reset role;'); const result = await db.query(query, params); await db.exec('set role authenticated;'); return result.rows; };
const list = async () => (await db.query('select * from public.admin_sms_followups_v1551()')).rows;
const find = async (name) => (await list()).find((row) => row.contractor_name === name) || null;
const set = (id, status, date = null, week = false) => db.query('select public.admin_set_sms_followup_v1551($1, $2, $3, $4)', [id, status, date, week]);
const marks = (id) => owner('select status, visit_date::text d, sms_at is not null sms from private.sms_service_followups_v1551 where contractor_id = $1 order by created_at, id', [id]);

// Stan przed: 15.51 odmawia klientowi bez SMS-a, a zapisane oznaczenie przetrwa migrację.
await role(true);
await assert.rejects(set(C(2), 'umowiony'), /nie dostał jeszcze SMS-a/); checks += 1;
await set(C(1), 'nie_chce');
const before = await owner('select * from private.sms_service_followups_v1551 order by id');
await db.exec('reset role;');
await db.exec(read(V1552));
await db.exec(read(V1552)); // ponowne wykonanie bez błędu
await db.exec('set role authenticated;');
eq(await owner('select * from private.sms_service_followups_v1551 order by id'), before, 'zapisane oznaczenia bez zmian');
eq((await list()).map((row) => [row.contractor_name, row.followup_status]), [['Z SMS-em', 'nie_chce']], 'lista po migracji taka sama jak przed');

// Klient bez SMS-a (i z SMS-em sprzed 1.11): umówiony bez terminu → z datą → zrobiony → cofnięty.
await set(C(2), 'umowiony');
await set(C(3), 'umowiony', '2026-12-30');
let bez = await find('Bez SMS-a');
eq([bez.last_sms_at, bez.followup_status, bez.phone, bez.devices.length], [null, 'umowiony', '500100201', 1], 'klient bez SMS-a na liście, z telefonem i urządzeniem');
eq([smsFollowupState(bez), smsAgeLabel(bez)], ['umowione', 'Dodany ręcznie'], 'lista „Umówione”, opis bez zmyślonego SMS-a');
eq((await list()).map((row) => row.contractor_name), ['Z SMS-em', 'Bez SMS-a', 'Letni SMS'], 'klient z letnim SMS-em też; nieoznaczony „Trzeci” nie');
await set(C(2), 'umowiony', '2026-12-28', false);
eq(await marks(C(2)), [{ status: 'umowiony', d: '2026-12-28', sms: false }], 'zmiana terminu = ten sam wiersz');
await set(C(2), 'zrobiony');
eq(smsFollowupState(await find('Bez SMS-a')), 'zakonczone', 'zrobiony');
await set(C(2), 'otwarty');
eq(await find('Bez SMS-a'), null, 'po cofnięciu klient bez SMS-a znika z list (nie wpada do „Nieumówionych”)');
eq(smsFollowupState({ last_sms_at: null, followup_status: null }), 'poza', 'to samo na ekranie przed odświeżeniem');
eq(buildSmsFollowupLists([{ contractor_id: 'x', last_sms_at: null }]).nieumowione.length, 0, 'bez fałszywego „nieumówionego”');

// Ponowne umówienie po czasie to nowa sprawa; od razu po „Zrobiony” (cofnięcie) — ta sama.
await set(C(2), 'zrobiony');
await set(C(2), 'umowiony');
eq((await marks(C(2))).length, 1, 'cofnięcie „Zrobiony” nie mnoży wierszy');
await set(C(2), 'zrobiony');
await owner("update private.sms_service_followups_v1551 set decided_at = now() - interval '40 days', created_at = now() - interval '40 days' where contractor_id = $1", [C(2)]);
await set(C(2), 'umowiony');
eq((await marks(C(2))).map((mark) => mark.status), ['zrobiony', 'umowiony'], 'poprzedni „Zrobiony” zostaje w historii');
await owner("update private.sms_service_followups_v1551 set decided_at = now() - interval '301 days' where contractor_id = $1", [C(2)]);
eq(await find('Bez SMS-a'), null, 'stare oznaczenie bez SMS-a znika po 300 dniach');

// Klient oznaczony ręcznie, który potem dostał SMS: „Zrobiony” obejmuje 60 dni, potem nowa sprawa.
const later = async (days) => {
  await owner('delete from private.sms_service_followups_v1551 where contractor_id = $1', [C(4)]);
  await owner('delete from public.sms_log where device_id = $1', [D(4)]);
  await set(C(4), 'zrobiony');
  await owner("update private.sms_service_followups_v1551 set decided_at = timestamptz '2026-12-01 08:00+01' where contractor_id = $1", [C(4)]);
  await owner("insert into public.sms_log (device_id, phone, sms_type, status, sent_at) values ($1, '500', 'service_reminder', 'delivered', timestamptz '2026-12-01 08:00+01' + make_interval(days => $2))", [D(4), days]);
  return (await find('Trzeci')).followup_status;
};
eq([await later(59), await later(61)], ['zrobiony', null], 'SMS po ręcznym oznaczeniu');

// Przegląd z protokołem: późniejsze umówienie jest nową sprawą, przegląd z tego dnia lub później ją zamyka.
await owner("insert into public.service_visits (contractor_id, scheduled_date, status, performed_at) values ($1, current_date - 20, 'wykonany', now() - interval '20 days')", [C(3)]);
eq(smsFollowupState(await find('Letni SMS')), 'umowione', 'wcześniejszy przegląd nie zamyka nowego umówienia');
await owner("insert into public.service_visits (contractor_id, scheduled_date, status, performed_at) values ($1, current_date, 'wykonany', now())", [C(3)]);
eq(smsFollowupState(await find('Letni SMS')), 'zakonczone', 'wykonany przegląd zamyka umówienie');

// Uprawnienia i odmowy bez zmian.
await assert.rejects(set('00000000-0000-4000-8000-0000000000ff', 'zrobiony'), /Nie znaleziono klienta/); checks += 1;
await assert.rejects(set(C(2), 'zrobiony', '2026-12-30'), /Datę podaje się tylko/); checks += 1;
await role(false);
await assert.rejects(list(), /Tylko administrator/); checks += 1;
await assert.rejects(set(C(2), 'zrobiony'), /Tylko administrator/); checks += 1;
await assert.rejects(db.query("select private.sms_followup_covers_v1551('zrobiony', now(), null)"), /permission denied/); checks += 1;
await db.exec('reset role; set role anon;');
await assert.rejects(list(), /permission denied/); checks += 1;
await assert.rejects(set(C(2), 'zrobiony'), /permission denied/); checks += 1;

// Wycofanie do zasad 15.51 bez utraty oznaczeń.
await db.exec('reset role;');
const kept = (await db.query('select count(*)::int n from private.sms_service_followups_v1551')).rows[0].n;
await db.exec(read('docs/sms-followups-any-client-rollback-v1552.sql'));
await role(true);
await owner('delete from public.sms_log where device_id = $1', [D(4)]);
eq((await list()).map((row) => row.contractor_name), ['Z SMS-em'], 'po wycofaniu tylko klienci po SMS-ie');
eq((await owner('select count(*)::int n from private.sms_service_followups_v1551'))[0].n, kept, 'wycofanie nie kasuje oznaczeń');

const code = read(V1552).replace(/--[^\n]*/g, '');
ok(!/\b(insert into|update|delete from|alter table|drop table)\s+public\./i.test(code) && !/\bdrop\s+(table|function|view)\b/i.test(code), 'migracja zmienia tylko obiekty z 15.51');
ok(!/\bgrant\b/i.test(code), 'bez nowych uprawnień');
const manifest = JSON.parse(read('supabase/rebuild/manifest-v1089.json')).files;
ok(manifest.includes(V1551) && manifest.indexOf(V1552) > manifest.indexOf(V1551), 'migracja w manifeście odbudowy, po 15.51');

// Atrapa — te same zasady.
const store = { contractors: [{ id: 'c1', company_name: 'Atrapa' }], devices: [{ id: 'd1', contractor_id: 'c1', model: 'M', serial_number: 'S' }], sms_log: [] };
const mock = (name, payload, now) => mockSmsFollowupRpc({ store, name, payload, isAdmin: true, now });
const mockSet = (status, now) => mock('admin_set_sms_followup_v1551', { p_contractor_id: 'c1', p_status: status }, now).data;
const mockRow = (now) => mock('admin_sms_followups_v1551', {}, now).data[0] || null;
eq([mockRow(), mockSet('umowiony'), mockRow().followup_status, mockRow().last_sms_at], [null, true, 'umowiony', null], 'atrapa: klient bez SMS-a');
eq([mockSet('otwarty'), mockRow()], [true, null], 'atrapa: cofnięcie');
eq([mockSet('zrobiony', '2026-12-01T08:00:00Z'), mockSet('umowiony', '2027-01-20T08:00:00Z'), store.sms_service_followups.length, mockRow('2027-12-20T08:00:00Z')], [true, true, 2, null], 'atrapa: nowa sprawa i 300 dni');
eq(mock('admin_set_sms_followup_v1551', { p_contractor_id: 'brak', p_status: 'zrobiony' }).error.code, 'P0002', 'atrapa: nieznany klient');

eq([bookedLabel(null, false), bookedLabel('2026-12-27', true), bookedLabel('2026-12-30', false)], ['umówiony, bez terminu', 'umówiony w tym tygodniu', 'umówiony na 30.12.2026'], 'opis zapisu');
const panel = read('src/mobile791/components/devices/ServiceAdminPanel.jsx');
ok(/<CustomerFollowup /.test(panel) && /Zaplanuj przegląd z protokołem/.test(panel), 'karta klienta: umówienie bez protokołu i z protokołem');
console.log(`PASS: WAWIS 15.52 „Umówiony” i „Zrobiony” bez SMS-a — SQL, listy, atrapa (${checks} sprawdzeń)`);
