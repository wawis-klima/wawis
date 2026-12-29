// WAWIS 15.62 — rejestrator godzin: cała baza odtworzona z repozytorium (PGlite). Odbicia, pomyłki, praca bez internetu,
// poprawki administratora ze śladem, uprawnienia (nikt poza administratorem i kluczem iPada) i wycofanie. Dane fikcyjne.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { describeDatabaseError, parseRequest } from '../supabase/functions/time-clock/logic.ts';
import { entryMinutes } from '../src/modules/work-time.js';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const MIGRATION = 'supabase/migrations/20261228190000_work_time_v1562.sql';
const REPEAT = 'supabase/migrations/20261229083000_work_time_early_repeat_v1567.sql';
const ROUNDING = 'supabase/migrations/20261229102500_work_time_rounding_v1568.sql';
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
const tables = ['work_time_devices', 'work_time_cards', 'work_time_entries', 'work_time_punches', 'work_time_changes'];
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
assert.equal(functions.length, 17); // 16 z 15.62 + licząca kwadranse z 15.68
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
for (const call of ['admin_work_time_status_v1562()', "admin_work_time_overview_v1562('2026-12-01', '2026-12-31')", `admin_work_time_save_entry_v1562(null, '${JAN}', now() - interval '2 hours', now(), 'próba')`,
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
assert.deepEqual([end.outcome, end.day_minutes], ['end', 510]);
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
  assert.deepEqual([finish.outcome, finish.day_minutes, finish.early], ['end', 510, undefined], 'pomyłki rano nie zmieniają godzin');
  // Tego samego dnia powrót i szybkie wyjście liczą się normalnie: zasada dotyczy tylko pierwszego wejścia.
  assert.equal((await tap(3, '17:00')).outcome, 'start');
  assert.deepEqual([(await tap(3, '17:25')).outcome], ['end']);
  // Zapomniane poranne odbicie: 15:00 i 15:30 to nie jest dzień pracy — zostaje „brak wyjścia” do uzupełnienia.
  assert.equal((await tap(4, '15:00')).outcome, 'start');
  assert.equal((await tap(4, '15:30')).outcome, 'repeat');
  // Po półtorej godzinie wyjście działa (np. nagła choroba).
  assert.equal((await tap(5, '07:00')).outcome, 'start');
  assert.equal((await tap(5, '08:31')).outcome, 'end');
  // Usunięty wpis próbny nie udaje pierwszego wejścia.
  assert.equal((await tap(6, '06:00')).outcome, 'start');
  await db.exec(`update public.work_time_entries set cancelled_at = now() where profile_id = '${JAN}' and started_at = '${await on(6, '06:00')}'`);
  assert.equal((await tap(6, '07:00')).outcome, 'start');
  assert.equal((await tap(6, '08:00')).outcome, 'repeat');
  await db.exec(`delete from public.work_time_entries where profile_id = '${JAN}' and started_at < '${base}'`);
}

// Przy połączeniu liczy się zegar serwera, nie iPada.
const online = await punch('AB12CD34', { at: await at(`now() - interval '3 hours'`) });
assert.ok(Math.abs(Date.parse(online.at) - Date.parse(await at('now()'))) < 60_000);
await assert.rejects(punch('AB12CD34', { at: await at(`now() - interval '8 days'`), offline: true }), /starsze niż 7 dni/);
// Zapomniane wyjście: następnego dnia odbicie zaczyna nowy dzień, a stary wpis czeka na poprawkę.
assert.equal((await one('select public.admin_work_time_status_v1562()')).at_work, 1);
await db.exec(`update public.work_time_entries set started_at = timestamptz '${base}' - interval '1 day', work_date = '${day}'::date - 2 where profile_id = '${EWA}'; delete from public.work_time_punches where profile_id = '${EWA}'`);
assert.equal((await punch('ab12cd34')).outcome, 'start');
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

// ---------- Zgubiony brelok, odłączony iPad, usunięte konto ----------
const card = (await range()).people.find((person) => person.id === JAN).cards[0];
await one('select public.admin_work_time_revoke_card_v1562($1)', [card.id]);
assert.equal((await punch('0012345678')).outcome, 'unknown', 'wycofany brelok nie działa');
await db.query('delete from auth.users where id = $1', [JAN]);
assert.ok((await rows('select person_name from public.work_time_entries where person_name = $1', ['Jan Testowy'])).length >= 1, 'godziny zostają po usunięciu konta');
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
const server = read('supabase/functions/time-clock/index.ts');
assert.equal((server.match(/\.rpc\(/g) || []).length, 1);
assert.doesNotMatch(server, /\.from\(/, 'funkcja serwera nie sięga do żadnej tabeli');
assert.match(read('supabase/config.toml'), /\[functions\.time-clock\]\nverify_jwt = false/);

// ---------- Wycofanie ----------
await db.exec(read('docs/work-time-rollback-v1562.sql'));
assert.equal(await one("select count(*)::int from pg_class where relname like 'work_time%'"), 0);
assert.equal(await one("select count(*)::int from pg_proc where proname like '%work_time%'"), 0);
assert.equal(await one(ACCESS), accessBefore);
console.log('smoke-work-time-db-v1562: OK');
