-- WAWIS 15.84 — rejestrator, który sam daje znać (zgoda właściciela 01.01.2027: „Ok rób”, po audycie całego modułu).
-- 1. Odbicia zapisane na iPadzie bez internetu przyjmujemy do 31 dni wstecz (było 7 — po dłuższej przerwie przepadały bez śladu).
-- 2. Przy porannym odbiciu iPad dostaje „missing_end”: ostatni dzień tej osoby bez wyjścia (najwyżej 2 tygodnie wstecz).
-- 3. W dni robocze o 7:15 zadanie bazy woła funkcję Edge work-time-alert, która wysyła administratorowi jedno powiadomienie,
--    gdy iPad milczy albo nikt się nie odbił. Wzór: strażnik kopii zapasowej (15.37).
-- Zasady odbijania, zapisane godziny, tabele godzin i uprawnienia bez zmian. Wycofanie: docs/work-time-rollback-v1584.sql.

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
  v_missing_end date; -- 15.84: poprzedni dzień bez wyjścia
  v_no_morning boolean := false; -- 15.80: pierwsze odbicie dnia dopiero od południa, pewnie zapomniane rano
begin
  if p_client_id is null then raise exception 'Brak numeru próby.' using errcode = '22023'; end if;
  if v_uid !~ '^[0-9A-Z]{4,40}$' then raise exception 'Nieprawidłowy odczyt breloka.' using errcode = '22023'; end if;
  select p.result into v_result from public.work_time_punches p where p.client_id = p_client_id;
  if found then return v_result; end if;

  -- Przy połączeniu liczy się zegar serwera; czas iPada tylko dla odbić zapisanych bez internetu (15.84: do 31 dni wstecz).
  if v_offline and p_at is not null and p_at <= now() + interval '2 minutes' then
    if p_at < now() - interval '31 days' then raise exception 'Odbicie jest starsze niż 31 dni.' using errcode = '22023'; end if;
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
          -- 15.84: iPad przypomina o zapomnianym wyjściu, dopóki administrator go nie uzupełni (najwyżej 2 tygodnie).
          select max(e.work_date) into v_missing_end from public.work_time_entries e
           where coalesce(e.profile_id, e.person_id) = v_person and e.cancelled_at is null and e.ended_at is null
             and e.work_date < v_entry.work_date and e.work_date >= v_entry.work_date - 14;
        end if;
      end if;
      if v_outcome <> 'repeat' then
        v_result := jsonb_strip_nulls(jsonb_build_object('outcome', v_outcome, 'name', split_part(v_name, ' ', 1), 'at', v_at, 'day_minutes', v_day_minutes,
          'no_morning', case when v_no_morning then true end, 'missing_end', v_missing_end));
      end if;
    end if;
  end if;

  insert into public.work_time_punches (client_id, device_id, card_uid, profile_id, person_id, entry_id, punched_at, offline, outcome, result)
  values (p_client_id, v_device, v_uid, v_card.profile_id, v_card.person_id, v_entry.id, v_at, v_offline, v_outcome, v_result);
  return v_result;
end;
$fn$;

create table if not exists private.work_time_alert_runs_v1584 (
  id uuid primary key default gen_random_uuid(),
  run_token text not null check (length(run_token) = 64),
  created_at timestamptz not null default now(),
  processed_at timestamptz,
  facts jsonb
);
revoke all on private.work_time_alert_runs_v1584 from public, anon, authenticated;

-- Stan rejestratora: kiedy iPad ostatnio się zgłosił, ile osób z brelokiem albo PIN-em ma dziś być i ile wpisów już jest.
create or replace function private.work_time_morning_facts_v1584(p_now timestamptz)
returns jsonb language sql stable security definer set search_path = ''
as $fn$
  select jsonb_build_object(
    'date', d.today, 'now', p_now,
    'last_seen_at', (select max(coalesce(k.last_seen_at, k.created_at)) from public.work_time_devices k where k.revoked_at is null),
    'expected', (select count(*) from private.work_time_people_v1570() w
      where w.role = 'Pracownik'
        and exists (select 1 from public.work_time_cards c where coalesce(c.profile_id, c.person_id) = w.id and c.revoked_at is null)
        and not exists (select 1 from public.work_time_absences a where coalesce(a.profile_id, a.person_id) = w.id and a.cancelled_at is null
          and d.today between a.date_from and a.date_to)),
    'present', (select count(*) from public.work_time_entries e where e.work_date = d.today and e.cancelled_at is null))
  from (select (p_now at time zone 'Europe/Warsaw')::date as today) d;
$fn$;
revoke all on function private.work_time_morning_facts_v1584(timestamptz) from public, anon, authenticated, service_role;

-- pg_cron liczy w UTC, więc zadanie rusza o 5:15 i 6:15 UTC, a działa tylko to, które w Polsce jest o 7:15 (lato i zima).
create or replace function private.run_work_time_alert_v1584(p_force boolean default false)
returns uuid language plpgsql security definer set search_path = ''
as $fn$
declare
  v_token text;
  v_run_id uuid;
begin
  if not p_force and extract(hour from (now() at time zone 'Europe/Warsaw')) <> 7 then return null; end if;
  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into private.work_time_alert_runs_v1584 (run_token) values (v_token) returning id into v_run_id;
  perform net.http_post(
    url => 'https://uohziyaudbpwmupvljyd.supabase.co/functions/v1/work-time-alert',
    body => jsonb_build_object('eventType', 'work_time_alert_v1584', 'runId', v_run_id, 'token', v_token),
    headers => '{"Content-Type":"application/json"}'::jsonb,
    timeout_milliseconds => 30000
  );
  delete from private.work_time_alert_runs_v1584 where created_at < now() - interval '60 days';
  return v_run_id;
end;
$fn$;
revoke all on function private.run_work_time_alert_v1584(boolean) from public, anon, authenticated, service_role;

-- Potwierdzenie zadania przez funkcję Edge (kod jednorazowy, z ostatnich 15 minut) oddaje stan rejestratora i zapisuje go do diagnostyki.
create or replace function public.claim_work_time_alert_v1584(p_run_id uuid, p_token text)
returns jsonb language plpgsql security definer set search_path = ''
as $fn$
declare v_facts jsonb;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'work_time_alert_service_only' using errcode = '42501';
  end if;
  update private.work_time_alert_runs_v1584 r
     set processed_at = now(), facts = private.work_time_morning_facts_v1584(now())
   where r.id = p_run_id and r.run_token = p_token and r.processed_at is null and r.created_at > now() - interval '15 minutes'
  returning r.facts into v_facts;
  return v_facts;
end;
$fn$;
revoke all on function public.claim_work_time_alert_v1584(uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.claim_work_time_alert_v1584(uuid, text) to service_role;

do $block$
begin
  if not exists (select 1 from cron.job where jobname = 'wawis-work-time-alert-v1584') then
    perform cron.schedule('wawis-work-time-alert-v1584', '15 5,6 * * 1-5', 'select private.run_work_time_alert_v1584();');
  end if;
end;
$block$;
