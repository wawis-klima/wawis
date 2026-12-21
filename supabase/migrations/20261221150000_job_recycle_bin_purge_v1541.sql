-- WAWIS 15.41 — Kosz zleceń w Diagnostyce (decyzja właściciela 21.12.2026).
-- Usunięta karta montażu trafia do private.job_recycle_bin (od 13.x), a jej pliki zostają w Storage, żeby dało się ją
-- przywrócić. Dotąd nie było ekranu kosza ani trwałego usuwania — pliki leżały bez końca (audyt 19.12.2026).
--
-- Ta migracja:
--   1) lista kosza dla administratora (nazwa, data, kto usunął, liczba zdjęć/protokołów, pliki w Storage),
--   2) trwałe usunięcie karty z kosza w trzech krokach (wzór: serwisy 13.95): prepare → Storage API → finalize,
--      wyłącznie przez funkcję Edge job-recycle-bin-purge z kluczem serwisowym; przeglądarka nie dostaje prawa
--      kasowania plików (polityki storage.objects bez zmian),
--   3) pliki bez żadnej karty: (a) karta usunięta i nie ma jej w koszu, (b) skasowane zdjęcie istniejącej karty
--      (wpis photo_deleted w photo_audit_log, brak wiersza photos) — oba tylko starsze niż 24 h,
--   4) blokada przywracania karty, której pliki są właśnie kasowane,
--   5) rejestr trwałych usunięć (bez danych klienta).
-- Bez zmian: polityki Storage, admin_restore_deleted_job, archive_job_before_delete, dane w kopii R2.
-- Wycofanie: docs/job-recycle-bin-purge-rollback-v1541.sql.

alter table private.job_recycle_bin add column if not exists purge_started_at timestamptz;

create table if not exists private.job_purge_audit_v1541 (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('job', 'orphans')),
  job_id uuid,
  actor_id uuid not null,
  files_deleted integer not null default 0 check (files_deleted >= 0),
  created_at timestamptz not null default now()
);
revoke all on table private.job_purge_audit_v1541 from public, anon, authenticated;

-- Przywrócenie karty w trakcie kasowania jej plików dałoby kartę ze zdjęciami bez plików.
create or replace function private.job_recycle_bin_restore_guard_v1541()
returns trigger
language plpgsql
set search_path = ''
as $fn$
begin
  if new.restored_at is not null and old.restored_at is null and old.purge_started_at is not null then
    raise exception 'Trwa trwałe usuwanie tej karty — nie można jej przywrócić. Dokończ usuwanie w Diagnostyce → Kosz zleceń.'
      using errcode = '55000';
  end if;
  return new;
end;
$fn$;
revoke all on function private.job_recycle_bin_restore_guard_v1541() from public, anon, authenticated;
drop trigger if exists job_recycle_bin_restore_guard_v1541 on private.job_recycle_bin;
create trigger job_recycle_bin_restore_guard_v1541
  before update of restored_at on private.job_recycle_bin
  for each row execute function private.job_recycle_bin_restore_guard_v1541();

