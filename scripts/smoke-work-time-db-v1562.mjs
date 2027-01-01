// WAWIS 15.62 — rejestrator godzin: cała baza odtworzona z repozytorium (PGlite). Odbicia, pomyłki, praca bez internetu,
// poprawki administratora ze śladem, uprawnienia (nikt poza administratorem i kluczem iPada) i wycofanie. Dane fikcyjne.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { cardHash } from '../src/time-clock/time-clock-api.js';
import { pinFromTail, pinToCard } from '../src/time-clock/time-clock-pin.js';
import { decodeJpeg, describeDatabaseError, parseRequest, purgePhotos, savePhoto } from '../supabase/functions/time-clock/logic.ts';
import { entryMinutes } from '../src/modules/work-time.js';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const MIGRATION = 'supabase/migrations/20261228190000_work_time_v1562.sql';
const REPEAT = 'supabase/migrations/20261229083000_work_time_early_repeat_v1567.sql';
const ROUNDING = 'supabase/migrations/20261229102500_work_time_rounding_v1568.sql';
const ABSENCES = 'supabase/migrations/20261229133000_work_time_absences_v1569.sql';
const PEOPLE = 'supabase/migrations/20261230093000_work_time_people_v1570.sql';
const PHOTOS = 'supabase/migrations/20261230173000_work_time_photos_v1575.sql';
const ONE_ENTRY = 'supabase/migrations/20261230203000_work_time_one_entry_v1576.sql';
const HINTS = 'supabase/migrations/20261231090000_work_time_hints_v1580.sql';
const EXACT = 'supabase/migrations/20270101100000_work_time_exact_v1585.sql';
const ALERT = 'supabase/migrations/20270101090000_work_time_alert_v1584.sql';
const PINS = 'supabase/migrations/20261231210000_work_time_pins_v1583.sql';
const harness = read('scripts/audit-v1089/rebuild-rehearsal.mjs');
const platformSql = harness.match(/const platformSql = `([\s\S]*?)`;/)[1].replace(/\\\\/g, '\\');
const db = new PGlite();
await db.exec(platformSql);
const files = JSON.parse(read('supabase/rebuild/manifest-v1089.json')).files;
const apply = (sql) => db.exec(sql.replace(/create extension if not exists (?:pgcrypto|pg_cron|pg_net)[^;]*;/gi, ''));
for (const file of files.slice(0, files.indexOf(MIGRATION))) await apply(read(file));
const rows = async (sql, params) => (await db.query(sql, params)).rows;
const one = async (sql, params) => Object.values((await rows(sql, params))[0] || {})[0];
const fails = async (sql, params, pattern) => assert.rejects(db.query(sql, params), pattern);

// Uprawnienia pozostałych tabel i funkcji muszą zostać identyczne.
const ACCESS = `select coalesce(string_agg(x, E'\n' order by x), '') from (
  select 't ' || c.relname || ' ' || r.rolname || ' ' || has_table_privilege(r.rolname, c.oid, 'SELECT')::text || has_table_privilege(r.rolname, c.oid, 'INSERT')::text || has_table_privilege(r.rolname, c.oid, 'UPDATE')::text as x
    from pg_class c join pg_namespace n on n.oid = c.relnamespace, pg_roles r where n.nspname = 'public' and c.relkind = 'r' and c.relname not like 'work_time%' and r.rolname in ('anon', 'authenticated')
  union all select 'f ' || p.oid::regprocedure::text || ' ' || r.rolname || ' ' || has_function_privilege(r.rolname, p.oid, 'EXECUTE')::text
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace, pg_roles r where n.nspname in ('public', 'private') and p.proname not like '%work_time%' and r.rolname in ('anon', 'authenticated')) s`;
const accessBefore = await one(ACCESS);
await apply(read(MIGRATION));
await apply(read(MIGRATION)); // drugie wykonanie niczego nie psuje
// 15.67 zmienia treść dokładnie jednej funkcji; wycofanie przywraca ją co do znaku.
const BODIES = "select string_agg(p.oid::regprocedure::text || ' ' || md5(p.prosrc) || ' ' || coalesce(p.proacl::text, ''), E'\n' order by p.oid::regprocedure::text) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public', 'private')";
const bodiesBefore = (await one(BODIES)).split('\n');
await apply(read(REPEAT));
await apply(read(REPEAT));
const bodiesAfter = (await one(BODIES)).split('\n');
assert.deepEqual(bodiesAfter.filter((line) => !bodiesBefore.includes(line)).map((line) => line.split('(')[0]), ['work_time_punch_v1562']);
assert.equal(bodiesAfter.length, bodiesBefore.length);
await db.exec(read('docs/work-time-rollback-v1567.sql'));
assert.deepEqual((await one(BODIES)).split('\n'), bodiesBefore);
await apply(read(REPEAT));
// 15.68 dodaje jedną prywatną funkcję liczącą (bez dostępu dla kogokolwiek) i zmienia sumę w funkcji odbicia; wycofanie wraca do 15.67.
await apply(read(ROUNDING));
await apply(read(ROUNDING));
const bodiesRounding = (await one(BODIES)).split('\n');
assert.deepEqual(bodiesRounding.filter((line) => !bodiesAfter.includes(line)).map((line) => line.split('(')[0]).sort(), ['private.work_time_counted_minutes_v1568', 'work_time_punch_v1562']);
assert.equal(bodiesRounding.length, bodiesAfter.length + 1);
for (const role of ['anon', 'authenticated', 'service_role']) assert.equal(await one(`select has_function_privilege('${role}', 'private.work_time_counted_minutes_v1568(timestamptz, timestamptz, text, text)', 'execute')`), false, role);
await db.exec(read('docs/work-time-rollback-v1568.sql'));
assert.deepEqual((await one(BODIES)).split('\n'), bodiesAfter);
await apply(read(ROUNDING));
// 15.69: dwie tabele i pięć funkcji więcej; z istniejących zmienia się tylko odczyt „Godzin”. Wycofanie zostawia wpisane dni wolne.
const bodies68 = (await one(BODIES)).split('\n');
await apply(read(ABSENCES));
await apply(read(ABSENCES));
const bodies69 = (await one(BODIES)).split('\n');
assert.deepEqual(bodies69.filter((line) => !bodies68.includes(line)).map((line) => line.split('(')[0]).sort(),
  ['admin_work_time_cancel_absence_v1569', 'admin_work_time_leave_v1569', 'admin_work_time_overview_v1562', 'admin_work_time_save_absence_v1569', 'admin_work_time_save_leave_v1569', 'private.work_time_absence_json_v1569']);
assert.equal(bodies69.length, bodies68.length + 5);
await db.exec(read('docs/work-time-rollback-v1569.sql'));
assert.deepEqual((await one(BODIES)).split('\n'), bodies68);
assert.equal(await one("select count(*)::int from pg_class where relname in ('work_time_absences', 'work_time_leave_limits')"), 2);
await apply(read(ABSENCES));
// 15.70: osoby bez konta. Cztery nowe funkcje, jedenaście dostosowanych (cała reszta testu działa już na nich); wycofanie co do znaku.
const bodies69again = (await one(BODIES)).split('\n');
assert.deepEqual(bodies69again, bodies69);
await apply(read(PEOPLE));
await apply(read(PEOPLE));
const bodies70 = (await one(BODIES)).split('\n');
assert.deepEqual(bodies70.filter((line) => !bodies69.includes(line)).map((line) => line.split('(')[0]).sort(), [
  'admin_work_time_archive_person_v1570', 'admin_work_time_assign_card_v1562', 'admin_work_time_leave_v1569', 'admin_work_time_link_person_v1570', 'admin_work_time_overview_v1562', 'admin_work_time_save_absence_v1569',
  'admin_work_time_save_entry_v1562', 'admin_work_time_save_leave_v1569', 'admin_work_time_save_person_v1570', 'admin_work_time_status_v1562',
  'private.work_time_absence_json_v1569', 'private.work_time_entry_json_v1562', 'private.work_time_people_v1570', 'work_time_kiosk_state_v1562', 'work_time_punch_v1562']);
assert.equal(bodies70.length, bodies69.length + 4);
await db.exec(read('docs/work-time-rollback-v1570.sql'));
assert.deepEqual((await one(BODIES)).split('\n'), bodies69);
await apply(read(PEOPLE));
assert.equal(await one(ACCESS), accessBefore, 'uprawnienia istniejących tabel i funkcji bez zmian');
// 15.75: zdjęcie przy odbiciu. Pięć nowych funkcji i dwie dostosowane; wycofanie przywraca 15.70 co do znaku.
await apply(read(PHOTOS));
await apply(read(PHOTOS));
const bodies75 = (await one(BODIES)).split('\n');
assert.deepEqual(bodies75.filter((line) => !bodies70.includes(line)).map((line) => line.split('(')[0]).sort(), [
  'admin_work_time_overview_v1562', 'admin_work_time_set_photos_v1575', 'private.work_time_photos_tick_v1575', 'work_time_kiosk_state_v1562',
  'work_time_photo_claim_v1575', 'work_time_photos_due_v1575', 'work_time_photos_purged_v1575']);
