-- WAWIS 15.70 — osoby bez konta w „Godzinach” (właściciel 30.12.2026: pracownik „na razie nie ma dostępu do aplikacji …, ale
-- chciałbym, żeby korzystał z odbijania godzin”). Osoba bez konta ma tylko imię i nazwisko: odbija się brelokiem, ma urlop, L4,
-- normę i wydruk, ale nie może się zalogować i nie pojawia się nigdzie poza „Godzinami”.
-- Jedna nowa tabela bez dostępu wprost, kolumna person_id w pięciu tabelach „Godzin” (profile_id zostaje bez zmian), cztery nowe
-- funkcje i dostosowana treść jedenastu istniejących: „osoba” to konto albo osoba bez konta. Uprawnienia bez zmian.
-- Gdy taka osoba dostanie konto, admin_work_time_link_person_v1570 przepisuje na nie brelok, godziny, wolne i limit urlopu.
-- Wycofanie: docs/work-time-rollback-v1570.sql.

create table if not exists public.work_time_people (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 3 and 80),
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  archived_at timestamptz
);
create index if not exists work_time_people_created_by_v1570 on public.work_time_people (created_by);
comment on table public.work_time_people is '15.70: osoby bez konta w WAWIS, które tylko odbijają godziny. Usunięcie z listy = archived_at, nigdy kasowanie.';
alter table public.work_time_people enable row level security;
revoke all on table public.work_time_people from public, anon, authenticated;
grant select on table public.work_time_people to service_role;

alter table public.work_time_cards add column if not exists person_id uuid references public.work_time_people(id) on delete restrict;
create index if not exists work_time_cards_person_id_v1570 on public.work_time_cards (person_id);
alter table public.work_time_cards drop constraint if exists work_time_cards_one_person_v1570;
alter table public.work_time_cards add constraint work_time_cards_one_person_v1570 check (num_nonnulls(profile_id, person_id) <= 1);

alter table public.work_time_entries add column if not exists person_id uuid references public.work_time_people(id) on delete restrict;
create index if not exists work_time_entries_person_id_v1570 on public.work_time_entries (person_id);
alter table public.work_time_entries drop constraint if exists work_time_entries_one_person_v1570;
alter table public.work_time_entries add constraint work_time_entries_one_person_v1570 check (num_nonnulls(profile_id, person_id) <= 1);

alter table public.work_time_punches add column if not exists person_id uuid references public.work_time_people(id) on delete restrict;
create index if not exists work_time_punches_person_id_v1570 on public.work_time_punches (person_id);
alter table public.work_time_punches drop constraint if exists work_time_punches_one_person_v1570;
alter table public.work_time_punches add constraint work_time_punches_one_person_v1570 check (num_nonnulls(profile_id, person_id) <= 1);

alter table public.work_time_absences add column if not exists person_id uuid references public.work_time_people(id) on delete restrict;
create index if not exists work_time_absences_person_id_v1570 on public.work_time_absences (person_id);
alter table public.work_time_absences drop constraint if exists work_time_absences_one_person_v1570;
alter table public.work_time_absences add constraint work_time_absences_one_person_v1570 check (num_nonnulls(profile_id, person_id) <= 1);

alter table public.work_time_leave_limits add column if not exists person_id uuid references public.work_time_people(id) on delete restrict;
create index if not exists work_time_leave_limits_person_id_v1570 on public.work_time_leave_limits (person_id);
alter table public.work_time_leave_limits drop constraint if exists work_time_leave_limits_one_person_v1570;
alter table public.work_time_leave_limits add constraint work_time_leave_limits_one_person_v1570 check (num_nonnulls(profile_id, person_id) <= 1);

