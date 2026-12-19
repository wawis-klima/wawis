-- WAWIS 15.37 — ceny paliw: codzienne zadanie z jednorazowym kodem (audyt 17.12.2026, decyzja właściciela 19.12.2026).
-- Dotąd tryb „snapshot” funkcji fuel-reference-prices uruchamiał każdy, kto znał adres (nagłówek x-wawis-snapshot: 1).
-- Ryzyko było niskie (zapis wyłącznie publicznych średnich cen, limit raz na 6 h), ale inne zadania bazy od dawna
-- przekazują jednorazowy kod. Teraz tak samo: baza wystawia kod (64 znaki, ważny 15 min, jednorazowy), funkcja
-- przyjmuje zadanie tylko po jego potwierdzeniu (claim_fuel_snapshot_v1537, wyłącznie service_role).
-- Bez zmian danych klientów, RLS i uprawnień tabel. Wzór: push_stall_alert_v1510.
-- Wycofanie: docs/fuel-snapshot-rollback-v1537.sql (stare polecenie zadania; funkcja Edge 15.36 nie wymaga kodu).

create table if not exists private.fuel_snapshot_runs_v1537 (
  id uuid primary key default gen_random_uuid(),
  run_token text not null,
  created_at timestamptz not null default now(),
  processed_at timestamptz,
  constraint fuel_snapshot_token_length_v1537 check (length(run_token) = 64)
);
revoke all on private.fuel_snapshot_runs_v1537 from public, anon, authenticated;

create or replace function private.run_fuel_snapshot_v1537()
returns uuid
language plpgsql security definer set search_path = ''
as $fn$
declare
  v_token text := encode(extensions.gen_random_bytes(32), 'hex');
  v_run_id uuid;
begin
  insert into private.fuel_snapshot_runs_v1537 (run_token) values (v_token) returning id into v_run_id;
  perform net.http_post(
    url => 'https://uohziyaudbpwmupvljyd.supabase.co/functions/v1/fuel-reference-prices',
    body => jsonb_build_object('runId', v_run_id, 'token', v_token),
    headers => '{"Content-Type":"application/json","x-wawis-snapshot":"1"}'::jsonb,
    timeout_milliseconds => 60000
  );
  delete from private.fuel_snapshot_runs_v1537 where created_at < now() - interval '90 days';
  return v_run_id;
end;
$fn$;
revoke all on function private.run_fuel_snapshot_v1537() from public, anon, authenticated;

-- Przyjęcie zadania przez funkcję Edge: kod zgodny, z ostatnich 15 min, nieużyty (jednorazowo).
create or replace function public.claim_fuel_snapshot_v1537(p_run_id uuid, p_token text)
returns boolean
language plpgsql security definer set search_path = ''
as $fn$
declare
  v_id uuid;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'fuel_snapshot_service_only' using errcode = '42501';
  end if;
  update private.fuel_snapshot_runs_v1537
     set processed_at = now()
   where id = p_run_id and run_token = p_token and processed_at is null
     and created_at > now() - interval '15 minutes'
  returning id into v_id;
  return v_id is not null;
end;
$fn$;
revoke all on function public.claim_fuel_snapshot_v1537(uuid, text) from public, anon, authenticated;
grant execute on function public.claim_fuel_snapshot_v1537(uuid, text) to service_role;

-- Codzienne zadanie (15:23) wywołuje teraz uruchamiacz z kodem zamiast stałego żądania.
select cron.alter_job(job.jobid, command := 'select private.run_fuel_snapshot_v1537();')
  from cron.job as job
 where job.jobname = 'wawis-fuel-market-prices-daily';
