-- WAWIS 15.56 — SMS z przypomnieniem dla urządzeń, których firma nie montowała (właściciel 26.12.2026: „nie automatycznie,
-- ale powinienem móc decydować odnośnie czy chcą te smsy i na ile czasu”).
-- Domyślnie bez SMS-ów. Administrator wybiera przy urządzeniu: ile lat i od jakiego (ostatniego) serwisu; SMS trafia do
-- kolejki 11 miesięcy po nim, potem co rok, i jak każdy czeka na zatwierdzenie. Treść bez słowa o gwarancji jest
-- w funkcjach generate-service-sms-queue i send-service-sms.
-- Dotychczasowi klienci: trzy funkcje poniżej dostały tylko gałąź dla urządzeń z wypełnionym planem — bez planu liczą jak dotąd.
-- Wycofanie: docs/device-sms-plan-rollback-v1556.sql.

alter table public.devices
  add column if not exists sms_plan_base_date date,
  add column if not exists sms_plan_first_cycle integer,
  add column if not exists sms_plan_years integer;

do $do$
begin
  if not exists (select 1 from pg_constraint where conname = 'devices_sms_plan_check_v1556' and conrelid = 'public.devices'::regclass) then
    alter table public.devices add constraint devices_sms_plan_check_v1556 check (
      (sms_plan_base_date is null and sms_plan_first_cycle is null and sms_plan_years is null)
      or (sms_plan_base_date is not null and sms_plan_first_cycle is not null and sms_plan_years is not null
          and sms_plan_first_cycle between 1 and 90 and sms_plan_years between 1 and 10)
    );
  end if;
end
$do$;

comment on column public.devices.sms_plan_base_date is '15.56: ostatni serwis urządzenia spoza montaży, od którego liczą się SMS-y; puste = bez planu.';
comment on column public.devices.sms_plan_first_cycle is '15.56: numer pierwszego SMS-a planu (sms_log.reminder_cycle); rośnie po zmianie daty, żeby nie trafić na SMS już wysłany.';
comment on column public.devices.sms_plan_years is '15.56: ile kolejnych lat przypominać.';

-- Termin SMS-a o numerze p_cycle: 11 miesięcy po ostatnim serwisie, potem co rok; poza planem null.
create or replace function private.device_sms_plan_due_date_v1556(p_base_date date, p_first_cycle integer, p_years integer, p_cycle integer)
returns date
language sql
immutable
set search_path = ''
as $fn$
  select case when p_cycle between p_first_cycle and p_first_cycle + p_years - 1
    then private.service_sms_due_date(p_base_date, p_cycle - p_first_cycle + 1) end;
$fn$;
revoke all on function private.device_sms_plan_due_date_v1556(date, integer, integer, integer) from public, anon, authenticated;
grant execute on function private.device_sms_plan_due_date_v1556(date, integer, integer, integer) to service_role;