-- Wszystkie osoby w „Godzinach”: konta pracowników i administratora oraz aktywne osoby bez konta.
create or replace function private.work_time_people_v1570()
returns table (id uuid, profile_id uuid, person_id uuid, name text, role text, account boolean)
language sql stable set search_path = ''
as $fn$
  select p.id, p.id, null::uuid, coalesce(nullif(btrim(p.full_name), ''), p.email), p.role, true
    from public.profiles p where p.role in ('Pracownik', 'Administrator')
  union all
  select w.id, null::uuid, w.id, w.name, 'Pracownik', false
    from public.work_time_people w where w.archived_at is null;
$fn$;

create or replace function private.work_time_entry_json_v1562(p_entry public.work_time_entries)
returns jsonb language sql stable set search_path = ''
as $fn$
  select jsonb_build_object('id', p_entry.id, 'profile_id', coalesce(p_entry.profile_id, p_entry.person_id), 'person_name', p_entry.person_name,
    'work_date', p_entry.work_date, 'started_at', p_entry.started_at, 'ended_at', p_entry.ended_at,
    'start_source', p_entry.start_source, 'end_source', p_entry.end_source);
$fn$;

create or replace function private.work_time_absence_json_v1569(p_absence public.work_time_absences)
returns jsonb language sql stable set search_path = ''
as $fn$
  select jsonb_build_object('id', p_absence.id, 'profile_id', coalesce(p_absence.profile_id, p_absence.person_id), 'person_name', p_absence.person_name,
    'kind', p_absence.kind, 'date_from', p_absence.date_from, 'date_to', p_absence.date_to, 'note', p_absence.note);
$fn$;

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
        -- Dotyczy tylko pierwszego wejścia dnia: powrót o 15:00 i wyjście o 15:30 liczą się normalnie.
        v_outcome := 'repeat';
        v_result := jsonb_build_object('outcome', 'repeat', 'name', split_part(v_name, ' ', 1), 'at', v_entry.started_at, 'previous', 'start', 'early', true);
      elsif found then
        update public.work_time_entries e set ended_at = v_at, end_source = 'card', updated_at = now()
         where e.id = v_entry.id returning e.* into v_entry;
        v_outcome := 'end';
        select sum(private.work_time_counted_minutes_v1568(e.started_at, e.ended_at, e.start_source, e.end_source))::integer
          into v_day_minutes from public.work_time_entries e
         where coalesce(e.profile_id, e.person_id) = v_person and e.work_date = v_entry.work_date and e.cancelled_at is null and e.ended_at is not null;
      else
        insert into public.work_time_entries (profile_id, person_id, person_name, work_date, started_at, start_source)
        values (v_card.profile_id, v_card.person_id, v_name, (v_at at time zone 'Europe/Warsaw')::date, v_at, 'card')
        returning * into v_entry;
        v_outcome := 'start';
      end if;
      if v_outcome <> 'repeat' then
        v_result := jsonb_strip_nulls(jsonb_build_object('outcome', v_outcome, 'name', split_part(v_name, ' ', 1), 'at', v_at, 'day_minutes', v_day_minutes));
      end if;
    end if;
  end if;

  insert into public.work_time_punches (client_id, device_id, card_uid, profile_id, person_id, entry_id, punched_at, offline, outcome, result)
  values (p_client_id, v_device, v_uid, v_card.profile_id, v_card.person_id, v_entry.id, v_at, v_offline, v_outcome, v_result);
  return v_result;
end;
$fn$;

create or replace function public.admin_work_time_status_v1562()
returns jsonb language plpgsql stable security definer set search_path = ''
as $fn$
begin
  perform private.work_time_require_admin_v1562();
  return jsonb_build_object('at_work', (select count(distinct coalesce(e.profile_id, e.person_id)) from public.work_time_entries e
    where e.cancelled_at is null and e.ended_at is null and now() < private.work_time_open_until_v1562(e.work_date)));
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

