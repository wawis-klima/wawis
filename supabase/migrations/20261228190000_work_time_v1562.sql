-- WAWIS 15.62 — rejestrator godzin pracy (właściciel 28.12.2026: „przychodzą, przykładają kartę, żeby odbijały się godziny”;
-- „dostęp mam tylko ja, jako administrator. Pracownicy, u nich się nic nie zmienia”).
-- Pięć nowych tabel. Nikt nie czyta ani nie zapisuje ich wprost: administrator przez funkcje admin_work_time_*,
-- iPad przy wejściu przez funkcję serwera time-clock (klucz urządzenia, bez konta i hasła).
-- Istniejących tabel, danych i uprawnień ta migracja nie zmienia.
-- Wycofanie: docs/work-time-rollback-v1562.sql.

create table if not exists public.work_time_devices (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 60),
  key_hash text not null unique,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  last_seen_at timestamptz,
  revoked_at timestamptz
);

create table if not exists public.work_time_cards (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete set null,
  person_name text not null,
  card_uid text not null check (card_uid ~ '^[0-9A-Z]{4,40}$'),
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  revoked_at timestamptz
);
create unique index if not exists work_time_cards_active_uid_v1562 on public.work_time_cards (card_uid) where revoked_at is null;
create index if not exists work_time_cards_profile_v1562 on public.work_time_cards (profile_id);

