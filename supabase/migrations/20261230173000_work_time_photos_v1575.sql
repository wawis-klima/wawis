-- WAWIS 15.75 — zdjęcie przy odbiciu (właściciel 30.12.2026: „chcę, żeby się zdjęcie robiło, nie porównujemy, tylko robimy zdjęcie”;
-- zgoda na zmiany serwera 30.12.2026, pod warunkiem że iPad nie pyta „Pozwól” — próba kamery 15.74).
-- Zwykłe zdjęcie, bez rozpoznawania twarzy. Na początku wyłączone (work_time_devices.photos = false). Widzi je tylko administrator.
-- Po 30 dniach plik jest kasowany (codzienne zadanie), a ekran nie pokazuje starszych nawet przed skasowaniem.
-- Miejsce „work-time-photos” celowo nie trafia do kopii zapasowych R2 — inaczej zdjęcia żyłyby dłużej niż 30 dni.
-- Wycofanie: docs/work-time-rollback-v1575.sql.

alter table public.work_time_devices add column if not exists photos boolean not null default false;
alter table public.work_time_punches add column if not exists photo_path text;
create index if not exists work_time_punches_photo_v1575 on public.work_time_punches (punched_at) where photo_path is not null;
comment on column public.work_time_punches.photo_path is '15.75: plik w work-time-photos; kasowany po 30 dniach od odbicia.';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('work-time-photos', 'work-time-photos', false, 307200, array['image/jpeg']::text[])
on conflict (id) do nothing;

-- Tylko odczyt i tylko administrator. Zapisuje i kasuje wyłącznie serwer.
drop policy if exists work_time_photos_admin_read_v1575 on storage.objects;
create policy work_time_photos_admin_read_v1575 on storage.objects for select to authenticated
  using (bucket_id = 'work-time-photos' and (select public.current_user_is_admin()));

create or replace function public.work_time_kiosk_state_v1562(p_key text)
returns jsonb language plpgsql security definer set search_path = ''
as $fn$
declare v_device uuid := private.work_time_device_v1562(p_key);
begin
  return jsonb_build_object(
    'device', (select d.name from public.work_time_devices d where d.id = v_device),
    'server_time', now(),
    'photos', (select d.photos from public.work_time_devices d where d.id = v_device), -- 15.75: zdjęcie przy odbiciu
    'cards', coalesce((select jsonb_agg(jsonb_build_object(
        'hash', encode(sha256(convert_to(v_device::text || ':' || c.card_uid, 'UTF8')), 'hex'),
        'name', split_part(btrim(coalesce(p.full_name, w.name, c.person_name)), ' ', 1)))
      from public.work_time_cards c left join public.profiles p on p.id = c.profile_id left join public.work_time_people w on w.id = c.person_id
     where c.revoked_at is null and coalesce(c.profile_id, c.person_id) is not null), '[]'::jsonb),
    'device_id', v_device);
end;
$fn$;

create or replace function public.admin_work_time_overview_v1562(p_from date, p_to date)
returns jsonb language plpgsql stable security definer set search_path = ''
as $fn$
begin
  perform private.work_time_require_admin_v1562();
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 366 then
    raise exception 'Nieprawidłowy zakres dat.' using errcode = '22023';
  end if;
  return jsonb_build_object(
    'server_time', now(),
    'people', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'name', w.name, 'role', w.role, 'account', w.account,
        -- 15.69: pierwszy dzień z godzinami albo wolnym — od niego liczy się norma (nowy pracownik nie ma zaległości)
        'since', least((select min(e.work_date) from public.work_time_entries e where coalesce(e.profile_id, e.person_id) = w.id and e.cancelled_at is null),
                       (select min(a.date_from) from public.work_time_absences a where coalesce(a.profile_id, a.person_id) = w.id and a.cancelled_at is null)),
        'cards', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'tail', right(c.card_uid, 4), 'created_at', c.created_at) order by c.created_at)
          from public.work_time_cards c where coalesce(c.profile_id, c.person_id) = w.id and c.revoked_at is null), '[]'::jsonb)) order by w.name)
      from private.work_time_people_v1570() w), '[]'::jsonb),
    'entries', coalesce((select jsonb_agg(private.work_time_entry_json_v1562(e)
        || jsonb_build_object('changes', coalesce((select jsonb_agg(jsonb_build_object('at', h.changed_at, 'by', h.changed_by_name, 'action', h.action,
             'before', h.before, 'after', h.after, 'reason', h.reason) order by h.changed_at, h.id)
           from public.work_time_changes h where h.entry_id = e.id), '[]'::jsonb),
             -- 15.75: zdjęcia z odbić tego wpisu; po 30 dniach nie pokazujemy ich nawet wtedy, gdy kasowanie jeszcze nie ruszyło
             'photos', coalesce((select jsonb_agg(jsonb_build_object('kind', k.outcome, 'path', k.photo_path, 'at', k.punched_at) order by k.punched_at)
           from public.work_time_punches k where k.entry_id = e.id and k.outcome in ('start', 'end') and k.photo_path is not null
            and k.punched_at > now() - interval '30 days'), '[]'::jsonb)) order by e.started_at)
      from public.work_time_entries e
     where e.cancelled_at is null
       and (e.work_date between p_from and p_to
            -- zapomniane wyjścia i osoby w pracy widać zawsze, także spoza wybranego miesiąca
            or (e.ended_at is null and e.started_at > now() - interval '60 days'))), '[]'::jsonb),
    'absences', coalesce((select jsonb_agg(private.work_time_absence_json_v1569(a) order by a.date_from, a.person_name)
      from public.work_time_absences a
     where a.cancelled_at is null and a.date_from <= p_to and a.date_to >= p_from), '[]'::jsonb),
    'unknown_cards', coalesce((select jsonb_agg(jsonb_build_object('uid', u.card_uid, 'tail', right(u.card_uid, 4), 'at', u.last_at) order by u.last_at desc)
      from (select k.card_uid, max(k.received_at) as last_at from public.work_time_punches k
             where k.outcome = 'unknown' and k.received_at > now() - interval '30 days'
               and not exists (select 1 from public.work_time_cards c where c.card_uid = k.card_uid and c.revoked_at is null)
             group by k.card_uid order by max(k.received_at) desc limit 10) u), '[]'::jsonb),
    'devices', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'name', d.name, 'created_at', d.created_at, 'last_seen_at', d.last_seen_at, 'photos', d.photos) order by d.created_at)
      from public.work_time_devices d where d.revoked_at is null), '[]'::jsonb));