create or replace function public.admin_work_time_save_entry_v1562(p_entry_id uuid, p_profile_id uuid, p_started_at timestamptz, p_ended_at timestamptz, p_reason text)
returns jsonb language plpgsql security definer set search_path = ''
as $fn$
declare
  v_before public.work_time_entries%rowtype;
  v_after public.work_time_entries%rowtype;
  v_profile uuid := p_profile_id; -- konto albo osoba bez konta (15.70)
  v_account uuid;
  v_person uuid;
  v_name text;
  v_admin text;
begin
  perform private.work_time_require_admin_v1562();
  if length(btrim(coalesce(p_reason, ''))) < 3 then raise exception 'Wpisz powód poprawki.' using errcode = '22023'; end if;
  if length(btrim(p_reason)) > 300 then raise exception 'Powód jest za długi.' using errcode = '22023'; end if;
  if p_started_at is null then raise exception 'Podaj godzinę rozpoczęcia.' using errcode = '22023'; end if;
  if p_entry_id is not null then
    select coalesce(e.profile_id, e.person_id) into v_profile from public.work_time_entries e where e.id = p_entry_id and e.cancelled_at is null;
    if not found then raise exception 'Nie znaleziono tego wpisu.' using errcode = 'P0002'; end if;
  end if;
  if v_profile is null then raise exception 'Wybierz pracownika.' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended('work_time:' || v_profile::text, 0));
  if p_entry_id is not null then
    select e.* into v_before from public.work_time_entries e where e.id = p_entry_id and e.cancelled_at is null for update;
    if not found then raise exception 'Nie znaleziono tego wpisu.' using errcode = 'P0002'; end if;
  end if;
  select w.profile_id, w.person_id, w.name into v_account, v_person, v_name from private.work_time_people_v1570() w where w.id = v_profile;
  if v_name is null then raise exception 'Nie znaleziono pracownika.' using errcode = 'P0002'; end if;
  if p_started_at > now() + interval '1 minute' or p_ended_at > now() + interval '1 minute' then
    raise exception 'Godzina nie może być z przyszłości.' using errcode = '22023';
  end if;
  if p_ended_at is null and now() >= private.work_time_open_until_v1562((p_started_at at time zone 'Europe/Warsaw')::date) then
    raise exception 'Podaj godzinę zakończenia.' using errcode = '22023';
  end if;
  if p_ended_at <= p_started_at then raise exception 'Koniec musi być po rozpoczęciu.' using errcode = '22023'; end if;
  if p_ended_at > p_started_at + interval '24 hours' then raise exception 'Wpis nie może być dłuższy niż 24 godziny.' using errcode = '22023'; end if;
  if exists (select 1 from public.work_time_entries e
     where coalesce(e.profile_id, e.person_id) = v_profile and e.cancelled_at is null and e.id is distinct from p_entry_id
       and e.started_at < coalesce(p_ended_at, 'infinity'::timestamptz)
       and coalesce(e.ended_at, case when now() < private.work_time_open_until_v1562(e.work_date) then 'infinity'::timestamptz else e.started_at + interval '1 minute' end) > p_started_at) then
    raise exception 'Te godziny nachodzą na inny wpis tej osoby.' using errcode = '22023';
  end if;
  select coalesce(nullif(btrim(p.full_name), ''), p.email, 'Administrator') into v_admin from public.profiles p where p.id = auth.uid();

  if p_entry_id is null then
    insert into public.work_time_entries (profile_id, person_id, person_name, work_date, started_at, ended_at, start_source, end_source)
    values (v_account, v_person, v_name, (p_started_at at time zone 'Europe/Warsaw')::date, p_started_at, p_ended_at, 'admin', case when p_ended_at is not null then 'admin' end)
    returning * into v_after;
  else
    update public.work_time_entries e set
      started_at = p_started_at, ended_at = p_ended_at, work_date = (p_started_at at time zone 'Europe/Warsaw')::date,
      start_source = case when e.started_at is distinct from p_started_at then 'admin' else e.start_source end,
      end_source = case when p_ended_at is null then null when e.ended_at is distinct from p_ended_at then 'admin' else e.end_source end,
      updated_at = now()
     where e.id = p_entry_id returning e.* into v_after;
  end if;
  insert into public.work_time_changes (entry_id, changed_by, changed_by_name, action, before, after, reason)
  values (v_after.id, auth.uid(), coalesce(v_admin, 'Administrator'), case when p_entry_id is null then 'add' else 'edit' end,
          case when p_entry_id is not null then private.work_time_entry_json_v1562(v_before) end,
          private.work_time_entry_json_v1562(v_after), btrim(p_reason));
  return private.work_time_entry_json_v1562(v_after);
