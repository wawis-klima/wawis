-- WAWIS 15.62 — wycofanie rejestratora godzin. UWAGA: kasuje zapisane godziny pracy; najpierw kopia.
-- Uruchamia wyłącznie właściciel po osobnej decyzji. Funkcję serwera time-clock usuwa się osobno w panelu Supabase.
-- Zdjęcia z odbić (15.75) kasuje się osobno w panelu Supabase: Storage → work-time-photos.
begin;
drop policy if exists work_time_photos_admin_read_v1575 on storage.objects;
do $do$
declare v_sig text;
begin
  for v_sig in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                where n.nspname in ('public', 'private') and p.proname like '%work_time%' loop
    execute format('drop function if exists %s cascade', v_sig);
  end loop;
end
$do$;
drop table if exists public.work_time_leave_limits, public.work_time_absences, public.work_time_changes, public.work_time_punches, public.work_time_entries, public.work_time_cards, public.work_time_people, public.work_time_devices;
commit;
