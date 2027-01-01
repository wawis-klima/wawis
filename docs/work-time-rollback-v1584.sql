-- WAWIS 15.84 — wycofanie: wyłącza powiadomienie o 7:15 i przywraca odbijanie z 15.80 (odbicia do 7 dni wstecz, bez „missing_end”).
-- Zapisane godziny i odbicia zostają. Funkcję Edge work-time-alert usuwa się w panelu Supabase (Edge Functions → work-time-alert → Delete);
-- bez zadania w bazie i tak nic jej nie woła.
select cron.unschedule('wawis-work-time-alert-v1584') where exists (select 1 from cron.job where jobname = 'wawis-work-time-alert-v1584');
drop function if exists public.claim_work_time_alert_v1584(uuid, text);
drop function if exists private.run_work_time_alert_v1584(boolean);
drop function if exists private.work_time_morning_facts_v1584(timestamptz);
drop table if exists private.work_time_alert_runs_v1584;

create or replace function public.work_time_punch_v1562(p_key text, p_card text, p_client_id uuid, p_at timestamptz default null, p_offline boolean default false)
returns jsonb language plpgsql security definer set search_path = ''
as $fn$
declare
  v_device uuid := private.work_time_device_v1562(p_key);
  v_uid text := private.work_time_card_uid_v1562(p_card);
  v_offline boolean := coalesce(p_offline, false);
  v_at timestamptz;
  v_card public.work_time_cards%rowtype;
  v_person uuid; -- konto albo osoba bez konta (15.70)
  v_name text;
  v_last public.work_time_punches%rowtype;
  v_entry public.work_time_entries%rowtype;
  v_outcome text;
  v_result jsonb;
  v_day_minutes integer;
  v_no_morning boolean := false; -- 15.80: pierwsze odbicie dnia dopiero od południa, pewnie zapomniane rano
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
   where c.card_uid = v_uid and c.revoked_at is null and coalesce(c.profile_id, c.person_id) is not null
     for share; -- 15.70: odbicie w chwili łączenia osoby z kontem trafia już na konto
  if not found then
    v_result := jsonb_build_object('outcome', 'unknown', 'at', v_at, 'card_tail', right(v_uid, 4));
    insert into public.work_time_punches (client_id, device_id, card_uid, punched_at, offline, outcome, result)
    values (p_client_id, v_device, v_uid, v_at, v_offline, 'unknown', v_result)
    on conflict (client_id) do nothing;
    return v_result;
  end if;

  v_person := coalesce(v_card.profile_id, v_card.person_id);
  perform pg_advisory_xact_lock(hashtextextended('work_time:' || v_person::text, 0));
  select p.result into v_result from public.work_time_punches p where p.client_id = p_client_id;
  if found then return v_result; end if;
  v_name := coalesce((select nullif(btrim(p.full_name), '') from public.profiles p where p.id = v_card.profile_id),
                     (select w.name from public.work_time_people w where w.id = v_card.person_id), v_card.person_name);

  -- Drugie przyłożenie w ciągu 2 minut to pomyłka, a nie wyjście.
  select p.* into v_last from public.work_time_punches p
   where coalesce(p.profile_id, p.person_id) = v_person and p.outcome in ('start', 'end')
     and p.punched_at between v_at - interval '2 minutes' and v_at + interval '2 minutes'
   order by p.punched_at desc limit 1;
  if found then
    v_outcome := 'repeat';
    v_entry.id := v_last.entry_id;
    v_result := jsonb_build_object('outcome', 'repeat', 'name', split_part(v_name, ' ', 1), 'at', v_last.punched_at, 'previous', v_last.outcome);
  else
    -- Odbicie bez internetu, które dotarło po ręcznej poprawce: godzina jest już w środku wpisu, więc nic nie zmieniamy.
    select e.* into v_entry from public.work_time_entries e
     where coalesce(e.profile_id, e.person_id) = v_person and e.cancelled_at is null and e.ended_at is not null
       and e.started_at <= v_at and e.ended_at >= v_at
     limit 1;
    if found then
      v_outcome := 'covered';
      v_result := jsonb_build_object('outcome', 'covered', 'name', split_part(v_name, ' ', 1), 'at', v_at);
    else
      -- Wpis nadal otwarty po 5:00 następnego ranka to zapomniane wyjście: zostaje do poprawki, a odbicie zaczyna nowy dzień.
      select e.* into v_entry from public.work_time_entries e
       where coalesce(e.profile_id, e.person_id) = v_person and e.cancelled_at is null and e.ended_at is null
         and e.started_at < v_at and v_at < private.work_time_open_until_v1562(e.work_date)
       order by e.started_at desc limit 1
       for update;
      if found and v_at < v_entry.started_at + interval '90 minutes' and not exists (
        select 1 from public.work_time_entries e
         where coalesce(e.profile_id, e.person_id) = v_person and e.work_date = v_entry.work_date and e.cancelled_at is null
           and e.id <> v_entry.id and e.started_at < v_entry.started_at) then
        -- 15.67: nikt nie kończy pracy po godzinie od porannego wejścia — to pomyłkowe przyłożenie, dzień trwa dalej.
        -- Drugi wpis tego samego dnia może dodać tylko administrator; tam wyjście liczy się normalnie.
        v_outcome := 'repeat';
        v_no_morning := v_entry.start_source = 'card' and extract(isodow from v_entry.started_at at time zone 'Europe/Warsaw') < 6
          and (v_entry.started_at at time zone 'Europe/Warsaw')::time >= time '12:00';
        v_result := jsonb_build_object('outcome', 'repeat', 'name', split_part(v_name, ' ', 1), 'at', v_entry.started_at, 'previous', 'start', 'early', true)
          || case when v_no_morning then jsonb_build_object('no_morning', true) else '{}'::jsonb end;
      elsif found then
        update public.work_time_entries e set ended_at = v_at, end_source = 'card', updated_at = now()
         where e.id = v_entry.id returning e.* into v_entry;
        v_outcome := 'end';
        select sum(private.work_time_counted_minutes_v1568(e.started_at, e.ended_at, e.start_source, e.end_source))::integer
          into v_day_minutes from public.work_time_entries e
         where coalesce(e.profile_id, e.person_id) = v_person and e.work_date = v_entry.work_date and e.cancelled_at is null and e.ended_at is not null;
      else
        -- 15.76: jedno przyjście i jedno wyjście dziennie. Po zakończonym dniu (a po pracy do nocy jeszcze przez 3 godziny)
        -- brelok niczego nie zaczyna; dodatkowe godziny wpisuje administrator.
        select e.* into v_entry from public.work_time_entries e
         where coalesce(e.profile_id, e.person_id) = v_person and e.cancelled_at is null and e.ended_at is not null
           and (e.work_date = (v_at at time zone 'Europe/Warsaw')::date
                or (e.ended_at <= v_at and v_at < e.ended_at + interval '3 hours'))
         order by e.ended_at desc limit 1;
        if found then
          v_outcome := 'repeat';
          v_result := jsonb_build_object('outcome', 'repeat', 'name', split_part(v_name, ' ', 1), 'at', v_entry.ended_at, 'previous', 'end');
        else
          insert into public.work_time_entries (profile_id, person_id, person_name, work_date, started_at, start_source)
          values (v_card.profile_id, v_card.person_id, v_name, (v_at at time zone 'Europe/Warsaw')::date, v_at, 'card')
          returning * into v_entry;
          v_outcome := 'start';
          v_no_morning := extract(isodow from v_at at time zone 'Europe/Warsaw') < 6 and (v_at at time zone 'Europe/Warsaw')::time >= time '12:00';
        end if;
      end if;
      if v_outcome <> 'repeat' then
        v_result := jsonb_strip_nulls(jsonb_build_object('outcome', v_outcome, 'name', split_part(v_name, ' ', 1), 'at', v_at, 'day_minutes', v_day_minutes,
          'no_morning', case when v_no_morning then true end));
      end if;
    end if;
  end if;

  insert into public.work_time_punches (client_id, device_id, card_uid, profile_id, person_id, entry_id, punched_at, offline, outcome, result)
  values (p_client_id, v_device, v_uid, v_card.profile_id, v_card.person_id, v_entry.id, v_at, v_offline, v_outcome, v_result);
  return v_result;
end;
$fn$;
