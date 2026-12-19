-- WAWIS 15.37 — wycofanie strażnika kopii w bazie (strażnik GitHuba działa niezależnie i zostaje).
select cron.unschedule('wawis-backup-watchdog-v1537') where exists (select 1 from cron.job where jobname = 'wawis-backup-watchdog-v1537');
-- Opcjonalnie (po wyłączeniu zadania):
-- drop function public.finish_backup_watchdog_v1537(uuid, text, jsonb);
-- drop function public.claim_backup_watchdog_v1537(uuid, text);
-- drop function private.run_backup_watchdog_v1537();
-- drop table private.backup_watchdog_runs_v1537;
-- Funkcję Edge backup-watchdog usuwa się w panelu Supabase (Edge Functions → backup-watchdog → Delete).
