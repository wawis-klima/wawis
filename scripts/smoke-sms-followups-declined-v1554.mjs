// WAWIS 15.54 — klient „Nie chce” wraca na listę po SMS-ie za następny rok, bez względu na liczbę dni.
// Prawdziwy PostgreSQL (PGlite): najpierw odtworzony błąd na funkcji z 15.52, potem poprawka. Dane fikcyjne.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { mockSmsFollowupRpc } from '../src/lib/mockSmsFollowups.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const V1554 = 'supabase/migrations/20261224164000_sms_followups_declined_next_year_v1554.sql';
const ROLLBACK = 'docs/sms-followups-declined-next-year-rollback-v1554.sql';
let checks = 0;
const eq = (actual, expected, message) => { assert.deepEqual(actual, expected, message); checks += 1; };
const ok = (value, message) => { assert.ok(value, message); checks += 1; };

const db = new PGlite();
await db.exec(`
  create schema auth; create schema private;
  create role anon; create role authenticated;
  grant usage on schema public, private to authenticated, anon;
  create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
  create function public.current_user_is_admin() returns boolean language sql stable as $$ select coalesce(current_setting('test.admin', true), '') = 'yes' $$;
  create table public.contractors (id uuid primary key, company_name text not null, phone text, city text, street text);
  create table public.devices (id uuid primary key, contractor_id uuid, model text not null, serial_number text not null, source_job_id text);
  create table public.qr_stickers (code text primary key, device_id uuid unique);
  create table public.sms_log (id uuid primary key default gen_random_uuid(), job_id uuid, device_id uuid, phone text not null, sms_type text not null,
    status text not null, sent_at timestamptz, reminder_due_date date);
  create table public.service_visits (id uuid primary key default gen_random_uuid(), contractor_id uuid not null, scheduled_date date not null, scheduled_time time,
    status text not null, performed_at timestamptz, deleted_at timestamptz);
`);
await db.exec(read('supabase/migrations/20261223200000_sms_service_followups_v1551.sql'));
await db.exec(read('supabase/migrations/20261224110000_sms_followups_any_client_v1552.sql'));
const C = '00000000-0000-4000-8000-000000000001';
const A = '00000000-0000-4000-9000-000000000001';
const B = '00000000-0000-4000-9000-000000000002';
const JOB = '00000000-0000-4000-a000-000000000001';
await db.query("insert into public.contractors values ($1, 'Klient Próbny', '500100200', 'Testowo', 'Próbna 1')", [C]);
await db.query("insert into public.devices values ($1, $2, 'Model A', 'SN-A', $3), ($4, $2, 'Model B', 'SN-B', null)", [A, C, JOB, B]);

// Scenariusze: SMS-y [urządzenie, wysłano, termin przypomnienia, status], oznaczenie 24.12.2026.
const MARKED = '2026-12-24T10:00:00Z';
const first = [A, '2026-12-10T07:30:00Z', '2026-08-15', 'delivered']; // tegoroczny, wysłany z opóźnieniem
const CASES = [
  ['przed następnym rokiem', 'nie_chce', [first], 'nie_chce'],
  ['SMS za następny rok po 234 dniach', 'nie_chce', [first, [A, '2027-08-15T07:30:00Z', '2027-08-15', 'delivered']], null],
  ['SMS za następny rok po 34 dniach (poprzedni bardzo spóźniony)', 'nie_chce', [first, [A, '2027-01-27T07:30:00Z', '2027-08-15', 'sent']], null],
  ['ponowiona wysyłka tego samego przypomnienia', 'nie_chce', [first, [A, '2026-12-28T07:30:00Z', '2026-08-15', 'delivered']], 'nie_chce'],
  ['pierwszy SMS dla drugiego urządzenia', 'nie_chce', [first, [B, '2027-01-20T07:30:00Z', '2027-01-20', 'delivered']], 'nie_chce'],
  ['drugie urządzenie: SMS z lata 2026 i kolejny za rok', 'nie_chce', [first, [B, '2026-06-10T07:30:00Z', '2026-06-10', 'delivered'], [B, '2027-06-10T07:30:00Z', '2027-06-10', 'delivered']], null],
  ['następny SMS niewysłany lub pominięty', 'nie_chce', [first, [A, null, '2027-08-15', 'not_sent'], [A, '2027-08-15T07:30:00Z', '2027-08-15', 'dismissed']], 'nie_chce'],
  ['SMS powiązany tylko z montażem', 'nie_chce', [[null, '2026-12-10T07:30:00Z', '2026-08-15', 'delivered'], [A, '2027-08-15T07:30:00Z', '2027-08-15', 'delivered']], null],
  ['umówiony zostaje na liście mimo nowego SMS-a', 'umowiony', [first, [A, '2027-01-27T07:30:00Z', '2027-08-15', 'delivered']], 'umowiony'],
  ['zrobiony miesiąc temu — SMS nie otwiera sprawy', 'zrobiony', [first, [A, '2027-01-27T07:30:00Z', '2027-08-15', 'delivered']], 'zrobiony'],
];
async function status(mark, sms) {
  await db.exec('reset role; delete from public.sms_log; delete from private.sms_service_followups_v1551;');
  for (const [device, sentAt, due, state] of sms) {
    await db.query("insert into public.sms_log (device_id, job_id, phone, sms_type, status, sent_at, reminder_due_date) values ($1, $2, '500', 'service_reminder', $3, $4, $5)", [device, device ? null : JOB, state, sentAt, due]);
  }
  await db.query('insert into private.sms_service_followups_v1551 (contractor_id, status, sms_at, decided_at, created_at) values ($1, $2, $3, $4, $4)', [C, mark, sms[0][1], MARKED]);
  await db.exec("select set_config('test.admin', 'yes', false); set role authenticated;");
  const rows = (await db.query('select * from public.admin_sms_followups_v1551()')).rows;
  assert.equal(rows.length, 1, 'klient dokładnie raz');
  return rows[0].followup_status;
}
const mockStatus = (mark, sms) => {
  const store = {
    contractors: [{ id: 'c', company_name: 'Klient Próbny' }], devices: [{ id: A, contractor_id: 'c', source_job_id: JOB }, { id: B, contractor_id: 'c' }],
    sms_log: sms.map(([device, sentAt, due, state]) => ({ device_id: device, job_id: device ? null : JOB, sms_type: 'service_reminder', status: state, sent_at: sentAt, reminder_due_date: due })),
    sms_service_followups: [{ contractor_id: 'c', status: mark, decided_at: MARKED }],
  };
  return mockSmsFollowupRpc({ store, name: 'admin_sms_followups_v1551', isAdmin: true, now: '2027-08-20T10:00:00Z' }).data[0].followup_status;
};

