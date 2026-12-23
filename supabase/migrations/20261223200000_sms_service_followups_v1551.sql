-- WAWIS 15.51 — „Przeglądy po SMS” (zgoda właściciela 23.12.2026: nowa tabela na produkcji): co wyszło
-- z przypomnień SMS o serwisie. Lista klientów, którzy dostali SMS od 1.11.2026: świeży SMS (do 14 dni),
-- nieumówione, umówione (data opcjonalna), zakończone, „nie chce”.
--
-- Nowe obiekty; istniejące tabele, dane klientów, montaży, urządzeń, SMS-ów i przeglądów z protokołem bez zmian.
-- Oznaczenia trzyma private.sms_service_followups_v1551 (kto i kiedy oznaczył). Dostęp wyłącznie przez dwie funkcje
-- administratora (z MFA). Przeglądy z protokołem (service_visits) są tylko odczytywane i same trafiają na listę.
-- Wycofanie: docs/sms-service-followups-rollback-v1551.sql.

create table if not exists private.sms_service_followups_v1551 (
  id uuid primary key default gen_random_uuid(),
  contractor_id uuid not null references public.contractors(id) on delete cascade,
  -- 'otwarty' = oznaczenie cofnięte (klient wraca do „Świeży SMS” albo „Nieumówione”).
  status text not null,
  visit_date date,
  -- true = umówiony „w tym tygodniu”, bez konkretnego dnia; visit_date to wtedy niedziela tego tygodnia.
  visit_week boolean not null default false,
  sms_at timestamptz not null,
  decided_at timestamptz not null default now(),
  decided_by uuid,
  created_at timestamptz not null default now(),
  constraint sms_service_followups_status_v1551 check (status in ('umowiony', 'zrobiony', 'nie_chce', 'otwarty')),
  constraint sms_service_followups_date_v1551 check (visit_date is null or status = 'umowiony'),
  constraint sms_service_followups_week_v1551 check (not visit_week or visit_date is not null)
);
create index if not exists sms_service_followups_contractor_v1551
  on private.sms_service_followups_v1551 (contractor_id, created_at desc);
alter table private.sms_service_followups_v1551 enable row level security;
revoke all on private.sms_service_followups_v1551 from public, anon, authenticated;

-- Ostatni SMS z przypomnieniem dla klienta, liczone od 1.11.2026 (czas polski). Wcześniejszych SMS-ów nie bierzemy:
-- właściciel nie odnotowywał, którzy klienci mieli po nich serwis.
create or replace view private.sms_followup_last_sms_v1551 as
select coalesce(d.contractor_id, jd.contractor_id) as contractor_id,
       max(l.sent_at) as last_sms_at,
       (array_agg(l.phone order by l.sent_at desc))[1] as sms_phone
  from public.sms_log l
  left join public.devices d on d.id = l.device_id
  left join public.devices jd on l.device_id is null and l.job_id is not null and jd.source_job_id = l.job_id::text
 where l.sms_type = 'service_reminder'
   and l.status in ('sent', 'provider_sent', 'delivered')
   and l.sent_at >= timestamptz '2026-11-01 00:00:00 Europe/Warsaw'
   and coalesce(d.contractor_id, jd.contractor_id) is not null
 group by 1;
revoke all on private.sms_followup_last_sms_v1551 from public, anon, authenticated;

-- Czy oznaczenie dotyczy bieżącego SMS-a: „zrobiony” obejmuje SMS-y wysłane do 60 dni po oznaczeniu (np. drugie
-- urządzenie tego samego klienta), pozostałe do 300 dni. Późniejszy SMS zaczyna sprawę od nowa (następny rok).
create or replace function private.sms_followup_covers_v1551(p_status text, p_decided_at timestamptz, p_last_sms_at timestamptz)
returns boolean
language sql
immutable
set search_path = ''
as $fn$
  select p_last_sms_at <= p_decided_at + case when p_status = 'zrobiony' then interval '60 days' else interval '300 days' end;
$fn$;
revoke all on function private.sms_followup_covers_v1551(text, timestamptz, timestamptz) from public, anon, authenticated;

