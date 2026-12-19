// WAWIS 15.38 — podwójne PUSH po zmianie subskrypcji na tym samym telefonie: prawdziwy SQL migracji w PGlite.
// Przypadek z produkcji (Michał, 13.12): stara subskrypcja „iPhone / pl-PL” widziana 11.12, nowa z 13.12 — obie aktywne,
// każde przypisanie montażu przychodziło 2×. Reguła wyłącza starą najpóźniej 10 min po pojawieniu się nowej (gdy stara
// milczy ≥ 12 h), bez usuwania; nie rusza drugiego, używanego urządzenia ani urządzeń innej nazwy / innej osoby.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const report = (error) => {
  console.log(`::error::smoke-push-replaced-v1538: ${String(error?.message || error).replace(/\s+/g, ' ').slice(0, 400)}`);
  process.exit(1);
};
process.on('uncaughtException', report);
process.on('unhandledRejection', report);

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const migration = read('supabase/migrations/20261219130000_push_replaced_subscriptions_v1538.sql');
assert.doesNotMatch(migration, /\bdelete\s+from\s+public\.push_subscriptions/i, 'reguła nie może usuwać subskrypcji');
assert.doesNotMatch(migration, /\b(alter|drop)\s+table\b/i, 'bez zmian schematu tabel');
// Samonaprawa po pomyłce (drugi telefon tej samej osoby): klient odtwarza subskrypcję nieaktywną na serwerze.
assert.match(read('src/mobile791/modules/push-subscriptions.js'), /existingServerRow\.is_active === false[\s\S]{0,400}replaceExpiredPushSubscription/);
assert.ok(read('supabase/rebuild/manifest-v1089.json').includes('20261219130000_push_replaced_subscriptions_v1538.sql'));

const db = new PGlite();
await db.exec(`
  create role anon; create role authenticated; create role service_role;
  create schema private; create schema cron;
  create table cron.job(jobid serial primary key, jobname text, schedule text, command text);
  create function cron.schedule(n text, s text, c text) returns bigint language sql as $$ insert into cron.job(jobname,schedule,command) values(n,s,c) returning jobid $$;
  create table public.push_subscriptions(id serial primary key, user_id int, endpoint text unique, is_active boolean, device_label text,
    created_at timestamptz, updated_at timestamptz, last_seen_at timestamptz);
`);
// [osoba, nazwa, aktywna, etykieta urządzenia, utworzona (h temu), ostatni sygnał (h temu)]
const rows = [
  // Michał: stara (widziana 54 h temu) i nowa (utworzona 6 h temu) na tym samym iPhonie → stara wyłączona.
  [1, 'M-old', true, 'iPhone / pl-PL', 300, 54], [1, 'M-new', true, 'iPhone / pl-PL', 6, 1],
  // Nowa subskrypcja dopiero co (2 h), stara milczy tylko 8 h → jeszcze nie (próg 12 h).
  [2, 'N-old', true, 'iPhone / pl-PL', 300, 8], [2, 'N-new', true, 'iPhone / pl-PL', 2, 2],
  // Dwa telefony jednej osoby, oba używane — starszy odezwał się PO utworzeniu nowszego → zostaje.
  [3, 'T-a', true, 'iPhone / pl-PL', 500, 20], [3, 'T-b', true, 'iPhone / pl-PL', 40, 30],
  // Inna nazwa urządzenia (komputer) → bez zmian, nawet gdy dawno nieużywany.
  [4, 'D-pc', true, 'Win32 / pl', 900, 400], [4, 'D-phone', true, 'iPhone / pl-PL', 10, 1],
  // Inna osoba z tą samą nazwą urządzenia → bez zmian.
  [5, 'X-a', true, 'iPhone / pl-PL', 900, 400], [6, 'Y-b', true, 'iPhone / pl-PL', 5, 1],
  // Nowsza subskrypcja nieaktywna (wyłączona przez użytkownika) → stara zostaje.
  [7, 'Z-old', true, 'iPhone / pl-PL', 300, 100], [7, 'Z-new-off', false, 'iPhone / pl-PL', 20, 20],
];
for (const [user, endpoint, active, label, created, seen] of rows) {
  await db.query(`insert into public.push_subscriptions(user_id,endpoint,is_active,device_label,created_at,updated_at,last_seen_at)
    values($1,$2,$3,$4, now()-make_interval(secs=>$5::float8*3600), now()-make_interval(secs=>$6::float8*3600), now()-make_interval(secs=>$6::float8*3600))`,
  [user, endpoint, active, label, created, seen]);
}
await db.exec(migration);
assert.equal((await db.query('select count(*)::int n from public.push_subscriptions where is_active')).rows[0].n, 11, 'sama migracja niczego nie wyłącza');

const first = await db.query('select private.deactivate_replaced_push_subscriptions_v1538(12) n');
assert.equal(first.rows[0].n, 1);
const state = Object.fromEntries((await db.query('select endpoint, is_active from public.push_subscriptions')).rows.map((r) => [r.endpoint, r.is_active]));
assert.equal(state['M-old'], false, 'stara subskrypcja tego samego telefonu wyłączona (przypadek Michała)');
for (const keep of ['M-new', 'N-old', 'N-new', 'T-a', 'T-b', 'D-pc', 'D-phone', 'X-a', 'Y-b', 'Z-old']) assert.equal(state[keep], true, `${keep} musi zostać aktywne`);
assert.equal((await db.query('select count(*)::int n from public.push_subscriptions')).rows[0].n, 12, 'nic nie usunięto');
assert.equal((await db.query('select private.deactivate_replaced_push_subscriptions_v1538(12) n')).rows[0].n, 0, 'drugie uruchomienie bez zmian');
// Próg nie spada poniżej 6 h (N-old milczy 8 h — przy wywołaniu z 1 h zostałby wyłączony dopiero przy progu ≤ 8 h).
assert.equal((await db.query('select private.deactivate_replaced_push_subscriptions_v1538(1) n')).rows[0].n, 1, 'minimum 6 h: N-old (8 h) wyłączony');

const job = await db.query(`select schedule, command from cron.job where jobname='wawis-push-replaced-v1538'`);
assert.equal(job.rows.length, 1);
assert.equal(job.rows[0].schedule, '*/10 * * * *');
assert.match(job.rows[0].command, /deactivate_replaced_push_subscriptions_v1538\(12\)/);
await db.exec(migration);
assert.equal((await db.query(`select count(*)::int n from cron.job where jobname='wawis-push-replaced-v1538'`)).rows[0].n, 1, 'ponowne wykonanie bez duplikatu zadania');
const priv = await db.query(`select has_function_privilege('authenticated','private.deactivate_replaced_push_subscriptions_v1538(integer)','execute') a,
  has_function_privilege('anon','private.deactivate_replaced_push_subscriptions_v1538(integer)','execute') b,
  has_function_privilege('service_role','private.deactivate_replaced_push_subscriptions_v1538(integer)','execute') c`);
assert.deepEqual(priv.rows[0], { a: false, b: false, c: true });
await db.close();
console.log('PASS WAWIS 15.38 — zastąpione subskrypcje PUSH: ta sama nazwa urządzenia + nowsza subskrypcja + 12 h ciszy, bez usuwania, co 10 min, uprawnienia.');