end;
$fn$;

-- Włączenie albo wyłączenie zdjęć na iPadzie.
create or replace function public.admin_work_time_set_photos_v1575(p_device_id uuid, p_enabled boolean)
returns jsonb language plpgsql security definer set search_path = ''
as $fn$
begin
  perform private.work_time_require_admin_v1562();
  if p_enabled is null then raise exception 'Wybierz, czy robić zdjęcia.' using errcode = '22023'; end if;
  update public.work_time_devices d set photos = p_enabled where d.id = p_device_id and d.revoked_at is null;
  if not found then raise exception 'Nie znaleziono tego iPada.' using errcode = 'P0002'; end if;
  return jsonb_build_object('id', p_device_id, 'photos', p_enabled);
end;
$fn$;

-- Gdzie zapisać zdjęcie danego odbicia. Miejsce wpisujemy przed wysłaniem pliku, żeby żaden plik nie został bez wpisu (i bez kasowania).
-- drop = zdjęcie niepotrzebne: nieznany brelok, „już odbite”, zdjęcia wyłączone albo odbicie starsze niż 8 dni.
create or replace function public.work_time_photo_claim_v1575(p_key text, p_client_id uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $fn$
declare
  v_device uuid := private.work_time_device_v1562(p_key);
  v_punch public.work_time_punches%rowtype;
begin
  if not coalesce((select d.photos from public.work_time_devices d where d.id = v_device), false) then return jsonb_build_object('drop', true); end if;
  select p.* into v_punch from public.work_time_punches p where p.client_id = p_client_id and p.device_id = v_device for update;
  if not found or v_punch.outcome not in ('start', 'end') or v_punch.punched_at < now() - interval '8 days' then return jsonb_build_object('drop', true); end if;
  if v_punch.photo_path is null then
    v_punch.photo_path := to_char(v_punch.punched_at at time zone 'Europe/Warsaw', 'YYYY-MM-DD') || '/' || v_punch.id::text || '.jpg';
    update public.work_time_punches p set photo_path = v_punch.photo_path where p.id = v_punch.id;
  end if;
  return jsonb_build_object('path', v_punch.photo_path);
end;
$fn$;

create or replace function public.work_time_photos_due_v1575()
returns text[] language sql stable security definer set search_path = ''
as $fn$
  select coalesce(array_agg(d.photo_path), '{}'::text[]) from (select p.photo_path from public.work_time_punches p
    where p.photo_path is not null and p.punched_at < now() - interval '30 days' order by p.punched_at limit 100) d;
$fn$;

create or replace function public.work_time_photos_purged_v1575(p_paths text[])
returns integer language plpgsql security definer set search_path = ''
as $fn$
declare v_count integer;
begin
  update public.work_time_punches p set photo_path = null
   where p.photo_path = any(coalesce(p_paths, '{}'::text[])) and p.punched_at < now() - interval '30 days';
  get diagnostics v_count = row_count;
  return v_count;
end;
$fn$;

-- Codziennie w nocy: jeśli są zdjęcia starsze niż 30 dni, serwer kasuje pliki. Działa także, gdy iPad jest odłączony albo zdjęcia wyłączone.
create or replace function private.work_time_photos_tick_v1575()
returns integer language plpgsql security definer set search_path = ''
as $fn$
declare v_due integer := cardinality(public.work_time_photos_due_v1575());
begin
  if v_due > 0 then
    perform net.http_post(
      url => 'https://uohziyaudbpwmupvljyd.supabase.co/functions/v1/time-clock',
      body => '{"action":"purge"}'::jsonb, headers => '{"Content-Type":"application/json"}'::jsonb, timeout_milliseconds => 30000);
  end if;
  return v_due;
end;
$fn$;

revoke all on function public.admin_work_time_set_photos_v1575(uuid, boolean) from public, anon, authenticated, service_role;
revoke all on function public.work_time_photo_claim_v1575(text, uuid) from public, anon, authenticated, service_role;
revoke all on function public.work_time_photos_due_v1575() from public, anon, authenticated, service_role;
revoke all on function public.work_time_photos_purged_v1575(text[]) from public, anon, authenticated, service_role;
revoke all on function private.work_time_photos_tick_v1575() from public, anon, authenticated, service_role;
grant execute on function public.admin_work_time_set_photos_v1575(uuid, boolean) to authenticated;
grant execute on function public.work_time_photo_claim_v1575(text, uuid) to service_role;
grant execute on function public.work_time_photos_due_v1575() to service_role;
grant execute on function public.work_time_photos_purged_v1575(text[]) to service_role;

do $block$
begin
  if not exists (select 1 from cron.job where jobname = 'wawis-work-time-photos-v1575') then
    perform cron.schedule('wawis-work-time-photos-v1575', '23 2 * * *', 'select private.work_time_photos_tick_v1575();');
  end if;
end
$block$;