end;
$fn$;

create or replace function public.admin_work_time_assign_card_v1562(p_profile_id uuid, p_card text)
returns jsonb language plpgsql security definer set search_path = ''
as $fn$
declare v_uid text := private.work_time_card_uid_v1562(p_card); v_account uuid; v_person uuid; v_name text; v_owner text; v_id uuid;
begin
  perform private.work_time_require_admin_v1562();
  if v_uid !~ '^[0-9A-Z]{4,40}$' then raise exception 'Nieprawidłowy numer breloka.' using errcode = '22023'; end if;
  select w.profile_id, w.person_id, w.name into v_account, v_person, v_name from private.work_time_people_v1570() w where w.id = p_profile_id;
  if v_name is null then raise exception 'Nie znaleziono pracownika.' using errcode = 'P0002'; end if;
  perform pg_advisory_xact_lock(hashtextextended('work_time_card:' || v_uid, 0));
  -- Brelok usuniętej osoby można przypisać od nowa.
  update public.work_time_cards c set revoked_at = now() where c.card_uid = v_uid and c.revoked_at is null and coalesce(c.profile_id, c.person_id) is null;
  select coalesce(p.full_name, w.name, c.person_name) into v_owner from public.work_time_cards c
    left join public.profiles p on p.id = c.profile_id left join public.work_time_people w on w.id = c.person_id
   where c.card_uid = v_uid and c.revoked_at is null;
  if found then raise exception 'Ten brelok ma już: %.', v_owner using errcode = '23505'; end if;
  insert into public.work_time_cards (profile_id, person_id, person_name, card_uid, created_by) values (v_account, v_person, v_name, v_uid, auth.uid()) returning id into v_id;
  return jsonb_build_object('id', v_id, 'tail', right(v_uid, 4));
end;
$fn$;

create or replace function public.admin_work_time_save_absence_v1569(p_absence_id uuid, p_profile_id uuid, p_kind text, p_from date, p_to date, p_note text default '')
returns jsonb language plpgsql security definer set search_path = ''
as $fn$
declare
  v_profile uuid := p_profile_id; -- konto albo osoba bez konta (15.70)
  v_account uuid;
  v_person uuid;
  v_name text;
  v_note text := btrim(coalesce(p_note, ''));
  v_other public.work_time_absences%rowtype;
  v_after public.work_time_absences%rowtype;
