-- WAWIS 15.26 — trzy funkcje bazy były wywoływalne bez logowania (rola anon; dwie także przez PUBLIC).
-- Wykryte 17.12.2026 przy zapisie uprawnień produkcji (15.25); decyzja właściciela 17.12.2026: odebrać.
-- Ryzyko przed zmianą było niskie: admin_delete_jobs_recoverable sprawdza administratora, save_job_with_access
-- wymaga zalogowania, current_user_mfa_ok zwraca tylko prawda/fałsz. Reguły bezpieczeństwa (RLS) wołają
-- current_user_mfa_ok wyłącznie dla zalogowanych, więc odebranie anon niczego nie zmienia w działaniu aplikacji.
-- Konto aplikacji (authenticated) i serwer (service_role) zachowują dostęp.
-- Wycofanie: docs/revoke-anon-execute-rollback-v1526.sql.

revoke execute on function public.admin_delete_jobs_recoverable(uuid[], boolean) from public, anon;
revoke execute on function public.save_job_with_access(uuid, jsonb, uuid[]) from public, anon;
revoke execute on function public.current_user_mfa_ok() from public, anon;

grant execute on function public.admin_delete_jobs_recoverable(uuid[], boolean) to authenticated, service_role;
grant execute on function public.save_job_with_access(uuid, jsonb, uuid[]) to authenticated, service_role;
grant execute on function public.current_user_mfa_ok() to authenticated, service_role;