create table if not exists public.work_time_entries (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete set null,
  person_name text not null,
  work_date date not null,
  started_at timestamptz not null,
  ended_at timestamptz,
  start_source text not null default 'card' check (start_source in ('card', 'admin')),
  end_source text check (end_source in ('card', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  cancelled_at timestamptz,
  constraint work_time_entries_order_v1562 check (ended_at is null or (ended_at > started_at and ended_at <= started_at + interval '24 hours'))
);
create index if not exists work_time_entries_date_v1562 on public.work_time_entries (work_date, profile_id) where cancelled_at is null;
create index if not exists work_time_entries_person_v1562 on public.work_time_entries (profile_id, started_at desc) where cancelled_at is null;

create table if not exists public.work_time_punches (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null unique,
  device_id uuid references public.work_time_devices(id) on delete set null,
  card_uid text not null,
  profile_id uuid references public.profiles(id) on delete set null,
  entry_id uuid references public.work_time_entries(id) on delete set null,
  punched_at timestamptz not null,
  received_at timestamptz not null default now(),
  offline boolean not null default false,
  outcome text not null check (outcome in ('start', 'end', 'repeat', 'covered', 'unknown')),
  result jsonb not null default '{}'::jsonb
);
create index if not exists work_time_punches_person_v1562 on public.work_time_punches (profile_id, punched_at desc);
create index if not exists work_time_punches_unknown_v1562 on public.work_time_punches (received_at desc) where outcome = 'unknown';
create index if not exists work_time_punches_device_v1562 on public.work_time_punches (device_id);
create index if not exists work_time_punches_entry_v1562 on public.work_time_punches (entry_id);

create table if not exists public.work_time_changes (
  id bigint generated always as identity primary key,
  entry_id uuid not null references public.work_time_entries(id) on delete cascade,
  changed_at timestamptz not null default now(),
  changed_by uuid references public.profiles(id) on delete set null,
  changed_by_name text not null default '',
  action text not null check (action in ('add', 'edit', 'cancel')),
  before jsonb,
  after jsonb,
  reason text not null check (length(btrim(reason)) between 3 and 300)
);
create index if not exists work_time_changes_entry_v1562 on public.work_time_changes (entry_id, changed_at);

comment on table public.work_time_devices is '15.62: urządzenia przy wejściu (iPad). Zapisany jest tylko skrót klucza; odłączenie = revoked_at.';
comment on table public.work_time_cards is '15.62: breloki pracowników. Jeden aktywny brelok = jedna osoba; wycofane zostają w historii.';
comment on table public.work_time_entries is '15.62: godziny pracy (od–do). Usunięcie przez administratora = cancelled_at, nigdy kasowanie.';
comment on table public.work_time_punches is '15.62: surowy dziennik odbić z iPada; client_id chroni przed podwójnym zapisem.';
comment on table public.work_time_changes is '15.62: ślad ręcznych poprawek administratora (kto, kiedy, było, jest, powód).';

-- Żaden telefon ani komputer nie czyta tych tabel wprost: wyłącznie funkcje poniżej (administrator) i funkcja serwera (odbicia).
alter table public.work_time_devices enable row level security;
alter table public.work_time_cards enable row level security;
alter table public.work_time_entries enable row level security;
alter table public.work_time_punches enable row level security;
alter table public.work_time_changes enable row level security;
revoke all on table public.work_time_devices from public, anon, authenticated;
revoke all on table public.work_time_cards from public, anon, authenticated;
revoke all on table public.work_time_entries from public, anon, authenticated;
revoke all on table public.work_time_punches from public, anon, authenticated;
revoke all on table public.work_time_changes from public, anon, authenticated;
grant select on table public.work_time_devices to service_role;
grant select on table public.work_time_cards to service_role;
grant select on table public.work_time_entries to service_role;
grant select on table public.work_time_punches to service_role;
grant select on table public.work_time_changes to service_role;
revoke all on sequence public.work_time_changes_id_seq from public, anon, authenticated;

create or replace function private.work_time_key_hash_v1562(p_key text)
returns text language sql immutable set search_path = ''
as $fn$ select encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex'); $fn$;

create or replace function private.work_time_card_uid_v1562(p_value text)
returns text language sql immutable set search_path = ''
as $fn$ select upper(regexp_replace(coalesce(p_value, ''), '[^0-9A-Za-z]', '', 'g')); $fn$;

-- Dzień pracy zamykamy najpóźniej o 5:00 następnego ranka. Dzięki temu ktoś, kto zapomniał odbić się rano i odbił dopiero
-- wyjście, następnego dnia o 7:00 zaczyna normalnie — zamiast odwrócić „start” i „koniec” we wszystkich kolejnych dniach.
create or replace function private.work_time_open_until_v1562(p_work_date date)
returns timestamptz language sql stable set search_path = ''
as $fn$ select ((p_work_date + 1) + time '05:00') at time zone 'Europe/Warsaw'; $fn$;

create or replace function private.work_time_entry_json_v1562(p_entry public.work_time_entries)
returns jsonb language sql stable set search_path = ''
as $fn$
  select jsonb_build_object('id', p_entry.id, 'profile_id', p_entry.profile_id, 'person_name', p_entry.person_name,
    'work_date', p_entry.work_date, 'started_at', p_entry.started_at, 'ended_at', p_entry.ended_at,
    'start_source', p_entry.start_source, 'end_source', p_entry.end_source);
$fn$;

create or replace function private.work_time_require_admin_v1562()
returns void language plpgsql stable security definer set search_path = ''
as $fn$
begin
  if not public.current_user_is_admin() then
    raise exception 'Godziny pracy widzi tylko administrator.' using errcode = '42501';
  end if;
end;
$fn$;

-- Klucz iPada → urządzenie. Odłączony albo nieznany klucz niczego nie odczyta i nie zapisze.
create or replace function private.work_time_device_v1562(p_key text)
returns uuid language plpgsql security definer set search_path = ''
as $fn$
declare v_id uuid;
begin
  if length(coalesce(p_key, '')) < 48 then
    raise exception 'To urządzenie nie jest rejestratorem.' using errcode = '28000';
  end if;
  update public.work_time_devices d set last_seen_at = now()
   where d.key_hash = private.work_time_key_hash_v1562(p_key) and d.revoked_at is null
  returning d.id into v_id;
  if v_id is null then
    raise exception 'To urządzenie nie jest rejestratorem.' using errcode = '28000';
  end if;
  return v_id;
end;
$fn$;

-- Stan dla iPada: czas serwera i imiona do wyświetlenia bez internetu. Numery breloków tylko jako skróty.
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
        'name', split_part(btrim(coalesce(p.full_name, c.person_name)), ' ', 1)))
      from public.work_time_cards c left join public.profiles p on p.id = c.profile_id
     where c.revoked_at is null and c.profile_id is not null), '[]'::jsonb),
    'device_id', v_device);
end;
$fn$;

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
      if found then
        update public.work_time_entries e set ended_at = v_at, end_source = 'card', updated_at = now()
         where e.id = v_entry.id returning e.* into v_entry;
        v_outcome := 'end';
        select sum(floor(extract(epoch from date_trunc('minute', e.ended_at)) / 60) - floor(extract(epoch from date_trunc('minute', e.started_at)) / 60))::integer
          into v_day_minutes from public.work_time_entries e
         where e.profile_id = v_card.profile_id and e.work_date = v_entry.work_date and e.cancelled_at is null and e.ended_at is not null;
      else
        insert into public.work_time_entries (profile_id, person_name, work_date, started_at, start_source)
        values (v_card.profile_id, v_name, (v_at at time zone 'Europe/Warsaw')::date, v_at, 'card')
        returning * into v_entry;
        v_outcome := 'start';
      end if;
      v_result := jsonb_strip_nulls(jsonb_build_object('outcome', v_outcome, 'name', split_part(v_name, ' ', 1), 'at', v_at, 'day_minutes', v_day_minutes));
    end if;
  end if;

  insert into public.work_time_punches (client_id, device_id, card_uid, profile_id, entry_id, punched_at, offline, outcome, result)
  values (p_client_id, v_device, v_uid, v_card.profile_id, v_entry.id, v_at, v_offline, v_outcome, v_result);
  return v_result;
