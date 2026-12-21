// WAWIS 15.42 — Kosz zleceń: podgląd karty przed decyzją i zaznaczanie wielu kart (prośba właściciela 21.12.2026).
// Prawdziwy SQL migracji 15.41 + 15.42 w PGlite, funkcja Edge (akcja „preview”) i ekran.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const report = (error) => {
  console.log(`::error::smoke-job-recycle-bin-preview-v1542: ${String(error?.message || error).replace(/\s+/g, ' ').slice(0, 400)}`);
  process.exit(1);
};
process.on('uncaughtException', report);
process.on('unhandledRejection', report);

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const migration1541 = read('supabase/migrations/20261221150000_job_recycle_bin_purge_v1541.sql');
const migration = read('supabase/migrations/20261221180000_job_recycle_bin_preview_v1542.sql');
const sqlOnly = migration.replace(/--.*$/gm, '');
assert.doesNotMatch(sqlOnly, /\b(delete|update|insert|truncate|drop table|create policy|alter policy|drop policy)\b/i, '15.42 tylko odczyt');
assert.doesNotMatch(sqlOnly, /purge_started_at\s*=/i, 'podgląd nie blokuje przywracania');
assert.ok(read('supabase/rebuild/manifest-v1089.json').includes('20261221180000_job_recycle_bin_preview_v1542.sql'));
assert.match(read('docs/job-recycle-bin-preview-rollback-v1542.sql'), /drop function if exists public\.admin_get_job_recycle_bin_entry_v1542\(uuid\);/);

const ADMIN = '00000000-0000-4000-8000-00000000000a';
const WORKER = '00000000-0000-4000-8000-00000000000b';
const J1 = '11111111-1111-4111-8111-111111111111';
const J2 = '22222222-2222-4222-8222-222222222222';

const db = new PGlite();
await db.exec(`
  create role anon; create role authenticated; create role service_role;
  create schema private; create schema storage; create schema auth;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  create function auth.role() returns text language sql stable as $$ select nullif(current_setting('test.role', true), '') $$;
  create table public.profiles(id uuid primary key, role text, full_name text);
  create function public.current_user_is_admin() returns boolean language sql stable as
    $$ select exists(select 1 from public.profiles where id = auth.uid() and role = 'Administrator') $$;
  create table public.jobs(id uuid primary key, title text);
  create table public.photos(id uuid primary key default gen_random_uuid(), job_id uuid, storage_path text);
  create table public.job_protocols(id uuid primary key default gen_random_uuid(), job_id uuid, storage_path text, signature_path text);
  create table public.photo_audit_log(id serial primary key, job_id uuid, action text, storage_path text, created_at timestamptz default now());
  create table storage.objects(id uuid primary key default gen_random_uuid(), bucket_id text, name text, metadata jsonb, created_at timestamptz default now());
  create table private.job_recycle_bin(archive_id uuid primary key default gen_random_uuid(), job_id uuid,
    deleted_at timestamptz default now(), deleted_by uuid, snapshot jsonb, restored_at timestamptz);
`);
await db.query(`insert into public.profiles values ($1, 'Administrator', 'Piotr Wasik'), ($2, 'Pracownik', 'Michał Instalator')`, [ADMIN, WORKER]);
for (const [bucket, name] of [['job-photos', `${J2}/a.jpg`], ['job-photos', `${J2}/nameplates/t.jpg`], ['job-protocols', `${J2}/p.pdf`],
  ['job-protocol-signatures', `${J2}/s.png`], ['job-photos', `${J1}/x.jpg`]]) {
  await db.query(`insert into storage.objects(bucket_id, name, metadata) values ($1, $2, '{"size":100}')`, [bucket, name]);
}
const snapshot = {
  jobs: {
    id: J2, title: 'Montaż Imoto', client: 'Jan Kowalski', phone: '500 600 700', email: 'jan@example.test', street: 'Polna 1',
    city: 'Zawiercie', status: 'Zakończone', installation_date: '2026-12-10', created_at: '2026-12-01T08:00:00Z',
    created_by: ADMIN, installer_ids: [WORKER], main_technician_id: WORKER, admin_note: 'Test', device_model: 'Imoto 3,5 kW',
  },
  devices: [{ id: 'd1', model: 'Imoto 3,5 kW', serial_number: 'SN-1', status: 'aktywne', created_at: '2026-12-10T10:00:00Z' }],
  comments: [{ id: 'c1', text: 'Klient prosi o telefon', author_id: WORKER, created_at: '2026-12-09T10:00:00Z', type: 'note' }],
  photos: [
    { id: 'p2', photo_kind: 'nameplate', storage_path: `${J2}/nameplates/t.jpg`, created_at: '2026-12-10T10:05:00Z' },
    { id: 'p1', photo_kind: '', storage_path: `${J2}/a.jpg`, created_at: '2026-12-10T10:00:00Z' },
  ],
  job_protocols: [{ id: 'k1', file_name: 'protokol.pdf', storage_path: `${J2}/p.pdf`, signed_at: '2026-12-10T12:00:00Z', created_at: '2026-12-10T12:00:00Z' }],
  sms_log: [{ id: 's1' }, { id: 's2' }],
};
const A2 = (await db.query(`insert into private.job_recycle_bin(job_id, deleted_by, snapshot) values ($1, $2, $3::jsonb) returning archive_id`,
  [J2, ADMIN, JSON.stringify(snapshot)])).rows[0].archive_id;