assert.equal(bodies75.length, bodies70.length + 5);
await db.exec(read('docs/work-time-rollback-v1575.sql'));
assert.deepEqual((await one(BODIES)).split('\n'), bodies70);
await apply(read(PHOTOS));
// 15.76: jedno przyjście i jedno wyjście dziennie. Zmienia się treść dokładnie jednej funkcji; wycofanie przywraca ją co do znaku.
await apply(read(ONE_ENTRY));
await apply(read(ONE_ENTRY));
const bodies76 = (await one(BODIES)).split('\n');
assert.deepEqual(bodies76.filter((line) => !bodies75.includes(line)).map((line) => line.split('(')[0]), ['work_time_punch_v1562']);
assert.equal(bodies76.length, bodies75.length);
await db.exec(read('docs/work-time-rollback-v1576.sql'));
assert.deepEqual((await one(BODIES)).split('\n'), bodies75);
await apply(read(ONE_ENTRY));
// 15.80: podpowiedzi o pomyłkach. Zmienia się treść dokładnie dwóch funkcji; wycofanie przywraca je co do znaku.
await apply(read(HINTS));
await apply(read(HINTS));
const bodies80 = (await one(BODIES)).split('\n');
assert.deepEqual(bodies80.filter((line) => !bodies76.includes(line)).map((line) => line.split('(')[0]).sort(), ['admin_work_time_overview_v1562', 'work_time_punch_v1562']);
assert.equal(bodies80.length, bodies76.length);
await db.exec(read('docs/work-time-rollback-v1580.sql'));
assert.deepEqual((await one(BODIES)).split('\n'), bodies76);
await apply(read(HINTS));
// 15.83: PIN widoczny w „Godzinach”. Zmienia się treść dokładnie jednej funkcji odczytu; wycofanie przywraca ją co do znaku.
await apply(read(PINS));
await apply(read(PINS));
const bodies83 = (await one(BODIES)).split('\n');
assert.deepEqual(bodies83.filter((line) => !bodies80.includes(line)).map((line) => line.split('(')[0]), ['admin_work_time_overview_v1562']);
assert.equal(bodies83.length, bodies80.length);
await db.exec(read('docs/work-time-rollback-v1583.sql'));
assert.deepEqual((await one(BODIES)).split('\n'), bodies80);
await apply(read(PINS));
// 15.84: powiadomienie o 7:15 (trzy nowe funkcje) i dostosowane odbicie; wycofanie przywraca 15.83 co do znaku.
await db.exec('create function cron.unschedule(text) returns boolean language sql as $$select true$$');
await apply(read(ALERT));
await apply(read(ALERT));
const bodies84 = (await one(BODIES)).split('\n');
assert.deepEqual(bodies84.filter((line) => !bodies83.includes(line)).map((line) => line.split('(')[0]).sort(), [
  'claim_work_time_alert_v1584', 'private.run_work_time_alert_v1584', 'private.work_time_morning_facts_v1584', 'work_time_punch_v1562']);
assert.equal(bodies84.length, bodies83.length + 3);
await db.exec(read('docs/work-time-rollback-v1584.sql'));
assert.deepEqual((await one(BODIES)).split('\n'), bodies83);
await apply(read(ALERT));
// 15.85: czas co do minuty. Zmienia się treść dokładnie jednej funkcji liczącej; wycofanie przywraca kwadranse co do znaku.
await apply(read(EXACT));
await apply(read(EXACT));
const bodies85 = (await one(BODIES)).split('\n');
assert.deepEqual(bodies85.filter((line) => !bodies84.includes(line)).map((line) => line.split('(')[0]), ['private.work_time_counted_minutes_v1568']);
assert.equal(bodies85.length, bodies84.length);
await db.exec(read('docs/work-time-rollback-v1585.sql'));
assert.deepEqual((await one(BODIES)).split('\n'), bodies84);
await apply(read(EXACT));
// Baza i aplikacja liczą tak samo: każda minuta doby jako wejście i wyjście, z breloka i wpisana ręcznie, zima i lato.
{
  const cases = [];
  for (const date of ['2026-12-28', '2027-07-01']) for (let minute = 0; minute < 1440; minute += 1) for (const [start, end] of [['card', 'card'], ['admin', 'card'], ['card', 'admin']]) {
    const from = new Date(Date.parse(`${date}T00:00:00Z`) + minute * 60_000 + (minute % 60) * 1000);
    cases.push({ started_at: from.toISOString(), ended_at: new Date(from.getTime() + ((minute * 37) % 900) * 60_000 + 1000).toISOString(), start_source: start, end_source: end });
  }
  const values = (await db.query(`select private.work_time_counted_minutes_v1568((x.v->>'started_at')::timestamptz, (x.v->>'ended_at')::timestamptz, x.v->>'start_source', x.v->>'end_source') as minutes
    from jsonb_array_elements($1::jsonb) with ordinality as x(v, n) order by x.n`, [JSON.stringify(cases)])).rows;
  assert.equal(values.length, 8640);
  assert.deepEqual(cases.filter((item, index) => entryMinutes(item) !== values[index].minutes).slice(0, 5), []);
}
assert.equal(await one(ACCESS), accessBefore, 'uprawnienia istniejących tabel i funkcji bez zmian');

// ---------- Uprawnienia ----------
const tables = ['work_time_devices', 'work_time_cards', 'work_time_entries', 'work_time_punches', 'work_time_changes', 'work_time_absences', 'work_time_leave_limits', 'work_time_people'];
for (const table of tables) {
  assert.equal(await one(`select relrowsecurity from pg_class where oid = 'public.${table}'::regclass`), true, `${table}: RLS`);
  for (const role of ['anon', 'authenticated']) {
    for (const privilege of ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE']) {
      assert.equal(await one(`select has_table_privilege('${role}', 'public.${table}', '${privilege}')`), false, `${table}: ${role} bez ${privilege}`);
    }
  }
}
const functions = await rows(`select n.nspname, p.proname, p.oid::regprocedure::text as sig, p.prosecdef, p.proconfig::text as config,
  has_function_privilege('anon', p.oid, 'EXECUTE') as anon, has_function_privilege('authenticated', p.oid, 'EXECUTE') as auth, has_function_privilege('service_role', p.oid, 'EXECUTE') as service
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace where p.proname like '%work_time%'`);
assert.equal(functions.length, 34); // 16 z 15.62, licząca czas z 15.68, dni wolne i urlopy z 15.69 (5), osoby bez konta z 15.70 (4), zdjęcia z 15.75 (5), powiadomienie z 15.84 (3)
for (const fn of functions) {
  const admin = fn.nspname === 'public' && fn.proname.startsWith('admin_');
  assert.equal(fn.anon, false, `${fn.sig}: niezalogowany nie wywoła`);
  assert.equal(fn.auth, admin, `${fn.sig}: konto aplikacji tylko dla funkcji administratora`);
  assert.equal(fn.service, fn.nspname === 'public' && !admin, `${fn.sig}: funkcja serwera tylko dla odbić`);
  assert.match(String(fn.config).replaceAll('\\', ''), /search_path=""/, `${fn.sig}: stały search_path`);
}

// ---------- Tożsamość ----------
await db.exec(`
  create or replace function public.current_user_is_admin() returns boolean language sql stable as $$ select coalesce(current_setting('test.admin', true), '') = 'yes' $$;
  create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
`);
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [ADMIN, JAN, EWA, WAITING] = [id(1), id(2), id(3), id(4)];
for (const [uid, name, role] of [[ADMIN, 'Anna Admin', 'Administrator'], [JAN, 'Jan Testowy', 'Pracownik'], [EWA, 'Ewa Próbna', 'Pracownik'], [WAITING, 'Nowa Osoba', 'Oczekujący']]) {
  await db.query('insert into auth.users (id, email) values ($1, $2) on conflict do nothing', [uid, `${uid}@example.test`]);
  await db.query(`insert into public.profiles (id, email, full_name, role) values ($1, $2, $3, $4)
    on conflict (id) do update set full_name = excluded.full_name, role = excluded.role`, [uid, `${uid}@example.test`, name, role]);
}
const as = (admin, uid) => db.exec(`select set_config('test.admin', '${admin ? 'yes' : ''}', false), set_config('test.uid', '${uid}', false)`);
await as(false, JAN);
for (const call of [`admin_work_time_set_photos_v1575('${JAN}', true)`, "admin_work_time_save_person_v1570(null, 'Obcy Człowiek')", `admin_work_time_archive_person_v1570('${JAN}')`, `admin_work_time_link_person_v1570('${JAN}', '${JAN}')`, 'admin_work_time_leave_v1569(2027)', `admin_work_time_save_leave_v1569('${JAN}', 2027, 0, 26)`, `admin_work_time_save_absence_v1569(null, '${JAN}', 'vacation', '2027-01-04', '2027-01-08', '')`, `admin_work_time_cancel_absence_v1569('${JAN}')`, 'admin_work_time_status_v1562()', "admin_work_time_overview_v1562('2026-12-01', '2026-12-31')", `admin_work_time_save_entry_v1562(null, '${JAN}', now() - interval '2 hours', now(), 'próba')`,
  `admin_work_time_cancel_entry_v1562('${JAN}', 'próba')`, `admin_work_time_assign_card_v1562('${JAN}', '12345678')`, `admin_work_time_revoke_card_v1562('${JAN}')`, "admin_work_time_create_device_v1562('x')", `admin_work_time_revoke_device_v1562('${JAN}')`]) {
  await fails(`select public.${call}`, [], /tylko administrator/, call);
}
await as(true, ADMIN);

