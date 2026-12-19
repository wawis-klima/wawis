-- WAWIS 15.37 — wycofanie jednorazowego kodu dla cen paliw (powrót do stanu 15.36).
-- 1) Najpierw wdrożyć poprzednią wersję funkcji Edge fuel-reference-prices (bez sprawdzania kodu, git 15.36).
-- 2) Potem przywrócić stare polecenie zadania:
select cron.alter_job(job.jobid, command := $cmd$select net.http_post( url := 'https://uohziyaudbpwmupvljyd.supabase.co/functions/v1/fuel-reference-prices', headers := '{"Content-Type":"application/json","x-wawis-snapshot":"1"}'::jsonb, body := '{}'::jsonb, timeout_milliseconds := 60000 );$cmd$)
  from cron.job as job
 where job.jobname = 'wawis-fuel-market-prices-daily';
-- 3) Opcjonalnie: drop function public.claim_fuel_snapshot_v1537(uuid, text); drop function private.run_fuel_snapshot_v1537();
--    drop table private.fuel_snapshot_runs_v1537;
