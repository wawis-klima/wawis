import fs from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const root = new URL('../../', import.meta.url);
const manifest = JSON.parse(fs.readFileSync(new URL('supabase/rebuild/manifest-v1089.json', root), 'utf8'));

function listTimestampedMigrationFiles(dirUrl, prefix = 'supabase/migrations') {
  const files = [];
  for (const entry of fs.readdirSync(dirUrl, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      files.push(...listTimestampedMigrationFiles(new URL(`${entry.name}/`, dirUrl), `${prefix}/${entry.name}`));
      continue;
    }
    if (/^\d{14}_.+\.sql$/i.test(entry.name)) {
      files.push(`${prefix}/${entry.name}`);
    }
  }
  return files;
}

function assertMigrationCoverage() {
  const coverageFrom = String(manifest.migrationCoverageFrom || '').trim();
  if (!/^\d{14}$/.test(coverageFrom)) {
    throw new Error('manifest-v1089.json requires migrationCoverageFrom as a 14-digit version');
  }
  const repoFiles = listTimestampedMigrationFiles(new URL('supabase/migrations/', root))
    .filter((file) => file.split('/').pop().slice(0, 14) >= coverageFrom)
    .sort();
  const manifestSet = new Set(
    manifest.files.filter((file) => file.startsWith('supabase/migrations/'))
  );
  const missing = repoFiles.filter((file) => !manifestSet.has(file));
  if (missing.length) {
    throw new Error(`Fresh rebuild manifest omits active migrations: ${missing.join(', ')}`);
  }
}

assertMigrationCoverage();

const platformSql = `create role anon;create role authenticated;create role service_role;create role supabase_admin;
create schema auth;create schema storage;create schema extensions;create schema private;create schema cron;create schema net;
create function net.http_post(url text, body jsonb default '{}'::jsonb, params jsonb default '{}'::jsonb, headers jsonb default '{}'::jsonb, timeout_milliseconds integer default 5000) returns bigint language sql as $fn$select 1::bigint$fn$;
create function extensions.gen_random_bytes(integer) returns bytea language sql volatile as $fn$select decode(repeat('ab',$1),'hex')$fn$;
create table auth.users(id uuid primary key,raw_user_meta_data jsonb,email text,banned_until timestamptz,updated_at timestamptz);
create table auth.sessions(id uuid primary key default gen_random_uuid(),user_id uuid,created_at timestamptz default now(),updated_at timestamptz,refreshed_at timestamp,user_agent text,ip inet);
create table auth.mfa_factors(id uuid primary key default gen_random_uuid(),user_id uuid not null,friendly_name text,factor_type text,status text not null,created_at timestamptz default now(),updated_at timestamptz default now());
create function auth.uid() returns uuid language sql as $$select null::uuid$$;
create function auth.role() returns text language sql as $$select 'service_role'::text$$;
create function auth.jwt() returns jsonb language sql as $$select '{}'::jsonb$$;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text,owner uuid,owner_id text,metadata jsonb,created_at timestamptz default now()); -- 15.41: created_at jak w Supabase (pliki bez karty starsze niż 24 h)
create function storage.foldername(text) returns text[] language sql as $$select string_to_array($1,'/')$$;
create table cron.job(jobid bigint,jobname text,schedule text,command text,active boolean);
create function cron.unschedule(bigint) returns boolean language sql as $$select true$$;
create function cron.schedule(text,text,text) returns bigint language sql as $$select 1::bigint$$;
create function cron.alter_job(job_id bigint,schedule text default null,command text default null,database text default null,username text default null,active boolean default null) returns void language sql as $$select$$;`;