-- Decyzja administratora: p_years puste albo 0 = bez SMS-ów.
create or replace function public.admin_set_device_sms_plan_v1556(p_device_id uuid, p_years integer default null, p_last_service date default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_device public.devices%rowtype;
  v_today date := (now() at time zone 'Europe/Warsaw')::date;
  v_enabled boolean := coalesce(p_years, 0) <> 0;
  v_first integer;
  v_same_base boolean;
begin
  if not public.current_user_is_admin() then
    raise exception 'Tylko administrator może ustawiać przypomnienia SMS.' using errcode = '42501';
  end if;
  select * into v_device from public.devices where id = p_device_id for update;
  if not found then
    raise exception 'Nie znaleziono urządzenia.' using errcode = 'P0002';
  end if;
  if v_device.source_kind <> 'manual' or btrim(coalesce(v_device.source_job_id, '')) <> '' then
    raise exception 'Ten wybór dotyczy tylko urządzeń, których nie montowała firma.' using errcode = '22023';
  end if;
  if v_enabled then
    if p_years < 1 or p_years > 10 then
      raise exception 'Wybierz od 1 do 10 lat.' using errcode = '22023';
    end if;
    if p_last_service is null then
      raise exception 'Podaj datę ostatniego serwisu.' using errcode = '22023';
    end if;
    if p_last_service > v_today or p_last_service < (v_today - interval '1 year')::date then
      raise exception 'Data ostatniego serwisu musi być z ostatnich 12 miesięcy.' using errcode = '22023';
    end if;
    if not exists (select 1 from public.contractors c where c.id = v_device.contractor_id and private.normalize_sms_phone(c.phone) is not null) then
      raise exception 'Klient nie ma prawidłowego polskiego numeru telefonu.' using errcode = '22023';
    end if;
  end if;

  v_same_base := v_enabled and v_device.sms_plan_base_date is not distinct from p_last_service;
  -- Wysyłka w toku: nie zmieniamy planu pod wysyłanym SMS-em.
  if exists (
    select 1 from public.sms_log l
      join private.sms_delivery_claims c on c.confirmed_at is null
       and (c.source_log_id = l.id or c.retry_of_log_id = l.id or c.device_id = l.device_id)
     where l.device_id = p_device_id and l.sms_type = 'service_reminder'
  ) then
    raise exception 'Trwa wysyłanie SMS-a do tego klienta. Spróbuj za chwilę.' using errcode = '55006';
  end if;

  -- Niewysłany SMS starego planu znika z kolejki; wysłane zostają w historii.
  update public.sms_log l
     set status = 'deleted', reminder_group_primary = false, error_message = 'Zmieniono przypomnienia SMS tego urządzenia.'
   where l.device_id = p_device_id and l.sms_type = 'service_reminder'
     and lower(btrim(coalesce(l.status, ''))) in ('pending_approval', 'not_sent', 'error')
     and l.provider_message_id is null and l.sent_at is null and l.delivered_at is null
     and (not v_same_base or l.reminder_cycle > v_device.sms_plan_first_cycle + p_years - 1);

  if not v_enabled then
    update public.devices
       set sms_consent = false, sms_reminder_enabled = false, sms_plan_base_date = null, sms_plan_first_cycle = null, sms_plan_years = null
     where id = p_device_id;
    return jsonb_build_object('enabled', false);
  end if;

  if v_same_base then
    v_first := v_device.sms_plan_first_cycle;
  else
    select coalesce(max(l.reminder_cycle), 0) + 1 into v_first
      from public.sms_log l where l.device_id = p_device_id and l.sms_type = 'service_reminder';
  end if;
  update public.devices
     set sms_consent = true, sms_reminder_enabled = true,
         sms_plan_base_date = p_last_service, sms_plan_first_cycle = v_first, sms_plan_years = p_years
   where id = p_device_id;
  return jsonb_build_object('enabled', true, 'base_date', p_last_service, 'first_cycle', v_first, 'years', p_years);
end;
$fn$;
revoke all on function public.admin_set_device_sms_plan_v1556(uuid, integer, date) from public, anon;
grant execute on function public.admin_set_device_sms_plan_v1556(uuid, integer, date) to authenticated, service_role;

-- Wysyłka po zatwierdzeniu: definicja z v1253 + termin z planu.
CREATE OR REPLACE FUNCTION public.claim_service_sms_group_v2(p_log_id uuid, p_job_id uuid, p_device_id uuid, p_cycle integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_log public.sms_log%rowtype;
  v_device public.devices%rowtype;
  v_job public.jobs%rowtype;
  v_contractor public.contractors%rowtype;
  v_source_job uuid;
  v_source_text text;
  v_linked_job uuid;
  v_device_id uuid := p_device_id;
  v_current_phone text;
  v_installation_date date;
  v_due_date date;
  v_today date;
  v_group_id uuid;
  v_existing_primary uuid;
  v_claim_id uuid;
  v_delivery_key text;
  v_client text;
  v_consent_source text := 'job';
begin
  if coalesce((select auth.jwt()->>'role'), '') <> 'service_role' then
    raise exception 'Dostęp wyłącznie dla funkcji wysyłającej.' using errcode = '42501';
  end if;

  if p_cycle is null or p_cycle < 1 or p_cycle > 100 then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'invalid_cycle');
  end if;

  if p_log_id is not null then
    select * into v_log
    from public.sms_log
    where id = p_log_id
    for update;

    if not found then
      return pg_catalog.jsonb_build_object('ok', false, 'reason', 'log_not_found');
    end if;

    if lower(btrim(coalesce(v_log.status, ''))) <> 'pending_approval'
       or v_log.provider_message_id is not null
       or v_log.sent_at is not null
       or v_log.delivered_at is not null then
      return pg_catalog.jsonb_build_object('ok', false, 'reason', 'log_not_pending');
    end if;

    if v_device_id is null then v_device_id := v_log.device_id; end if;
    if p_job_id is null then v_linked_job := v_log.job_id; else v_linked_job := p_job_id; end if;
  else
    v_linked_job := p_job_id;
  end if;

  if v_device_id is not null then
    select * into v_device
    from public.devices
    where id = v_device_id;

    if not found then
      return pg_catalog.jsonb_build_object('ok', false, 'reason', 'device_not_found');
    end if;

    v_installation_date := v_device.installation_date;
    v_source_text := btrim(coalesce(v_device.source_job_id, ''));

    if v_source_text <> '' then
      v_source_job := private.sms_source_job_uuid(v_source_text);

      if v_source_job is null then
        return pg_catalog.jsonb_build_object(
          'ok', false,
          'reason', 'missing_linked_job_consent',
          'message', 'Urządzenie ma nieprawidłowe powiązanie z kartą klienta.'
        );
      end if;

      if v_linked_job is not null and v_linked_job <> v_source_job then
        return pg_catalog.jsonb_build_object('ok', false, 'reason', 'job_device_mismatch');
      end if;

      v_linked_job := v_source_job;
    else
      if v_linked_job is not null then
        return pg_catalog.jsonb_build_object('ok', false, 'reason', 'job_device_mismatch');
      end if;

      if v_device.sms_consent is not true or v_device.sms_reminder_enabled is not true then
        return pg_catalog.jsonb_build_object(
          'ok', false,
          'reason', 'sms_disabled',
          'message', 'Zgoda SMS lub przypomnienia dla tego starszego urządzenia są wyłączone.'
        );
      end if;

      if v_device.contractor_id is null then
        return pg_catalog.jsonb_build_object(
          'ok', false,
          'reason', 'missing_legacy_contractor',
          'message', 'Starsze urządzenie nie ma przypisanego kontrahenta.'
        );
      end if;

      select * into v_contractor
      from public.contractors
      where id = v_device.contractor_id;

      if not found then
        return pg_catalog.jsonb_build_object('ok', false, 'reason', 'contractor_not_found');
      end if;

      v_current_phone := private.normalize_sms_phone(v_contractor.phone);
      if v_current_phone is null then
        return pg_catalog.jsonb_build_object(
          'ok', false,
          'reason', 'invalid_current_phone',
          'message', 'Aktualny numer telefonu klienta nie jest prawidłowym polskim numerem.'
        );
      end if;

      v_client := coalesce(
        nullif(btrim(v_contractor.company_name), ''),
        nullif(btrim(v_contractor.contact_person), ''),
        'Kliencie'
      );
      v_consent_source := 'legacy_device';
    end if;
  end if;

  if v_consent_source = 'job' then
    if v_linked_job is null then
      return pg_catalog.jsonb_build_object(
        'ok', false,
        'reason', 'missing_linked_job_consent',
        'message', 'Brak karty klienta z jednoznaczną zgodą SMS.'
      );
    end if;

    select * into v_job
    from public.jobs
    where id = v_linked_job;

    if not found then
      return pg_catalog.jsonb_build_object('ok', false, 'reason', 'job_not_found');
    end if;

    if v_job.sms_consent is not true or v_job.sms_reminder_enabled is not true then
      return pg_catalog.jsonb_build_object(
        'ok', false,
        'reason', 'sms_disabled',
        'message', 'Zgoda SMS lub przypomnienia są obecnie wyłączone.'
      );
    end if;

    v_current_phone := private.normalize_sms_phone(
      coalesce(nullif(btrim(v_job.sms_recipient_phone), ''), v_job.phone)
    );
    if v_current_phone is null then
      return pg_catalog.jsonb_build_object(
        'ok', false,
        'reason', 'invalid_current_phone',
        'message', 'Aktualny numer telefonu klienta nie jest prawidłowym polskim numerem.'
      );
    end if;

    if v_installation_date is null then
      v_installation_date := v_job.installation_date;
    end if;

    v_client := coalesce(
      nullif(btrim(v_job.client), ''),
      nullif(btrim(v_job.title), ''),
      'Kliencie'
    );
  end if;

  -- 15.56: urządzenie spoza montaży liczy się od ostatniego serwisu, a nie od montażu.
  if v_consent_source = 'legacy_device' and v_device.sms_plan_base_date is not null then
    v_consent_source := 'external_device';
    v_due_date := private.device_sms_plan_due_date_v1556(v_device.sms_plan_base_date, v_device.sms_plan_first_cycle, v_device.sms_plan_years, p_cycle);
  else
    v_due_date := private.service_sms_due_date(v_installation_date, p_cycle);
  end if;
  if v_due_date is null then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'missing_installation_date');
  end if;

  v_today := (current_timestamp at time zone 'Europe/Warsaw')::date;

  if v_today < v_due_date or v_today > v_due_date + 62 then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'reason', 'outside_active_window',
      'current_due_date', v_due_date,
      'window_end_date', v_due_date + 62,
      'today_warsaw', v_today
    );
  end if;

  v_group_id := private.ensure_sms_reminder_group_for_member(v_current_phone, v_due_date, v_device_id, v_linked_job);

  if exists (
    select 1
    from public.sms_log l
    where l.reminder_group_id = v_group_id
      and (
        lower(btrim(coalesce(l.status, ''))) in ('sent', 'provider_sent', 'delivered')
        or l.provider_message_id is not null
      )
      and (p_log_id is null or l.id <> p_log_id)
  ) then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'reason', 'group_already_sent',
      'reminder_group_id', v_group_id
    );
  end if;

  if p_log_id is not null then
    select l.id into v_existing_primary
    from public.sms_log l
    where l.reminder_group_id = v_group_id
      and l.reminder_group_primary
      and l.id <> p_log_id
    order by l.created_at desc
    limit 1;

    if v_existing_primary is not null then
      if v_log.reminder_group_id is distinct from v_group_id then
        update public.sms_log
        set
          status = 'deleted',
          reminder_group_primary = false,
          error_message = 'Pozycja zastąpiona aktualną grupą klienta po zmianie danych.'
        where id = p_log_id;
      end if;

      return pg_catalog.jsonb_build_object(
        'ok', false,
        'reason', 'group_already_has_primary',
        'reminder_group_id', v_group_id,
        'primary_log_id', v_existing_primary
      );
    end if;

    update public.sms_log
    set
      job_id = v_linked_job,
      device_id = v_device_id,
      phone = v_current_phone,
      client = v_client,
      reminder_cycle = p_cycle,
      reminder_due_date = v_due_date,
      reminder_group_id = v_group_id,
      reminder_group_primary = true
    where id = p_log_id;
  end if;

  v_delivery_key := 'group:' || v_group_id::text;

  insert into private.sms_delivery_claims(
    delivery_key,
    reminder_group_id,
    source_log_id,
    job_id,
    device_id,
    recipient_phone,
    reminder_cycle,
    reminder_due_date,
    client
  )
  values (
    v_delivery_key,
    v_group_id,
    p_log_id,
    v_linked_job,
    v_device_id,
    v_current_phone,
    p_cycle,
    v_due_date,
    v_client
  )
  on conflict do nothing
  returning claim_id into v_claim_id;

  if v_claim_id is null then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'reason', 'group_claim_exists',
      'reminder_group_id', v_group_id
    );
  end if;

  return pg_catalog.jsonb_build_object(
    'ok', true,
    'claim_id', v_claim_id,
    'reminder_group_id', v_group_id,
    'recipient_phone', v_current_phone,
    'current_due_date', v_due_date,
    'window_end_date', v_due_date + 62,
    'linked_job_id', v_linked_job,
    'device_id', v_device_id,
    'installation_date', v_installation_date,
    'client', v_client,
    'cycle', p_cycle,
    'consent_source', v_consent_source
  );
