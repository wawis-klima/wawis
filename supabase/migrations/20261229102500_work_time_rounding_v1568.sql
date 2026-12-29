-- WAWIS 15.68 — czas pracy liczony do najbliższego kwadransa (właściciel 29.12.2026: „zaokrąglamy”).
-- Przyjście 10–20 minut przed 7:00 liczy się od 7:00; o 6:30, 6:00 i wcześniej — od przyjścia. Godzina wpisana ręcznie przez
-- administratora liczy się dokładnie. Tu zmienia się tylko suma „Dziś 8 h 30 min” na iPadzie: zapisane godziny odbić
-- zostają prawdziwe, tabele, dane i uprawnienia bez zmian. Ta sama zasada: countedSpan w src/modules/work-time.js.
-- Wycofanie: docs/work-time-rollback-v1568.sql.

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
revoke all on function private.work_time_counted_minutes_v1568(timestamptz, timestamptz, text, text) from public, anon, authenticated, service_role;

-- Jedno odbicie. Ta sama próba (client_id) zawsze daje ten sam wynik.
create or replace function public.work_time_punch_v1562(p_key text, p_card text, p_client_id uuid, p_at timestamptz default null, p_offline boolean default false)
returns jsonb language plpgsql security definer set search_path = ''
as $fn$
declare
  v_device uuid := private.work_time_device_v1562(p_key);
  v_uid text := private.work_time_card_uid_v1562(p_card);
  v_offline boolean := coalesce(p_offline, false);
  v_at timestamptz;
  v_card public.work_time_cards%rowtype;
  v_name text;
  v_last public.work_time_punches%rowtype;
  v_entry public.work_time_entries%rowtype;
  v_outcome text;
  v_result jsonb;
  v_day_minutes integer;
begin
  if p_client_id is null then raise exception 'Brak numeru próby.' using errcode = '22023'; end if;
  if v_uid !~ '^[0-9A-Z]{4,40}$' then raise exception 'Nieprawidłowy odczyt breloka.' using errcode = '22023'; end if;
  select p.result into v_result from public.work_time_punches p where p.client_id = p_client_id;
  if found then return v_result; end if;

  -- Przy połączeniu liczy się zegar serwera; czas iPada tylko dla odbić zapisanych bez internetu (do 7 dni wstecz).
  if v_offline and p_at is not null and p_at <= now() + interval '2 minutes' then
    if p_at < now() - interval '7 days' then raise exception 'Odbicie jest starsze niż 7 dni.' using errcode = '22023'; end if;
    v_at := least(p_at, now());
  else
    v_at := now();
  end if;

  select c.* into v_card from public.work_time_cards c
   where c.card_uid = v_uid and c.revoked_at is null and c.profile_id is not null;
  if not found then
    v_result := jsonb_build_object('outcome', 'unknown', 'at', v_at, 'card_tail', right(v_uid, 4));
    insert into public.work_time_punches (client_id, device_id, card_uid, punched_at, offline, outcome, result)
    values (p_client_id, v_device, v_uid, v_at, v_offline, 'unknown', v_result)
    on conflict (client_id) do nothing;
    return v_result;
  end if;

  perform pg_advisory_xact_lock(hashtextextended('work_time:' || v_card.profile_id::text, 0));
  select p.result into v_result from public.work_time_punches p where p.client_id = p_client_id;
  if found then return v_result; end if;
  select btrim(coalesce(p.full_name, v_card.person_name)) into v_name from public.profiles p where p.id = v_card.profile_id;
  v_name := coalesce(nullif(v_name, ''), v_card.person_name);

  -- Drugie przyłożenie w ciągu 2 minut to pomyłka, a nie wyjście.
  select p.* into v_last from public.work_time_punches p
   where p.profile_id = v_card.profile_id and p.outcome in ('start', 'end')
     and p.punched_at between v_at - interval '2 minutes' and v_at + interval '2 minutes'
   order by p.punched_at desc limit 1;
  if found then
    v_outcome := 'repeat';
    v_entry.id := v_last.entry_id;
    v_result := jsonb_build_object('outcome', 'repeat', 'name', split_part(v_name, ' ', 1), 'at', v_last.punched_at, 'previous', v_last.outcome);
  else
    -- Odbicie bez internetu, które dotarło po ręcznej poprawce: godzina jest już w środku wpisu, więc nic nie zmieniamy.
    select e.* into v_entry from public.work_time_entries e
     where e.profile_id = v_card.profile_id and e.cancelled_at is null and e.ended_at is not null
       and e.started_at <= v_at and e.ended_at >= v_at
     limit 1;
    if found then
      v_outcome := 'covered';
      v_result := jsonb_build_object('outcome', 'covered', 'name', split_part(v_name, ' ', 1), 'at', v_at);
    else
      -- Wpis nadal otwarty po 5:00 następnego ranka to zapomniane wyjście: zostaje do poprawki, a odbicie zaczyna nowy dzień.
      select e.* into v_entry from public.work_time_entries e
       where e.profile_id = v_card.profile_id and e.cancelled_at is null and e.ended_at is null
         and e.started_at < v_at and v_at < private.work_time_open_until_v1562(e.work_date)
       order by e.started_at desc limit 1
       for update;
      if found and v_at < v_entry.started_at + interval '90 minutes' and not exists (
        select 1 from public.work_time_entries e
         where e.profile_id = v_card.profile_id and e.work_date = v_entry.work_date and e.cancelled_at is null
           and e.id <> v_entry.id and e.started_at < v_entry.started_at) then
        -- 15.67: nikt nie kończy pracy po godzinie od porannego wejścia — to pomyłkowe przyłożenie, dzień trwa dalej.
        -- Dotyczy tylko pierwszego wejścia dnia: powrót o 15:00 i wyjście o 15:30 liczą się normalnie.
        v_outcome := 'repeat';
        v_result := jsonb_build_object('outcome', 'repeat', 'name', split_part(v_name, ' ', 1), 'at', v_entry.started_at, 'previous', 'start', 'early', true);
      elsif found then
        update public.work_time_entries e set ended_at = v_at, end_source = 'card', updated_at = now()
         where e.id = v_entry.id returning e.* into v_entry;
        v_outcome := 'end';
        select sum(private.work_time_counted_minutes_v1568(e.started_at, e.ended_at, e.start_source, e.end_source))::integer
          into v_day_minutes from public.work_time_entries e
         where e.profile_id = v_card.profile_id and e.work_date = v_entry.work_date and e.cancelled_at is null and e.ended_at is not null;
      else
        insert into public.work_time_entries (profile_id, person_name, work_date, started_at, start_source)
        values (v_card.profile_id, v_name, (v_at at time zone 'Europe/Warsaw')::date, v_at, 'card')
        returning * into v_entry;
        v_outcome := 'start';
      end if;
      if v_outcome <> 'repeat' then
        v_result := jsonb_strip_nulls(jsonb_build_object('outcome', v_outcome, 'name', split_part(v_name, ' ', 1), 'at', v_at, 'day_minutes', v_day_minutes));
      end if;
    end if;
  end if;

  insert into public.work_time_punches (client_id, device_id, card_uid, profile_id, entry_id, punched_at, offline, outcome, result)
  values (p_client_id, v_device, v_uid, v_card.profile_id, v_entry.id, v_at, v_offline, v_outcome, v_result);
  return v_result;
end;
$fn$;
