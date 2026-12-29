-- WAWIS 15.69 — dni wolne pracowników (właściciel 29.12.2026: urlop, chorobowe, święta i nadgodziny — „jak najbardziej możemy zrobić”).
-- Oraz limit urlopu na rok („ile mu zostało z zeszłego roku urlopu i ile ma dni urlopu na dany rok”).
-- Dwie nowe tabele, niedostępne wprost dla nikogo; cztery nowe funkcje administratora (dni wolne: zapis i usunięcie; urlopy:
-- odczyt roku i zapis limitu) oraz dwie dodatkowe informacje w odczycie „Godzin” (dni wolne i pierwszy dzień pracownika). Istniejące tabele, godziny,
-- odbicia i uprawnienia bez zmian. Święta i norma liczą się w aplikacji. Wycofanie: docs/work-time-rollback-v1569.sql.

create table if not exists public.work_time_absences (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete set null,
  person_name text not null,
  kind text not null check (kind in ('vacation', 'sick', 'unpaid', 'time_off', 'other')),
  date_from date not null,
  date_to date not null,
  note text not null default '' check (length(note) <= 300),
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  cancelled_at timestamptz,
  cancelled_by uuid references public.profiles(id) on delete set null,
  constraint work_time_absences_order_v1569 check (date_to >= date_from and date_to - date_from <= 366)
);
create index if not exists work_time_absences_date_v1569 on public.work_time_absences (date_from, date_to) where cancelled_at is null;
create index if not exists work_time_absences_profile_v1569 on public.work_time_absences (profile_id);
create index if not exists work_time_absences_created_by_v1569 on public.work_time_absences (created_by);
create index if not exists work_time_absences_cancelled_by_v1569 on public.work_time_absences (cancelled_by);
comment on table public.work_time_absences is '15.69: dni wolne pracowników (urlop, chorobowe…). Poprawka i usunięcie = cancelled_at i nowy wpis, nigdy kasowanie.';
alter table public.work_time_absences enable row level security;
revoke all on table public.work_time_absences from public, anon, authenticated;
grant select on table public.work_time_absences to service_role;

create table if not exists public.work_time_leave_limits (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete set null,
  person_name text not null,
  year integer not null check (year between 2020 and 2100),
  carried_days integer not null check (carried_days between 0 and 99),
  year_days integer not null check (year_days between 0 and 60),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null,
  constraint work_time_leave_limits_person_year_v1569 unique (profile_id, year)
);
create index if not exists work_time_leave_limits_updated_by_v1569 on public.work_time_leave_limits (updated_by);
comment on table public.work_time_leave_limits is '15.69: limit urlopu pracownika na rok: zaległe dni z poprzedniego roku i dni na dany rok. Wykorzystane dni liczy aplikacja z work_time_absences.';
alter table public.work_time_leave_limits enable row level security;
revoke all on table public.work_time_leave_limits from public, anon, authenticated;
grant select on table public.work_time_leave_limits to service_role;

create or replace function private.work_time_absence_json_v1569(p_absence public.work_time_absences)
returns jsonb language sql stable set search_path = ''
as $fn$
  select jsonb_build_object('id', p_absence.id, 'profile_id', p_absence.profile_id, 'person_name', p_absence.person_name,
    'kind', p_absence.kind, 'date_from', p_absence.date_from, 'date_to', p_absence.date_to, 'note', p_absence.note);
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
        -- 15.69: pierwszy dzień z godzinami albo wolnym — od niego liczy się norma (nowy pracownik nie ma zaległości)
        'since', least((select min(e.work_date) from public.work_time_entries e where e.profile_id = p.id and e.cancelled_at is null),
                       (select min(a.date_from) from public.work_time_absences a where a.profile_id = p.id and a.cancelled_at is null)),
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

-- Dodanie albo poprawka wolnego. Poprawka zamyka stary wpis i dodaje nowy, więc zostaje ślad, co było wcześniej.
create or replace function public.admin_work_time_save_absence_v1569(p_absence_id uuid, p_profile_id uuid, p_kind text, p_from date, p_to date, p_note text default '')
returns jsonb language plpgsql security definer set search_path = ''
as $fn$
declare
  v_profile uuid := p_profile_id;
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
    select a.profile_id into v_profile from public.work_time_absences a where a.id = p_absence_id and a.cancelled_at is null;
    if not found then raise exception 'Nie znaleziono tego wolnego.' using errcode = 'P0002'; end if;
  end if;
  if v_profile is null then raise exception 'Wybierz pracownika.' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended('work_time:' || v_profile::text, 0));
  select coalesce(nullif(btrim(p.full_name), ''), p.email) into v_name from public.profiles p where p.id = v_profile and p.role in ('Pracownik', 'Administrator');
  if v_name is null then raise exception 'Nie znaleziono pracownika.' using errcode = 'P0002'; end if;
  select a.* into v_other from public.work_time_absences a
   where a.profile_id = v_profile and a.cancelled_at is null and a.id is distinct from p_absence_id and a.date_from <= p_to and a.date_to >= p_from
   order by a.date_from limit 1;
  if found then
    raise exception 'Ta osoba ma już wolne w tych dniach: %–%.', to_char(v_other.date_from, 'DD.MM.YYYY'), to_char(v_other.date_to, 'DD.MM.YYYY') using errcode = '22023';
  end if;
  if p_absence_id is not null then
    update public.work_time_absences a set cancelled_at = now(), cancelled_by = auth.uid() where a.id = p_absence_id and a.cancelled_at is null;
    if not found then raise exception 'Nie znaleziono tego wolnego.' using errcode = 'P0002'; end if;
  end if;
  insert into public.work_time_absences (profile_id, person_name, kind, date_from, date_to, note, created_by)
  values (v_profile, v_name, p_kind, p_from, p_to, v_note, auth.uid())
  returning * into v_after;
  return private.work_time_absence_json_v1569(v_after);
