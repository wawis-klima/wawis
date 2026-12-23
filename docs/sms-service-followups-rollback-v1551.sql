-- WAWIS 15.51 — wycofanie „Przeglądów po SMS”. Wykonywać dopiero po powrocie aplikacji do 15.50.
-- Usuwa wyłącznie oznaczenia z tej listy (umówiony / zrobiony / nie chce). Klienci, urządzenia, montaże, SMS-y
-- i przeglądy z protokołem pozostają bez zmian.
drop function if exists public.admin_set_sms_followup_v1551(uuid, text, date, boolean);
drop function if exists public.admin_sms_followups_v1551();
drop function if exists private.sms_followup_covers_v1551(text, timestamptz, timestamptz);
drop view if exists private.sms_followup_last_sms_v1551;
drop table if exists private.sms_service_followups_v1551;
