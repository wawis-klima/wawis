-- WAWIS 15.10 — wycofanie ostrzeżenia SMS o zaciętych PUSH.
-- Wyłącza zadanie i usuwa funkcje; tabela z historią ostrzeżeń zostaje (nie zawiera danych klientów).
do $block$
begin
  if exists (select 1 from cron.job where jobname = 'wawis-push-stall-v1510') then
    perform cron.unschedule('wawis-push-stall-v1510');
  end if;
end
$block$;
drop function if exists private.run_push_stall_check_v1510();
drop function if exists public.claim_push_stall_alert_v1510(uuid, text);
drop function if exists public.finish_push_stall_alert_v1510(uuid, text, jsonb);
drop function if exists private.push_stalled_admins_v1510(timestamptz);
-- Funkcję Edge push-stall-alert można zostawić: bez zadania bazy nikt jej nie wywoła (odrzuca żądania bez kodu).