// ---------- iPad ----------
const device = await one("select public.admin_work_time_create_device_v1562('  iPad test ')");
assert.match(device.key, /^[0-9a-f]{64}$/);
assert.equal(device.name, 'iPad test');
assert.equal(await one('select count(*)::int from public.work_time_devices where key_hash = $1', [device.key]), 0, 'w bazie nie ma jawnego klucza');
let next = 100;
const punch = (card, { at = null, offline = false, client = id((next += 1)), key = device.key } = {}) => one('select public.work_time_punch_v1562($1, $2, $3, $4, $5)', [key, card, client, at, offline]);
await assert.rejects(punch('1111222233', { key: 'a'.repeat(64) }), /nie jest rejestratorem/);
await assert.rejects(punch('12'), /Nieprawidłowy odczyt/);

// Nieznany brelok nie tworzy wpisu, a administrator widzi go do przypisania.
const unknown = await punch('00 1234-5678');
assert.deepEqual([unknown.outcome, unknown.card_tail], ['unknown', '5678']);
const overview = async (from = '2026-01-01', to = '2026-12-31') => one('select public.admin_work_time_overview_v1562($1, $2)', [from, to]);
const day = await one("select (now() at time zone 'Europe/Warsaw')::date::text");
const range = async () => one("select public.admin_work_time_overview_v1562(($1::date - 40), ($1::date + 1))", [day]);
let view = await range();
assert.deepEqual(view.unknown_cards.map((card) => card.uid), ['0012345678']);
assert.deepEqual(view.people.map((person) => person.name).sort(), ['Anna Admin', 'Ewa Próbna', 'Jan Testowy'], 'osoby czekające na dostęp nie są pracownikami');
await one('select public.admin_work_time_assign_card_v1562($1, $2)', [JAN, '0012345678']);
await fails('select public.admin_work_time_assign_card_v1562($1, $2)', [EWA, '0012345678'], /ma już: Jan Testowy/);
await fails('select public.admin_work_time_assign_card_v1562($1, $2)', [WAITING, '99998888'], /Nie znaleziono pracownika/);
await one('select public.admin_work_time_assign_card_v1562($1, $2)', [EWA, 'ab12cd34']);
view = await range();
assert.equal(view.unknown_cards.length, 0, 'przypisany brelok znika z listy');
const kiosk = await one('select public.work_time_kiosk_state_v1562($1)', [device.key]);
assert.deepEqual(kiosk.cards.map((card) => card.name).sort(), ['Ewa', 'Jan'], 'iPad zna tylko imiona');
assert.ok(!JSON.stringify(kiosk).includes('0012345678'), 'iPad nie dostaje numerów breloków');

// ---------- Dzień pracy (wczoraj od 7:00, odbicia zapisane bez internetu) ----------
const at = (expression) => one(`select (${expression})::timestamptz::text`);
const base = await at(`(($$${day}$$::date - 1) + time '07:00') at time zone 'Europe/Warsaw'`);
const plus = (interval) => at(`timestamptz '${base}' + interval '${interval}'`);
const start = await punch('0012345678', { at: base, offline: true });
assert.deepEqual([start.outcome, start.name], ['start', 'Jan']);
const twice = await punch('0012345678', { at: await plus('40 seconds'), offline: true });
assert.deepEqual([twice.outcome, twice.previous], ['repeat', 'start'], 'drugie przyłożenie po chwili to nie wyjście');
const endClient = id(900);
const endAt = await plus('8 hours 36 minutes');
const end = await punch('0012345678', { at: endAt, offline: true, client: endClient });
assert.deepEqual([end.outcome, end.day_minutes], ['end', 516]);
assert.deepEqual(await punch('0012345678', { at: endAt, offline: true, client: endClient }), end, 'powtórzona próba daje ten sam wynik');
assert.equal(await one("select count(*)::int from public.work_time_entries where profile_id = $1", [JAN]), 1);
assert.equal((await punch('0012345678', { at: await plus('4 hours'), offline: true })).outcome, 'covered', 'spóźnione odbicie ze środka dnia niczego nie zmienia');
assert.equal((await one('select public.admin_work_time_status_v1562()')).at_work, 0);
// Zapomniane poranne odbicie: samo wyjście o 15:30 zapisze się jako start, ale następny ranek zaczyna się normalnie.
const oops = await at(`(($$${day}$$::date - 4) + time '15:30') at time zone 'Europe/Warsaw'`);
assert.equal((await punch('0012345678', { at: oops, offline: true })).outcome, 'start');
const morning = await at(`(($$${day}$$::date - 3) + time '06:58') at time zone 'Europe/Warsaw'`);
assert.equal((await punch('0012345678', { at: morning, offline: true })).outcome, 'start', 'poranne przyłożenie nigdy nie kończy poprzedniego dnia');
assert.deepEqual([(await punch('0012345678', { at: await at(`(($$${day}$$::date - 3) + time '23:40') at time zone 'Europe/Warsaw'`), offline: true })).outcome], ['end'], 'późny powrót kończy ten sam dzień');
const late = await at(`(($$${day}$$::date - 6) + time '20:00') at time zone 'Europe/Warsaw'`);
assert.equal((await punch('0012345678', { at: late, offline: true })).outcome, 'start');
assert.equal((await punch('0012345678', { at: await at(`(($$${day}$$::date - 5) + time '01:15') at time zone 'Europe/Warsaw'`), offline: true })).outcome, 'end', 'powrót po północy też');
await db.exec(`delete from public.work_time_entries where profile_id = '${JAN}' and started_at < '${base}'`);

// ---------- 15.81: awaryjny PIN — drugi numer tej samej osoby, bez zmian w bazie ----------
{
  const pin = pinToCard('1357');
  const given = await one('select public.admin_work_time_assign_card_v1562($1, $2)', [EWA, pin]);
  assert.equal(pinFromTail(given.tail), '1357', '„Godziny” odczytują PIN z czterech ostatnich znaków');
  await fails('select public.admin_work_time_assign_card_v1562($1, $2)', [JAN, pin], /ma już: Ewa Próbna/);
  const state = await one('select public.work_time_kiosk_state_v1562($1)', [device.key]);
  const hash = await cardHash(state.device_id, pin);
  assert.equal(state.cards.find((card) => card.hash === hash)?.name, 'Ewa', 'iPad sprawdza PIN sam, bez wysyłania');
  assert.ok(!JSON.stringify(state).includes(pin), 'iPad nie dostaje PIN-ów');
  const on = (days, time) => at(`(($$${day}$$::date - ${days}) + time '${time}') at time zone 'Europe/Warsaw'`);
  assert.equal((await punch(pin, { at: await on(2, '06:58'), offline: true })).outcome, 'start');
  assert.deepEqual(await punch('ab12cd34', { at: await on(2, '15:02'), offline: true }).then((row) => [row.outcome, row.name, row.day_minutes]), ['end', 'Ewa', 482], 'rano PIN, po południu brelok: jeden wpis');
  assert.equal(await one('select count(*)::int from public.work_time_entries where profile_id = $1', [EWA]), 1);
  // 15.83: „Godziny” wiedzą, które odbicie było PIN-em.
  const view = () => one("select public.admin_work_time_overview_v1562($1::date - 8, $1::date)", [day]);
  assert.deepEqual((await view()).entries.filter((entry) => entry.profile_id === EWA).map((entry) => entry.pins), [['start']]);
  // PIN odebrany, gdy iPad nie miał internetu: odbicie nie przepada po cichu, tylko czeka na uzupełnienie godzin tej osoby.
  await db.query('update public.work_time_cards set created_at = $1 where id = $2', [await on(6, '08:00'), given.id]);
  await one('select public.admin_work_time_revoke_card_v1562($1)', [given.id]);
  assert.deepEqual((await view()).lost_pins, []);
  const late = await on(1, '06:57');
  assert.deepEqual(await punch(pin, { at: late, offline: true }).then((row) => [row.outcome, pinFromTail(row.card_tail)]), ['unknown', '1357'], 'usunięty PIN już nie działa');
  await punch(pin, { at: await on(2, '15:10'), offline: true }); // 8 minut po zapisanym wyjściu: godziny już się zgadzają
  await punch(pin); // z internetem iPad od razu mówi „Ten PIN już nie działa”
  await one('select public.admin_work_time_assign_card_v1562($1, $2)', [JAN, pin]); // ten sam PIN dostał potem ktoś inny
  assert.deepEqual((await view()).lost_pins.map((row) => [row.person_name, row.profile_id, Date.parse(row.at)]), [['Ewa Próbna', EWA, Date.parse(late)]], 'odbicie należy do osoby, która miała ten PIN wtedy');
  await db.query(`insert into public.work_time_entries (profile_id, person_name, work_date, started_at, ended_at, start_source, end_source) values ($1, 'Ewa Próbna', ($2::timestamptz at time zone 'Europe/Warsaw')::date, $3, $4, 'admin', 'admin')`, [EWA, late, await on(1, '07:00'), await on(1, '15:00')]);
  assert.deepEqual((await view()).lost_pins, [], 'po uzupełnieniu godzin ostrzeżenie znika');
  await db.query('update public.work_time_cards set revoked_at = now() where card_uid = $1 and revoked_at is null', [pin]);
  await db.exec(`delete from public.work_time_punches where profile_id = '${EWA}' or card_uid = '${pin}'; delete from public.work_time_entries where profile_id = '${EWA}'`);
}

