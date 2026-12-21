// WAWIS 15.41 — Kosz zleceń (Diagnostyka): prawdziwy SQL migracji w PGlite + funkcja Edge + ekran.
// Audyt 19.12.2026: 34 „osierocone” zdjęcia okazały się w 29 przypadkach plikami kart z kosza (przywracalnych) —
// teraz kosz ma ekran: przywróć / usuń na zawsze (z plikami, przez funkcję serwera), a pliki bez żadnej karty
// usuwa osobny przycisk. Pliki kart w koszu, pliki używane przez inne karty i świeże (< 24 h) nigdy nie są ruszane.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const report = (error) => {
  console.log(`::error::smoke-job-recycle-bin-v1541: ${String(error?.message || error).replace(/\s+/g, ' ').slice(0, 400)}`);
  process.exit(1);
};
process.on('uncaughtException', report);
process.on('unhandledRejection', report);

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const migrationPath = 'supabase/migrations/20261221150000_job_recycle_bin_purge_v1541.sql';
const migration = read(migrationPath);
const sqlOnly = migration.replace(/--.*$/gm, '');
assert.doesNotMatch(sqlOnly, /delete\s+from\s+storage\.objects/i, 'pliki kasuje tylko Storage API, nigdy DELETE storage.objects');
assert.doesNotMatch(sqlOnly, /\bon\s+storage\.objects\b|create\s+policy|drop\s+policy|alter\s+policy/i, 'polityki Storage bez zmian');
assert.doesNotMatch(sqlOnly, /\bdrop\s+table\b|\btruncate\b/i);
assert.doesNotMatch(sqlOnly, /create\s+or\s+replace\s+function\s+public\.admin_restore_deleted_job\b/i, 'funkcja przywracania bez zmian (blokada przez wyzwalacz)');
assert.ok(read('supabase/rebuild/manifest-v1089.json').includes('20261221150000_job_recycle_bin_purge_v1541.sql'));
assert.match(read('docs/job-recycle-bin-purge-rollback-v1541.sql'), /drop trigger if exists job_recycle_bin_restore_guard_v1541/);

const ADMIN = '00000000-0000-4000-8000-00000000000a';
const WORKER = '00000000-0000-4000-8000-00000000000b';
const J1 = '11111111-1111-4111-8111-111111111111'; // karta istnieje
const J2 = '22222222-2222-4222-8222-222222222222'; // w koszu
const J3 = '33333333-3333-4333-8333-333333333333'; // usunięta przed koszem
const J4 = '44444444-4444-4444-8444-444444444444'; // usunięta i przywrócona
const J5 = '55555555-5555-4555-8555-555555555555'; // w koszu, ale plik używany przez inną kartę

