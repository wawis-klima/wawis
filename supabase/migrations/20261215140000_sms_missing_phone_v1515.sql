-- WAWIS 15.15 — moduł SMS: kafelek „Brak telefonu” (decyzja właściciela 15.12.2026). Klienci ze zgodą na SMS, którym
-- kolejka po cichu nie wysyła przypomnień, bo nie mają prawidłowego numeru (15.12.2026: 75 urządzeń).
--
-- public.admin_set_sms_phone_v1515(p_device_id, p_job_id, p_phone): administrator (z MFA) wpisuje numer do SMS.
--   • starsze urządzenie (import) → telefon kontrahenta (contractors.phone; z niego korzysta kolejka i wysyłka),
--   • urządzenie z montażu albo montaż → jobs.sms_recipient_phone (numer do SMS; kontakt w montażu bez zmian).
--   Numer musi być prawidłowym polskim numerem (jak przy wysyłce: private.normalize_sms_phone); zapis: 9 cyfr.
-- Bez zmian istniejących danych przy wdrożeniu. Wycofanie: drop function (docs/sms-missing-phone-rollback-v1515.sql).

create or replace function public.admin_set_sms_phone_v1515(p_device_id uuid default null, p_job_id uuid default null, p_phone text default '')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_device public.devices%rowtype;
  v_job_id uuid;
  v_normalized text;
  v_phone text;
begin
  if not public.current_user_is_admin() then
    raise exception 'Tylko administrator może zmieniać numer do SMS.' using errcode = '42501';
  end if;
  if (p_device_id is null) = (p_job_id is null) then
    raise exception 'Wskaż jedno urządzenie albo jeden montaż.' using errcode = '22023';
  end if;
  v_normalized := private.normalize_sms_phone(p_phone);
  if v_normalized is null then
    raise exception 'Numer telefonu powinien mieć 9 cyfr (polski numer).' using errcode = '22023';
  end if;
  v_phone := right(v_normalized, 9);

  if p_device_id is not null then
    select * into v_device from public.devices where id = p_device_id;
    if v_device.id is null then
      raise exception 'Nie znaleziono urządzenia.' using errcode = 'P0002';
    end if;
    if btrim(coalesce(v_device.source_job_id, '')) <> '' then
      v_job_id := private.sms_source_job_uuid(btrim(v_device.source_job_id));
      if v_job_id is null or not exists (select 1 from public.jobs j where j.id = v_job_id) then
        raise exception 'Urządzenie ma nieprawidłowe powiązanie z montażem — popraw je w karcie urządzenia.' using errcode = '22023';
      end if;
    else
      if v_device.contractor_id is null then
        raise exception 'Urządzenie nie ma przypisanego klienta.' using errcode = '22023';
      end if;
      update public.contractors set phone = v_phone where id = v_device.contractor_id;
      return jsonb_build_object('phone', v_phone, 'target', 'contractor');
    end if;
  else
    v_job_id := p_job_id;
    if not exists (select 1 from public.jobs j where j.id = v_job_id) then
      raise exception 'Nie znaleziono montażu.' using errcode = 'P0002';
    end if;
  end if;

  update public.jobs set sms_recipient_phone = v_phone where id = v_job_id;
  return jsonb_build_object('phone', v_phone, 'target', 'job');
end;
$fn$;
revoke all on function public.admin_set_sms_phone_v1515(uuid, uuid, text) from public, anon;
grant execute on function public.admin_set_sms_phone_v1515(uuid, uuid, text) to authenticated;
