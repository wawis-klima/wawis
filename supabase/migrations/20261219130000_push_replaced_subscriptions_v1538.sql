-- WAWIS 15.38 — podwójne PUSH po zmianie subskrypcji na tym samym telefonie (audyt 19.12.2026, zgoda właściciela 19.12.2026).
-- Produkcja: iPhone Michała miał od 13.12 do 19.12 dwie aktywne subskrypcje (stara z 7.12, ostatnio widziana 11.12,
-- i nowa z 13.12) — każde przypisanie montażu przychodziło dwa razy (14.12 i 17.12). Telefon dostał nowy adres PUSH,
-- a starego aplikacja nie mogła wyłączyć (po wyczyszczeniu danych strony nie zna już starego adresu). Dotąd starą
-- subskrypcję wyłączało dopiero sprzątanie po 7 dniach bez aktywności (deactivate_stale_push_subscriptions, 13.84).
--
-- Nowa reguła (zadanie co 10 minut): subskrypcja S jest „zastąpiona”, gdy ta sama osoba ma aktywną subskrypcję O
-- z tą samą nazwą urządzenia (device_label, np. „iPhone / pl-PL”), O powstała PO ostatnim sygnale z S, a S nie odezwała
-- się od 12 godzin. S dostaje is_active = false. Nic nie jest usuwane. Drugi telefon tej samej osoby, wyłączony przez
-- pomyłkę, sam się włącza przy otwarciu aplikacji (klient odtwarza subskrypcję nieaktywną na serwerze — strażnik 13.84).
-- Bez zmian schematu tabel, RLS i uprawnień dla aplikacji. Wycofanie: docs/push-replaced-subscriptions-rollback-v1538.sql.

create or replace function private.deactivate_replaced_push_subscriptions_v1538(p_quiet_hours integer default 12)
returns integer
language plpgsql security definer set search_path = ''
as $fn$
declare
  v_hours integer := greatest(coalesce(p_quiet_hours, 12), 6);
  v_cutoff timestamptz := now() - make_interval(hours => greatest(coalesce(p_quiet_hours, 12), 6));
  v_changed integer := 0;
begin
  with replaced as (
    select s.id
      from public.push_subscriptions s
     where s.is_active
       and coalesce(s.last_seen_at, s.updated_at, s.created_at) < v_cutoff
       and exists (
         select 1
           from public.push_subscriptions o
          where o.user_id = s.user_id
            and o.id <> s.id
            and o.is_active
            and coalesce(o.device_label, '') = coalesce(s.device_label, '')
            and o.created_at > coalesce(s.last_seen_at, s.updated_at, s.created_at)
       )
     for update of s skip locked
  ), changed as (
    update public.push_subscriptions p
       set is_active = false
      from replaced
     where p.id = replaced.id and p.is_active
    returning 1
  )
  select count(*)::integer into v_changed from changed;
  if v_changed > 0 then
    raise log 'wawis push: deactivated % replaced subscription(s) (same device label, newer subscription, quiet % h)', v_changed, v_hours;
  end if;
  return coalesce(v_changed, 0);
end;
$fn$;
revoke all on function private.deactivate_replaced_push_subscriptions_v1538(integer) from public, anon, authenticated;
grant execute on function private.deactivate_replaced_push_subscriptions_v1538(integer) to service_role;

do $do$
begin
  if not exists (select 1 from cron.job where jobname = 'wawis-push-replaced-v1538') then
    perform cron.schedule('wawis-push-replaced-v1538', '*/10 * * * *', 'select private.deactivate_replaced_push_subscriptions_v1538(12);');
  end if;
end;
$do$;