async function runPass(pass) {
  const db = new PGlite();
  let current = 'platform bootstrap';
  try {
    await db.exec(platformSql);

    for (const file of manifest.files) {
      current = file;
      let sql = fs.readFileSync(new URL(file, root), 'utf8');
      // PGlite does not bundle the Supabase pg_net extension; emulate its API only here.
      // Production migration keeps CREATE EXTENSION and the real asynchronous HTTP request.
      sql = sql.replace(/create extension if not exists (?:pgcrypto|pg_cron|pg_net)[^;]*;/gi, '');
      await db.exec(sql);
      console.log(`PASS [rebuild ${pass}] ${file}`);
    }

    current = 'supabase/rebuild/verify_audit_v1089.sql';
    await db.exec(fs.readFileSync(new URL(current, root), 'utf8'));

    current = 'current application schema contract';
    const requiredJobColumns = [
      'vat_invoice_issued',
      'vat_invoice_fakturownia_confirmed',
      'payment_method',
      'create_operation_id',
      'create_payload_fingerprint',
    ];
    const jobColumns = await db.query(`
      select column_name
      from information_schema.columns
      where table_schema='public' and table_name='jobs'
        and column_name = any($1::text[])
    `, [requiredJobColumns]);
    const jobColumnSet = new Set(jobColumns.rows.map((row) => row.column_name));
    const missingColumns = requiredJobColumns.filter((name) => !jobColumnSet.has(name));
    if (missingColumns.length) throw new Error(`Current jobs columns missing after rebuild: ${missingColumns.join(', ')}`);

    const requiredFunctions = [
      'admin_set_job_vat_invoice_issued',
      'admin_confirm_job_vat_invoice_fakturownia',
      'change_job_status_guarded',
      'admin_delete_job_idempotent',
    ];
    const currentFunctions = await db.query(`
      select p.proname
      from pg_proc p
      join pg_namespace n on n.oid=p.pronamespace
      where n.nspname='public' and p.proname = any($1::text[])
    `, [requiredFunctions]);
    const functionSet = new Set(currentFunctions.rows.map((row) => row.proname));
    const missingFunctions = requiredFunctions.filter((name) => !functionSet.has(name));
    if (missingFunctions.length) throw new Error(`Current RPCs missing after rebuild: ${missingFunctions.join(', ')}`);

    const requiredConstraints = [
      'jobs_payment_confirmation_consistent',
      'jobs_create_operation_metadata_consistent',
    ];
    const currentConstraints = await db.query(`
      select conname
      from pg_constraint
      where conrelid='public.jobs'::regclass and conname = any($1::text[])
    `, [requiredConstraints]);
    const constraintSet = new Set(currentConstraints.rows.map((row) => row.conname));
    const missingConstraints = requiredConstraints.filter((name) => !constraintSet.has(name));
    if (missingConstraints.length) throw new Error(`Current constraints missing after rebuild: ${missingConstraints.join(', ')}`);

    const requiredPolicies = ['jobs_create_own','jobs_delete_admin','jobs_read_access','jobs_update_access'];
    const currentPolicies = await db.query(`
      select polname
      from pg_policy
      where polrelid='public.jobs'::regclass and polname = any($1::text[])
    `, [requiredPolicies]);
    const policySet = new Set(currentPolicies.rows.map((row) => row.polname));
    const missingPolicies = requiredPolicies.filter((name) => !policySet.has(name));
    if (missingPolicies.length) throw new Error(`Current jobs RLS missing after rebuild: ${missingPolicies.join(', ')}`);

    const requiredTriggers = ['protect_job_fields','archive_job_before_delete','trg_jobs_completion_metadata'];
    const currentTriggers = await db.query(`
      select tgname
      from pg_trigger
      where tgrelid='public.jobs'::regclass and not tgisinternal and tgname = any($1::text[])
    `, [requiredTriggers]);
    const triggerSet = new Set(currentTriggers.rows.map((row) => row.tgname));
    const missingTriggers = requiredTriggers.filter((name) => !triggerSet.has(name));
    if (missingTriggers.length) throw new Error(`Current jobs triggers missing after rebuild: ${missingTriggers.join(', ')}`);

    const deleteOpsTable = await db.query("select to_regclass('private.job_delete_operations')::text as name");
    if (!deleteOpsTable.rows[0]?.name) throw new Error('Current idempotent delete operation table missing after rebuild');

    current = 'current SMS catalog checks';
    const legacySmsIndexes = await db.query(
      "select indexname from pg_indexes where schemaname='public' and tablename='sms_log' and indexname in ('sms_log_job_reminder_for_date_idx','sms_log_job_service_cycle_idx','uq_sms_log_active_service_reminder_cycle')"
    );
    if (legacySmsIndexes.rows.length) throw new Error('Legacy SMS schedule indexes survived current rebuild');

    const smsHistoryFks = await db.query(
      "select conname from pg_constraint where conrelid='public.sms_log'::regclass and conname in ('sms_log_job_id_fkey','sms_log_device_id_fkey')"
    );
    if (smsHistoryFks.rows.length) throw new Error('SMS audit history still depends on operational job/device foreign keys');

    current = 'package 2 rebuild parity';
    const cleanup = await db.query("select public.admin_cleanup_sms_duplicate_logs() as result");
    if (cleanup.rows[0]?.result?.skipped !== true || cleanup.rows[0]?.result?.physical_delete_disabled !== true) {
      throw new Error(`Rebuild cleanup is not history-safe: ${JSON.stringify(cleanup.rows[0]?.result)}`);
    }

    const functionConfigs = await db.query(`
      select p.proname,array_to_string(p.proconfig,',') as config
      from pg_proc p join pg_namespace n on n.oid=p.pronamespace
      where n.nspname='public'
        and p.proname in ('guard_job_sms_runtime_columns','claim_service_sms','confirm_service_sms')
      order by p.proname
    `);
    const configs = Object.fromEntries(functionConfigs.rows.map((row) => [row.proname,row.config || '']));
    if (!String(configs.guard_job_sms_runtime_columns || '').includes('search_path=""')) {
      throw new Error(`guard_job_sms_runtime_columns search_path mismatch: ${JSON.stringify(configs)}`);
    }
    if (!String(configs.claim_service_sms || '').includes('search_path=public, pg_temp')
        || !String(configs.confirm_service_sms || '').includes('search_path=public, pg_temp')) {
      throw new Error(`legacy claim/confirm search_path mismatch: ${JSON.stringify(configs)}`);
    }

    current = 'package 2 complete paginated history';
    await db.exec("create or replace function auth.jwt() returns jsonb language sql as 'select jsonb_build_object(''role'',''service_role'')';");
    await db.exec(`
      insert into public.jobs(id,client,phone,installation_date,sms_consent,sms_reminder_enabled,service_reminder_years)
      values('91000000-0000-4000-8000-000000000001','History Fixture','500100711','2025-11-05',true,true,5);
      insert into public.devices(id,source_job_id,serial_number,installation_date,service_reminder_years)
      values('91000000-0000-4000-8000-000000000002','91000000-0000-4000-8000-000000000001::device-1','PKG2-205','2025-11-05',5);
      insert into public.sms_log(id,job_id,device_id,client,phone,message,status,created_at)
      select gen_random_uuid(),'91000000-0000-4000-8000-000000000001','91000000-0000-4000-8000-000000000002',
             'History Fixture','48500100711','history-'||g::text,'not_sent',
             timestamptz '2026-01-01 00:00:00+00'+(g||' seconds')::interval
      from generate_series(1,205) g;
    `);
    const allDeviceHistory = await db.query(
      "select count(*)::int as n from public.admin_get_device_sms_history('91000000-0000-4000-8000-000000000002',null)"
    );
    if (allDeviceHistory.rows[0].n !== 205) throw new Error(`Legacy device history is still capped: ${allDeviceHistory.rows[0].n}`);
    const devicePage = await db.query(
      "select public.admin_get_device_sms_history_page('91000000-0000-4000-8000-000000000002',null,50,200) as page"
    );
    if (Number(devicePage.rows[0]?.page?.total) !== 205 || devicePage.rows[0]?.page?.rows?.length !== 5) {
      throw new Error(`Device history pagination mismatch: ${JSON.stringify(devicePage.rows[0]?.page)}`);
    }
    const globalPage = await db.query("select public.admin_get_sms_history_page(50,200) as page");
    if (Number(globalPage.rows[0]?.page?.total) < 205 || globalPage.rows[0]?.page?.rows?.length === 0) {
      throw new Error(`Global history pagination mismatch: ${JSON.stringify(globalPage.rows[0]?.page)}`);
    }

    await db.exec("create or replace function auth.jwt() returns jsonb language sql as 'select ''{}''::jsonb';");
    await db.exec("update public.jobs set sms_reminder_enabled=false where id='91000000-0000-4000-8000-000000000001'");

    current = 'fixed-clock SMS behavior';
    await db.exec(`insert into public.jobs(id,client,phone,installation_date,sms_consent,sms_reminder_enabled,service_reminder_years)
values('90000000-0000-4000-8000-000000000001','Clock Fixture','500111222','2021-11-05',true,true,5)`);
    const before = await db.query("select private.sms_actionable_queue_count_at(date '2026-10-04')::int as n");
    const start = await db.query("select private.sms_actionable_queue_count_at(date '2026-10-05')::int as n");
    const last = await db.query("select private.sms_actionable_queue_count_at(date '2026-12-06')::int as n");
    const after = await db.query("select private.sms_actionable_queue_count_at(date '2026-12-07')::int as n");
    if (before.rows[0].n !== 0 || start.rows[0].n !== 1 || last.rows[0].n !== 1 || after.rows[0].n !== 0) {
      throw new Error(`Fixed-clock SMS window mismatch: ${JSON.stringify({
        before: before.rows[0].n,
        start: start.rows[0].n,
        last: last.rows[0].n,
        after: after.rows[0].n,
      })}`);
    }
    await db.exec("delete from public.jobs where id='90000000-0000-4000-8000-000000000001'");

    current = 'scripts/audit-v1089/fixtures/backend-restore.sql';
    await db.exec(fs.readFileSync(new URL(current, root), 'utf8'));

    current = 'WAWIS 13.89: idempotent visit creation and admin guard in isolated database';
    await db.exec(
      "create or replace function auth.uid() returns uuid language sql as $fn$ " +
      "select 'a3890000-0000-4000-8000-000000000004'::uuid $fn$;" +
      "create or replace function public.current_user_is_admin() returns boolean " +
      "language sql stable security definer set search_path = '' as $fn$ select true $fn$;" +
      "insert into public.contractors(id,company_name) values(" +
      "'a3890000-0000-4000-8000-000000000001','Klient testowy serwis');" +
      "insert into public.devices(id,contractor_id,model,serial_number,installation_date) values(" +
      "'a3890000-0000-4000-8000-000000000002'," +
      "'a3890000-0000-4000-8000-000000000001','Rotenso Ukura','SER-1389','2025-10-28');"
    );
    const serviceCall = (note) => db.query(
      "select public.service_visit_admin_create(" +
      "'a3890000-0000-4000-8000-000000000001'::uuid," +
      "array['a3890000-0000-4000-8000-000000000002'::uuid]," +
      "'2026-11-15'::date,'10:30'::time,$1::text,null," +
      "'a3890000-0000-4000-8000-000000000003'::uuid) as id",
      [note]
    );
    const firstVisit = await serviceCall('Umówiono telefonicznie');
    const retriedVisit = await serviceCall('Umówiono telefonicznie');
    if (!firstVisit.rows[0]?.id || firstVisit.rows[0].id !== retriedVisit.rows[0]?.id) {
      throw new Error('Powtórna próba utworzyła inny przegląd');
    }
    const visitCount = await db.query(
      "select count(*)::int as n from public.service_visits " +
      "where create_operation_id='a3890000-0000-4000-8000-000000000003'"
    );
    const deviceCount = await db.query(
      "select count(*)::int as n from public.service_visit_devices where service_visit_id=$1::uuid",
      [firstVisit.rows[0].id]
    );
    if (visitCount.rows[0]?.n !== 1 || deviceCount.rows[0]?.n !== 1) {
      throw new Error('Powtórna próba utworzyła zduplikowaną wizytę lub urządzenie');
    }
    let mismatchRejected = false;
    try { await serviceCall('Zmienione dane po utracie odpowiedzi'); }
    catch (error) {
      mismatchRejected = /Identyfikator zapisu jest już wykorzystany/.test(String(error.message));
      if (!mismatchRejected) throw error;
    }
    if (!mismatchRejected) throw new Error('Ponowne użycie tokenu z innymi danymi nie zostało odrzucone');
    await db.exec(
      "create or replace function public.current_user_is_admin() returns boolean " +
      "language sql stable security definer set search_path = '' as $fn$ select false $fn$;"
    );
    let workerDenied = false;
    try { await serviceCall('Umówiono telefonicznie'); }
    catch (error) {
      workerDenied = /Tylko administrator może umawiać przeglądy/.test(String(error.message));
      if (!workerDenied) throw error;
    }
    if (!workerDenied) throw new Error('Nie-administrator może utworzyć serwis');
    console.log('WAWIS 13.89 real SQL: idempotency, mismatch and admin guard PASS');

    console.log(`Local dependency rehearsal pass ${pass} + current SMS schema + fixed-clock window + delete/restore history PASS; this local run alone does not verify staging`);
  } catch (error) {
    console.error('FAIL', current, error.message);
    try { await db.exec('rollback'); } catch {}
    try {
      const acl = fs.readFileSync(new URL('supabase/rebuild/20260917050212_n7_v1089_acl_grants_baseline.sql', root), 'utf8');
      for (const match of acl.matchAll(/public\.[a-z_]+\([^)]*\)/g)) {
        const result = await db.query('select to_regprocedure($1)::text as signature', [match[0]]);
        if (!result.rows[0]?.signature) console.log('MISSING', match[0]);
      }
    } catch {}
    throw error;
  } finally {
    await db.close();
  }
}

const passes = process.argv.includes('--replay') ? 2 : 1;
for (let pass = 1; pass <= passes; pass += 1) {
  try {
    await runPass(pass);
  } catch {
    process.exitCode = 1;
    break;
  }
}
