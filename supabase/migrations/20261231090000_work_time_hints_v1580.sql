-- WAWIS 15.80 — podpowiedzi o pomyłkach przy odbijaniu (zgoda właściciela 31.12.2026: „zróbmy te punkty od 1 do 6”).
-- 1. Odczyt „Godzin” oddaje przy wpisie „again”: brelok przyłożony jeszcze co najmniej pół godziny po zapisanym końcu.
-- 2. Odbicie oddaje „no_morning”: w dzień powszedni pierwsze odbicie dopiero od południa. iPad prosi wtedy, żeby zgłosić to szefowi.
-- To tylko informacje: zapis odbić, godziny, zasady, tabele i uprawnienia bez zmian. Zmienia się treść dokładnie dwóch funkcji.
-- Wycofanie: docs/work-time-rollback-v1580.sql.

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
           where k.entry_id = e.id and k.outcome = 'repeat' and k.result->>'previous' = 'end' and k.punched_at >= e.ended_at + interval '30 minutes')) order by e.started_at)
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
