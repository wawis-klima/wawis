-- WAWIS 15.35 — karta „Zespół” w Centrum 360 (audyt 17.12.2026, decyzja właściciela 18.12.2026: „kartę zespół”).
-- Jeden wiersz na osobę: wersja aplikacji (ostatnio zgłoszona), ostatnia aktywność, stan powiadomień PUSH,
-- zdjęcia czekające w kolejce telefonu, problemy z tabliczkami z 7 dni. Problem Krystiana (PUSH na starym
-- telefonie, 0 wyświetlonych od 8.10) byłby widoczny od pierwszego dnia.
--
-- Funkcja TYLKO ODCZYTUJE istniejące dane (profiles, app_diagnostic_events, push_subscriptions, push_delivery_log,
-- photos, auth.users.last_sign_in_at). Bez nowych tabel, bez zmian danych, RLS i uprawnień tabel.
-- Dostęp: wyłącznie administrator (public.current_user_is_admin()); konto anon nie ma prawa wywołania (15.26).
-- Zwraca tylko pola potrzebne karcie — bez adresów e-mail, punktów końcowych PUSH ani treści zdarzeń.
-- Wycofanie: docs/admin-team-status-rollback-v1535.sql (drop function).

create or replace function public.admin_team_status_v1535()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $fn$
declare
  v_rows jsonb;
begin
  if not public.current_user_is_admin() then
    raise exception 'Tylko administrator może odczytać stan zespołu.' using errcode = '42501';
  end if;

  select coalesce(pg_catalog.jsonb_agg(row_data order by sort_role, sort_name), '[]'::jsonb)
    into v_rows
    from (
      select
        case when lower(coalesce(p.role, '')) in ('administrator', 'admin') then 1 else 0 end as sort_role,
        lower(coalesce(p.full_name, '')) as sort_name,
        pg_catalog.jsonb_build_object(
          'user_id', p.id,
          'full_name', coalesce(nullif(btrim(p.full_name), ''), 'Bez nazwy'),
          'role', coalesce(p.role, ''),
          'phone_version', phone.app_version,
          'phone_seen_at', phone.occurred_at,
          'queue_pending', case when phone.occurred_at > now() - interval '7 days' then phone.queue_pending end,
          'queue_errors', case when phone.occurred_at > now() - interval '7 days' then phone.queue_errors end,
          'last_activity_at', greatest(
            (select max(e.occurred_at) from public.app_diagnostic_events e where e.user_id = p.id),
            (select max(ph.created_at)::timestamptz from public.photos ph where ph.uploaded_by = p.id),
            (select u.last_sign_in_at from auth.users u where u.id = p.id)
          ),
          'push_active_subscriptions', (select count(*) from public.push_subscriptions s where s.user_id = p.id and s.is_active),
          'push_sent_30d', (select count(*) from public.push_delivery_log l
                             where l.user_id = p.id and l.status = 'sent' and l.created_at > now() - interval '30 days'),
          'push_displayed_30d', (select count(*) from public.push_delivery_log l
                                  where l.user_id = p.id and l.status = 'sent' and l.displayed_at is not null
                                    and l.created_at > now() - interval '30 days'),
          'push_last_displayed_at', (select max(l.displayed_at) from public.push_delivery_log l where l.user_id = p.id),
          'nameplate_issues_7d', (select count(*) from public.app_diagnostic_events e
                                   where e.user_id = p.id and e.event_type like 'nameplate.%'
                                     and e.occurred_at > now() - interval '7 days'),
          'photos_7d', (select count(*) from public.photos ph
                         where ph.uploaded_by = p.id and ph.created_at > (now() - interval '7 days')::timestamp)
        ) as row_data
      from public.profiles p
      left join lateral (
        select e.app_version, e.occurred_at, e.queue_pending, e.queue_errors
          from public.app_diagnostic_events e
         where e.user_id = p.id and e.platform = 'mobile' and e.app_version is not null
         order by e.occurred_at desc
         limit 1
      ) phone on true
    ) team;

  return pg_catalog.jsonb_build_object('generated_at', now(), 'rows', v_rows);
end;
$fn$;

revoke all on function public.admin_team_status_v1535() from public, anon;
grant execute on function public.admin_team_status_v1535() to authenticated, service_role;