// ---------- 15.84: dwa tygodnie bez internetu nic nie gubią, a o 7:15 baza wie, czy rejestrator działa ----------
{
  await one('select public.admin_work_time_assign_card_v1562($1, $2)', [EWA, 'FACE0084']);
  const on = (days, time) => at(`(($$${day}$$::date - ${days}) + time '${time}') at time zone 'Europe/Warsaw'`);
  for (const days of [30, 20, 9, 8]) {
    assert.deepEqual([(await punch('FACE0084', { at: await on(days, '06:58'), offline: true })).outcome, (await punch('FACE0084', { at: await on(days, '15:02'), offline: true })).outcome], ['start', 'end'], `${days} dni temu`);
  }
  // Zapomniane wyjście: widać je przez 2 tygodnie i tylko dopóki nie jest uzupełnione.
  const first = (days) => on(days, '06:57').then((time) => punch('FACE0084', { at: time, offline: true }));
  assert.equal((await first(28)).missing_end, undefined);
  assert.equal((await first(27)).missing_end, await one("select to_char($1::date - 28, 'YYYY-MM-DD')", [day]));
  await db.query("update public.work_time_entries set ended_at = started_at + interval '8 hours', end_source = 'admin' where profile_id = $1 and ended_at is null", [EWA]);
  assert.equal((await first(26)).missing_end, undefined);
  assert.equal((await first(11)).missing_end, undefined, 'starsze niż 2 tygodnie nie przypomina się co rano');
  await db.exec(`delete from public.work_time_punches where profile_id = '${EWA}'; delete from public.work_time_entries where profile_id = '${EWA}'`);

  const facts = async (time) => one('select private.work_time_morning_facts_v1584($1)', [time]);
  const monday = '2027-01-04T06:15:00Z';
  await db.exec(`update public.work_time_devices set last_seen_at = '2027-01-04T06:12:00Z' where revoked_at is null`);
  const expected = (await facts(monday)).expected;
  assert.ok(expected >= 1);
  assert.deepEqual([(await facts(monday)).date, (await facts(monday)).present, Date.parse((await facts(monday)).last_seen_at)], ['2027-01-04', 0, Date.parse('2027-01-04T06:12:00Z')]);
  assert.equal((await facts('2027-07-05T05:15:00Z')).date, '2027-07-05');
  const leave = (await rows(`insert into public.work_time_absences (profile_id, person_name, kind, date_from, date_to) values ($1, 'Ewa Próbna', 'vacation', '2027-01-04', '2027-01-05') returning id`, [EWA]))[0].id;
  assert.equal((await facts(monday)).expected, expected - 1, 'kto ma wolne, nie musi się odbić');
  await db.query('delete from public.work_time_absences where id = $1', [leave]);
  await db.query(`insert into public.work_time_entries (profile_id, person_name, work_date, started_at, start_source) values ($1, 'Ewa Próbna', '2027-01-04', '2027-01-04T05:58:00Z', 'card')`, [EWA]);
  assert.equal((await facts(monday)).present, 1);
  await db.exec(`delete from public.work_time_entries where profile_id = '${EWA}'`);

  // Zadanie: kod działa raz, tylko dla funkcji serwera i przez 15 minut; poza 7:00–7:59 nic nie wychodzi bez wymuszenia.
  const warsawHour = await one("select extract(hour from now() at time zone 'Europe/Warsaw')::int");
  assert.equal(Boolean(await one('select private.run_work_time_alert_v1584()')), warsawHour === 7);
  const run = await one('select private.run_work_time_alert_v1584(true)');
  const token = await one('select run_token from private.work_time_alert_runs_v1584 where id = $1', [run]);
  const claim = (code = token) => one('select public.claim_work_time_alert_v1584($1, $2)', [run, code]);
  const role = (name) => db.exec(`create or replace function auth.role() returns text language sql as $$select '${name}'::text$$`);
  await role('authenticated');
  await assert.rejects(claim(), /work_time_alert_service_only/);
  await role('service_role');
  assert.equal(await claim('0'.repeat(64)), null);
  assert.equal((await claim()).expected, expected);
  assert.equal(await claim(), null, 'drugi raz nie działa');
  const old = await one('select private.run_work_time_alert_v1584(true)');
  await db.query("update private.work_time_alert_runs_v1584 set created_at = now() - interval '16 minutes' where id = $1", [old]);
  assert.equal(await one('select public.claim_work_time_alert_v1584(id, run_token) from private.work_time_alert_runs_v1584 where id = $1', [old]), null);
  await role('authenticated');
  for (const name of ['anon', 'authenticated']) assert.equal(await one(`select has_table_privilege('${name}', 'private.work_time_alert_runs_v1584', 'select')`), false);
  await db.exec(`update public.work_time_cards set revoked_at = now() where card_uid = 'FACE0084'`);
}

// ---------- 15.67: drugie przyłożenie rano to pomyłka, nie koniec pracy ----------
{
  await db.exec(`delete from public.work_time_punches where profile_id = '${JAN}' and punched_at < '${base}'`); // odbicia poprzednich scenariuszy
  const on = (days, time) => at(`(($$${day}$$::date - ${days}) + time '${time}') at time zone 'Europe/Warsaw'`);
  const tap = async (days, time) => punch('0012345678', { at: await on(days, time), offline: true });
  assert.equal((await tap(3, '06:58:10')).outcome, 'start');
  for (const time of ['07:01', '07:58', '08:05', '08:28']) {
    const again = await tap(3, time);
    assert.deepEqual([again.outcome, again.previous, again.early, Date.parse(again.at)], ['repeat', 'start', true, Date.parse(await on(3, '06:58:10'))], `${time}: już odbite`);
  }
  const finish = await tap(3, '15:32');
  assert.deepEqual([finish.outcome, finish.day_minutes, finish.early], ['end', 512, undefined], 'pomyłki rano nie zmieniają godzin');
  // 15.76: po wyjściu brelok tego dnia niczego już nie zaczyna — ani zaraz potem, ani wieczorem, ani tuż po północy.
  const shift = (days) => new Date(Date.parse(`${day}T12:00:00Z`) - days * 86_400_000).toISOString().slice(0, 10);
  const entries = () => rows("select started_at, ended_at from public.work_time_entries where profile_id = $1 and cancelled_at is null and work_date = $2::date - 3", [JAN, day]);
  const closed = await entries();
  for (const time of ['15:36', '17:00', '20:00', '23:59']) {
    const again = await tap(3, time);
    assert.deepEqual([again.outcome, again.previous, again.early, Date.parse(again.at)], ['repeat', 'end', undefined, Date.parse(await on(3, '15:32'))], `${time}: już odbite, koniec`);
  }
  assert.deepEqual(await entries(), closed, 'godziny bez zmian');
  // 15.80: administrator widzi ostatnie przyłożenie co najmniej pół godziny po zapisanym końcu; po poprawce końca znika.
  const again = async (days) => (await one("select public.admin_work_time_overview_v1562($1::date - 8, $1::date)", [day])).entries.filter((entry) => entry.profile_id === JAN && entry.work_date === shift(days)).map((entry) => entry.again && Date.parse(entry.again));
  assert.deepEqual(await again(3), [Date.parse(await on(3, '23:59'))]);
  const endedAt = (time) => on(3, time).then((value) => db.query("update public.work_time_entries set ended_at = $1 where profile_id = $2 and work_date = $3::date - 3 and cancelled_at is null", [value, JAN, day]));
  await endedAt('23:40');
  assert.deepEqual(await again(3), [null], 'krócej niż pół godziny po końcu to nie podpowiedź');
  await endedAt('15:32');
  assert.equal((await tap(2, '06:55')).outcome, 'start', 'następnego ranka zaczyna się normalnie');
  await db.exec(`delete from public.work_time_entries where profile_id = '${JAN}' and started_at = '${await on(2, '06:55')}'`);
  // Dodatkowe godziny tego samego dnia dopisuje administrator; odbicia dalej niczego nie psują.
  const extra = await one('select public.admin_work_time_save_entry_v1562(null, $1, $2, $3, $4)', [JAN, await on(3, '18:00'), await on(3, '19:00'), 'wieczorny serwis']);
  assert.ok(extra.id);
  assert.deepEqual([(await tap(3, '19:30')).previous, (await entries()).length], ['end', 2]);
  // Usunięty dzień można odbić od nowa.
  await db.exec(`update public.work_time_entries set cancelled_at = now() where profile_id = '${JAN}' and work_date = '${day}'::date - 3`);
  assert.equal((await tap(3, '21:00')).outcome, 'start');
  // Zapomniane poranne odbicie: 15:00 i 15:30 to nie jest dzień pracy — zostaje „brak wyjścia” do uzupełnienia.
  // 15.80: w dzień powszedni od południa iPad dostaje informację „nie było odbicia rano”, także przy drugim przyłożeniu.
  const weekday = (days) => new Date(`${shift(days)}T12:00:00Z`).getUTCDay() % 6 !== 0;
  const late = await tap(4, '15:00');
  assert.deepEqual([late.outcome, late.no_morning], ['start', weekday(4) ? true : undefined]);
  const later = await tap(4, '15:30');
  assert.deepEqual([later.outcome, later.early, later.no_morning], ['repeat', true, weekday(4) ? true : undefined]);
  // Po półtorej godzinie wyjście działa (np. nagła choroba).
  assert.deepEqual(await tap(5, '07:00').then((result) => [result.outcome, 'no_morning' in result]), ['start', false]);
  assert.deepEqual(await tap(5, '08:31').then((result) => [result.outcome, 'no_morning' in result]), ['end', false]);
  // Usunięty wpis próbny nie udaje pierwszego wejścia.
  assert.equal((await tap(6, '06:00')).outcome, 'start');
  await db.exec(`update public.work_time_entries set cancelled_at = now() where profile_id = '${JAN}' and started_at = '${await on(6, '06:00')}'`);
  assert.equal((await tap(6, '07:00')).outcome, 'start');
  assert.equal((await tap(6, '08:00')).outcome, 'repeat');
  await db.exec(`delete from public.work_time_entries where profile_id = '${JAN}' and started_at < '${base}'`);
  // Praca do nocy: przyłożenie zaraz po wyjściu o 0:40 to pomyłka, a rano zaczyna się nowy dzień.
  await db.exec(`delete from public.work_time_punches where profile_id = '${JAN}' and punched_at < '${base}'`);
  assert.equal((await tap(5, '14:00')).outcome, 'start');
  assert.equal((await tap(4, '00:40')).outcome, 'end');
  assert.deepEqual([(await tap(4, '00:50')).previous, (await tap(4, '02:30')).previous], ['end', 'end']);
  assert.equal((await tap(4, '06:58')).outcome, 'start');
  // Odbicia bez internetu, które dotarły po ręcznym wpisaniu dnia, nie dokładają drugiego wpisu.
  await db.exec(`delete from public.work_time_entries where profile_id = '${JAN}' and started_at < '${base}'`);
  await one('select public.admin_work_time_save_entry_v1562(null, $1, $2, $3, $4)', [JAN, await on(6, '07:05'), await on(6, '15:00'), 'awaria internetu']);
  assert.deepEqual([(await tap(6, '06:57')).outcome, (await tap(6, '15:31')).outcome], ['repeat', 'repeat']);
  assert.equal(await one('select count(*)::int from public.work_time_entries where profile_id = $1 and work_date = $2::date - 6 and cancelled_at is null', [JAN, day]), 1);
  await db.exec(`delete from public.work_time_entries where profile_id = '${JAN}' and started_at < '${base}'`);
}

