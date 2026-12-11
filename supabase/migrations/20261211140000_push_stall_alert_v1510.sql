-- WAWIS 15.10 — SMS do administratora, gdy PUSH na jego telefonie się zatnie (decyzja właściciela 11.12.2026:
-- „SMS na 606 553 984”).
--
-- Tło: 9–11.12.2026 (i wcześniej w listopadzie) Apple przyjmował PUSH do iPhone'a administratora (201), ale
-- doręczał je dopiero po kilku godzinach, gdy telefon odnowił połączenie. Telefon potwierdza odbiór każdego PUSH
-- (push_delivery_log.received_at, od 12.65). Brak potwierdzenia przez 15 minut = PUSH się zaciął.
--
-- Zadanie bazy co 5 minut (6:00–21:59 czasu polskiego) sprawdza administratorów z aktywną subskrypcją:
-- czy jest wysłany PUSH (status 'sent') sprzed 15 minut–3 godzin, którego telefon nie potwierdził, nowszy niż
-- aktualna subskrypcja (po ponownym włączeniu PUSH stare wpisy się nie liczą) i nowszy niż poprzednie ostrzeżenie.
-- Najwyżej jedno ostrzeżenie na 6 godzin. Gdy warunek spełniony: zapis ostrzeżenia z jednorazowym kodem i wywołanie
-- funkcji Edge push-stall-alert (wzorzec 14.17/14.76), która wysyła SMS na numer serwisowy z ustawień SMS.
-- Bez nowych sekretów, bez zmian w istniejących tabelach i danych.
-- Wycofanie: docs/push-stall-alert-rollback-v1510.sql.

create extension if not exists pg_net with schema extensions;

create table if not exists private.push_stall_alerts_v1510 (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  run_token text not null,
  oldest_push_at timestamptz not null,
  stalled_count integer not null default 0,
  created_at timestamptz not null default now(),
  processed_at timestamptz,
  result jsonb,
  constraint push_stall_token_length_v1510 check (length(run_token) = 64)
);
create index if not exists push_stall_alerts_user_v1510 on private.push_stall_alerts_v1510 (user_id, created_at desc);
revoke all on private.push_stall_alerts_v1510 from public, anon, authenticated;

-- Administratorzy, u których PUSH się zaciął (bez skutków ubocznych; używane przez zadanie i test).
create or replace function private.push_stalled_admins_v1510(p_now timestamptz default now())
returns table (user_id uuid, oldest_push_at timestamptz, stalled_count integer)
language sql stable security definer set search_path = ''
as $fn$
  select l.user_id, min(l.created_at) as oldest_push_at, count(*)::integer as stalled_count
  from public.push_delivery_log l
  join public.profiles p on p.id = l.user_id and lower(btrim(coalesce(p.role, ''))) in ('administrator', 'admin')
  where l.status = 'sent'
    and l.received_at is null
    and l.created_at <= p_now - interval '15 minutes'
    and l.created_at > p_now - interval '3 hours'
    and l.created_at > (
      select max(s.created_at) from public.push_subscriptions s
      where s.user_id = l.user_id and s.is_active = true
    )
    and not exists (
      select 1 from private.push_stall_alerts_v1510 a
      where a.user_id = l.user_id
        and (a.created_at > p_now - interval '6 hours' or a.created_at >= l.created_at)
    )
  group by l.user_id;
$fn$;
revoke all on function private.push_stalled_admins_v1510(timestamptz) from public, anon, authenticated;

-- Przyjęcie zadania przez funkcję Edge: kod zgodny, z ostatnich 15 min, niewykonane (jednorazowo).
create or replace function public.claim_push_stall_alert_v1510(p_run_id uuid, p_token text)
returns jsonb
language plpgsql security definer set search_path = ''
as $fn$
declare
  v_row private.push_stall_alerts_v1510%rowtype;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'push_stall_service_only' using errcode = '42501';
  end if;
  update private.push_stall_alerts_v1510
     set processed_at = now()
   where id = p_run_id and run_token = p_token and processed_at is null
     and created_at > now() - interval '15 minutes'
  returning * into v_row;
  if v_row.id is null then
    return null;
  end if;
  return jsonb_build_object(
    'userId', v_row.user_id,
    'oldestPushAt', v_row.oldest_push_at,
    'stalledCount', v_row.stalled_count
  );
end;
$fn$;
revoke all on function public.claim_push_stall_alert_v1510(uuid, text) from public, anon, authenticated;
grant execute on function public.claim_push_stall_alert_v1510(uuid, text) to service_role;

create or replace function public.finish_push_stall_alert_v1510(p_run_id uuid, p_token text, p_result jsonb)
returns boolean
language plpgsql security definer set search_path = ''
as $fn$
declare changed boolean := false;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'push_stall_service_only' using errcode = '42501';
  end if;
  update private.push_stall_alerts_v1510 set result = p_result
   where id = p_run_id and run_token = p_token
  returning true into changed;
  return coalesce(changed, false);
end;
$fn$;
revoke all on function public.finish_push_stall_alert_v1510(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.finish_push_stall_alert_v1510(uuid, text, jsonb) to service_role;

-- Co 5 minut: w godzinach 6:00–21:59 (Europe/Warsaw) — zaciętym administratorom jedno ostrzeżenie SMS.
create or replace function private.run_push_stall_check_v1510()
returns integer language plpgsql security definer set search_path = ''
as $fn$
declare
  v_hour integer := extract(hour from (now() at time zone 'Europe/Warsaw'))::integer;
  v_stalled record;
  v_run_id uuid;
  v_token text;
  v_sent integer := 0;
begin
  if v_hour < 6 or v_hour >= 22 then
    return 0;
  end if;
  for v_stalled in select * from private.push_stalled_admins_v1510(now()) loop
    v_token := encode(extensions.gen_random_bytes(32), 'hex');
    insert into private.push_stall_alerts_v1510 (user_id, run_token, oldest_push_at, stalled_count)
    values (v_stalled.user_id, v_token, v_stalled.oldest_push_at, v_stalled.stalled_count)
    returning id into v_run_id;
    perform net.http_post(
      url => 'https://uohziyaudbpwmupvljyd.supabase.co/functions/v1/push-stall-alert',
      body => jsonb_build_object('eventType', 'push_stall_v1510', 'runId', v_run_id, 'token', v_token),
      headers => '{"Content-Type":"application/json"}'::jsonb,
      timeout_milliseconds => 30000
    );
    v_sent := v_sent + 1;
  end loop;
  delete from private.push_stall_alerts_v1510 where created_at < now() - interval '180 days';
  return v_sent;
end;
$fn$;
revoke all on function private.run_push_stall_check_v1510() from public, anon, authenticated;

do $block$
begin
  if not exists (select 1 from cron.job where jobname = 'wawis-push-stall-v1510') then
    perform cron.schedule('wawis-push-stall-v1510', '*/5 * * * *', 'select private.run_push_stall_check_v1510();');
  end if;
end
$block$;