end;
$fn$;

-- Liczba przy zegarze: ile osób jest teraz w pracy.
create or replace function public.admin_work_time_status_v1562()
returns jsonb language plpgsql stable security definer set search_path = ''
as $fn$
begin
  perform private.work_time_require_admin_v1562();
  return jsonb_build_object('at_work', (select count(distinct e.profile_id) from public.work_time_entries e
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

-- Dodanie albo poprawka godzin. Zawsze z powodem i śladem.
create or replace function public.admin_work_time_save_entry_v1562(p_entry_id uuid, p_profile_id uuid, p_started_at timestamptz, p_ended_at timestamptz, p_reason text)
returns jsonb language plpgsql security definer set search_path = ''
as $fn$
declare
  v_before public.work_time_entries%rowtype;
  v_after public.work_time_entries%rowtype;
  v_profile uuid := p_profile_id;
  v_name text;
  v_admin text;
begin
  perform private.work_time_require_admin_v1562();
  if length(btrim(coalesce(p_reason, ''))) < 3 then raise exception 'Wpisz powód poprawki.' using errcode = '22023'; end if;
  if length(btrim(p_reason)) > 300 then raise exception 'Powód jest za długi.' using errcode = '22023'; end if;
  if p_started_at is null then raise exception 'Podaj godzinę rozpoczęcia.' using errcode = '22023'; end if;
  if p_entry_id is not null then
    select e.profile_id into v_profile from public.work_time_entries e where e.id = p_entry_id and e.cancelled_at is null;
    if not found then raise exception 'Nie znaleziono tego wpisu.' using errcode = 'P0002'; end if;
  end if;
  if v_profile is null then raise exception 'Wybierz pracownika.' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended('work_time:' || v_profile::text, 0));
  if p_entry_id is not null then
    select e.* into v_before from public.work_time_entries e where e.id = p_entry_id and e.cancelled_at is null for update;
    if not found then raise exception 'Nie znaleziono tego wpisu.' using errcode = 'P0002'; end if;
  end if;
  select coalesce(nullif(btrim(p.full_name), ''), p.email) into v_name from public.profiles p where p.id = v_profile and p.role in ('Pracownik', 'Administrator');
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
     where e.profile_id = v_profile and e.cancelled_at is null and e.id is distinct from p_entry_id
       and e.started_at < coalesce(p_ended_at, 'infinity'::timestamptz)
       and coalesce(e.ended_at, case when now() < private.work_time_open_until_v1562(e.work_date) then 'infinity'::timestamptz else e.started_at + interval '1 minute' end) > p_started_at) then
    raise exception 'Te godziny nachodzą na inny wpis tej osoby.' using errcode = '22023';
  end if;
  select coalesce(nullif(btrim(p.full_name), ''), p.email, 'Administrator') into v_admin from public.profiles p where p.id = auth.uid();

  if p_entry_id is null then
    insert into public.work_time_entries (profile_id, person_name, work_date, started_at, ended_at, start_source, end_source)
    values (v_profile, v_name, (p_started_at at time zone 'Europe/Warsaw')::date, p_started_at, p_ended_at, 'admin', case when p_ended_at is not null then 'admin' end)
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

create or replace function public.admin_work_time_cancel_entry_v1562(p_entry_id uuid, p_reason text)
returns jsonb language plpgsql security definer set search_path = ''
as $fn$
declare v_entry public.work_time_entries%rowtype; v_admin text;
begin
  perform private.work_time_require_admin_v1562();
  if length(btrim(coalesce(p_reason, ''))) < 3 then raise exception 'Wpisz powód poprawki.' using errcode = '22023'; end if;
  if length(btrim(p_reason)) > 300 then raise exception 'Powód jest za długi.' using errcode = '22023'; end if;
  select e.* into v_entry from public.work_time_entries e where e.id = p_entry_id and e.cancelled_at is null for update;
  if not found then raise exception 'Nie znaleziono tego wpisu.' using errcode = 'P0002'; end if;
  update public.work_time_entries e set cancelled_at = now(), updated_at = now() where e.id = p_entry_id;
  select coalesce(nullif(btrim(p.full_name), ''), p.email, 'Administrator') into v_admin from public.profiles p where p.id = auth.uid();
  insert into public.work_time_changes (entry_id, changed_by, changed_by_name, action, before, reason)
  values (p_entry_id, auth.uid(), coalesce(v_admin, 'Administrator'), 'cancel', private.work_time_entry_json_v1562(v_entry), btrim(p_reason));
  return jsonb_build_object('id', p_entry_id, 'cancelled', true);
