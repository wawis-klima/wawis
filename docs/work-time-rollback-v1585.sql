-- WAWIS 15.85 — wycofanie: przywraca liczenie do najbliższego kwadransa z 15.68. Zapisane odbicia i godziny są te same, zmienia się tylko
-- to, jak liczy się z nich czas. Razem z bazą trzeba wycofać aplikację, bo „Godziny” liczą tak samo jak baza.

create or replace function private.work_time_counted_minutes_v1568(p_started timestamptz, p_ended timestamptz, p_start_source text, p_end_source text)
returns integer language sql immutable set search_path = ''
as $fn$
  select case when p_started is null or p_ended is null then null else greatest(0, t.ends - case
      when p_start_source is distinct from 'card' then t.starts
      when t.starts_day_rounded > 390 and t.starts_day_rounded < 420 then t.starts + 420 - t.starts_day
      else t.starts + t.starts_day_rounded - t.starts_day end)::integer end
    from (
      select m.starts, m.starts_day, ((m.starts_day + 7) / 15) * 15 as starts_day_rounded,
             case when p_end_source is distinct from 'card' then m.ends else m.ends - m.ends_day + ((m.ends_day + 7) / 15) * 15 end as ends
        from (
          select floor(extract(epoch from p_started) / 60)::bigint as starts, floor(extract(epoch from p_ended) / 60)::bigint as ends,
                 extract(hour from p_started at time zone 'Europe/Warsaw')::integer * 60 + extract(minute from p_started at time zone 'Europe/Warsaw')::integer as starts_day,
                 extract(hour from p_ended at time zone 'Europe/Warsaw')::integer * 60 + extract(minute from p_ended at time zone 'Europe/Warsaw')::integer as ends_day
        ) m
    ) t;
$fn$;
