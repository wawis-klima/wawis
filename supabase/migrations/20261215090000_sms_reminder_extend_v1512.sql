-- WAWIS 15.12 — moduł SMS: klienci po 5-letnim okresie przypomnień i przedłużenie o kolejne 5 lat
-- (decyzja właściciela 15.12.2026: „kolejne 5 lat od rocznicy”, nowy kafelek w module SMS).
--
-- 1) public.admin_extend_service_reminders_v1512(p_device_id, p_job_id): administrator (z MFA) przedłuża
--    przypomnienia urządzenia (albo montażu bez urządzenia) o 5 lat — service_reminder_years 5 → 10. Kolejne
--    przypomnienia liczą się dalej od daty montażu (rocznice). Tylko gdy okres już się skończył (ostatnie
--    przypomnienie + 62 dni okna wysyłki minęło); najwyżej 10 lat (listy urządzeń pokazują maks. 10).
--    Urządzenie z montażu z aplikacji: ta sama wartość w montażu (kolejka SMS bierze lata z montażu).
-- 2) public.admin_upsert_device: zapis urządzenia nie cofa już przedłużenia (wcześniej zawsze ustawiał 5 lat
--    w urządzeniu i w montażu). Nowe urządzenie nadal dostaje 5 lat. Reszta funkcji bez zmian.
-- 3) Stały okres z 11.76 (check = 5) zmieniony na „5 albo 10 lat” w montażach i urządzeniach.
-- Bez zmian danych przy wdrożeniu. Wycofanie: docs/sms-reminder-extend-rollback-v1512.sql.

alter table public.jobs drop constraint if exists jobs_service_reminder_years_check;
alter table public.jobs add constraint jobs_service_reminder_years_check check (service_reminder_years in (5, 10));
alter table public.devices drop constraint if exists devices_service_reminder_years_check;
alter table public.devices add constraint devices_service_reminder_years_check check (service_reminder_years in (5, 10));

