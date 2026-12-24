-- WAWIS 15.54 — „Nie chce” do SMS-a za następny rok (zgoda właściciela 24.12.2026).
-- Do 15.53 oznaczenie ukrywało klienta przez 300 dni od kliknięcia. Tegoroczne SMS-y wychodziły z opóźnieniem, więc co
-- najmniej 9 z 26 klientów dostałoby następny SMS wcześniej i nie wróciłoby na listę.
-- Zmienia wyłącznie funkcję listy public.admin_sms_followups_v1551 (tylko odczyt danych). Tabele, oznaczenia, SMS-y
-- i uprawnienia bez zmian. Wycofanie: docs/sms-followups-declined-next-year-rollback-v1554.sql.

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
    from (
      select l.contractor_id, l.last_sms_at, l.sms_phone from private.sms_followup_last_sms_v1551 l
      union all
      -- 15.52: klienci oznaczeni ręcznie, bez SMS-a od 1.11.2026.
      select distinct m.contractor_id, null::timestamptz, null::text from private.sms_service_followups_v1551 m
       where not exists (select 1 from private.sms_followup_last_sms_v1551 l where l.contractor_id = m.contractor_id)
    ) s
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
         -- 15.54: „Nie chce” obowiązuje do SMS-a za następny rok. Kolejne przypomnienie dla urządzenia, które dostało już
         -- wcześniejsze, otwiera sprawę od nowa bez względu na liczbę dni (SMS-y z 2026 r. wychodziły z opóźnieniem do 322 dni).
         -- Pierwszy SMS dla innego urządzenia tego klienta niczego nie otwiera.
         and not (x.status = 'nie_chce' and exists (
           select 1
             from public.devices dv
             join public.sms_log n on n.device_id = dv.id or (n.device_id is null and n.job_id is not null and n.job_id::text = dv.source_job_id)
             join public.sms_log p on p.device_id = dv.id or (p.device_id is null and p.job_id is not null and p.job_id::text = dv.source_job_id)
            where dv.contractor_id = c.id
              and n.sms_type = 'service_reminder' and n.status in ('sent', 'provider_sent', 'delivered') and n.sent_at > x.decided_at
              and p.sms_type = 'service_reminder' and p.status in ('sent', 'provider_sent', 'delivered') and p.sent_at <= x.decided_at
              and (n.reminder_due_date > p.reminder_due_date or n.reminder_due_date is null or p.reminder_due_date is null)))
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
         -- 15.52: ponowne umówienie po wykonanym przeglądzie jest nową sprawą — wcześniejszy przegląd jej nie zamyka.
         and (f.decided_at is null
              or (v.performed_at at time zone 'Europe/Warsaw')::date >= (f.decided_at at time zone 'Europe/Warsaw')::date)
       order by v.performed_at desc limit 1
    ) done on true
   where s.last_sms_at is not null or f.status is not null
   order by s.last_sms_at desc nulls last, c.company_name;
end;
$fn$;