const db = new PGlite();
await db.exec(`
  create role anon; create role authenticated; create role service_role;
  create schema private; create schema storage; create schema auth;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  create function auth.role() returns text language sql stable as $$ select nullif(current_setting('test.role', true), '') $$;
  create table public.profiles(id uuid primary key, role text, full_name text);
  create function public.current_user_is_admin() returns boolean language sql stable as
    $$ select exists(select 1 from public.profiles where id = auth.uid() and role = 'Administrator') $$;
  create table public.jobs(id uuid primary key, title text, client text, city text);
  create table public.photos(id uuid primary key default gen_random_uuid(), job_id uuid, storage_path text);
  create table public.job_protocols(id uuid primary key default gen_random_uuid(), job_id uuid, storage_path text, signature_path text);
  create table public.photo_audit_log(id serial primary key, job_id uuid, action text, storage_path text, created_at timestamptz default now());
  create table storage.objects(id uuid primary key default gen_random_uuid(), bucket_id text, name text, metadata jsonb, created_at timestamptz default now());
  create table private.job_recycle_bin(archive_id uuid primary key default gen_random_uuid(), job_id uuid,
    deleted_at timestamptz default now(), deleted_by uuid, snapshot jsonb, restored_at timestamptz);
`);
await db.query(`insert into public.profiles values ($1, 'Administrator', 'Piotr'), ($2, 'Pracownik', 'Michał')`, [ADMIN, WORKER]);
await db.query(`insert into public.jobs values ($1, 'Montaż Kowalski', 'Kowalski', 'Zawiercie'), ($2, 'Przywrócona', 'Nowak', 'Myszków')`, [J1, J4]);
await db.query(`insert into public.photos(job_id, storage_path) values ($1, $2), ($1, $3)`, [J1, `${J1}/a.jpg`, `${J5}/shared.jpg`]);
const object = (bucket, name, size, hoursAgo) => db.query(
  `insert into storage.objects(bucket_id, name, metadata, created_at) values ($1, $2, jsonb_build_object('size', $3::bigint), now() - make_interval(secs => $4::float8 * 3600))`,
  [bucket, name, size, hoursAgo],
);
await object('job-photos', `${J1}/a.jpg`, 1000, 500);
await object('job-photos', `${J1}/old.jpg`, 2000, 2000); // skasowane zdjęcie (wpis photo_deleted), plik został
await object('job-photos', `${J1}/new.jpg`, 3000, 1); // świeża wysyłka (< 24 h)
await object('job-photos', `${J1}/ghost.jpg`, 4000, 2000); // bez wiersza i bez wpisu photo_deleted — nie ruszamy
await object('job-protocols', `${J1}/stary-protokol.pdf`, 5000, 2000); // protokół istniejącej karty bez wiersza — nie ruszamy
await object('job-photos', `${J2}/x.jpg`, 100000, 300);
await object('job-protocols', `${J2}/p.pdf`, 20000, 300);
await object('job-protocol-signatures', `${J2}/s.png`, 3000, 300);
await object('job-photos', `${J3}/a.jpg`, 7000, 3000); // karta usunięta przed koszem
await object('job-photos', `${J3}/b.jpg`, 8000, 2); // świeży plik — nie ruszamy
await object('job-photos', `${J4}/c.jpg`, 9000, 3000);
await object('job-photos', `${J5}/shared.jpg`, 9500, 3000);
await object('job-photos', 'misc/readme.txt', 10, 3000); // folder bez numeru karty
await object('fuel-odometer-photos', `${J3}/licznik.jpg`, 10, 3000); // inne miejsce na pliki
await db.query(`insert into public.photo_audit_log(job_id, action, storage_path, created_at) values ($1, 'photo_deleted', $2, now() - interval '80 days')`, [J1, `${J1}/old.jpg`]);
const bin = async (jobId, snapshot, restored = false) => (await db.query(
  `insert into private.job_recycle_bin(job_id, deleted_by, snapshot, restored_at) values ($1, $2, $3::jsonb, case when $4 then now() end) returning archive_id`,
  [jobId, ADMIN, JSON.stringify(snapshot), restored],
)).rows[0].archive_id;
const A2 = await bin(J2, { jobs: { id: J2, title: 'Test Imoto', client: 'Wasik', city: 'Zawiercie' }, photos: [{ storage_path: `${J2}/x.jpg` }], job_protocols: [{ storage_path: `${J2}/p.pdf` }] });
await bin(J4, { jobs: { id: J4 } }, true);
const A5 = await bin(J5, { jobs: { id: J5, title: 'Wspólny plik' }, photos: null });

await db.exec(migration);
const as = async (uid, role) => {
  await db.query(`select set_config('test.uid', $1, false), set_config('test.role', $2, false)`, [uid || '', role || '']);
};
const rejects = async (sql, params, pattern, message) => {
  await assert.rejects(db.query(sql, params), pattern, message);
};

// Uprawnienia: lista i podsumowanie dla zalogowanych (w środku sprawdzenie administratora), reszta tylko serwer.
const priv = async (role, signature) => (await db.query(`select has_function_privilege($1, $2, 'execute') ok`, [role, signature])).rows[0].ok;
for (const fn of ['public.admin_list_job_recycle_bin_v1541()', 'public.admin_job_orphan_files_summary_v1541()']) {
  assert.equal(await priv('authenticated', fn), true, fn);
  assert.equal(await priv('anon', fn), false, fn);
}
for (const fn of ['public.job_purge_prepare_v1541(uuid,uuid)', 'public.job_purge_finalize_v1541(uuid,uuid,integer)',
  'public.job_orphan_files_v1541(uuid)', 'public.job_orphan_files_audit_v1541(uuid,integer)']) {
  assert.equal(await priv('authenticated', fn), false, `${fn}: przeglądarka nie może`);
  assert.equal(await priv('anon', fn), false, fn);
  assert.equal(await priv('service_role', fn), true, fn);
}
for (const fn of ['private.job_orphan_files_v1541()', 'private.job_storage_objects_v1541(uuid)']) {
  assert.equal(await priv('authenticated', fn), false, fn);
}

