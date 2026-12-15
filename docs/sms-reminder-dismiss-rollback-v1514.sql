-- WAWIS 15.14 — wycofanie przycisku „Usuń” w „Po okresie przypomnień”.
-- Usunięte pozycje wrócą na listę (żadne dane urządzeń, klientów ani SMS nie były zmieniane).
drop function if exists public.admin_list_ended_reminder_dismissals_v1514();
drop function if exists public.admin_dismiss_ended_reminder_v1514(uuid, uuid);
drop table if exists private.sms_reminder_dismissals_v1514;
