-- WAWIS 15.52 — wycofanie do zasad 15.51 (lista tylko dla klientów po SMS-ie). Wykonywać dopiero po powrocie aplikacji do 15.51.
-- Oznaczenia klientów bez SMS-a zostają w tabeli (nie są wyświetlane), dlatego kolumna sms_at pozostaje opcjonalna.
create or replace function private.sms_followup_covers_v1551(p_status text, p_decided_at timestamptz, p_last_sms_at timestamptz)
returns boolean
language sql
immutable
set search_path = ''
as $fn$
  select p_last_sms_at <= p_decided_at + case when p_status = 'zrobiony' then interval '60 days' else interval '300 days' end;
$fn$;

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
