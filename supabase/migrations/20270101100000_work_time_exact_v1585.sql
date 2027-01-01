-- WAWIS 15.85 — czas pracy co do minuty (właściciel 01.01.2027: „liczyć po prostu dokładnie godziny i minuty”).
-- Bez kwadransów. Przyjście z breloka najwyżej 20 minut przed pełną godziną, a najpóźniej przed 7:00, liczy się od tej godziny
-- (6:50 → 7:00, 5:50 → 6:00). Wyjście i godziny wpisane ręcznie liczą się dokładnie. To samo liczy aplikacja: countedStart w work-time.js.
-- Zmienia się treść dokładnie jednej funkcji liczącej; odbicia, wpisy, zasady odbijania, tabele i uprawnienia bez zmian. Nazwa funkcji zostaje,
-- bo woła ją odbicie. Wycofanie: docs/work-time-rollback-v1585.sql.

create or replace function private.work_time_counted_minutes_v1568(p_started timestamptz, p_ended timestamptz, p_start_source text, p_end_source text)
returns integer language sql immutable set search_path = ''
as $fn$
  select case when p_started is null or p_ended is null then null else greatest(0,
      floor(extract(epoch from p_ended) / 60)::bigint - floor(extract(epoch from p_started) / 60)::bigint
      - case when p_start_source = 'card' and t.hour < 7 and t.minute >= 40 then 60 - t.minute else 0 end)::integer end
    from (select extract(hour from p_started at time zone 'Europe/Warsaw')::integer as hour,
                 extract(minute from p_started at time zone 'Europe/Warsaw')::integer as minute) t;
$fn$;