// Przy połączeniu liczy się zegar serwera, nie iPada.
const online = await punch('AB12CD34', { at: await at(`now() - interval '3 hours'`) });
assert.ok(Math.abs(Date.parse(online.at) - Date.parse(await at('now()'))) < 60_000);
await assert.rejects(punch('AB12CD34', { at: await at(`now() - interval '32 days'`), offline: true }), /starsze niż 31 dni/);
// Zapomniane wyjście: następnego dnia odbicie zaczyna nowy dzień, a stary wpis czeka na poprawkę.
assert.equal((await one('select public.admin_work_time_status_v1562()')).at_work, 1);
await db.exec(`update public.work_time_entries set started_at = timestamptz '${base}' - interval '1 day', work_date = '${day}'::date - 2 where profile_id = '${EWA}'; delete from public.work_time_punches where profile_id = '${EWA}'`);
{
  // 15.84: iPad od razu mówi o zapomnianym wyjściu.
  const morning = await punch('ab12cd34');
  assert.deepEqual([morning.outcome, morning.missing_end], ['start', await one("select to_char($1::date - 2, 'YYYY-MM-DD')", [day])]);
}
const ewa = await rows('select id, started_at, ended_at from public.work_time_entries where profile_id = $1 order by started_at', [EWA]);
assert.equal(ewa.length, 2);
assert.equal(ewa[0].ended_at, null);

// ---------- Poprawki ----------
const save = (entry, person, from, to, reason) => one('select public.admin_work_time_save_entry_v1562($1, $2, $3, $4, $5)', [entry, person, from, to, reason]);
const fixedEnd = await plus('-16 hours');
const fixed = await save(ewa[0].id, null, ewa[0].started_at, fixedEnd, 'Zapomniała się odbić');
assert.equal(fixed.end_source, 'admin');
assert.equal(fixed.start_source, 'card');
await assert.rejects(save(ewa[0].id, null, ewa[0].started_at, fixedEnd, ' '), /powód/);
await assert.rejects(save(null, JAN, await at(`now() - interval '5 days'`), null, 'brak końca'), /godzinę zakończenia/);
await assert.rejects(save(null, JAN, await plus('1 hour'), await plus('2 hours'), 'nakładka'), /nachodzą/);
await assert.rejects(save(null, JAN, await at(`now() + interval '1 hour'`), null, 'przyszłość'), /z przyszłości/);
await assert.rejects(save(null, JAN, await at(`now() - interval '3 days'`), await at(`now() - interval '3 days 1 hour'`), 'odwrotnie'), /po rozpoczęciu/);
await assert.rejects(save(null, WAITING, await at(`now() - interval '3 days'`), await at(`now() - interval '2 days 16 hours'`), 'obca osoba'), /Nie znaleziono pracownika/);
const added = await save(null, JAN, await at(`now() - interval '3 days'`), await at(`now() - interval '2 days 16 hours'`), 'Praca u klienta');
assert.deepEqual([added.start_source, added.end_source], ['admin', 'admin']);
await one('select public.admin_work_time_cancel_entry_v1562($1, $2)', [added.id, 'Pomyłka']);
view = await range();
assert.ok(!view.entries.some((entry) => entry.id === added.id), 'usunięty wpis nie liczy się do godzin');
assert.equal(await one('select count(*)::int from public.work_time_entries where id = $1', [added.id]), 1, 'ale zostaje w historii');
const change = view.entries.find((entry) => entry.id === ewa[0].id).changes[0];
assert.deepEqual([change.action, change.by, change.reason, change.before.ended_at], ['edit', 'Anna Admin', 'Zapomniała się odbić', null]);
assert.equal(await one('select count(*)::int from public.work_time_changes'), 3);