create or replace function private.json_array_or_empty_v1541(p_value jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $fn$
  select case when pg_catalog.jsonb_typeof(p_value) = 'array' then p_value else '[]'::jsonb end;
$fn$;
revoke all on function private.json_array_or_empty_v1541(jsonb) from public, anon, authenticated;

-- Wszystkie pliki karty w trzech miejscach na pliki (folder = numer karty).
create or replace function private.job_storage_objects_v1541(p_job_id uuid)
returns table(bucket text, path text, size bigint)
language sql
stable
security definer
set search_path = ''
as $fn$
  select o.bucket_id::text, o.name::text, coalesce((o.metadata->>'size')::bigint, 0)
  from storage.objects o
  where o.bucket_id in ('job-photos', 'job-protocols', 'job-protocol-signatures')
    and p_job_id is not null
    and o.name like p_job_id::text || '/%'
  order by o.bucket_id, o.name;
$fn$;
revoke all on function private.job_storage_objects_v1541(uuid) from public, anon, authenticated;

-- Pliki, do których nie prowadzi żadna karta (ani karta w koszu). Tylko starsze niż 24 h (wysyłka w toku).
create or replace function private.job_orphan_files_v1541()
returns table(bucket text, path text, size bigint, reason text)
language sql
stable
security definer
set search_path = ''
as $fn$
  with objs as (
    select o.bucket_id::text as bucket, o.name::text as path, coalesce((o.metadata->>'size')::bigint, 0) as size,
           pg_catalog.split_part(o.name, '/', 1) as prefix
    from storage.objects o
    where o.bucket_id in ('job-photos', 'job-protocols', 'job-protocol-signatures')
      and o.created_at < now() - interval '24 hours'
  )
  select x.bucket, x.path, x.size, 'deleted_job'::text
  from objs x
  where x.prefix ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and not exists (select 1 from public.jobs j where j.id::text = x.prefix)
    and not exists (select 1 from private.job_recycle_bin r where r.job_id::text = x.prefix and r.restored_at is null)
  union all
  select x.bucket, x.path, x.size, 'deleted_photo'::text
  from objs x
  where x.bucket = 'job-photos'
    and exists (select 1 from public.jobs j where j.id::text = x.prefix)
    and not exists (select 1 from public.photos p where p.storage_path = x.path)
    and not exists (
      select 1 from private.job_recycle_bin r,
        pg_catalog.jsonb_array_elements(private.json_array_or_empty_v1541(r.snapshot->'photos')) e
      where r.restored_at is null and e->>'storage_path' = x.path
    )
    and exists (select 1 from public.photo_audit_log a where a.action = 'photo_deleted' and a.storage_path = x.path)
  order by 1, 2;
$fn$;
revoke all on function private.job_orphan_files_v1541() from public, anon, authenticated;

-- Lista kosza dla ekranu Diagnostyka → Kosz zleceń (tylko administrator).
create or replace function public.admin_list_job_recycle_bin_v1541()
returns table(
  archive_id uuid, job_id uuid, title text, client text, city text, deleted_at timestamptz, deleted_by_name text,
  photos integer, protocols integer, files integer, bytes bigint, purge_started_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $fn$
begin
  if auth.uid() is null or not public.current_user_is_admin() then
    raise exception 'Tylko administrator ma dostęp do kosza.' using errcode = '42501';
  end if;
  return query
  select r.archive_id, r.job_id,
         r.snapshot->'jobs'->>'title', r.snapshot->'jobs'->>'client', r.snapshot->'jobs'->>'city',
         r.deleted_at, p.full_name::text,
         pg_catalog.jsonb_array_length(private.json_array_or_empty_v1541(r.snapshot->'photos'))::integer,
         pg_catalog.jsonb_array_length(private.json_array_or_empty_v1541(r.snapshot->'job_protocols'))::integer,
         coalesce(f.files, 0)::integer, coalesce(f.bytes, 0)::bigint, r.purge_started_at
  from private.job_recycle_bin r
  left join public.profiles p on p.id = r.deleted_by
  left join lateral (
    select count(*) as files, sum(s.size) as bytes from private.job_storage_objects_v1541(r.job_id) s
  ) f on true
  where r.restored_at is null
  order by r.deleted_at desc;
end;
$fn$;
revoke all on function public.admin_list_job_recycle_bin_v1541() from public, anon;
grant execute on function public.admin_list_job_recycle_bin_v1541() to authenticated;

create or replace function public.admin_job_orphan_files_summary_v1541()
returns table(files integer, bytes bigint, deleted_job_files integer, deleted_photo_files integer)
language plpgsql
stable
security definer
set search_path = ''
as $fn$
begin
  if auth.uid() is null or not public.current_user_is_admin() then
    raise exception 'Tylko administrator ma dostęp do kosza.' using errcode = '42501';
  end if;
  return query
  select count(*)::integer, coalesce(sum(o.size), 0)::bigint,
         (count(*) filter (where o.reason = 'deleted_job'))::integer,
         (count(*) filter (where o.reason = 'deleted_photo'))::integer
  from private.job_orphan_files_v1541() o;
end;
$fn$;
revoke all on function public.admin_job_orphan_files_summary_v1541() from public, anon;
grant execute on function public.admin_job_orphan_files_summary_v1541() to authenticated;

-- ── Tylko dla funkcji Edge job-recycle-bin-purge (service_role) ────────────────────────────────────────────────
create or replace function public.job_purge_prepare_v1541(p_archive_id uuid, p_actor_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  r record;
  v_files jsonb;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'service_role_only' using errcode = '42501';
  end if;
  if p_actor_id is null or not exists (select 1 from public.profiles where id = p_actor_id and role = 'Administrator') then
    raise exception 'administrator_required' using errcode = '42501';
  end if;
  select b.archive_id, b.job_id, b.restored_at, b.purge_started_at into r
    from private.job_recycle_bin b where b.archive_id = p_archive_id for update;
  if not found then raise exception 'Nie znaleziono karty w koszu.'; end if;
  if r.restored_at is not null then raise exception 'Karta została przywrócona — nie można jej usunąć z kosza.'; end if;
  if r.job_id is null then raise exception 'Wpis kosza bez numeru karty — usuwanie wstrzymane.'; end if;
  if exists (select 1 from public.jobs j where j.id = r.job_id) then
    raise exception 'Karta o tym numerze jest w aplikacji — usuwanie wstrzymane.';
  end if;
  if exists (select 1 from private.job_recycle_bin x
             where x.job_id = r.job_id and x.archive_id <> r.archive_id and x.restored_at is null) then
    raise exception 'Ta karta ma w koszu więcej niż jeden wpis — usuwanie wstrzymane.';
  end if;
  if exists (
    select 1 from private.job_storage_objects_v1541(r.job_id) s
    where exists (select 1 from public.photos p where p.storage_path = s.path)
       or exists (select 1 from public.job_protocols p where p.storage_path = s.path or p.signature_path = s.path)
  ) then
    raise exception 'Pliki tej karty są używane przez inną kartę — usuwanie wstrzymane.';
  end if;
  if r.purge_started_at is null then
    update private.job_recycle_bin set purge_started_at = now() where archive_id = r.archive_id;
  end if;
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('bucket', s.bucket, 'path', s.path) order by s.bucket, s.path), '[]'::jsonb)
    into v_files from private.job_storage_objects_v1541(r.job_id) s;
  return pg_catalog.jsonb_build_object('jobId', r.job_id, 'files', v_files);
end;
$fn$;
revoke all on function public.job_purge_prepare_v1541(uuid, uuid) from public, anon, authenticated;
grant execute on function public.job_purge_prepare_v1541(uuid, uuid) to service_role;

create or replace function public.job_purge_finalize_v1541(p_archive_id uuid, p_actor_id uuid, p_files_deleted integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  r record;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'service_role_only' using errcode = '42501';
  end if;
  if p_actor_id is null or not exists (select 1 from public.profiles where id = p_actor_id and role = 'Administrator') then
    raise exception 'administrator_required' using errcode = '42501';
  end if;
  select b.archive_id, b.job_id, b.restored_at, b.purge_started_at into r
    from private.job_recycle_bin b where b.archive_id = p_archive_id for update;
  if not found then raise exception 'Nie znaleziono karty w koszu.'; end if;
  if r.restored_at is not null or r.purge_started_at is null then
    raise exception 'Nie potwierdzono rozpoczęcia trwałego usuwania.';
  end if;
  if exists (select 1 from public.jobs j where j.id = r.job_id) then
    raise exception 'Karta o tym numerze jest w aplikacji — usuwanie wstrzymane.';
  end if;
  if exists (select 1 from private.job_storage_objects_v1541(r.job_id)) then
    raise exception 'Pliki nadal istnieją w Storage; usunięcie wpisu kosza wstrzymane.';
  end if;
  delete from private.job_recycle_bin where archive_id = r.archive_id;
  insert into private.job_purge_audit_v1541(kind, job_id, actor_id, files_deleted)
    values ('job', r.job_id, p_actor_id, greatest(coalesce(p_files_deleted, 0), 0));
  return true;
end;
$fn$;
revoke all on function public.job_purge_finalize_v1541(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.job_purge_finalize_v1541(uuid, uuid, integer) to service_role;

create or replace function public.job_orphan_files_v1541(p_actor_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $fn$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'service_role_only' using errcode = '42501';
  end if;
  if p_actor_id is null or not exists (select 1 from public.profiles where id = p_actor_id and role = 'Administrator') then
    raise exception 'administrator_required' using errcode = '42501';
  end if;
  return (
    select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('bucket', o.bucket, 'path', o.path) order by o.bucket, o.path), '[]'::jsonb)
    from private.job_orphan_files_v1541() o
  );
end;
$fn$;
revoke all on function public.job_orphan_files_v1541(uuid) from public, anon, authenticated;
grant execute on function public.job_orphan_files_v1541(uuid) to service_role;

create or replace function public.job_orphan_files_audit_v1541(p_actor_id uuid, p_files_deleted integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'service_role_only' using errcode = '42501';
  end if;
  if p_actor_id is null or not exists (select 1 from public.profiles where id = p_actor_id and role = 'Administrator') then
    raise exception 'administrator_required' using errcode = '42501';
  end if;
  insert into private.job_purge_audit_v1541(kind, job_id, actor_id, files_deleted)
    values ('orphans', null, p_actor_id, greatest(coalesce(p_files_deleted, 0), 0));
  return true;
end;
$fn$;
revoke all on function public.job_orphan_files_audit_v1541(uuid, integer) from public, anon, authenticated;
grant execute on function public.job_orphan_files_audit_v1541(uuid, integer) to service_role;
