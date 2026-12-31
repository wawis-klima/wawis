-- WAWIS 15.83 — PIN widoczny w „Godzinach” (zgoda właściciela 31.12.2026: „Ok rób”, po audycie PIN-u).
-- Odczyt „Godzin” oddaje przy wpisie „pins” (które odbicia były PIN-em) i osobno „lost_pins”: odbicia zapisane bez internetu PIN-em,
-- którego już nie ma — wcześniej przepadały po cichu.
-- To tylko odczyt: zapis odbić, godziny, zasady, tabele i uprawnienia bez zmian. Zmienia się treść dokładnie jednej funkcji.
-- Wycofanie: docs/work-time-rollback-v1583.sql.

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
            and k.punched_at > now() - interval '30 days'), '[]'::jsonb),
             -- 15.80: brelok przyłożony jeszcze co najmniej pół godziny po zapisanym końcu — tamten koniec mógł być pomyłką
             'again', (select max(k.punched_at) from public.work_time_punches k
           where k.entry_id = e.id and k.outcome = 'repeat' and k.result->>'previous' = 'end' and k.punched_at >= e.ended_at + interval '30 minutes'),
             -- 15.83: które odbicia tego wpisu były PIN-em, a nie brelokiem (kodowanie: src/time-clock/time-clock-pin.js)
             'pins', coalesce((select jsonb_agg(distinct k.outcome) from public.work_time_punches k
           where k.entry_id = e.id and k.outcome in ('start', 'end') and k.card_uid ~ '^PIN[G-P]{4}$'), '[]'::jsonb)) order by e.started_at)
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
    -- 15.83: iPad bez internetu przyjął PIN, który tymczasem zmieniono albo usunięto. Znika, gdy godziny tej osoby już się zgadzają.
    'lost_pins', coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'at', k.punched_at, 'profile_id', o.owner_id, 'person_name', o.person_name) order by k.punched_at)
      from public.work_time_punches k
      cross join lateral (select coalesce(c.profile_id, c.person_id) as owner_id, c.person_name from public.work_time_cards c
        where c.card_uid = k.card_uid and c.created_at <= k.punched_at order by c.created_at desc limit 1) o
     where k.outcome = 'unknown' and k.offline and k.card_uid ~ '^PIN[G-P]{4}$' and k.received_at > now() - interval '7 days'
       and not exists (select 1 from public.work_time_entries e
         where coalesce(e.profile_id, e.person_id) = o.owner_id and e.cancelled_at is null
           and k.punched_at between e.started_at - interval '15 minutes' and coalesce(e.ended_at, e.started_at) + interval '15 minutes')), '[]'::jsonb),
    'devices', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'name', d.name, 'created_at', d.created_at, 'last_seen_at', d.last_seen_at, 'photos', d.photos) order by d.created_at)
      from public.work_time_devices d where d.revoked_at is null), '[]'::jsonb));
end;
$fn$;