// Lista kosza: tylko administrator, liczby z kopii karty i z plików w Storage.
await as(WORKER, 'authenticated');
await rejects('select * from public.admin_list_job_recycle_bin_v1541()', [], /Tylko administrator/);
await rejects('select * from public.admin_job_orphan_files_summary_v1541()', [], /Tylko administrator/);
await as(ADMIN, 'authenticated');
const list = (await db.query('select * from public.admin_list_job_recycle_bin_v1541()')).rows;
assert.deepEqual(list.map((row) => row.job_id).sort(), [J2, J5].sort(), 'przywrócone karty nie są w koszu');
const row2 = list.find((row) => row.job_id === J2);
assert.equal(row2.title, 'Test Imoto');
assert.equal(row2.deleted_by_name, 'Piotr');
assert.equal(row2.photos, 1);
assert.equal(row2.protocols, 1);
assert.equal(row2.files, 3, 'zdjęcie, protokół i podpis');
assert.equal(Number(row2.bytes), 123000);
assert.equal(list.find((row) => row.job_id === J5).photos, 0, 'zepsuta kopia (photos = null) nie wywraca listy');

// Pliki bez żadnej karty: tylko karta usunięta przed koszem i skasowane zdjęcie istniejącej karty, oba > 24 h.
const summary = (await db.query('select * from public.admin_job_orphan_files_summary_v1541()')).rows[0];
assert.deepEqual({ ...summary, bytes: Number(summary.bytes) }, { files: 2, bytes: 9000, deleted_job_files: 1, deleted_photo_files: 1 });
await as(ADMIN, 'service_role');
const orphanList = (await db.query('select public.job_orphan_files_v1541($1) v', [ADMIN])).rows[0].v;
assert.deepEqual(orphanList, [{ bucket: 'job-photos', path: `${J1}/old.jpg` }, { bucket: 'job-photos', path: `${J3}/a.jpg` }],
  'nie: pliki kart w koszu, przywróconej karty, używane, świeże, bez wpisu photo_deleted, protokoły istniejących kart, inne foldery i miejsca');
await rejects('select public.job_orphan_files_v1541($1)', [WORKER], /administrator_required/);
await as(ADMIN, 'authenticated');
await rejects('select public.job_orphan_files_v1541($1)', [ADMIN], /service_role_only/);

// Trwałe usunięcie karty z kosza: prepare → (Storage API) → prepare = 0 → finalize.
await rejects('select public.job_purge_prepare_v1541($1, $2)', [A2, ADMIN], /service_role_only/, 'przeglądarka nie uruchomi kasowania');
await as(ADMIN, 'service_role');
await rejects('select public.job_purge_prepare_v1541($1, $2)', [A2, WORKER], /administrator_required/);
await rejects('select public.job_purge_prepare_v1541($1, $2)', [A5, ADMIN], /używane przez inną kartę/, 'plik używany przez inną kartę wstrzymuje usuwanie');
await rejects('select public.job_purge_finalize_v1541($1, $2, 0)', [A2, ADMIN], /Nie potwierdzono rozpoczęcia/, 'finalize bez prepare');
const plan = (await db.query('select public.job_purge_prepare_v1541($1, $2) v', [A2, ADMIN])).rows[0].v;
assert.equal(plan.jobId, J2);
assert.deepEqual(plan.files, [
  { bucket: 'job-photos', path: `${J2}/x.jpg` },
  { bucket: 'job-protocol-signatures', path: `${J2}/s.png` },
  { bucket: 'job-protocols', path: `${J2}/p.pdf` },
], 'wszystkie pliki karty (zdjęcia, podpisy, protokoły), tylko z jej folderu');
await rejects('update private.job_recycle_bin set restored_at = now() where archive_id = $1', [A2], /Trwa trwałe usuwanie/, 'przywrócenie zablokowane w trakcie usuwania');
await rejects('select public.job_purge_finalize_v1541($1, $2, 3)', [A2, ADMIN], /Pliki nadal istnieją/, 'wpis kosza zostaje, dopóki są pliki');
await db.query(`delete from storage.objects where name like $1`, [`${J2}/%`]); // symulacja Storage API
assert.deepEqual((await db.query('select public.job_purge_prepare_v1541($1, $2) v', [A2, ADMIN])).rows[0].v.files, []);
assert.equal((await db.query('select public.job_purge_finalize_v1541($1, $2, 3) ok', [A2, ADMIN])).rows[0].ok, true);
assert.equal((await db.query('select count(*)::int n from private.job_recycle_bin where archive_id = $1', [A2])).rows[0].n, 0);
assert.deepEqual((await db.query(`select kind, job_id, actor_id, files_deleted from private.job_purge_audit_v1541`)).rows,
  [{ kind: 'job', job_id: J2, actor_id: ADMIN, files_deleted: 3 }], 'rejestr: kto, co i ile plików (bez danych klienta)');
