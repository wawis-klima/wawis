-- WAWIS 15.15 — wycofanie zapisu numeru z kafelka „Brak telefonu”.
-- Zapisane numery zostają u klientów / w montażach (to poprawne dane kontaktowe).
drop function if exists public.admin_set_sms_phone_v1515(uuid, uuid, text);
-- Kolejka SMS: przywrócenie tworzenia wpisów za minione lata = ponowne wdrożenie generate-service-sms-queue z 15.14
-- (git show <commit 15.14>:supabase/functions/generate-service-sms-queue/index.ts).
