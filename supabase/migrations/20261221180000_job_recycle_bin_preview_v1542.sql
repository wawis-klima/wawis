-- WAWIS 15.42 — podgląd karty z kosza (prośba właściciela 21.12.2026: „możliwość podglądu tego zlecenia,
-- zanim go przywrócę albo usunę”) i zaznaczanie wielu kart do usunięcia (to drugie bez zmian w bazie).
--
--   1) public.admin_get_job_recycle_bin_entry_v1542 — dane karty z kopii w koszu (tylko administrator, tylko odczyt):
--      klient, adres, telefon, status, daty, monterzy, urządzenia, komentarze, zdjęcia i protokoły (bez plików).
--   2) public.job_recycle_bin_preview_files_v1542 — tylko dla funkcji Edge job-recycle-bin-purge (service_role):
--      lista zdjęć i protokołów karty w Storage, z której funkcja robi linki ważne 10 minut. Tylko odczyt —
--      nie ustawia purge_started_at i niczego nie kasuje.
-- Bez zmian: polityki Storage, kosz, przywracanie, kasowanie (15.41). Wycofanie: docs/job-recycle-bin-preview-rollback-v1542.sql.

create or replace function public.admin_get_job_recycle_bin_entry_v1542(p_archive_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $fn$
declare
  r record;
  v_job jsonb;
begin
  if auth.uid() is null or not public.current_user_is_admin() then
    raise exception 'Tylko administrator ma dostęp do kosza.' using errcode = '42501';
  end if;
  select b.archive_id, b.job_id, b.deleted_at, b.deleted_by, b.snapshot, b.purge_started_at into r
    from private.job_recycle_bin b where b.archive_id = p_archive_id and b.restored_at is null;
  if not found then raise exception 'Nie znaleziono karty w koszu.'; end if;
  v_job := case when pg_catalog.jsonb_typeof(r.snapshot->'jobs') = 'object' then r.snapshot->'jobs' else '{}'::jsonb end;
  return pg_catalog.jsonb_build_object(
    'archive_id', r.archive_id,
    'job_id', r.job_id,
    'deleted_at', r.deleted_at,
    'deleted_by_name', (select p.full_name from public.profiles p where p.id = r.deleted_by),
    'purge_started_at', r.purge_started_at,
    'job', pg_catalog.jsonb_build_object(
      'title', v_job->>'title', 'client', v_job->>'client', 'phone', v_job->>'phone', 'email', v_job->>'email',
      'street', v_job->>'street', 'city', v_job->>'city', 'location', v_job->>'location', 'status', v_job->>'status',
      'installation_date', v_job->>'installation_date', 'created_at', v_job->>'created_at',
      'completed_at', v_job->>'completed_at', 'service_due_date', v_job->>'service_due_date',
      'device_model', v_job->>'device_model', 'device_serial_number', v_job->>'device_serial_number',
      'admin_note', v_job->>'admin_note', 'payment_amount', v_job->>'payment_amount', 'payment_kind', v_job->>'payment_kind'
    ),
    'created_by_name', (select p.full_name from public.profiles p where p.id::text = v_job->>'created_by'),
    'technicians', (
      select coalesce(pg_catalog.jsonb_agg(p.full_name order by p.full_name), '[]'::jsonb)
      from public.profiles p
      where p.id::text in (
        select pg_catalog.jsonb_array_elements_text(private.json_array_or_empty_v1541(v_job->'installer_ids'))
        union select v_job->>'main_technician_id'
      )
    ),
    'devices', (
      select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'model', d->>'model', 'serial_number', d->>'serial_number', 'status', d->>'status',
        'installation_date', d->>'installation_date') order by d->>'created_at', d->>'id'), '[]'::jsonb)
      from pg_catalog.jsonb_array_elements(private.json_array_or_empty_v1541(r.snapshot->'devices')) d
    ),
    'comments', (
      select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'text', c->>'text', 'type', c->>'type', 'created_at', c->>'created_at',
        'author', (select p.full_name from public.profiles p where p.id::text = c->>'author_id')) order by c->>'created_at'), '[]'::jsonb)
      from pg_catalog.jsonb_array_elements(private.json_array_or_empty_v1541(r.snapshot->'comments')) c
    ),
    'photos', (
      select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'id', p->>'id', 'photo_kind', p->>'photo_kind', 'created_at', p->>'created_at',
        'storage_path', p->>'storage_path') order by p->>'created_at', p->>'id'), '[]'::jsonb)
      from pg_catalog.jsonb_array_elements(private.json_array_or_empty_v1541(r.snapshot->'photos')) p
    ),
    'protocols', (
      select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'id', p->>'id', 'file_name', p->>'file_name', 'created_at', p->>'created_at', 'signed_at', p->>'signed_at',
        'storage_path', p->>'storage_path') order by p->>'created_at', p->>'id'), '[]'::jsonb)
      from pg_catalog.jsonb_array_elements(private.json_array_or_empty_v1541(r.snapshot->'job_protocols')) p
    ),
    'sms_count', pg_catalog.jsonb_array_length(private.json_array_or_empty_v1541(r.snapshot->'sms_log'))
  );
end;
$fn$;
revoke all on function public.admin_get_job_recycle_bin_entry_v1542(uuid) from public, anon;
grant execute on function public.admin_get_job_recycle_bin_entry_v1542(uuid) to authenticated;

create or replace function public.job_recycle_bin_preview_files_v1542(p_archive_id uuid, p_actor_id uuid)
returns jsonb
language plpgsql
stable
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
  select b.archive_id, b.job_id into r
    from private.job_recycle_bin b where b.archive_id = p_archive_id and b.restored_at is null;
  if not found or r.job_id is null then raise exception 'Nie znaleziono karty w koszu.'; end if;
  if exists (select 1 from public.jobs j where j.id = r.job_id) then
    raise exception 'Karta o tym numerze jest w aplikacji — podgląd z kosza niedostępny.';
  end if;
  return pg_catalog.jsonb_build_object('jobId', r.job_id, 'files', (
    select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('bucket', s.bucket, 'path', s.path) order by s.bucket, s.path), '[]'::jsonb)
    from (
      select o.bucket, o.path from private.job_storage_objects_v1541(r.job_id) o
      where o.bucket in ('job-photos', 'job-protocols')
      order by o.bucket, o.path
      limit 300
    ) s
  ));
end;
$fn$;
revoke all on function public.job_recycle_bin_preview_files_v1542(uuid, uuid) from public, anon, authenticated;
grant execute on function public.job_recycle_bin_preview_files_v1542(uuid, uuid) to service_role;