// Błąd na 15.52: klient po SMS-ie za następny rok nadal ukryty.
eq(await status('nie_chce', CASES[1][2]), 'nie_chce', 'odtworzony błąd z 15.52');
await db.exec('reset role;');
const signature = async () => (await db.query("select pg_get_function_result(p.oid) r, p.prosecdef, p.provolatile::text v, has_function_privilege('anon', p.oid, 'execute') anon, has_function_privilege('authenticated', p.oid, 'execute') auth from pg_proc p where p.proname = 'admin_sms_followups_v1551'")).rows;
const before = await signature();
await db.exec(read(V1554));
await db.exec(read(V1554)); // ponowne wykonanie bez błędu
eq(await signature(), before, 'te same pola, uprawnienia i tryb działania');
for (const [name, mark, sms, expected] of CASES) {
  eq(await status(mark, sms), expected, `baza: ${name}`);
  eq(mockStatus(mark, sms), expected, `atrapa: ${name}`);
}
// Po powrocie na listę można oznaczyć od nowa — nowe oznaczenie obowiązuje.
await status('nie_chce', CASES[1][2]);
await db.query("select public.admin_set_sms_followup_v1551($1, 'umowiony', null, false)", [C]);
await db.exec('reset role;');
await db.query("update private.sms_service_followups_v1551 set decided_at = '2027-08-20T10:00:00Z'");
await db.exec('set role authenticated;');
eq((await db.query('select followup_status s from public.admin_sms_followups_v1551()')).rows, [{ s: 'umowiony' }], 'ponowne oznaczenie');
await db.exec("select set_config('test.admin', 'no', false);");
await assert.rejects(db.query('select * from public.admin_sms_followups_v1551()'), /Tylko administrator/); checks += 1;

const code = read(V1554).replace(/--[^\n]*/g, '');
eq((code.match(/create or replace function/g) || []).length, 1, 'zmienia się dokładnie jedna funkcja');
ok(!/\b(insert|update|delete|alter|drop|grant|revoke|create table)\b/i.test(code.replace(/create or replace function/i, '')), 'bez zmian danych, tabel i uprawnień');
const manifest = JSON.parse(read('supabase/rebuild/manifest-v1089.json')).files;
ok(manifest.indexOf(V1554) > manifest.indexOf('supabase/migrations/20261224110000_sms_followups_any_client_v1552.sql'), 'migracja w manifeście odbudowy');
await db.exec('reset role;');
await db.exec(read(ROLLBACK));
eq(await status('nie_chce', CASES[1][2]), 'nie_chce', 'wycofanie przywraca zasadę z 15.52');
console.log(`PASS: WAWIS 15.54 „Nie chce” do SMS-a za następny rok (${checks} sprawdzeń)`);
