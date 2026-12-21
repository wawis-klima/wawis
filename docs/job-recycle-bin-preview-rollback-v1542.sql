-- WAWIS 15.42 — wycofanie podglądu karty z kosza (tylko na wyraźne polecenie właściciela).
-- Kolejność: najpierw aplikacja 15.41 i funkcja Edge job-recycle-bin-purge z 15.41 (bez akcji „preview”), potem ten plik.
-- Kosz, przywracanie i trwałe usuwanie (15.41) zostają bez zmian. Niczego nie usuwa z danych.
begin;
drop function if exists public.job_recycle_bin_preview_files_v1542(uuid, uuid);
drop function if exists public.admin_get_job_recycle_bin_entry_v1542(uuid);
commit;
