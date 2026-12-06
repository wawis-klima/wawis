-- WAWIS 15.07 — moduł „Wyceny”, etap 2: link dla klienta i akceptacja (decyzje właściciela 06.12.2026:
-- wysyłka SMS i e-mail, przypomnienie ręczne po 3 dniach, „Akceptuję / Mam pytanie”, PUSH: otwarcie, akceptacja, pytanie).
-- Tylko tabele wycen z 15.05: nowe kolumny w public.quotes i nowa tabela historii public.quote_events.
-- Zapis ze strony klienta wyłącznie przez funkcje serwera (service_role). Istniejące dane bez zmian. Można uruchomić ponownie.
-- Wycofanie: drop table public.quote_events; alter table public.quotes drop column public_token, drop column sent_at,
--   drop column sent_channels, drop column opened_at, drop column accepted_at, drop column accept_note,
--   drop column question_at, drop column last_reminder_at;

alter table public.quotes
  add column if not exists public_token text,
  add column if not exists sent_at timestamptz,
  add column if not exists sent_channels text not null default '',
  add column if not exists opened_at timestamptz,
  add column if not exists accepted_at timestamptz,
  add column if not exists accept_note text not null default '',
  add column if not exists question_at timestamptz,
  add column if not exists last_reminder_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'quotes_public_token_format') then
    alter table public.quotes add constraint quotes_public_token_format
      check (public_token is null or public_token ~ '^[A-Za-z0-9_-]{32,64}$');
  end if;
end $$;
create unique index if not exists quotes_public_token_idx on public.quotes(public_token) where public_token is not null;

create table if not exists public.quote_events (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  kind text not null check (kind in ('sent', 'reminder', 'opened', 'accepted', 'question')),
  channel text not null default '',
  ok boolean not null default true,
  note text not null default '',
  ip_hash text,
  created_at timestamptz not null default now()
);
create index if not exists quote_events_quote_idx on public.quote_events(quote_id, created_at desc);
create index if not exists quote_events_kind_idx on public.quote_events(kind, created_at desc);

alter table public.quote_events enable row level security;
revoke all on public.quote_events from public, anon, authenticated;
grant select on public.quote_events to authenticated;
grant all on public.quote_events to service_role;
drop policy if exists quote_events_admin_select on public.quote_events;
create policy quote_events_admin_select on public.quote_events for select to authenticated
  using ((select public.current_user_is_admin()));
drop policy if exists mfa_aal2_required_v1474 on public.quote_events;
create policy mfa_aal2_required_v1474 on public.quote_events as restrictive for all to authenticated
  using ((select public.current_user_mfa_ok())) with check ((select public.current_user_mfa_ok()));