end;
$fn$;

create or replace function public.admin_work_time_cancel_absence_v1569(p_absence_id uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $fn$
begin
  perform private.work_time_require_admin_v1562();
  update public.work_time_absences a set cancelled_at = now(), cancelled_by = auth.uid() where a.id = p_absence_id and a.cancelled_at is null;
  if not found then raise exception 'Nie znaleziono tego wolnego.' using errcode = 'P0002'; end if;
  return jsonb_build_object('id', p_absence_id, 'cancelled', true);
end;
$fn$;

-- Urlopy: limity wybranego i poprzedniego roku (podpowiedź, ile przeszło) oraz dni wolne z obu lat.
create or replace function public.admin_work_time_leave_v1569(p_year integer)
returns jsonb language plpgsql stable security definer set search_path = ''
as $fn$
begin
  perform private.work_time_require_admin_v1562();
  if p_year is null or p_year not between 2020 and 2100 then raise exception 'Nieprawidłowy rok.' using errcode = '22023'; end if;
  return jsonb_build_object('year', p_year,
    'limits', coalesce((select jsonb_agg(jsonb_build_object('profile_id', l.profile_id, 'year', l.year, 'carried', l.carried_days, 'days', l.year_days))
      from public.work_time_leave_limits l where l.profile_id is not null and l.year in (p_year - 1, p_year)), '[]'::jsonb),
    'absences', coalesce((select jsonb_agg(private.work_time_absence_json_v1569(a) order by a.date_from)
      from public.work_time_absences a
     where a.cancelled_at is null and a.date_from <= make_date(p_year, 12, 31) and a.date_to >= make_date(p_year - 1, 1, 1)), '[]'::jsonb));
end;
$fn$;

create or replace function public.admin_work_time_save_leave_v1569(p_profile_id uuid, p_year integer, p_carried integer, p_days integer)
returns jsonb language plpgsql security definer set search_path = ''
as $fn$
declare v_name text;
begin
  perform private.work_time_require_admin_v1562();
  if p_year is null or p_year not between 2020 and 2100 then raise exception 'Nieprawidłowy rok.' using errcode = '22023'; end if;
  if p_carried is null or p_carried not between 0 and 99 then raise exception 'Zaległy urlop: wpisz liczbę dni od 0 do 99.' using errcode = '22023'; end if;
  if p_days is null or p_days not between 0 and 60 then raise exception 'Urlop na ten rok: wpisz liczbę dni od 0 do 60.' using errcode = '22023'; end if;
  select coalesce(nullif(btrim(p.full_name), ''), p.email) into v_name from public.profiles p where p.id = p_profile_id and p.role in ('Pracownik', 'Administrator');
  if v_name is null then raise exception 'Nie znaleziono pracownika.' using errcode = 'P0002'; end if;
  insert into public.work_time_leave_limits as l (profile_id, person_name, year, carried_days, year_days, updated_by)
  values (p_profile_id, v_name, p_year, p_carried, p_days, auth.uid())
  on conflict on constraint work_time_leave_limits_person_year_v1569
  do update set carried_days = excluded.carried_days, year_days = excluded.year_days, person_name = excluded.person_name, updated_at = now(), updated_by = excluded.updated_by;
  return jsonb_build_object('profile_id', p_profile_id, 'year', p_year, 'carried', p_carried, 'days', p_days);
end;
$fn$;

revoke all on function public.admin_work_time_leave_v1569(integer) from public, anon, authenticated, service_role;
revoke all on function public.admin_work_time_save_leave_v1569(uuid, integer, integer, integer) from public, anon, authenticated, service_role;
grant execute on function public.admin_work_time_leave_v1569(integer) to authenticated;
grant execute on function public.admin_work_time_save_leave_v1569(uuid, integer, integer, integer) to authenticated;
revoke all on function private.work_time_absence_json_v1569(public.work_time_absences) from public, anon, authenticated, service_role;
revoke all on function public.admin_work_time_save_absence_v1569(uuid, uuid, text, date, date, text) from public, anon, authenticated, service_role;
revoke all on function public.admin_work_time_cancel_absence_v1569(uuid) from public, anon, authenticated, service_role;
grant execute on function public.admin_work_time_save_absence_v1569(uuid, uuid, text, date, date, text) to authenticated;
grant execute on function public.admin_work_time_cancel_absence_v1569(uuid) to authenticated;