create or replace function public.admin_sms_followups_v1551()
returns table (
  contractor_id uuid, contractor_name text, phone text, city text, street text,
  last_sms_at timestamptz, devices jsonb,
  followup_status text, followup_date date, followup_week boolean, followup_at timestamptz,
  visit_id uuid, visit_date date, visit_time time, visit_done_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $fn$
begin
  if not public.current_user_is_admin() then
    raise exception 'Tylko administrator widzi przeglądy po SMS.' using errcode = '42501';
  end if;
  return query
  select c.id, c.company_name, coalesce(nullif(btrim(c.phone), ''), s.sms_phone), c.city, c.street,
         s.last_sms_at, coalesce(dev.items, '[]'::jsonb),
         f.status, f.visit_date, coalesce(f.visit_week, false), f.decided_at,
         planned.id, planned.scheduled_date, planned.scheduled_time, done.performed_at
    from private.sms_followup_last_sms_v1551 s
    join public.contractors c on c.id = s.contractor_id
    left join lateral (
      select jsonb_agg(jsonb_build_object('id', d.id, 'model', d.model, 'serial_number', d.serial_number, 'qr_code', q.code)
                       order by d.model, d.id) as items
        from public.devices d left join public.qr_stickers q on q.device_id = d.id
       where d.contractor_id = c.id
    ) dev on true
    left join lateral (
      select x.status, x.visit_date, x.visit_week, x.decided_at
        from (select * from private.sms_service_followups_v1551 r
               where r.contractor_id = c.id order by r.created_at desc, r.id desc limit 1) x
       where x.status <> 'otwarty' and private.sms_followup_covers_v1551(x.status, x.decided_at, s.last_sms_at)
    ) f on true
    left join lateral (
      select v.id, v.scheduled_date, v.scheduled_time from public.service_visits v
       where v.contractor_id = c.id and v.deleted_at is null and v.status not in ('wykonany', 'odwolany')
       order by v.scheduled_date, v.id limit 1
    ) planned on true
    left join lateral (
      select v.performed_at from public.service_visits v
       where v.contractor_id = c.id and v.deleted_at is null and v.status = 'wykonany'
         and private.sms_followup_covers_v1551('zrobiony', v.performed_at, s.last_sms_at)
       order by v.performed_at desc limit 1
    ) done on true
   order by s.last_sms_at desc, c.company_name;
end;
$fn$;
revoke all on function public.admin_sms_followups_v1551() from public, anon;
grant execute on function public.admin_sms_followups_v1551() to authenticated;

create or replace function public.admin_set_sms_followup_v1551(p_contractor_id uuid, p_status text, p_visit_date date default null,
  p_visit_week boolean default false)
returns boolean
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_last_sms timestamptz;
  v_current private.sms_service_followups_v1551%rowtype;
begin
  if not public.current_user_is_admin() then
    raise exception 'Tylko administrator może oznaczać przeglądy po SMS.' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('umowiony', 'zrobiony', 'nie_chce', 'otwarty') then
    raise exception 'Nieznany stan przeglądu.' using errcode = '22023';
  end if;
  if p_visit_date is not null and p_status <> 'umowiony' then
    raise exception 'Datę podaje się tylko przy umówionym przeglądzie.' using errcode = '22023';
  end if;
  if coalesce(p_visit_week, false) and p_visit_date is null then
    raise exception 'Brakuje tygodnia przeglądu.' using errcode = '22023';
  end if;
  -- Dwa równoczesne kliknięcia (telefon i komputer) nie mogą utworzyć dwóch oznaczeń tej samej sprawy.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('sms_followup_v1551:' || p_contractor_id::text, 0));
  select s.last_sms_at into v_last_sms from private.sms_followup_last_sms_v1551 s where s.contractor_id = p_contractor_id;
  if v_last_sms is null then
    raise exception 'Ten klient nie dostał jeszcze SMS-a z przypomnieniem.' using errcode = 'P0002';
  end if;
  select * into v_current from private.sms_service_followups_v1551 r
   where r.contractor_id = p_contractor_id order by r.created_at desc, r.id desc limit 1;
  if found and private.sms_followup_covers_v1551(v_current.status, v_current.decided_at, v_last_sms) then
    update private.sms_service_followups_v1551
       set status = p_status, visit_date = p_visit_date, visit_week = coalesce(p_visit_week, false), sms_at = v_last_sms, decided_at = now(), decided_by = auth.uid()
     where id = v_current.id;
  else
    insert into private.sms_service_followups_v1551 (contractor_id, status, visit_date, visit_week, sms_at, decided_by)
    values (p_contractor_id, p_status, p_visit_date, coalesce(p_visit_week, false), v_last_sms, auth.uid());
  end if;
  return true;
end;
$fn$;
revoke all on function public.admin_set_sms_followup_v1551(uuid, text, date, boolean) from public, anon;
grant execute on function public.admin_set_sms_followup_v1551(uuid, text, date, boolean) to authenticated;
