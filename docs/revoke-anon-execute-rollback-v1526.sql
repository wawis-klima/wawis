-- Wycofanie WAWIS 15.26 (przywraca stan sprzed 17.12.2026 — niezalecane, dostęp bez logowania).
grant execute on function public.admin_delete_jobs_recoverable(uuid[], boolean) to public, anon;
grant execute on function public.save_job_with_access(uuid, jsonb, uuid[]) to public, anon;
grant execute on function public.current_user_mfa_ok() to anon;