// ---------- 15.69: dni wolne ----------
const dayAt = (offset) => one('select ($1::date + $2::int)::text', [day, offset]);
const absence = (person, kind, from, to, note = '', absenceId = null) => one('select public.admin_work_time_save_absence_v1569($1, $2, $3, $4, $5, $6)', [absenceId, person, kind, from, to, note]);
const [d5, d9, d12] = [await dayAt(5), await dayAt(9), await dayAt(12)];
const leave = await absence(JAN, 'vacation', d5, d9, '  Zimowy ');
assert.deepEqual([leave.kind, leave.date_from, leave.date_to, leave.person_name, leave.note], ['vacation', d5, d9, 'Jan Testowy', 'Zimowy']);
await assert.rejects(absence(JAN, 'sick', d9, d12), /ma już wolne w tych dniach: \d\d\.\d\d\.\d{4}–\d\d\.\d\d\.\d{4}\./);
await absence(EWA, 'sick', d9, d12);
for (const [args, pattern] of [
  [[JAN, 'inne', d12, d12], /rodzaj wolnego/], [[JAN, null, d12, d12], /rodzaj wolnego/], [[JAN, 'vacation', d12, null], /pierwszy i ostatni/], [[JAN, 'vacation', d12, d9], /przed pierwszym/],
  [[JAN, 'vacation', '2062-01-04', '2062-01-05'], /zwłaszcza rok/], [[JAN, 'other', d12, d12], /co to za nieobecność/], [[JAN, 'other', d12, d12, 'x'.repeat(301)], /za długi/],
  [[null, 'vacation', d12, d12], /Wybierz pracownika/], [[WAITING, 'vacation', d12, d12], /Nie znaleziono pracownika/], [[JAN, 'vacation', d12, d12, '', id(999)], /Nie znaleziono tego wolnego/],
]) await assert.rejects(absence(...args), pattern);
const absences = async () => (await one('select public.admin_work_time_overview_v1562($1::date, $2::date)', [d9, d9])).absences;
assert.deepEqual((await absences()).map((item) => [item.person_name, item.kind]), [['Jan Testowy', 'vacation'], ['Ewa Próbna', 'sick']], 'wolne widać w każdym dniu, który obejmuje');
// Poprawka: nowy wpis zamiast starego (ślad zostaje), a własny stary termin nie blokuje zmiany.
const moved = await absence(null, 'unpaid', d9, d12, '', leave.id);
assert.deepEqual([moved.person_name, moved.kind, moved.date_from], ['Jan Testowy', 'unpaid', d9]);
assert.deepEqual(await rows('select cancelled_by from public.work_time_absences where id = $1 and cancelled_at is not null', [leave.id]), [{ cancelled_by: ADMIN }]);
await assert.rejects(absence(null, 'vacation', d5, d5, '', leave.id), /Nie znaleziono tego wolnego/, 'zamkniętego wpisu nie da się poprawić');
await one('select public.admin_work_time_cancel_absence_v1569($1)', [moved.id]);
await fails('select public.admin_work_time_cancel_absence_v1569($1)', [moved.id], /Nie znaleziono tego wolnego/);
assert.deepEqual((await absences()).map((item) => item.kind), ['sick']);
// Pierwszy dzień pracownika = pierwsze godziny albo pierwsze wolne; usunięte wpisy się nie liczą.
const since = async (person) => (await range()).people.find((item) => item.id === person).since;
const firstEntry = await one("select min(work_date)::text from public.work_time_entries where profile_id = $1 and cancelled_at is null", [JAN]);
assert.equal(await since(JAN), firstEntry);
const early = await absence(JAN, 'sick', await dayAt(-30), await dayAt(-29));
assert.equal(await since(JAN), await dayAt(-30));
await one('select public.admin_work_time_cancel_absence_v1569($1)', [early.id]);
assert.equal(await since(JAN), firstEntry);
assert.equal(await since(ADMIN), null);
await absence(JAN, 'vacation', d5, d5);
// Limit urlopu: jeden na osobę i rok, poprawka go zastępuje; odczyt podaje też poprzedni rok i dni wolne z obu lat.
const year = Number(d5.slice(0, 4));
const limit = (person, wanted, carried, days) => one('select public.admin_work_time_save_leave_v1569($1, $2, $3, $4)', [person, wanted, carried, days]);
await limit(JAN, year, 5, 20);
await limit(JAN, year, 3, 26);
await limit(JAN, year - 1, 0, 26);
await limit(JAN, year - 2, 0, 26);
for (const [args, pattern] of [[[JAN, year, -1, 26], /od 0 do 99/], [[JAN, year, null, 26], /od 0 do 99/], [[JAN, year, 0, 61], /od 0 do 60/], [[JAN, 1999, 0, 26], /rok/], [[WAITING, year, 0, 26], /Nie znaleziono pracownika/]]) await assert.rejects(limit(...args), pattern);
const leaveYear = await one('select public.admin_work_time_leave_v1569($1)', [year]);
assert.deepEqual(leaveYear.limits.sort((left, right) => left.year - right.year), [{ profile_id: JAN, year: year - 1, carried: 0, days: 26 }, { profile_id: JAN, year, carried: 3, days: 26 }]);
assert.ok(leaveYear.absences.some((item) => item.profile_id === JAN && item.date_from === d5) && !leaveYear.absences.some((item) => item.id === moved.id), 'usunięte wolne nie wraca');

