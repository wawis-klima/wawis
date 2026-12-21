-- WAWIS 15.41 — wycofanie kosza zleceń (tylko na wyraźne polecenie właściciela).
-- Kolejność: najpierw aplikacja 15.40 (bez karty „Kosz zleceń”), potem usunięcie funkcji Edge job-recycle-bin-purge
-- w panelu Supabase, na końcu ten plik. Nie przywraca plików ani kart już usuniętych na zawsze (te są tylko
-- w zaszyfrowanej kopii R2 — docs/BACKUP-R2.md). Wpisy kosza i dane kart zostają bez zmian.
begin;

drop function if exists public.job_orphan_files_audit_v1541(uuid, integer);
drop function if exists public.job_orphan_files_v1541(uuid);
drop function if exists public.job_purge_finalize_v1541(uuid, uuid, integer);
drop function if exists public.job_purge_prepare_v1541(uuid, uuid);
drop function if exists public.admin_job_orphan_files_summary_v1541();
drop function if exists public.admin_list_job_recycle_bin_v1541();
drop function if exists private.job_orphan_files_v1541();
drop function if exists private.job_storage_objects_v1541(uuid);
drop function if exists private.json_array_or_empty_v1541(jsonb);
drop trigger if exists job_recycle_bin_restore_guard_v1541 on private.job_recycle_bin;
drop function if exists private.job_recycle_bin_restore_guard_v1541();
-- Rejestr trwałych usunięć i kolumna purge_started_at zostają (ślad, kto i kiedy usuwał; kolumna nie przeszkadza 15.40).

commit;
