-- WAWIS 15.14 — moduł SMS, „Po okresie przypomnień”: przycisk „Usuń” (decyzja właściciela 15.12.2026: bez przedłużenia
-- i bez SMS — „po prostu usuń i koniec”).
--
-- „Usuń” zdejmuje urządzenie (albo montaż bez urządzenia) z listy „Po okresie przypomnień”. Nie usuwa urządzenia,
-- klienta, montażu ani historii SMS i nie zmienia ich danych — zapisuje tylko, że administrator zamknął sprawę
-- (private.sms_reminder_dismissals_v1514: kto i kiedy). Okres przypomnień i tak się skończył, więc żadne SMS-y
-- nie wychodzą. Dostęp wyłącznie przez funkcje administratora (z MFA).
-- Przywrócenie pozycji na listę: delete from private.sms_reminder_dismissals_v1514 where device_id = '<id>';
-- Wycofanie całości: docs/sms-reminder-dismiss-rollback-v1514.sql.

create table if not exists private.sms_reminder_dismissals_v1514 (
  id uuid primary key default gen_random_uuid(),
  device_id uuid references public.devices(id) on delete cascade,
  job_id uuid references public.jobs(id) on delete cascade,
  dismissed_at timestamptz not null default now(),
  dismissed_by uuid,
  constraint sms_reminder_dismissal_target_v1514 check ((device_id is null) <> (job_id is null))
);
create unique index if not exists sms_reminder_dismissals_device_v1514 on private.sms_reminder_dismissals_v1514 (device_id) where device_id is not null;
create unique index if not exists sms_reminder_dismissals_job_v1514 on private.sms_reminder_dismissals_v1514 (job_id) where job_id is not null;
revoke all on private.sms_reminder_dismissals_v1514 from public, anon, authenticated;

create or replace function public.admin_dismiss_ended_reminder_v1514(p_device_id uuid default null, p_job_id uuid default null)
returns boolean
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if not public.current_user_is_admin() then
    raise exception 'Tylko administrator może usuwać pozycje z listy przypomnień.' using errcode = '42501';
  end if;
  if (p_device_id is null) = (p_job_id is null) then
    raise exception 'Wskaż jedno urządzenie albo jeden montaż.' using errcode = '22023';
  end if;
  if p_device_id is not null then
    if not exists (select 1 from public.devices d where d.id = p_device_id) then
      raise exception 'Nie znaleziono urządzenia.' using errcode = 'P0002';
    end if;
    insert into private.sms_reminder_dismissals_v1514 (device_id, dismissed_by) values (p_device_id, auth.uid())
    on conflict (device_id) where device_id is not null do nothing;
  else
    if not exists (select 1 from public.jobs j where j.id = p_job_id) then
      raise exception 'Nie znaleziono montażu.' using errcode = 'P0002';
    end if;
    insert into private.sms_reminder_dismissals_v1514 (job_id, dismissed_by) values (p_job_id, auth.uid())
    on conflict (job_id) where job_id is not null do nothing;
  end if;
  return true;
end;
$fn$;
revoke all on function public.admin_dismiss_ended_reminder_v1514(uuid, uuid) from public, anon;
grant execute on function public.admin_dismiss_ended_reminder_v1514(uuid, uuid) to authenticated;

create or replace function public.admin_list_ended_reminder_dismissals_v1514()
returns table (device_id uuid, job_id uuid)
language plpgsql
stable
security definer
set search_path = ''
as $fn$
begin
  if not public.current_user_is_admin() then
    raise exception 'Tylko administrator.' using errcode = '42501';
  end if;
  return query select d.device_id, d.job_id from private.sms_reminder_dismissals_v1514 d;
end;
$fn$;
revoke all on function public.admin_list_ended_reminder_dismissals_v1514() from public, anon;
grant execute on function public.admin_list_ended_reminder_dismissals_v1514() to authenticated;