// ---------- 15.70: osoba bez konta ----------
{
  const person = (name, personId = null) => one('select public.admin_work_time_save_person_v1570($1, $2)', [personId, name]);
  const listed = async (personId) => (await range()).people.find((item) => item.id === personId);
  for (const name of [null, '', ' a ', 'x'.repeat(81)]) await assert.rejects(person(name), /Wpisz imię i nazwisko/);
  await assert.rejects(person('  ewa   PRÓBNA '), /już jest na liście/, 'to samo nazwisko co konto myliłoby osoby');
  const guest = await person('  Gość   Bezkontowy ');
  assert.equal(guest.name, 'Gość Bezkontowy');
  await assert.rejects(person('gość bezkontowy'), /już jest na liście/);
  assert.equal((await person('Gość Bezkontowy', guest.id)).id, guest.id, 'zapis bez zmian nie blokuje sam siebie');
  assert.deepEqual([(await listed(guest.id)).account, (await listed(guest.id)).role, (await listed(guest.id)).since, (await listed(EWA)).account], [false, 'Pracownik', null, true]);
  assert.equal(await one('select count(*)::int from public.profiles where id = $1', [guest.id]), 0, 'nie powstaje żadne konto');

  // Brelok, ekran iPada i odbicia działają jak u osoby z kontem.
  assert.equal((await punch('0055554444')).outcome, 'unknown');
  await one('select public.admin_work_time_assign_card_v1562($1, $2)', [guest.id, '0055554444']);
  await fails('select public.admin_work_time_assign_card_v1562($1, $2)', [EWA, '0055554444'], /ma już: Gość Bezkontowy/);
  const kiosk = await one('select public.work_time_kiosk_state_v1562($1)', [device.key]);
  assert.ok(kiosk.cards.some((card) => card.name === 'Gość'));
  const when = (days, time) => at(`(($$${day}$$::date - ${days}) + time '${time}') at time zone 'Europe/Warsaw'`);
  const tap = async (days, time) => punch('0055554444', { at: await when(days, time), offline: true });
  const started = await tap(3, '06:52');
  assert.deepEqual([started.outcome, started.name], ['start', 'Gość']);
  assert.deepEqual([(await tap(3, '07:40')).early, (await tap(3, '15:33')).day_minutes], [true, 513], 'te same zasady: „już odbite” rano i czas od 7:00');
  assert.equal((await tap(2, '07:00')).outcome, 'start');
  const own = async () => (await range()).entries.filter((item) => item.profile_id === guest.id);
  assert.deepEqual((await own()).map((item) => [item.person_name, item.start_source]), [['Gość Bezkontowy', 'card'], ['Gość Bezkontowy', 'card']]);
  assert.deepEqual(await rows('select distinct profile_id, person_id from public.work_time_entries where person_name = $1', ['Gość Bezkontowy']), [{ profile_id: null, person_id: guest.id }]);
  assert.equal((await listed(guest.id)).since, await dayAt(-3));

  // Ręczne godziny, dni wolne i limit urlopu.
  const save = (entryId, personId, from, to) => one('select public.admin_work_time_save_entry_v1562($1, $2, $3, $4, $5)', [entryId, personId, from, to, 'próba']);
  await assert.rejects(save(null, guest.id, await when(3, '08:00'), await when(3, '09:00')), /nachodzą na inny wpis/);
  const open = (await own()).find((item) => !item.ended_at);
  assert.equal((await save(open.id, null, open.started_at, await when(2, '15:00'))).profile_id, guest.id);
  assert.equal((await save(null, guest.id, await when(4, '07:00'), await when(4, '12:00'))).person_name, 'Gość Bezkontowy');
  const sick = await absence(guest.id, 'sick', d5, d9);
  assert.equal(sick.profile_id, guest.id);
  await assert.rejects(absence(guest.id, 'vacation', d9, d12), /ma już wolne/);
  await limit(guest.id, year, 1, 20);
  await limit(guest.id, year, 2, 20);
  assert.deepEqual((await one('select public.admin_work_time_leave_v1569($1)', [year])).limits.filter((item) => item.profile_id === guest.id), [{ profile_id: guest.id, year, carried: 2, days: 20 }]);
  await fails(`insert into public.work_time_cards (profile_id, person_id, person_name, card_uid) values ('${EWA}', '${guest.id}', 'x', 'ZZZZ1')`, [], /one_person_v1570/);

  // Druga taka osoba dostaje konto: brelok, godziny, wolne i limit przechodzą na konto, nic nie ginie ani się nie dubluje.
  {
    const link = (personId, profileId) => one('select public.admin_work_time_link_person_v1570($1, $2)', [personId, profileId]);
    const NEWBIE = '00000000-0000-4000-8000-0000000000f7';
    const WAITING = '00000000-0000-4000-8000-0000000000f8';
    await db.query('insert into auth.users (id) values ($1), ($2)', [NEWBIE, WAITING]);
    await db.query("insert into public.profiles (id, email, full_name, role) values ($1, 'nowy@example.test', 'Nowy Zkontem', 'Pracownik'), ($2, 'czeka@example.test', 'Czeka Próbny', 'Oczekujący') on conflict (id) do update set email = excluded.email, full_name = excluded.full_name, role = excluded.role", [NEWBIE, WAITING]);
    const soon = await person('Nowy Bezkonta');
    await one('select public.admin_work_time_assign_card_v1562($1, $2)', [soon.id, '0077778888']);
    const early = await punch('0077778888', { at: await when(3, '06:55'), offline: true });
    assert.equal(early.outcome, 'start');
    const late = await punch('0077778888', { at: await when(3, '15:05'), offline: true });
    await absence(soon.id, 'vacation', d5, d5);
    await limit(soon.id, year, 3, 21);
    await limit(NEWBIE, year, 0, 20);
    await limit(NEWBIE, year - 1, 0, 20);
    await db.query('update public.work_time_leave_limits set updated_at = now() - interval $$1 hour$$ where profile_id = $1 and year = $2', [NEWBIE, year]);
    await db.query('update public.work_time_leave_limits set updated_at = now() where person_id = $1', [soon.id]);

    await assert.rejects(link(EWA, NEWBIE), /Nie znaleziono tej osoby/, 'łączymy tylko osobę bez konta');
    await assert.rejects(link(soon.id, guest.id), /Wybierz konto pracownika/);
    await assert.rejects(link(soon.id, WAITING), /Wybierz konto pracownika/, 'konto jeszcze niezatwierdzone nie jest w „Godzinach”');
    await assert.rejects(link(soon.id, null), /Wybierz konto pracownika/);
    // Pomyłka w wyborze konta: własne godziny albo wolne w tym samym czasie zatrzymują połączenie.
    const clash = await save(null, NEWBIE, await when(3, '10:00'), await when(3, '11:00'));
    await assert.rejects(link(soon.id, NEWBIE), /Nowy Zkontem ma na koncie własne godziny z tego samego czasu/);
    await one('select public.admin_work_time_cancel_entry_v1562($1, $2)', [clash.id, 'pomyłka']);
    const away = await absence(NEWBIE, 'sick', d5, d9);
    await assert.rejects(link(soon.id, NEWBIE), /ma na koncie wolne w tych samych dniach/);
    await one('select public.admin_work_time_cancel_absence_v1569($1)', [away.id]);
    assert.equal((await range()).entries.filter((item) => item.profile_id === soon.id).length, 1, 'nieudana próba niczego nie przenosi');

    assert.deepEqual(await link(soon.id, NEWBIE), { id: NEWBIE, name: 'Nowy Zkontem' });
    for (const table of ['cards', 'entries', 'punches', 'absences', 'leave_limits']) assert.equal(await one(`select count(*)::int from public.work_time_${table} where person_id = $1`, [soon.id]), 0, table);
    assert.equal(await one('select count(*)::int from public.work_time_punches where profile_id = $1', [NEWBIE]), 2);
    const moved = (await range()).entries.filter((item) => item.profile_id === NEWBIE);
    assert.deepEqual(moved.map((item) => [item.person_name, new Date(item.ended_at) > new Date(item.started_at)]), [['Nowy Zkontem', true]]);
    assert.equal(late.day_minutes, 485);
    const leave = await one('select public.admin_work_time_leave_v1569($1)', [year]);
    assert.deepEqual(leave.limits.filter((item) => item.profile_id === NEWBIE).sort((left, right) => left.year - right.year).map((item) => [item.year, item.carried, item.days]), [[year - 1, 0, 20], [year, 3, 21]], 'zostaje nowszy limit');
    assert.equal(leave.absences.filter((item) => item.profile_id === NEWBIE).length, 1);
    assert.equal(await listed(soon.id), undefined);
    assert.equal((await listed(NEWBIE)).cards.length, 1);
    const after = await punch('0077778888', { at: await when(2, '06:58'), offline: true });
    assert.deepEqual([after.outcome, after.name], ['start', 'Nowy'], 'ten sam brelok działa dalej, już na konto');
    assert.equal((await range()).entries.filter((item) => item.profile_id === NEWBIE).length, 2);
    await assert.rejects(link(soon.id, NEWBIE), /Nie znaleziono tej osoby/, 'drugie naciśnięcie nic nie psuje');
    await db.query('delete from public.work_time_entries where profile_id = $1', [NEWBIE]);
  }

  // 15.71: konto założone przez administratora — serwer zatwierdza je rolą „Pracownik”, zwykłe konto samo się nie zatwierdzi.
  {
    const MADE = '00000000-0000-4000-8000-0000000000f9';
    const helper = await person('Gość Awansowany');
    await db.query("insert into auth.users (id, email, raw_user_meta_data) values ($1, 'awans@example.test', $2)", [MADE, { full_name: 'Gość Awansowany', role: 'Administrator' }]);
    const made = async () => (await rows('select full_name, email, role from public.profiles where id = $1', [MADE]))[0];
    assert.deepEqual(await made(), { full_name: 'Gość Awansowany', email: 'awans@example.test', role: 'Oczekujący' }, 'rola z danych konta jest ignorowana');
    await assert.rejects(one('select public.admin_work_time_link_person_v1570($1, $2)', [helper.id, MADE]), /Wybierz konto pracownika/, 'przed zatwierdzeniem godziny nie przechodzą');
    const role = (name) => db.exec(`create or replace function auth.role() returns text language sql as $$select '${name}'::text$$`);
    await role('authenticated');
    await as(false, MADE);
    await assert.rejects(db.query("update public.profiles set role = 'Pracownik' where id = $1", [MADE]), /Tylko administrator może zmieniać role/);
    await role('service_role');
    await db.query("update public.profiles set role = 'Pracownik', full_name = 'Gość Awansowany' where id = $1", [MADE]);
    await as(true, ADMIN);
    assert.equal((await made()).role, 'Pracownik');
    assert.equal((await one('select public.admin_work_time_link_person_v1570($1, $2)', [helper.id, MADE])).id, MADE, 'konto o tym samym nazwisku nie przeszkadza w połączeniu');
    assert.equal((await range()).people.filter((item) => item.name === 'Gość Awansowany').length, 1);
  }

  // Poprawka nazwiska obejmuje zapisane godziny; zdjęcie z listy wyłącza brelok i zostawia godziny.
  await person('Gość Poprawiony', guest.id);
  assert.ok((await own()).every((item) => item.person_name === 'Gość Poprawiony'));
  await one('select public.admin_work_time_archive_person_v1570($1)', [guest.id]);
  await fails('select public.admin_work_time_archive_person_v1570($1)', [guest.id], /Nie znaleziono tej osoby/);
  await assert.rejects(person('Ktoś Inny', guest.id), /Nie znaleziono tej osoby/);
  assert.equal(await listed(guest.id), undefined);
  assert.equal((await own()).length, 3, 'godziny zostają');
  assert.equal((await punch('0055554444')).outcome, 'unknown', 'brelok już nie działa');
  await assert.rejects(save(null, guest.id, await when(5, '07:00'), await when(5, '12:00')), /Nie znaleziono pracownika/);
  await assert.rejects(absence(guest.id, 'vacation', d12, d12), /Nie znaleziono pracownika/);
  assert.notEqual((await person('Gość Poprawiony')).id, guest.id, 'można dodać tę osobę od nowa');
}

// ---------- 15.75: zdjęcie przy odbiciu ----------
{
  const claim = (client, key = device.key) => one('select public.work_time_photo_claim_v1575($1, $2)', [key, client]);
  const due = () => one('select public.work_time_photos_due_v1575()');
  assert.deepEqual(await one("select jsonb_build_array(public, file_size_limit, allowed_mime_types) from storage.buckets where id = 'work-time-photos'"), [false, 307200, ['image/jpeg']]);
  assert.match(await one("select qual from pg_policies where policyname = 'work_time_photos_admin_read_v1575'"), /work-time-photos.*current_user_is_admin/s);
  assert.deepEqual(await rows("select cmd, roles::text from pg_policies where schemaname = 'storage' and qual || coalesce(with_check, '') like '%work-time-photos%'"), [{ cmd: 'SELECT', roles: '{authenticated}' }], 'zapisuje i kasuje tylko serwer');

  const person = await one("select public.admin_work_time_save_person_v1570(null, 'Foto Próbna')");
  await one('select public.admin_work_time_assign_card_v1562($1, $2)', [person.id, '0033332222']);
  const time = (days, clock) => at(`(($$${day}$$::date - ${days}) + time '${clock}') at time zone 'Europe/Warsaw'`);
  const tap = async (n, days, clock) => punch('0033332222', { client: id(n), at: await time(days, clock), offline: true });
  const [S, R, E] = [9001, 9002, 9003];
  assert.deepEqual([(await tap(S, 2, '06:58')).outcome, (await tap(R, 2, '07:30')).outcome, (await tap(E, 2, '15:02')).outcome], ['start', 'repeat', 'end']);

  // Na początku wyłączone: iPad o tym wie, a serwer i tak nie przyjmie zdjęcia.
  assert.equal((await one('select public.work_time_kiosk_state_v1562($1)', [device.key])).photos, false);
  assert.deepEqual(await claim(id(S)), { drop: true });
  assert.equal((await range()).devices[0].photos, false);
  await assert.rejects(one('select public.admin_work_time_set_photos_v1575($1, null)', [device.id]), /Wybierz/);
  await assert.rejects(one('select public.admin_work_time_set_photos_v1575($1, true)', [id(1)]), /Nie znaleziono tego iPada/);
  assert.deepEqual(await one('select public.admin_work_time_set_photos_v1575($1, true)', [device.id]), { id: device.id, photos: true });
  assert.equal((await one('select public.work_time_kiosk_state_v1562($1)', [device.key])).photos, true);

  // Miejsce tylko dla startu i końca, zawsze to samo dla tej samej próby; obcy klucz niczego nie dostaje.
  const start = await claim(id(S));
  assert.equal(start.path, `${await dayAt(-2)}/${await one('select id from public.work_time_punches where client_id = $1', [id(S)])}.jpg`);
  assert.deepEqual(await claim(id(S)), start);
  assert.deepEqual([await claim(id(R)), await claim(id(9999))], [{ drop: true }, { drop: true }], '„już odbite” i nieznana próba bez zdjęcia');
  await assert.rejects(claim(id(S), 'a'.repeat(64)), /nie jest rejestratorem/);
  const end = await claim(id(E));
  const mine = async () => (await range()).entries.filter((item) => item.profile_id === person.id);
  assert.deepEqual((await mine())[0].photos.map((photo) => [photo.kind, photo.path]), [['start', start.path], ['end', end.path]]);
  assert.ok((await range()).entries.filter((item) => item.profile_id !== person.id).every((item) => item.photos.length === 0));

  // Po 30 dniach: niewidoczne od razu, a serwer kasuje pliki i dopiero potem wpisy. Młodszych nie da się skasować tą drogą.
  assert.deepEqual(await due(), []);
  assert.equal(await one('select public.work_time_photos_purged_v1575($1)', [[start.path]]), 0);
  assert.equal(await one('select private.work_time_photos_tick_v1575()'), 0);
  await db.query("update public.work_time_punches set punched_at = now() - interval '30 days 1 minute' where client_id = $1", [id(S)]);
  assert.deepEqual((await mine())[0].photos.map((photo) => photo.kind), ['end']);
  assert.deepEqual(await due(), [start.path]);
  assert.equal(await one('select private.work_time_photos_tick_v1575()'), 1);
  await one('select public.admin_work_time_set_photos_v1575($1, false)', [device.id]);
  assert.deepEqual(await claim(id(E)), { drop: true }, 'po wyłączeniu nic nowego nie przyjmujemy');
  assert.deepEqual(await due(), [start.path], 'kasowanie działa także po wyłączeniu zdjęć');
  assert.equal(await one('select public.work_time_photos_purged_v1575($1)', [[start.path, end.path]]), 1);
  assert.deepEqual(await due(), []);
  assert.equal((await mine()).length, 1, 'godziny zostają');
}