begin
  perform private.work_time_require_admin_v1562();
  if p_kind is null or p_kind not in ('vacation', 'sick', 'unpaid', 'time_off', 'other') then raise exception 'Wybierz rodzaj wolnego.' using errcode = '22023'; end if;
  if p_from is null or p_to is null then raise exception 'Podaj pierwszy i ostatni dzień.' using errcode = '22023'; end if;
  if p_to < p_from then raise exception 'Ostatni dzień nie może być przed pierwszym.' using errcode = '22023'; end if;
  if p_to - p_from > 366 or p_from < current_date - 731 or p_to > current_date + 731 then raise exception 'Sprawdź daty, zwłaszcza rok.' using errcode = '22023'; end if;
  if length(v_note) > 300 then raise exception 'Opis jest za długi.' using errcode = '22023'; end if;
  if p_kind = 'other' and length(v_note) < 3 then raise exception 'Wpisz, co to za nieobecność.' using errcode = '22023'; end if;
  if p_absence_id is not null then
    select coalesce(a.profile_id, a.person_id) into v_profile from public.work_time_absences a where a.id = p_absence_id and a.cancelled_at is null;
    if not found then raise exception 'Nie znaleziono tego wolnego.' using errcode = 'P0002'; end if;
  end if;
  if v_profile is null then raise exception 'Wybierz pracownika.' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended('work_time:' || v_profile::text, 0));
  select w.profile_id, w.person_id, w.name into v_account, v_person, v_name from private.work_time_people_v1570() w where w.id = v_profile;
  if v_name is null then raise exception 'Nie znaleziono pracownika.' using errcode = 'P0002'; end if;
  select a.* into v_other from public.work_time_absences a
   where coalesce(a.profile_id, a.person_id) = v_profile and a.cancelled_at is null and a.id is distinct from p_absence_id and a.date_from <= p_to and a.date_to >= p_from
   order by a.date_from limit 1;
  if found then
    raise exception 'Ta osoba ma już wolne w tych dniach: %–%.', to_char(v_other.date_from, 'DD.MM.YYYY'), to_char(v_other.date_to, 'DD.MM.YYYY') using errcode = '22023';
  end if;
  if p_absence_id is not null then
    update public.work_time_absences a set cancelled_at = now(), cancelled_by = auth.uid() where a.id = p_absence_id and a.cancelled_at is null;
    if not found then raise exception 'Nie znaleziono tego wolnego.' using errcode = 'P0002'; end if;
  end if;
  insert into public.work_time_absences (profile_id, person_id, person_name, kind, date_from, date_to, note, created_by)
  values (v_account, v_person, v_name, p_kind, p_from, p_to, v_note, auth.uid())
  returning * into v_after;
  return private.work_time_absence_json_v1569(v_after);
end;
$fn$;

create or replace function public.admin_work_time_leave_v1569(p_year integer)
returns jsonb language plpgsql stable security definer set search_path = ''
as $fn$
begin
  perform private.work_time_require_admin_v1562();
  if p_year is null or p_year not between 2020 and 2100 then raise exception 'Nieprawidłowy rok.' using errcode = '22023'; end if;
  return jsonb_build_object('year', p_year,
    'limits', coalesce((select jsonb_agg(jsonb_build_object('profile_id', coalesce(l.profile_id, l.person_id), 'year', l.year, 'carried', l.carried_days, 'days', l.year_days))
      from public.work_time_leave_limits l where coalesce(l.profile_id, l.person_id) is not null and l.year in (p_year - 1, p_year)), '[]'::jsonb),
    'absences', coalesce((select jsonb_agg(private.work_time_absence_json_v1569(a) order by a.date_from)
      from public.work_time_absences a
     where a.cancelled_at is null and a.date_from <= make_date(p_year, 12, 31) and a.date_to >= make_date(p_year - 1, 1, 1)), '[]'::jsonb));
end;
$fn$;

create or replace function public.admin_work_time_save_leave_v1569(p_profile_id uuid, p_year integer, p_carried integer, p_days integer)
returns jsonb language plpgsql security definer set search_path = ''
as $fn$
declare v_account uuid; v_person uuid; v_name text;
begin
  perform private.work_time_require_admin_v1562();
  if p_year is null or p_year not between 2020 and 2100 then raise exception 'Nieprawidłowy rok.' using errcode = '22023'; end if;
  if p_carried is null or p_carried not between 0 and 99 then raise exception 'Zaległy urlop: wpisz liczbę dni od 0 do 99.' using errcode = '22023'; end if;
  if p_days is null or p_days not between 0 and 60 then raise exception 'Urlop na ten rok: wpisz liczbę dni od 0 do 60.' using errcode = '22023'; end if;
  select w.profile_id, w.person_id, w.name into v_account, v_person, v_name from private.work_time_people_v1570() w where w.id = p_profile_id;
  if v_name is null then raise exception 'Nie znaleziono pracownika.' using errcode = 'P0002'; end if;
  perform pg_advisory_xact_lock(hashtextextended('work_time:' || p_profile_id::text, 0));
  update public.work_time_leave_limits l set carried_days = p_carried, year_days = p_days, person_name = v_name, updated_at = now(), updated_by = auth.uid()
   where coalesce(l.profile_id, l.person_id) = p_profile_id and l.year = p_year;
  if not found then
    insert into public.work_time_leave_limits (profile_id, person_id, person_name, year, carried_days, year_days, updated_by)
    values (v_account, v_person, v_name, p_year, p_carried, p_days, auth.uid());
  end if;
  return jsonb_build_object('profile_id', p_profile_id, 'year', p_year, 'carried', p_carried, 'days', p_days);
