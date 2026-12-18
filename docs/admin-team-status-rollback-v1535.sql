-- WAWIS 15.35 — wycofanie karty „Zespół” po stronie bazy (funkcja tylko do odczytu, bez danych do przywracania).
-- Aplikacja bez tej funkcji pokazuje na karcie „Zespół” komunikat o braku danych, reszta Centrum 360 działa.
drop function if exists public.admin_team_status_v1535();
