-- WAWIS 15.75 — wycofanie zdjęć przy odbiciu: przywraca funkcje „Godzin” z 15.70 i usuwa funkcje zdjęć.
-- Kolumny photos i photo_path oraz miejsce work-time-photos zostają, dopóki są w nim pliki: najpierw skasuj zdjęcia w panelu
-- Supabase (Storage → work-time-photos), bo po wycofaniu nie kasują się już same. Zadanie nocne jest wyłączane.
-- Najpierw wycofaj aplikację i funkcję time-clock do 15.74, potem uruchom ten plik.

create or replace function public.work_time_kiosk_state_v1562(p_key text)
returns jsonb language plpgsql security definer set search_path = ''
as $fn$
declare v_device uuid := private.work_time_device_v1562(p_key);
begin
  return jsonb_build_object(
    'device', (select d.name from public.work_time_devices d where d.id = v_device),
    'server_time', now(),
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
           from public.work_time_changes h where h.entry_id = e.id), '[]'::jsonb)) order by e.started_at)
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
    'devices', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'name', d.name, 'created_at', d.created_at, 'last_seen_at', d.last_seen_at) order by d.created_at)
      from public.work_time_devices d where d.revoked_at is null), '[]'::jsonb));
end;
$fn$;

drop function if exists public.admin_work_time_set_photos_v1575(uuid, boolean);
drop function if exists public.work_time_photo_claim_v1575(text, uuid);
drop function if exists private.work_time_photos_tick_v1575();
drop function if exists public.work_time_photos_due_v1575();
drop function if exists public.work_time_photos_purged_v1575(text[]);
drop policy if exists work_time_photos_admin_read_v1575 on storage.objects;
select cron.unschedule(jobid) from cron.job where jobname = 'wawis-work-time-photos-v1575';