const ABROKEN = (await db.query(`insert into private.job_recycle_bin(job_id, deleted_by, snapshot) values ($1, null, '{"jobs": null, "photos": {"x": 1}}'::jsonb) returning archive_id`,
  ['33333333-3333-4333-8333-333333333333'])).rows[0].archive_id;
const ARESTORED = (await db.query(`insert into private.job_recycle_bin(job_id, deleted_by, snapshot, restored_at) values ($1, $2, '{}'::jsonb, now()) returning archive_id`,
  [J1, ADMIN])).rows[0].archive_id;
await db.query('insert into public.jobs values ($1, $2)', [J1, 'Przywrócona']);
const AEXISTS = (await db.query(`insert into private.job_recycle_bin(job_id, deleted_by, snapshot) values ($1, $2, '{}'::jsonb) returning archive_id`,
  [J1, ADMIN])).rows[0].archive_id;

await db.exec(migration1541);
await db.exec(migration);
const as = (uid, role) => db.query(`select set_config('test.uid', $1, false), set_config('test.role', $2, false)`, [uid || '', role || '']);
const priv = async (role, signature) => (await db.query(`select has_function_privilege($1, $2, 'execute') ok`, [role, signature])).rows[0].ok;
assert.equal(await priv('authenticated', 'public.admin_get_job_recycle_bin_entry_v1542(uuid)'), true);
assert.equal(await priv('anon', 'public.admin_get_job_recycle_bin_entry_v1542(uuid)'), false);
assert.equal(await priv('authenticated', 'public.job_recycle_bin_preview_files_v1542(uuid,uuid)'), false, 'linki do plików tylko przez serwer');
assert.equal(await priv('anon', 'public.job_recycle_bin_preview_files_v1542(uuid,uuid)'), false);
assert.equal(await priv('service_role', 'public.job_recycle_bin_preview_files_v1542(uuid,uuid)'), true);

// Podgląd danych: tylko administrator, karta z kosza (nie przywrócona).
await as(WORKER, 'authenticated');
await assert.rejects(db.query('select public.admin_get_job_recycle_bin_entry_v1542($1)', [A2]), /Tylko administrator/);
await as(ADMIN, 'authenticated');
const entry = (await db.query('select public.admin_get_job_recycle_bin_entry_v1542($1) v', [A2])).rows[0].v;
assert.equal(entry.job.client, 'Jan Kowalski');
assert.equal(entry.job.phone, '500 600 700');
assert.equal(entry.job.city, 'Zawiercie');
assert.equal(entry.deleted_by_name, 'Piotr Wasik');
assert.equal(entry.created_by_name, 'Piotr Wasik');
assert.deepEqual(entry.technicians, ['Michał Instalator'], 'monterzy bez powtórzeń');
assert.deepEqual(entry.devices, [{ model: 'Imoto 3,5 kW', serial_number: 'SN-1', status: 'aktywne', installation_date: null }]);
assert.deepEqual(entry.comments.map((comment) => [comment.text, comment.author]), [['Klient prosi o telefon', 'Michał Instalator']]);
assert.deepEqual(entry.photos.map((photo) => photo.id), ['p1', 'p2'], 'zdjęcia w kolejności wykonania');
assert.equal(entry.protocols[0].signed_at, '2026-12-10T12:00:00Z');
assert.equal(entry.sms_count, 2);
assert.equal(entry.job.installer_ids, undefined, 'tylko potrzebne pola karty');
const broken = (await db.query('select public.admin_get_job_recycle_bin_entry_v1542($1) v', [ABROKEN])).rows[0].v;
assert.deepEqual([broken.photos, broken.devices, broken.job.title], [[], [], null], 'uszkodzona kopia nie wywraca podglądu');
await assert.rejects(db.query('select public.admin_get_job_recycle_bin_entry_v1542($1)', [ARESTORED]), /Nie znaleziono karty w koszu/);

