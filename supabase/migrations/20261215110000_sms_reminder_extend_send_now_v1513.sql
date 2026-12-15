-- WAWIS 15.13 — moduł SMS: „Przedłuż o 5 lat i wyślij SMS teraz” (decyzja właściciela 15.12.2026: dwa przyciski,
-- bo przy montażu np. z lipca po samym przedłużeniu pierwszy SMS przyszedłby dopiero w lipcu).
--
-- public.admin_extend_service_reminders_v1513(p_device_id, p_job_id, p_send_now):
--   • przedłużenie jak w 15.12 (admin_extend_service_reminders_v1512: tylko po okresie, 5 → 10 lat);
--   • p_send_now = true: SMS od razu — funkcja przygotowuje wpis „niewysłany” (albo zwraca istniejący wpis z kolejki
--     lub niewysłanych), a aplikacja wysyła go tą samą drogą co „Wyślij ponownie” w „Niewysłanych”
--     (send-service-sms, retry_not_sent: zgoda SMS, aktualny telefon, jedna wysyłka na klienta). SMS teraz nie
--     zabiera przyszłej rocznicy — kolejne przypomnienia w rocznice montażu (szczegóły niżej).
--   Brak zgody SMS albo telefonu → błąd i nic się nie zmienia (przedłużenie też się wycofuje).
--   Gdy sama wysyłka się nie uda, przedłużenie zostaje, a wpis czeka w „Niewysłanych”.
-- Bez zmian istniejących danych przy wdrożeniu. Wycofanie: drop function (docs/sms-reminder-extend-rollback-v1512.sql).

create or replace function public.admin_extend_service_reminders_v1513(
  p_device_id uuid default null,
  p_job_id uuid default null,
  p_send_now boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_today date := (now() at time zone 'Europe/Warsaw')::date;
  v_result jsonb;
  v_device public.devices%rowtype;
  v_job public.jobs%rowtype;
  v_contractor public.contractors%rowtype;
  v_job_id uuid;
  v_install date;
  v_phone text;
  v_client text;
  v_cycle integer;
  v_cycle_due date;
  v_due date;
  v_next_due date;
  v_group_id uuid;
  v_log public.sms_log%rowtype;
  v_log_id uuid;
begin
  v_result := public.admin_extend_service_reminders_v1512(p_device_id, p_job_id);
  if not coalesce(p_send_now, false) then
    return v_result;
  end if;

  -- Dane do wysyłki: urządzenie z montażu → montaż; starsze urządzenie → kontrahent; montaż bez urządzenia → montaż.
  if p_device_id is not null then
    select * into v_device from public.devices where id = p_device_id;
    if btrim(coalesce(v_device.source_job_id, '')) <> '' then
      v_job_id := private.sms_source_job_uuid(btrim(v_device.source_job_id));
    end if;
    if v_job_id is not null and not exists (select 1 from public.jobs j where j.id = v_job_id) then
      v_job_id := null;
    end if;
    v_install := v_device.installation_date;
  else
    v_job_id := p_job_id;
  end if;

  if v_job_id is not null then
    select * into v_job from public.jobs where id = v_job_id;
    if v_job.sms_consent is not true or v_job.sms_reminder_enabled is not true then
      raise exception 'Klient nie ma zgody na SMS — nic nie zmieniono.' using errcode = '22023';
    end if;
    v_phone := private.normalize_sms_phone(coalesce(nullif(btrim(v_job.sms_recipient_phone), ''), v_job.phone));
    v_client := coalesce(nullif(btrim(v_job.client), ''), nullif(btrim(v_job.title), ''), 'Kliencie');
    v_install := coalesce(v_install, v_job.installation_date);
  else
    if v_device.sms_consent is not true or v_device.sms_reminder_enabled is not true then
      raise exception 'Klient nie ma zgody na SMS — nic nie zmieniono.' using errcode = '22023';
    end if;
    select * into v_contractor from public.contractors where id = v_device.contractor_id;
    v_phone := private.normalize_sms_phone(v_contractor.phone);
    v_client := coalesce(nullif(btrim(v_contractor.company_name), ''), nullif(btrim(v_contractor.contact_person), ''), 'Kliencie');
  end if;
  if v_phone is null then
    raise exception 'Klient nie ma prawidłowego numeru telefonu — nic nie zmieniono.' using errcode = '22023';
  end if;

  -- SMS teraz nie zabiera przyszłej rocznicy:
  --  • pierwsza rocznica nowego okresu (cykl 6) już minęła albo trwa → wysyłamy ją teraz, następna to cykl 7;
  --  • cykl 6 dopiero przed nami (np. montaż z lipca) → dodatkowy SMS teraz zapisany jako zaległe przypomnienie
  --    ostatniego cyklu starego okresu (5) z dzisiejszą datą; cykl 6 przyjdzie normalnie w rocznicę.
  v_cycle := (v_result->>'years')::integer - 4;
  v_cycle_due := private.service_sms_due_date(v_install, v_cycle);
  if v_cycle_due <= v_today then
    v_due := v_cycle_due;
    v_next_due := private.service_sms_due_date(v_install, v_cycle + 1);
  else
    v_next_due := v_cycle_due;
    v_cycle := v_cycle - 1;
    v_due := v_today;
  end if;

  -- Istniejący wpis tego cyklu (kolejka do zatwierdzenia albo niewysłany) — bez duplikatu.
  select * into v_log from public.sms_log l
   where l.sms_type = 'service_reminder'
     and l.reminder_cycle = v_cycle
     and (case when p_device_id is not null then l.device_id = p_device_id else l.job_id = p_job_id and l.device_id is null end)
     and lower(btrim(coalesce(l.status, ''))) in ('pending_approval', 'not_sent')
     and l.provider_message_id is null and l.sent_at is null and l.delivered_at is null
   order by l.created_at desc
   limit 1;

  if v_log.id is null then
    v_group_id := private.ensure_sms_reminder_group_for_member(v_phone, v_due, p_device_id, v_job_id);
    insert into public.sms_log (
      job_id, device_id, client, phone, message, sms_type, provider, status, planned_for, created_by, error_message,
      reminder_cycle, reminder_due_date, reminder_group_id, reminder_group_primary
    ) values (
      v_job_id, p_device_id, v_client, v_phone, 'Przypomnienie wysyłane od razu po przedłużeniu przypomnień.',
      'service_reminder', 'smsapi', 'not_sent', now(), auth.uid(),
      'Przedłużenie przypomnień o 5 lat — wysyłka od razu.',
      v_cycle, v_due, v_group_id,
      not exists (select 1 from public.sms_log g where g.reminder_group_id = v_group_id and g.reminder_group_primary)
    )
    returning id into v_log_id;
    v_log.status := 'not_sent';
  else
    v_log_id := v_log.id;
  end if;

  return v_result || jsonb_build_object(
    'sendLogId', v_log_id,
    'sendLogStatus', lower(btrim(coalesce(v_log.status, 'not_sent'))),
    'sendCycle', v_cycle,
    'nextDueDate', v_next_due,
    'nextDueNow', false
  );
end;
$fn$;
revoke all on function public.admin_extend_service_reminders_v1513(uuid, uuid, boolean) from public, anon;
grant execute on function public.admin_extend_service_reminders_v1513(uuid, uuid, boolean) to authenticated;