end;
$function$;
revoke all on function public.claim_service_sms_group_v2(uuid, uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.claim_service_sms_group_v2(uuid, uuid, uuid, integer) to service_role;

-- Ponowna wysyłka z „Niewysłanych”: definicja z v1257 + rozpoznanie urządzenia spoza montaży (inna treść SMS-a).
create or replace function public.claim_service_sms_not_sent_retry(p_log_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  l public.sms_log%rowtype;
  d public.devices%rowtype;
  j public.jobs%rowtype;
  c public.contractors%rowtype;
  v_source_text text;
  v_source_job uuid;
  v_job_id uuid;
  v_phone text;
  v_client text;
  v_due_date date;
  v_installation_date date;
  v_cycle integer;
  v_group_id uuid;
  v_claim_id uuid;
  v_delivery_key text;
  v_status text;
begin
  if coalesce((select auth.jwt()->>'role'),'') <> 'service_role' then
    raise exception 'Dostęp wyłącznie dla funkcji wysyłającej.' using errcode='42501';
  end if;

  select * into l
  from public.sms_log
  where id=p_log_id
  for update;

  if not found then
    return pg_catalog.jsonb_build_object('ok',false,'reason','log_not_found');
  end if;

  v_status := lower(btrim(coalesce(l.status,'')));

  if not private.sms_log_is_retryable_failure(
    l.status,l.provider_message_id,l.sent_at,l.delivered_at
  ) then
    return pg_catalog.jsonb_build_object('ok',false,'reason','log_not_retryable');
  end if;

  v_cycle := coalesce(l.reminder_cycle,1);

  if l.device_id is not null then
    select * into d from public.devices where id=l.device_id;
    if not found then
      return pg_catalog.jsonb_build_object('ok',false,'reason','device_not_found');
    end if;

    v_installation_date := d.installation_date;
    v_source_text := btrim(coalesce(d.source_job_id,''));

    if v_source_text <> '' then
      v_source_job := private.sms_source_job_uuid(v_source_text);
      if v_source_job is null then
        return pg_catalog.jsonb_build_object('ok',false,'reason','missing_linked_job_consent','message','Urządzenie ma nieprawidłowe powiązanie z kartą klienta.');
      end if;

      select * into j from public.jobs where id=v_source_job;
      if not found then
        return pg_catalog.jsonb_build_object('ok',false,'reason','job_not_found');
      end if;

      if j.sms_consent is not true or j.sms_reminder_enabled is not true then
        return pg_catalog.jsonb_build_object('ok',false,'reason','sms_disabled','message','Zgoda SMS lub przypomnienia są obecnie wyłączone.');
      end if;

      v_job_id := j.id;
      v_phone := private.normalize_sms_phone(coalesce(nullif(btrim(j.sms_recipient_phone),''),j.phone));
      v_client := coalesce(nullif(btrim(j.client),''),nullif(btrim(j.title),''),'Kliencie');
      if v_installation_date is null then v_installation_date := j.installation_date; end if;
    else
      if d.sms_consent is not true or d.sms_reminder_enabled is not true then
        return pg_catalog.jsonb_build_object('ok',false,'reason','sms_disabled','message','Zgoda SMS lub przypomnienia dla tego urządzenia są wyłączone.');
      end if;

      if d.contractor_id is null then
        return pg_catalog.jsonb_build_object('ok',false,'reason','missing_legacy_contractor');
      end if;

      select * into c from public.contractors where id=d.contractor_id;
      if not found then
        return pg_catalog.jsonb_build_object('ok',false,'reason','contractor_not_found');
      end if;

      v_phone := private.normalize_sms_phone(c.phone);
      v_client := coalesce(nullif(btrim(c.company_name),''),nullif(btrim(c.contact_person),''),'Kliencie');
      v_job_id := null;
    end if;
  elsif l.job_id is not null then
    select * into j from public.jobs where id=l.job_id;
    if not found then
      return pg_catalog.jsonb_build_object('ok',false,'reason','job_not_found');
    end if;

    if j.sms_consent is not true or j.sms_reminder_enabled is not true then
      return pg_catalog.jsonb_build_object('ok',false,'reason','sms_disabled','message','Zgoda SMS lub przypomnienia są obecnie wyłączone.');
    end if;

    v_job_id := j.id;
    v_phone := private.normalize_sms_phone(coalesce(nullif(btrim(j.sms_recipient_phone),''),j.phone));
    v_client := coalesce(nullif(btrim(j.client),''),nullif(btrim(j.title),''),'Kliencie');
    v_installation_date := j.installation_date;
  else
    return pg_catalog.jsonb_build_object('ok',false,'reason','missing_current_source','message','Nie można potwierdzić aktualnych danych klienta dla tego starego wpisu.');
  end if;

  if v_phone is null then
    return pg_catalog.jsonb_build_object('ok',false,'reason','invalid_current_phone','message','Aktualny numer telefonu klienta nie jest prawidłowym polskim numerem.');
  end if;

  v_due_date := coalesce(l.reminder_due_date,private.service_sms_due_date(v_installation_date,v_cycle));
  if v_due_date is null then
    return pg_catalog.jsonb_build_object('ok',false,'reason','missing_reminder_due_date');
  end if;

  v_group_id := private.ensure_sms_reminder_group_for_member(v_phone,v_due_date,l.device_id,v_job_id);

  if exists (
    select 1
    from public.sms_log s
    where s.reminder_group_id=v_group_id
      and s.id<>l.id
      and (
        lower(btrim(coalesce(s.status,''))) in ('sent','provider_sent','delivered')
        or (
          not private.sms_log_is_retryable_failure(
            s.status,s.provider_message_id,s.sent_at,s.delivered_at
          )
          and (
            s.provider_message_id is not null
            or s.sent_at is not null
            or s.delivered_at is not null
          )
        )
      )
  ) then
    return pg_catalog.jsonb_build_object('ok',false,'reason','group_already_sent','reminder_group_id',v_group_id);
  end if;

  v_delivery_key := 'retry-not-sent:' || p_log_id::text;

  insert into private.sms_delivery_claims(
    delivery_key,
    reminder_group_id,
    source_log_id,
    retry_of_log_id,
    job_id,
    device_id,
    recipient_phone,
    reminder_cycle,
    reminder_due_date,
    client
  )
  values(
    v_delivery_key,
    v_group_id,
    null,
    p_log_id,
    v_job_id,
    l.device_id,
    v_phone,
    v_cycle,
    v_due_date,
    v_client
  )
  on conflict do nothing
  returning claim_id into v_claim_id;

  if v_claim_id is null then
    return pg_catalog.jsonb_build_object('ok',false,'reason','retry_claim_exists','reminder_group_id',v_group_id);
  end if;

  return pg_catalog.jsonb_build_object(
    'ok',true,
    'claim_id',v_claim_id,
    'reminder_group_id',v_group_id,
    'recipient_phone',v_phone,
    'current_due_date',v_due_date,
    'window_end_date',v_due_date + 62,
    'linked_job_id',v_job_id,
    'device_id',l.device_id,
    'installation_date',v_installation_date,
    'client',v_client,
    'cycle',v_cycle,
    'retry_of_log_id',p_log_id,
    'consent_source',case when v_job_id is not null then 'job' when d.sms_plan_base_date is not null then 'external_device' else 'legacy_device' end
  );
end;
$function$;
revoke all on function public.claim_service_sms_not_sent_retry(uuid) from public, anon, authenticated;
grant execute on function public.claim_service_sms_not_sent_retry(uuid) to service_role;

-- Licznik „do wysłania”: definicja z v1257 + terminy z planu.
create or replace function private.sms_actionable_queue_count_at(p_today date)
returns integer
language sql
stable
security definer
set search_path = ''
as $function$
  with device_rows as (
    select
      d.*,
      private.sms_source_job_uuid(d.source_job_id) as source_job_uuid,
      btrim(coalesce(d.source_job_id, '')) as raw_source
    from public.devices d
  ),
  raw_targets as (
    select
      j.id as job_id,
      null::uuid as device_id,
      case
        when j.contractor_id is not null then 'contractor:' || j.contractor_id::text
        else 'job:' || j.id::text
      end as customer_key,
      private.normalize_sms_phone(coalesce(j.sms_recipient_phone, j.phone, '')) as phone,
      j.installation_date::date as installation_date,
      greatest(1, coalesce(j.service_reminder_years, 5))::integer as reminder_years,
      j.sms_consent is true as sms_consent,
      j.sms_reminder_enabled is true as sms_enabled,
      true as source_ok,
      null::date as plan_base, null::integer as plan_first, null::integer as plan_years
    from public.jobs j
    where not exists (
      select 1
      from device_rows d
      where d.source_job_uuid = j.id
    )

    union all

    select
      d.source_job_uuid as job_id,
      d.id as device_id,
      case
        when d.contractor_id is not null then 'contractor:' || d.contractor_id::text
        when j.contractor_id is not null then 'contractor:' || j.contractor_id::text
        when j.id is not null then 'job:' || j.id::text
        else 'device:' || d.id::text
      end as customer_key,
      private.normalize_sms_phone(
        case
          when j.id is not null then coalesce(j.sms_recipient_phone, j.phone, '')
          else coalesce(c.phone, '')
        end
      ) as phone,
      d.installation_date::date as installation_date,
      greatest(1, coalesce(j.service_reminder_years, d.service_reminder_years, 5))::integer as reminder_years,
      case when j.id is not null then j.sms_consent is true else d.sms_consent is true end as sms_consent,
      case when j.id is not null then j.sms_reminder_enabled is true else d.sms_reminder_enabled is true end as sms_enabled,
      (d.raw_source = '' or j.id is not null) as source_ok,
      -- 15.56: urządzenie spoza montaży — terminy od ostatniego serwisu.
      case when d.raw_source = '' then d.sms_plan_base_date end as plan_base, d.sms_plan_first_cycle as plan_first, d.sms_plan_years as plan_years
    from device_rows d
    left join public.jobs j on j.id = d.source_job_uuid
    left join public.contractors c on c.id = d.contractor_id
  ),
  scheduled as (
    select
      t.*,
      gs.cycle,
      gs.due_date
    from raw_targets t
    cross join lateral (
      select n as cycle, private.service_sms_due_date(t.installation_date, n) as due_date
        from generate_series(1, t.reminder_years) as n
       where t.plan_base is null and t.installation_date is not null
      union all
      select n, private.device_sms_plan_due_date_v1556(t.plan_base, t.plan_first, t.plan_years, n)
        from generate_series(t.plan_first, t.plan_first + t.plan_years - 1) as n
       where t.plan_base is not null
    ) as gs
    where gs.due_date is not null
      and t.phone is not null
      and t.customer_key is not null
      and t.sms_consent
      and t.sms_enabled
      and t.source_ok
  ),
  active as (
    select s.*
    from scheduled s
    where p_today is not null
      and s.due_date <= p_today
      and p_today <= s.due_date + 62
  ),
  log_rows as (
    select
      l.*,
      g.anchor_due_date as group_anchor_due_date,
      g.window_end_date as group_window_end_date,
      case
        when g.customer_key is not null then g.customer_key
        when lj.contractor_id is not null then 'contractor:' || lj.contractor_id::text
        when l.job_id is not null then 'job:' || l.job_id::text
        when ld.contractor_id is not null then 'contractor:' || ld.contractor_id::text
        when ldj.contractor_id is not null then 'contractor:' || ldj.contractor_id::text
        when ldj.id is not null then 'job:' || ldj.id::text
        when l.device_id is not null then 'device:' || l.device_id::text
        else null
      end as customer_key
    from public.sms_log l
    left join private.sms_reminder_groups g on g.id = l.reminder_group_id
    left join public.jobs lj on lj.id = l.job_id
    left join public.devices ld on ld.id = l.device_id
    left join public.jobs ldj on ldj.id = private.sms_source_job_uuid(ld.source_job_id)
    where l.sms_type = 'service_reminder'
  ),
  actionable as (
    select a.*
    from active a
    where not exists (
      select 1
      from log_rows l
      where (
        lower(btrim(coalesce(l.status, ''))) in ('provider_sent', 'sent', 'delivered')
        or (
          lower(btrim(coalesce(l.status, ''))) in ('deleted', 'dismissed', 'not_sent')
          and (l.reminder_group_id is null or l.reminder_group_primary is true)
        )
      )
      and (
        (
          l.reminder_group_id is not null
          and l.customer_key = a.customer_key
          and a.due_date between l.group_anchor_due_date and l.group_window_end_date
        )
        or (
          l.reminder_group_id is null
          and l.reminder_due_date is not null
          and abs(l.reminder_due_date - a.due_date) <= 62
          and (
            (l.customer_key is not null and l.customer_key = a.customer_key)
            or (
              l.customer_key is null
              and private.normalize_sms_phone(l.phone) = a.phone
            )
          )
        )
      )
    )
  )
  select count(distinct customer_key)::integer
  from actionable;
$function$;
revoke all on function private.sms_actionable_queue_count_at(date) from public, anon, authenticated;
grant execute on function private.sms_actionable_queue_count_at(date) to service_role;