end;
$fn$;

create or replace function public.admin_work_time_assign_card_v1562(p_profile_id uuid, p_card text)
returns jsonb language plpgsql security definer set search_path = ''
as $fn$
declare v_uid text := private.work_time_card_uid_v1562(p_card); v_name text; v_owner text; v_id uuid;
begin
  perform private.work_time_require_admin_v1562();
  if v_uid !~ '^[0-9A-Z]{4,40}$' then raise exception 'Nieprawidłowy numer breloka.' using errcode = '22023'; end if;
  select coalesce(nullif(btrim(p.full_name), ''), p.email) into v_name from public.profiles p where p.id = p_profile_id and p.role in ('Pracownik', 'Administrator');
  if v_name is null then raise exception 'Nie znaleziono pracownika.' using errcode = 'P0002'; end if;
  perform pg_advisory_xact_lock(hashtextextended('work_time_card:' || v_uid, 0));
  -- Brelok usuniętej osoby można przypisać od nowa.
  update public.work_time_cards c set revoked_at = now() where c.card_uid = v_uid and c.revoked_at is null and c.profile_id is null;
  select coalesce(p.full_name, c.person_name) into v_owner from public.work_time_cards c left join public.profiles p on p.id = c.profile_id
   where c.card_uid = v_uid and c.revoked_at is null;
  if found then raise exception 'Ten brelok ma już: %.', v_owner using errcode = '23505'; end if;
  insert into public.work_time_cards (profile_id, person_name, card_uid, created_by) values (p_profile_id, v_name, v_uid, auth.uid()) returning id into v_id;
  return jsonb_build_object('id', v_id, 'tail', right(v_uid, 4));
end;
$fn$;

create or replace function public.admin_work_time_revoke_card_v1562(p_card_id uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $fn$
begin
  perform private.work_time_require_admin_v1562();
  update public.work_time_cards c set revoked_at = now() where c.id = p_card_id and c.revoked_at is null;
  if not found then raise exception 'Nie znaleziono tego breloka.' using errcode = 'P0002'; end if;
  return jsonb_build_object('id', p_card_id, 'revoked', true);
end;
$fn$;

-- Klucz urządzenia pokazujemy raz, w odpowiedzi; w bazie zostaje tylko jego skrót.
create or replace function public.admin_work_time_create_device_v1562(p_name text)
returns jsonb language plpgsql security definer set search_path = ''
as $fn$
declare v_key text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''); v_id uuid; v_name text := left(coalesce(nullif(btrim(p_name), ''), 'iPad przy wejściu'), 60);
begin
  perform private.work_time_require_admin_v1562();
  if (select count(*) from public.work_time_devices d where d.revoked_at is null) >= 5 then
    raise exception 'Jest już 5 rejestratorów. Najpierw odłącz nieużywany.' using errcode = '22023';
  end if;
  insert into public.work_time_devices (name, key_hash, created_by) values (v_name, private.work_time_key_hash_v1562(v_key), auth.uid()) returning id into v_id;
  return jsonb_build_object('id', v_id, 'name', v_name, 'key', v_key);
end;
$fn$;

create or replace function public.admin_work_time_revoke_device_v1562(p_device_id uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $fn$
begin
  perform private.work_time_require_admin_v1562();
  update public.work_time_devices d set revoked_at = now() where d.id = p_device_id and d.revoked_at is null;
  if not found then raise exception 'Nie znaleziono tego rejestratora.' using errcode = 'P0002'; end if;
  return jsonb_build_object('id', p_device_id, 'revoked', true);
end;
$fn$;

do $do$
declare v_fn record;
begin
  for v_fn in select p.oid::regprocedure::text as sig, n.nspname, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
               where n.nspname in ('public', 'private') and p.proname like '%work_time%\_v1562' loop
    execute format('revoke all on function %s from public, anon, authenticated, service_role', v_fn.sig);
    if v_fn.nspname = 'public' and v_fn.proname like 'admin\_%' then
      execute format('grant execute on function %s to authenticated', v_fn.sig);
    elsif v_fn.nspname = 'public' then
      execute format('grant execute on function %s to service_role', v_fn.sig);
    end if;
  end loop;
end
$do$;