create or replace function public.admin_extend_service_reminders_v1512(p_device_id uuid default null, p_job_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_today date := (now() at time zone 'Europe/Warsaw')::date;
  v_device public.devices%rowtype;
  v_job_id uuid;
  v_install date;
  v_years integer;
  v_new_years integer;
  v_last_due date;
  v_next_due date;
  v_cycle integer;
  v_base text;
begin
  if not public.current_user_is_admin() then
    raise exception 'Tylko administrator może przedłużać przypomnienia SMS.' using errcode = '42501';
  end if;
  if (p_device_id is null) = (p_job_id is null) then
    raise exception 'Wskaż jedno urządzenie albo jeden montaż.' using errcode = '22023';
  end if;

  if p_device_id is not null then
    select * into v_device from public.devices where id = p_device_id for update;
    if v_device.id is null then
      raise exception 'Nie znaleziono urządzenia.' using errcode = 'P0002';
    end if;
    v_base := regexp_replace(coalesce(v_device.source_job_id, ''), '::.*$', '');
    if v_base ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       and exists (select 1 from public.jobs j where j.id = v_base::uuid) then
      v_job_id := v_base::uuid;
    end if;
    v_install := v_device.installation_date;
    if v_job_id is not null then
      select coalesce(j.service_reminder_years, v_device.service_reminder_years, 5), coalesce(v_device.installation_date, j.installation_date)
        into v_years, v_install
        from public.jobs j where j.id = v_job_id for update;
    else
      v_years := coalesce(v_device.service_reminder_years, 5);
    end if;
  else
    select coalesce(j.service_reminder_years, 5), j.installation_date, j.id
      into v_years, v_install, v_job_id
      from public.jobs j where j.id = p_job_id for update;
    if v_job_id is null then
      raise exception 'Nie znaleziono montażu.' using errcode = 'P0002';
    end if;
  end if;

  if v_install is null then
    raise exception 'Brak daty montażu — nie da się policzyć przypomnień.' using errcode = '22023';
  end if;
  v_years := greatest(1, v_years);
  -- Ostatnie przypomnienie: 11 miesięcy po montażu, potem co 12 miesięcy (jak kolejka SMS).
  v_last_due := (v_install + make_interval(months => 11 + (v_years - 1) * 12))::date;
  if v_last_due + 62 >= v_today then
    raise exception 'Okres przypomnień jeszcze trwa (ostatnie przypomnienie %).', to_char(v_last_due, 'DD.MM.YYYY')
      using errcode = '22023';
  end if;
  v_new_years := v_years + 5;
  if v_new_years > 10 then
    raise exception 'Przypomnienia można przedłużyć najwyżej do 10 lat od montażu.' using errcode = '22023';
  end if;

  -- Najbliższe przypomnienie, które jeszcze można wysłać (okno 62 dni) — informacja dla administratora.
  for v_cycle in (v_years + 1)..v_new_years loop
    v_next_due := (v_install + make_interval(months => 11 + (v_cycle - 1) * 12))::date;
    exit when v_next_due + 62 >= v_today;
  end loop;
  if v_next_due + 62 < v_today then
    raise exception 'Kolejne 5 lat także już minęło — sprawdź datę montażu (%).', to_char(v_install, 'DD.MM.YYYY')
      using errcode = '22023';
  end if;

  if p_device_id is not null then
    update public.devices set service_reminder_years = v_new_years where id = p_device_id;
  end if;
  if v_job_id is not null then
    update public.jobs set service_reminder_years = v_new_years where id = v_job_id;
  end if;

  return jsonb_build_object(
    'years', v_new_years,
    'nextDueDate', v_next_due,
    'nextDueNow', v_next_due <= v_today
  );
end;
$fn$;
revoke all on function public.admin_extend_service_reminders_v1512(uuid, uuid) from public, anon;
grant execute on function public.admin_extend_service_reminders_v1512(uuid, uuid) to authenticated;

create or replace function public.admin_upsert_device(p_id uuid DEFAULT NULL::uuid, p_contractor_id uuid DEFAULT NULL::uuid, p_model text DEFAULT ''::text, p_serial_number text DEFAULT ''::text, p_installation_date date DEFAULT NULL::date, p_service_reminder_years integer DEFAULT 5, p_status text DEFAULT 'aktywne'::text, p_notes text DEFAULT ''::text, p_source_job_id text DEFAULT NULL::text, p_source_kind text DEFAULT 'manual'::text)
 RETURNS devices
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_row public.devices;
  v_status text;
  v_years integer := 5;
  v_base_source_job_id text;
begin
  if not public.current_user_is_admin() then
    raise exception 'Tylko administrator może zapisywać urządzenia.';
  end if;

  v_status := coalesce(nullif(trim(p_status), ''), 'aktywne');
  if v_status not in ('aktywne', 'do_serwisu', 'zdemontowane') then
    raise exception 'Nieprawidłowy status urządzenia.';
  end if;

  v_years := 5;

  if p_id is null then
    insert into public.devices (
      contractor_id,
      model,
      serial_number,
      installation_date,
      service_reminder_years,
      status,
      notes,
      source_job_id,
      source_kind
    )
    values (
      p_contractor_id,
      trim(coalesce(p_model, '')),
      trim(coalesce(p_serial_number, '')),
      p_installation_date,
      v_years,
      v_status,
      coalesce(p_notes, ''),
      nullif(trim(coalesce(p_source_job_id, '')), ''),
      coalesce(nullif(trim(coalesce(p_source_kind, '')), ''), 'manual')
    )
    returning * into v_row;
  else
    -- 15.12: zachowaj przedłużenie przypomnień (5 → 10 lat) przy edycji urządzenia.
    select greatest(5, least(coalesce(d.service_reminder_years, 5), 10)) into v_years
      from public.devices d where d.id = p_id;
    v_years := coalesce(v_years, 5);

    update public.devices
    set
      contractor_id = p_contractor_id,
      model = trim(coalesce(p_model, '')),
      serial_number = trim(coalesce(p_serial_number, '')),
      installation_date = p_installation_date,
      service_reminder_years = v_years,
      status = v_status,
      notes = coalesce(p_notes, ''),
      source_job_id = nullif(trim(coalesce(p_source_job_id, '')), ''),
      source_kind = coalesce(nullif(trim(coalesce(p_source_kind, '')), ''), source_kind),
      updated_at = timezone('utc', now())
    where id = p_id
    returning * into v_row;

    if v_row is null then
      raise exception 'Nie znaleziono urządzenia do edycji.';
    end if;
  end if;

  v_base_source_job_id := regexp_replace(coalesce(v_row.source_job_id, ''), '::device-[0-9]+$', '');
  if v_base_source_job_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    update public.jobs
    set service_reminder_years = greatest(v_years, least(coalesce(service_reminder_years, 5), 10))
    where id = v_base_source_job_id::uuid;
  end if;

  return v_row;
end;
$function$;