// Pliki do podglądu: tylko serwer, tylko zdjęcia i protokoły tej karty, bez blokowania przywracania.
await assert.rejects(db.query('select public.job_recycle_bin_preview_files_v1542($1, $2)', [A2, ADMIN]), /service_role_only/);
await as(ADMIN, 'service_role');
await assert.rejects(db.query('select public.job_recycle_bin_preview_files_v1542($1, $2)', [A2, WORKER]), /administrator_required/);
const plan = (await db.query('select public.job_recycle_bin_preview_files_v1542($1, $2) v', [A2, ADMIN])).rows[0].v;
assert.equal(plan.jobId, J2);
assert.deepEqual(plan.files, [
  { bucket: 'job-photos', path: `${J2}/a.jpg` },
  { bucket: 'job-photos', path: `${J2}/nameplates/t.jpg` },
  { bucket: 'job-protocols', path: `${J2}/p.pdf` },
], 'bez podpisów i bez plików innych kart');
assert.equal((await db.query('select purge_started_at from private.job_recycle_bin where archive_id = $1', [A2])).rows[0].purge_started_at, null);
await assert.rejects(db.query('select public.job_recycle_bin_preview_files_v1542($1, $2)', [AEXISTS, ADMIN]), /jest w aplikacji/);
await db.close();

// Funkcja Edge: podgląd bez potwierdzenia usuwania, ale po sprawdzeniu administratora i kodu z telefonu.
const edge = read('supabase/functions/job-recycle-bin-purge/index.ts');
const previewAt = edge.indexOf('if (body.action === "preview")');
assert.ok(previewAt > edge.indexOf('profile?.role !== "Administrator"'), 'podgląd po sprawdzeniu administratora');
assert.ok(previewAt < edge.indexOf('if (body.confirmation !== "PERMANENT_DELETE")'), 'podgląd nie wymaga potwierdzenia usuwania');
const previewBranch = edge.slice(previewAt, edge.indexOf('if (body.confirmation !== "PERMANENT_DELETE")'));
assert.match(previewBranch, /job_recycle_bin_preview_files_v1542/);
assert.match(previewBranch, /validFiles\(plan\.files, `\$\{jobId\}\/`\)/);
assert.match(previewBranch, /!PREVIEW_BUCKETS\.includes\(file\.bucket\)/);
assert.match(previewBranch, /createSignedUrls\(paths, PREVIEW_SECONDS\)/);
assert.doesNotMatch(previewBranch, /\.remove\(|job_purge_/, 'podgląd niczego nie kasuje');
assert.match(edge, /const PREVIEW_SECONDS = 600;/);
assert.match(edge, /const PREVIEW_BUCKETS = \["job-photos", "job-protocols"\];/);
assert.doesNotMatch(edge, /body\.(files|paths|path|bucket|jobId)\b/);

// Ekran: podgląd z przyciskami, zaznaczanie, usuwanie po kolei pojedynczą (sprawdzoną) ścieżką.
const card = read('src/components/diagnostics/JobRecycleBinCard.jsx');
assert.match(card, /<JobRecycleBinPreview supabase=\{supabase\} entry=\{previewEntry\}/);
assert.match(card, /for \(const entry of batch\) \{[\s\S]*await purgeDeletedJob\(\{ supabase, archiveId: entry\.archive_id \}\)/, 'każda karta osobno przez funkcję serwera');
assert.match(card, /Usunąć na zawsze \$\{countLabel\(batch\.length, 'kartę', 'karty', 'kart'\)\}\?/);
assert.match(card, /data-testid="desktop-job-recycle-bin-delete-selected"/);
const preview = read('src/components/diagnostics/JobRecycleBinPreview.jsx');
assert.match(preview, /loadRecycleBinEntry\(\{ supabase, archiveId \}\)/);
assert.match(preview, /loadRecycleBinPreviewUrls\(\{ supabase, archiveId \}\)/);
assert.match(preview, /urls\[`job-photos\/\$\{photo\.storage_path\}`\]/);
const css = read('src/styles/job-recycle-bin-v1542.css');
assert.doesNotMatch(css, /font-size|#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i, 'bez rozmiarów liter i kolorów');

console.log('OK smoke-job-recycle-bin-preview-v1542: podgląd karty tylko dla administratora (dane z kopii, linki do zdjęć 10 min tylko przez serwer, bez blokady przywracania); zaznaczone karty usuwane po kolei sprawdzoną ścieżką');