end;
$fn$;

-- Dodanie osoby bez konta albo poprawka nazwiska.
create or replace function public.admin_work_time_save_person_v1570(p_person_id uuid, p_name text)
returns jsonb language plpgsql security definer set search_path = ''
as $fn$
declare v_name text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')); v_id uuid;
begin
  perform private.work_time_require_admin_v1562();
  if length(v_name) < 3 or length(v_name) > 80 then raise exception 'Wpisz imię i nazwisko.' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended('work_time_people', 0));
  if exists (select 1 from private.work_time_people_v1570() w where lower(btrim(w.name)) = lower(v_name) and w.id is distinct from p_person_id) then
    raise exception 'Osoba o tym imieniu i nazwisku już jest na liście.' using errcode = '23505';
  end if;
  if p_person_id is null then
    insert into public.work_time_people (name, created_by) values (v_name, auth.uid()) returning id into v_id;
  else
    update public.work_time_people w set name = v_name where w.id = p_person_id and w.archived_at is null returning w.id into v_id;
    if v_id is null then raise exception 'Nie znaleziono tej osoby.' using errcode = 'P0002'; end if;
    -- Nazwisko przy zapisanych godzinach zostaje spójne, gdy osoba kiedyś zniknie z listy.
    update public.work_time_cards c set person_name = v_name where c.person_id = v_id;
    update public.work_time_entries e set person_name = v_name where e.person_id = v_id;
    update public.work_time_absences a set person_name = v_name where a.person_id = v_id;
    update public.work_time_leave_limits l set person_name = v_name where l.person_id = v_id;
  end if;
  return jsonb_build_object('id', v_id, 'name', v_name);
end;
$fn$;

