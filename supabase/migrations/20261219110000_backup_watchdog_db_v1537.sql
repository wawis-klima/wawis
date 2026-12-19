-- WAWIS 15.37 — strażnik kopii zapasowej na harmonogramie bazy (decyzja właściciela 19.12.2026: „Strażnik kopii
-- na harmonogramie bazy zamiast GitHuba”; alarm PUSH; ponawianie kopii zostaje w strażniku GitHuba).
-- Powód: GitHub pomija albo opóźnia zaplanowane przebiegi (strażnik GitHuba co godzinę miał 3 przebiegi na ~15 h).
-- pg_cron w bazie uruchamia się punktualnie: co godzinę 7:00–20:59 (Warszawa) wystawia jednorazowy kod i woła funkcję
-- Edge backup-watchdog, która sprawdza w publicznym API GitHuba wiek ostatniej udanej kopii (próg 26 h) i wysyła PUSH
-- administratorom — jeden na jedną przerwę w kopiach. Bez zmian danych klientów, RLS i uprawnień tabel.
-- Wzór: notify-new-login (14.76), push_stall_alert (15.10).
-- Wycofanie: docs/backup-watchdog-db-rollback-v1537.sql.

create table if not exists private.backup_watchdog_runs_v1537 (
  id uuid primary key default gen_random_uuid(),
  run_token text not null,
  created_at timestamptz not null default now(),
  processed_at timestamptz,
  result jsonb,
  constraint backup_watchdog_token_length_v1537 check (length(run_token) = 64)
);
revoke all on private.backup_watchdog_runs_v1537 from public, anon, authenticated;

create or replace function private.run_backup_watchdog_v1537()
returns uuid
language plpgsql security definer set search_path = ''
as $fn$
declare
  v_hour integer := extract(hour from (now() at time zone 'Europe/Warsaw'))::integer;
  v_token text;
  v_run_id uuid;
begin
  -- PUSH bez budzenia w nocy: kopia z nocy sprawdzana od 7:00.
  if v_hour < 7 or v_hour >= 21 then
    return null;
  end if;
  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into private.backup_watchdog_runs_v1537 (run_token) values (v_token) returning id into v_run_id;
  perform net.http_post(
    url => 'https://uohziyaudbpwmupvljyd.supabase.co/functions/v1/backup-watchdog',
    body => jsonb_build_object('eventType', 'backup_watchdog_v1537', 'runId', v_run_id, 'token', v_token),
    headers => '{"Content-Type":"application/json"}'::jsonb,
    timeout_milliseconds => 30000
  );
  delete from private.backup_watchdog_runs_v1537 where created_at < now() - interval '60 days';
  return v_run_id;
end;
$fn$;
revoke all on function private.run_backup_watchdog_v1537() from public, anon, authenticated;

-- Przyjęcie zadania przez funkcję Edge: kod zgodny, z ostatnich 15 min, nieużyty (jednorazowo).
create or replace function public.claim_backup_watchdog_v1537(p_run_id uuid, p_token text)
returns boolean
language plpgsql security definer set search_path = ''
as $fn$
declare
  v_id uuid;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'backup_watchdog_service_only' using errcode = '42501';
  end if;
  update private.backup_watchdog_runs_v1537
     set processed_at = now()
   where id = p_run_id and run_token = p_token and processed_at is null
     and created_at > now() - interval '15 minutes'
  returning id into v_id;
  return v_id is not null;
end;
$fn$;
revoke all on function public.claim_backup_watchdog_v1537(uuid, text) from public, anon, authenticated;
grant execute on function public.claim_backup_watchdog_v1537(uuid, text) to service_role;

-- Wynik sprawdzenia (wiek kopii, wysłane PUSH, błąd odczytu) — do diagnostyki zapytaniem SELECT.
create or replace function public.finish_backup_watchdog_v1537(p_run_id uuid, p_token text, p_result jsonb)
returns boolean
language plpgsql security definer set search_path = ''
as $fn$
declare changed boolean := false;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'backup_watchdog_service_only' using errcode = '42501';
  end if;
  update private.backup_watchdog_runs_v1537 set result = p_result
   where id = p_run_id and run_token = p_token
  returning true into changed;
  return coalesce(changed, false);
end;
$fn$;
revoke all on function public.finish_backup_watchdog_v1537(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.finish_backup_watchdog_v1537(uuid, text, jsonb) to service_role;

do $do$
begin
  if not exists (select 1 from cron.job where jobname = 'wawis-backup-watchdog-v1537') then
    perform cron.schedule('wawis-backup-watchdog-v1537', '29 * * * *', 'select private.run_backup_watchdog_v1537();');
  end if;
end;
$do$;