await rejects('select public.job_purge_prepare_v1541($1, $2)', [A2, ADMIN], /Nie znaleziono karty w koszu/);

// Karta, która jest znowu w aplikacji (ten sam numer), nie może stracić plików.
const A1 = await bin(J1, { jobs: { id: J1 } });
await rejects('select public.job_purge_prepare_v1541($1, $2)', [A1, ADMIN], /jest w aplikacji/);
await db.query('delete from private.job_recycle_bin where archive_id = $1', [A1]);

// Zwykłe przywracanie (bez rozpoczętego usuwania) działa jak dotąd.
const A6 = await bin('66666666-6666-4666-8666-666666666666', { jobs: { id: '66666666-6666-4666-8666-666666666666' } });
await db.query('update private.job_recycle_bin set restored_at = now() where archive_id = $1', [A6]);

// Rejestr usunięcia plików bez karty.
assert.equal((await db.query('select public.job_orphan_files_audit_v1541($1, 2) ok', [ADMIN])).rows[0].ok, true);
assert.equal((await db.query(`select count(*)::int n from private.job_purge_audit_v1541 where kind = 'orphans' and files_deleted = 2`)).rows[0].n, 1);
await db.close();

// ---------- Funkcja Edge ----------
const edge = read('supabase/functions/job-recycle-bin-purge/index.ts');
const getUser = edge.indexOf('session.auth.getUser()');
const mfa = edge.indexOf('session.rpc("current_user_mfa_ok")');
const profile = edge.indexOf('admin.from("profiles")');
assert.ok(getUser > 0 && mfa > getUser && profile > mfa, 'sesja → kod z telefonu → rola z bazy (kluczem serwisowym)');
assert.match(edge, /profile\?\.role !== "Administrator"/);
assert.match(edge, /body\.confirmation !== "PERMANENT_DELETE"/);
assert.doesNotMatch(edge, /body\.(files|paths|path|bucket|jobId)\b/, 'ścieżki plików nigdy z przeglądarki');
assert.match(edge, /validFiles\(plan\.files, `\$\{jobId\}\/`\)/, 'tylko pliki z folderu tej karty');
const purgeBranch = edge.slice(edge.indexOf('if (body.action === "purge")'), edge.indexOf('if (body.action === "orphans")'));
const order = ['job_purge_prepare_v1541', 'removeAll(admin, files)', 'again.files.length !== 0', 'job_purge_finalize_v1541'].map((needle) => purgeBranch.indexOf(needle));
assert.ok(order.every((value, index) => value > 0 && (index === 0 || value > order[index - 1])), 'prepare → Storage → sprawdzenie → finalize');
assert.match(edge, /const BUCKETS = \["job-photos", "job-protocols", "job-protocol-signatures"\]/);
assert.match(edge, /value\.length > MAX_FILES/);
assert.match(read('supabase/config.toml'), /\[functions\.job-recycle-bin-purge\]\s+verify_jwt = true/);
assert.match(read('scripts/smoke-mfa-edge-v1475.mjs'), /slug: "job-recycle-bin-purge", client: "session"/);

// ---------- Aplikacja ----------
const module = read('src/modules/job-recycle-bin.js');
assert.match(module, /export const JOB_RECYCLE_BIN_FUNCTION = 'job-recycle-bin-purge'/);
assert.match(module, /confirmation: 'PERMANENT_DELETE'/);
const panel = read('src/components/diagnostics/DiagnosticsPanel.jsx');
assert.match(panel, /profile\?\.role === 'Administrator' \? <JobRecycleBinCard /, 'kosz tylko dla administratora');
const card = read('src/components/diagnostics/JobRecycleBinCard.jsx');
assert.match(card, /window\.confirm\(message\)/);
assert.match(card, /Karty nie będzie można przywrócić w aplikacji\. Zaszyfrowana kopia zapasowa \(R2\) zachowuje pliki\./);
for (const path of ['src/hooks/useSelectedJobActions.js', 'src/mobile791/hooks/useSelectedJobActions.js']) {
  const source = read(path);
  assert.doesNotMatch(source, /confirmLabel: "Usuń na stałe"/, `${path}: karta trafia do kosza, nie „na stałe”`);
  assert.match(source, /Karta trafi do kosza zleceń/);
}

console.log('OK smoke-job-recycle-bin-v1541: lista i pliki bez karty tylko dla administratora; kasowanie tylko serwer (prepare → Storage → finalize); kosz, karty w aplikacji, pliki używane i świeże nietknięte');