-- Usunięcie z listy: brelok przestaje działać, godziny i dni wolne zostają.
create or replace function public.admin_work_time_archive_person_v1570(p_person_id uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $fn$
begin
  perform private.work_time_require_admin_v1562();
  update public.work_time_people w set archived_at = now() where w.id = p_person_id and w.archived_at is null;
  if not found then raise exception 'Nie znaleziono tej osoby.' using errcode = 'P0002'; end if;
  update public.work_time_cards c set revoked_at = now() where c.person_id = p_person_id and c.revoked_at is null;
  return jsonb_build_object('id', p_person_id, 'archived', true);
end;
$fn$;

-- Osoba dostała konto w WAWIS: wszystko, co zapisano, przechodzi na konto, a osoba bez konta znika z listy.
create or replace function public.admin_work_time_link_person_v1570(p_person_id uuid, p_profile_id uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $fn$
declare v_name text; v_day date;
begin
  perform private.work_time_require_admin_v1562();
  perform pg_advisory_xact_lock(hashtextextended('work_time_people', 0));
  perform 1 from public.work_time_people w where w.id = p_person_id and w.archived_at is null for update;
  if not found then raise exception 'Nie znaleziono tej osoby.' using errcode = 'P0002'; end if;
  select w.name into v_name from private.work_time_people_v1570() w where w.id = p_profile_id and w.account;
  if v_name is null then raise exception 'Wybierz konto pracownika.' using errcode = '22023'; end if;
  -- Kolejność blokad jak przy odbiciu: najpierw brelok, potem osoba.
  perform 1 from public.work_time_cards c where c.person_id = p_person_id for update;
  perform pg_advisory_xact_lock(hashtextextended('work_time:' || least(p_person_id::text, p_profile_id::text), 0));
  perform pg_advisory_xact_lock(hashtextextended('work_time:' || greatest(p_person_id::text, p_profile_id::text), 0));

  -- Godziny albo wolne w tym samym czasie oznaczają zwykle pomyłkę w wyborze konta — nic nie mieszamy.
  select a.work_date into v_day from public.work_time_entries a join public.work_time_entries b on b.profile_id = p_profile_id and b.cancelled_at is null
   where a.person_id = p_person_id and a.cancelled_at is null
     and a.started_at < coalesce(b.ended_at, case when now() < private.work_time_open_until_v1562(b.work_date) then 'infinity'::timestamptz else b.started_at + interval '1 minute' end)
     and b.started_at < coalesce(a.ended_at, case when now() < private.work_time_open_until_v1562(a.work_date) then 'infinity'::timestamptz else a.started_at + interval '1 minute' end)
   order by a.started_at limit 1;
  if found then raise exception '% ma na koncie własne godziny z tego samego czasu (%). Sprawdź, czy to właściwe konto.', v_name, to_char(v_day, 'DD.MM.YYYY') using errcode = '22023'; end if;
  select greatest(a.date_from, b.date_from) into v_day from public.work_time_absences a join public.work_time_absences b on b.profile_id = p_profile_id and b.cancelled_at is null
   where a.person_id = p_person_id and a.cancelled_at is null and a.date_from <= b.date_to and a.date_to >= b.date_from
   order by 1 limit 1;
  if found then raise exception '% ma na koncie wolne w tych samych dniach (%). Sprawdź, czy to właściwe konto.', v_name, to_char(v_day, 'DD.MM.YYYY') using errcode = '22023'; end if;

  update public.work_time_cards c set profile_id = p_profile_id, person_id = null, person_name = v_name where c.person_id = p_person_id;
  update public.work_time_entries e set profile_id = p_profile_id, person_id = null, person_name = v_name where e.person_id = p_person_id;
  update public.work_time_punches p set profile_id = p_profile_id, person_id = null where p.person_id = p_person_id;
  update public.work_time_absences a set profile_id = p_profile_id, person_id = null, person_name = v_name where a.person_id = p_person_id;
  -- Limit urlopu wpisany w obu miejscach na ten sam rok: zostaje nowszy.
  delete from public.work_time_leave_limits l using public.work_time_leave_limits o
   where o.year = l.year and ((l.person_id = p_person_id and o.profile_id = p_profile_id and l.updated_at < o.updated_at)
      or (l.profile_id = p_profile_id and o.person_id = p_person_id and l.updated_at <= o.updated_at));
  update public.work_time_leave_limits l set profile_id = p_profile_id, person_id = null, person_name = v_name where l.person_id = p_person_id;
  update public.work_time_people w set archived_at = now() where w.id = p_person_id;
  return jsonb_build_object('id', p_profile_id, 'name', v_name);
end;
$fn$;

revoke all on function private.work_time_people_v1570() from public, anon, authenticated, service_role;
revoke all on function public.admin_work_time_save_person_v1570(uuid, text) from public, anon, authenticated, service_role;
revoke all on function public.admin_work_time_archive_person_v1570(uuid) from public, anon, authenticated, service_role;
revoke all on function public.admin_work_time_link_person_v1570(uuid, uuid) from public, anon, authenticated, service_role;
grant execute on function public.admin_work_time_save_person_v1570(uuid, text) to authenticated;
grant execute on function public.admin_work_time_archive_person_v1570(uuid) to authenticated;
grant execute on function public.admin_work_time_link_person_v1570(uuid, uuid) to authenticated;
