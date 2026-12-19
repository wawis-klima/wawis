-- WAWIS 15.38 — wycofanie reguły „zastąpionych” subskrypcji PUSH (zostaje sprzątanie 7 dni z 13.84).
select cron.unschedule(jobid) from cron.job where jobname = 'wawis-push-replaced-v1538';
-- Opcjonalnie: drop function private.deactivate_replaced_push_subscriptions_v1538(integer);
-- Subskrypcje wyłączone przez regułę nie wymagają przywracania: telefon odtwarza subskrypcję przy otwarciu aplikacji.