// ---------- Zgubiony brelok, odłączony iPad, usunięte konto ----------
const card = (await range()).people.find((person) => person.id === JAN).cards[0];
await one('select public.admin_work_time_revoke_card_v1562($1)', [card.id]);
assert.equal((await punch('0012345678')).outcome, 'unknown', 'wycofany brelok nie działa');
await db.query('delete from auth.users where id = $1', [JAN]);
assert.ok((await rows('select person_name from public.work_time_entries where person_name = $1', ['Jan Testowy'])).length >= 1, 'godziny zostają po usunięciu konta');
assert.deepEqual(await rows('select profile_id, date_from::text from public.work_time_absences where person_name = $1 and cancelled_at is null', ['Jan Testowy']), [{ profile_id: null, date_from: d5 }], 'dni wolne też');
assert.equal((await one('select public.admin_work_time_leave_v1569($1)', [year])).limits.filter((item) => item.days === 26).length, 0, 'limit osoby bez konta nie wraca na listę');
assert.equal(await one('select count(*)::int from public.work_time_leave_limits where person_name = $1', ['Jan Testowy']), 3);
await one('select public.admin_work_time_revoke_device_v1562($1)', [device.id]);
await assert.rejects(punch('ab12cd34'), /nie jest rejestratorem/);
await fails('select public.work_time_kiosk_state_v1562($1)', [device.key], /nie jest rejestratorem/);
assert.equal((await overview()).devices.length, 0);

// ---------- Funkcja serwera ----------
const request = (body) => parseRequest(JSON.stringify(body));
const key = 'b'.repeat(64);
assert.deepEqual(request({ action: 'state', key }), { ok: true, rpc: 'work_time_kiosk_state_v1562', args: { p_key: key } });
assert.deepEqual(request({ action: 'punch', key, card: ' ab-12 cd34', clientId: id(5), at: '2026-12-28T06:58:00+01:00', offline: true }).args,
  { p_key: key, p_card: 'AB12CD34', p_client_id: id(5), p_at: '2026-12-28T05:58:00.000Z', p_offline: true });
for (const [body, status] of [[{ action: 'state' }, 401], [{ action: 'state', key: 'x' }, 401], [{ action: 'admin_work_time_overview_v1562', key }, 400], [{ action: 'punch', key, card: '1', clientId: id(5) }, 422], [{ action: 'punch', key, card: '12345', clientId: 'x' }, 422], [[], 400]]) {
  assert.equal(request(body).status, status, JSON.stringify(body));
}
assert.equal(parseRequest('x'.repeat(3000)).status, 413);
assert.equal(parseRequest('{').status, 400);
assert.deepEqual([describeDatabaseError({ code: '28000' }).retry, describeDatabaseError({ code: '22023', message: 'x' }).retry, describeDatabaseError({ code: '57014' }).retry], [false, false, true]);
// 15.75: zdjęcie i kasowanie.
const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(500, 7)]).toString('base64');
const photo = request({ action: 'photo', key, clientId: id(5), image: jpeg });
assert.deepEqual([photo.rpc, photo.args, photo.image.length], ['work_time_photo_claim_v1575', { p_key: key, p_client_id: id(5) }, 504]);
for (const [body, status] of [[{ action: 'photo', clientId: id(5), image: jpeg }, 401], [{ action: 'photo', key, clientId: 'x', image: jpeg }, 422], [{ action: 'photo', key, clientId: id(5) }, 422], [{ action: 'photo', key, clientId: id(5), image: Buffer.alloc(300, 7).toString('base64') }, 422],
  [{ action: 'photo', key, clientId: id(5), image: `<svg>${'x'.repeat(200)}` }, 422], [{ action: 'punch', key, card: '12345', clientId: id(5), extra: 'x'.repeat(3000) }, 413]]) assert.equal(request(body).status, status, JSON.stringify(body).slice(0, 80));
assert.equal(parseRequest('x'.repeat(400_001)).status, 413);
assert.equal(decodeJpeg(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(280_000)]).toString('base64')), null, 'za duże zdjęcie');
assert.deepEqual(request({ action: 'purge' }), { ok: true, rpc: 'work_time_photos_due_v1575', args: {} });
{
  const calls = [];
  const files = (change = {}) => ({ upload: async (path) => { calls.push(['upload', path]); return { error: null }; }, remove: async (paths) => { calls.push(['remove', ...paths]); return { error: null }; }, purged: async (paths) => { calls.push(['purged', ...paths]); return { error: null }; }, due: async () => [], ...change });
  assert.deepEqual(await savePhoto({ drop: true }, photo.image, files()), { status: 200, body: { ok: true, saved: false } });
  assert.deepEqual(calls, [], 'zbędne zdjęcie nie trafia na serwer plików');
  assert.equal((await savePhoto({ path: 'a.jpg' }, photo.image, files())).body.saved, true);
  assert.deepEqual([(await savePhoto({ path: 'a.jpg' }, photo.image, files({ upload: async () => ({ error: {} }) }))).body.retry], [true], 'nieudany zapis iPad ponowi');
  calls.length = 0;
  const left = [['c.jpg'], []];
  assert.deepEqual((await purgePhotos(['a.jpg', 'b.jpg'], files({ due: async () => left.shift() }))).body, { ok: true, removed: 3 });
  assert.deepEqual(calls, [['remove', 'a.jpg', 'b.jpg'], ['purged', 'a.jpg', 'b.jpg'], ['remove', 'c.jpg'], ['purged', 'c.jpg']], 'najpierw plik, potem wpis');
  calls.length = 0;
  assert.equal((await purgePhotos(['a.jpg'], files({ remove: async () => ({ error: {} }) }))).status, 503);
  assert.deepEqual(calls, [], 'gdy plik nie dał się skasować, wpis zostaje i następnej nocy próbujemy znowu');
  assert.equal((await purgePhotos([], files())).body.removed, 0);
  assert.equal((await purgePhotos(['a.jpg'], files({ due: async () => ['a.jpg'] }), 3)).body.removed, 3, 'bez pętli bez końca');
}
assert.doesNotMatch(read('scripts/backup/backup-storage.sh'), /work-time-photos/, 'zdjęcia nie trafiają do kopii, bo tam żyłyby dłużej niż 30 dni');
const server = read('supabase/functions/time-clock/index.ts');
assert.deepEqual([...server.matchAll(/\.rpc\(([^,)]+)/g)].map((match) => match[1]), ['parsed.rpc', '"work_time_photos_due_v1575"', '"work_time_photos_purged_v1575"']);
assert.deepEqual([...server.matchAll(/\.from\(([^)]*)\)/g)].map((match) => match[1]), ['PHOTO_BUCKET'], 'funkcja serwera nie sięga do żadnej tabeli ani innych plików');
assert.match(read('supabase/config.toml'), /\[functions\.time-clock\]\nverify_jwt = false/);

// ---------- Wycofanie ----------
await db.exec(read('docs/work-time-rollback-v1562.sql'));
assert.equal(await one("select count(*)::int from pg_class where relname like 'work_time%'"), 0);
assert.equal(await one("select count(*)::int from pg_proc where proname like '%work_time%'"), 0);
assert.equal(await one(ACCESS), accessBefore);
console.log('smoke-work-time-db-v1562: OK');
