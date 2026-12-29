-- WAWIS 15.69 — wycofanie: przywraca odczyt „Godzin” z 15.62 i usuwa funkcje dni wolnych. Godziny i odbicia bez zmian.
-- Tabele work_time_absences i work_time_leave_limits zostają, żeby nie skasować wpisanych dni i limitów (nikt nie czyta ich wprost).
-- Najpierw wycofaj aplikację do 15.68, potem uruchom ten plik.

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
    'people', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', coalesce(nullif(btrim(p.full_name), ''), p.email), 'role', p.role,
        'cards', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'tail', right(c.card_uid, 4), 'created_at', c.created_at) order by c.created_at)
          from public.work_time_cards c where c.profile_id = p.id and c.revoked_at is null), '[]'::jsonb)) order by p.full_name)
      from public.profiles p where p.role in ('Pracownik', 'Administrator')), '[]'::jsonb),
    'entries', coalesce((select jsonb_agg(private.work_time_entry_json_v1562(e)
        || jsonb_build_object('changes', coalesce((select jsonb_agg(jsonb_build_object('at', h.changed_at, 'by', h.changed_by_name, 'action', h.action,
             'before', h.before, 'after', h.after, 'reason', h.reason) order by h.changed_at, h.id)
           from public.work_time_changes h where h.entry_id = e.id), '[]'::jsonb)) order by e.started_at)
      from public.work_time_entries e
     where e.cancelled_at is null
       and (e.work_date between p_from and p_to
            -- zapomniane wyjścia i osoby w pracy widać zawsze, także spoza wybranego miesiąca
            or (e.ended_at is null and e.started_at > now() - interval '60 days'))), '[]'::jsonb),
    'unknown_cards', coalesce((select jsonb_agg(jsonb_build_object('uid', u.card_uid, 'tail', right(u.card_uid, 4), 'at', u.last_at) order by u.last_at desc)
      from (select k.card_uid, max(k.received_at) as last_at from public.work_time_punches k
             where k.outcome = 'unknown' and k.received_at > now() - interval '30 days'
               and not exists (select 1 from public.work_time_cards c where c.card_uid = k.card_uid and c.revoked_at is null)
             group by k.card_uid order by max(k.received_at) desc limit 10) u), '[]'::jsonb),
    'devices', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'name', d.name, 'created_at', d.created_at, 'last_seen_at', d.last_seen_at) order by d.created_at)
      from public.work_time_devices d where d.revoked_at is null), '[]'::jsonb));
end;
$fn$;

drop function if exists public.admin_work_time_save_absence_v1569(uuid, uuid, text, date, date, text);
drop function if exists public.admin_work_time_cancel_absence_v1569(uuid);
drop function if exists public.admin_work_time_leave_v1569(integer);
drop function if exists public.admin_work_time_save_leave_v1569(uuid, integer, integer, integer);
drop function if exists private.work_time_absence_json_v1569(public.work_time_absences);
