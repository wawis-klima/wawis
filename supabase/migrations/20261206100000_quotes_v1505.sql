-- WAWIS 15.05 — moduł „Wyceny”, etap 1 (zgoda właściciela 06.12.2026, plan „WAWIS — moduł Wyceny: plan”).
-- Cennik + wyceny tylko dla administratora (bez strony klienta — to etap 2). Same NOWE tabele i funkcja;
-- żadne istniejące dane ani tabele się nie zmieniają. Cennik startowy z pliku właściciela „2026 CENNIK KLIMA MONTAŻ”
-- (36 urządzeń, ceny po rabacie netto) + pozycje usług (montaż standardowy do 3 mb: 1 500 zł netto — decyzja 06.12.2026).
-- Można uruchomić ponownie (cennik wstawiany tylko do pustej tabeli).
-- Wycofanie: drop function public.quote_save_v1505(jsonb, jsonb); drop table public.quote_items, public.quotes, public.quote_price_list;

create table if not exists public.quote_price_list (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'urzadzenie' check (kind in ('urzadzenie', 'usluga')),
  series text not null default '',
  name text not null check (length(btrim(name)) between 1 and 200),
  power_kw numeric(5,1),
  area text,
  unit text not null default 'szt.',
  price_net numeric(12,2) not null default 0 check (price_net >= 0),
  sort integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  number_year integer not null,
  number_seq integer not null,
  status text not null default 'szkic' check (status in ('szkic', 'wyslana', 'zaakceptowana', 'odrzucona')),
  contractor_id uuid references public.contractors(id) on delete set null,
  client_name text not null default '',
  client_street text not null default '',
  client_city text not null default '',
  client_phone text not null default '',
  client_email text not null default '',
  client_nip text not null default '',
  issue_date date not null default current_date,
  valid_until date,
  vat_mode text not null default 'oba' check (vat_mode in ('oba', 'dom', 'firma')),
  intro text not null default '',
  scope text not null default '',
  discount_note text not null default '',
  client_notes text not null default '',
  internal_note text not null default '',
  total_net numeric(12,2) not null default 0,
  status_changed_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (number_year, number_seq)
);

create table if not exists public.quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  position integer not null,
  section_index integer not null default 0,
  section_title text not null default '',
  name text not null default '',
  quantity numeric(10,2) not null default 1 check (quantity >= 0),
  unit text not null default 'szt.',
  price_net numeric(12,2) not null default 0 check (price_net >= 0),
  price_list_id uuid references public.quote_price_list(id) on delete set null
);
create index if not exists quote_items_quote_idx on public.quote_items(quote_id, position);
create index if not exists quotes_status_idx on public.quotes(status, issue_date desc);

alter table public.quote_price_list enable row level security;
alter table public.quotes enable row level security;
alter table public.quote_items enable row level security;
revoke all on public.quote_price_list, public.quotes, public.quote_items from public, anon, authenticated;
grant select, insert, update, delete on public.quote_price_list to authenticated;
grant select, update, delete on public.quotes to authenticated;
grant select on public.quote_items to authenticated;
grant all on public.quote_price_list, public.quotes, public.quote_items to service_role;

drop policy if exists quote_price_list_admin_all on public.quote_price_list;
create policy quote_price_list_admin_all on public.quote_price_list for all to authenticated
  using ((select public.current_user_is_admin())) with check ((select public.current_user_is_admin()));
drop policy if exists quotes_admin_select on public.quotes;
create policy quotes_admin_select on public.quotes for select to authenticated using ((select public.current_user_is_admin()));
drop policy if exists quotes_admin_update on public.quotes;
create policy quotes_admin_update on public.quotes for update to authenticated
  using ((select public.current_user_is_admin())) with check ((select public.current_user_is_admin()));
drop policy if exists quotes_admin_delete on public.quotes;
create policy quotes_admin_delete on public.quotes for delete to authenticated using ((select public.current_user_is_admin()));
drop policy if exists quote_items_admin_select on public.quote_items;
create policy quote_items_admin_select on public.quote_items for select to authenticated using ((select public.current_user_is_admin()));
-- Jak w pozostałych tabelach (14.74): drugi składnik logowania wymagany zawsze.
drop policy if exists mfa_aal2_required_v1474 on public.quote_price_list;
create policy mfa_aal2_required_v1474 on public.quote_price_list as restrictive for all to authenticated
  using ((select public.current_user_mfa_ok())) with check ((select public.current_user_mfa_ok()));
drop policy if exists mfa_aal2_required_v1474 on public.quotes;
create policy mfa_aal2_required_v1474 on public.quotes as restrictive for all to authenticated
  using ((select public.current_user_mfa_ok())) with check ((select public.current_user_mfa_ok()));
drop policy if exists mfa_aal2_required_v1474 on public.quote_items;
create policy mfa_aal2_required_v1474 on public.quote_items as restrictive for all to authenticated
  using ((select public.current_user_mfa_ok())) with check ((select public.current_user_mfa_ok()));

-- Zapis wyceny z pozycjami w jednej transakcji. Nowa wycena dostaje numer W/MM/RRRR/NN (kolejny w roku).
create or replace function public.quote_save_v1505(p_quote jsonb, p_items jsonb)
returns table(id uuid, number text)
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_id uuid := nullif(p_quote->>'id', '')::uuid;
  v_issue date := coalesce(nullif(p_quote->>'issue_date', '')::date, current_date);
  v_year integer := extract(year from v_issue)::integer;
  v_seq integer;
  v_number text;
  v_total numeric(12,2) := 0;
  v_item jsonb;
  v_pos integer := 0;
begin
  if not public.current_user_is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  if jsonb_typeof(coalesce(p_items, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_items, '[]'::jsonb)) > 200 then
    raise exception 'quote_items_invalid' using errcode = '22023';
  end if;
  select coalesce(sum(round(round(coalesce((i->>'quantity')::numeric, 0), 2) * round(coalesce((i->>'price_net')::numeric, 0), 2), 2)), 0)
    into v_total from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) i;

  if v_id is null then
    perform pg_advisory_xact_lock(hashtextextended('wawis_quote_number', v_year));
    select coalesce(max(q.number_seq), 0) + 1 into v_seq from public.quotes q where q.number_year = v_year;
    v_number := format('W/%s/%s/%s', to_char(v_issue, 'MM'), v_year, lpad(v_seq::text, 2, '0'));
    insert into public.quotes(number, number_year, number_seq, created_by) values (v_number, v_year, v_seq, auth.uid())
      returning quotes.id into v_id;
  elsif not exists (select 1 from public.quotes q where q.id = v_id) then
    raise exception 'quote_not_found' using errcode = 'P0002';
  end if;

  update public.quotes q set
    contractor_id = nullif(p_quote->>'contractor_id', '')::uuid,
    client_name = left(coalesce(p_quote->>'client_name', ''), 200),
    client_street = left(coalesce(p_quote->>'client_street', ''), 200),
    client_city = left(coalesce(p_quote->>'client_city', ''), 120),
    client_phone = left(coalesce(p_quote->>'client_phone', ''), 40),
    client_email = left(coalesce(p_quote->>'client_email', ''), 200),
    client_nip = left(coalesce(p_quote->>'client_nip', ''), 20),
    issue_date = v_issue,
    valid_until = nullif(p_quote->>'valid_until', '')::date,
    vat_mode = coalesce(nullif(p_quote->>'vat_mode', ''), 'oba'),
    intro = left(coalesce(p_quote->>'intro', ''), 2000),
    scope = left(coalesce(p_quote->>'scope', ''), 4000),
    discount_note = left(coalesce(p_quote->>'discount_note', ''), 300),
    client_notes = left(coalesce(p_quote->>'client_notes', ''), 4000),
    internal_note = left(coalesce(p_quote->>'internal_note', ''), 4000),
    total_net = v_total,
    updated_at = now()
  where q.id = v_id;

  delete from public.quote_items qi where qi.quote_id = v_id;
  for v_item in select value from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) loop
    v_pos := v_pos + 1;
    insert into public.quote_items(quote_id, position, section_index, section_title, name, quantity, unit, price_net, price_list_id)
    values (
      v_id, v_pos,
      coalesce((v_item->>'section_index')::integer, 0),
      left(coalesce(v_item->>'section_title', ''), 200),
      left(coalesce(v_item->>'name', ''), 300),
      coalesce((v_item->>'quantity')::numeric, 1),
      left(coalesce(nullif(v_item->>'unit', ''), 'szt.'), 20),
      coalesce((v_item->>'price_net')::numeric, 0),
      case when exists (select 1 from public.quote_price_list pl where pl.id = nullif(v_item->>'price_list_id', '')::uuid)
        then nullif(v_item->>'price_list_id', '')::uuid end
    );
  end loop;

  return query select q.id, q.number from public.quotes q where q.id = v_id;
end;
$$;
revoke all on function public.quote_save_v1505(jsonb, jsonb) from public, anon;
grant execute on function public.quote_save_v1505(jsonb, jsonb) to authenticated;

-- Cennik startowy (plik właściciela 2026) — tylko gdy tabela jest pusta.
insert into public.quote_price_list(kind, series, name, power_kw, area, unit, price_net, sort)
select v.* from (values
  ('urzadzenie', 'Rotenso Ukura H', 'Rotenso Ukura H 2,6 kW', 2.6, '65–80 m3', 'szt.', 2150, 10),
  ('urzadzenie', 'Rotenso Ukura H', 'Rotenso Ukura H 3,5 kW', 3.5, '80–100 m3', 'szt.', 2300, 20),
  ('urzadzenie', 'Rotenso Ukura H', 'Rotenso Ukura H 5,3 kW', 5.3, '110–140 m3', 'szt.', 3050, 30),
  ('urzadzenie', 'Rotenso Ukura H', 'Rotenso Ukura H 7,0 kW', 7.0, '150–180 m3', 'szt.', 3700, 40),
  ('urzadzenie', 'Rotenso Imoto', 'Rotenso Imoto 2,6 kW', 2.6, '65–80 m3', 'szt.', 2550, 50),
  ('urzadzenie', 'Rotenso Imoto', 'Rotenso Imoto 3,5 kW', 3.5, '80–100 m3', 'szt.', 2700, 60),
  ('urzadzenie', 'Rotenso Imoto', 'Rotenso Imoto 5,3 kW', 5.3, '110–140 m3', 'szt.', 3400, 70),
  ('urzadzenie', 'Rotenso Imoto', 'Rotenso Imoto 7,0 kW', 7.0, '150–180 m3', 'szt.', 4000, 80),
  ('urzadzenie', 'Rotenso Revio', 'Rotenso Revio 2,6 kW', 2.6, '65–80 m3', 'szt.', 2850, 90),
  ('urzadzenie', 'Rotenso Revio', 'Rotenso Revio 3,5 kW', 3.5, '80–100 m3', 'szt.', 3000, 100),
  ('urzadzenie', 'Rotenso Revio', 'Rotenso Revio 5,3 kW', 5.3, '110–140 m3', 'szt.', 3900, 110),
  ('urzadzenie', 'Rotenso Revio', 'Rotenso Revio 7,0 kW', 7.0, '150–180 m3', 'szt.', 4650, 120),
  ('urzadzenie', 'Rotenso Elis Silver/Black', 'Rotenso Elis Silver/Black 2,6 kW', 2.6, '65–80 m3', 'szt.', 2100, 130),
  ('urzadzenie', 'Rotenso Elis Silver/Black', 'Rotenso Elis Silver/Black 3,5 kW', 3.5, '80–100 m3', 'szt.', 2200, 140),
  ('urzadzenie', 'Rotenso Elis Silver/Black', 'Rotenso Elis Silver/Black 5,3 kW', 5.3, '110–140 m3', 'szt.', 3000, 150),
  ('urzadzenie', 'Rotenso Elis Silver/Black', 'Rotenso Elis Silver/Black 7,0 kW', 7.0, '150–180 m3', 'szt.', 3500, 160),
  ('urzadzenie', 'Rotenso Roni', 'Rotenso Roni 2,6 kW', 2.6, '65–80 m3', 'szt.', 1800, 170),
  ('urzadzenie', 'Rotenso Roni', 'Rotenso Roni 3,5 kW', 3.5, '80–100 m3', 'szt.', 2000, 180),
  ('urzadzenie', 'Rotenso Roni', 'Rotenso Roni 5,3 kW', 5.3, '110–140 m3', 'szt.', 2600, 190),
  ('urzadzenie', 'Rotenso Roni', 'Rotenso Roni 7,0 kW', 7.0, '150–180 m3', 'szt.', 3050, 200),
  ('urzadzenie', 'Rotenso Teta Biała/Czarna', 'Rotenso Teta Biała/Czarna 3,5 kW', 3.5, '80–100 m3', 'szt.', 2750, 210),
  ('urzadzenie', 'Rotenso Teta Biała/Czarna', 'Rotenso Teta Biała/Czarna 5,3 kW', 5.3, '110–140 m3', 'szt.', 3650, 220),
  ('urzadzenie', 'Rotenso Versu Mirror/Gold/Silver/Pure/Cloth', 'Rotenso Versu Mirror/Gold/Silver/Pure/Cloth 2,6 kW', 2.6, '65–80 m3', 'szt.', 3000, 230),
  ('urzadzenie', 'Rotenso Versu Mirror/Gold/Silver/Pure/Cloth', 'Rotenso Versu Mirror/Gold/Silver/Pure/Cloth 3,5 kW', 3.5, '80–100 m3', 'szt.', 3200, 240),
  ('urzadzenie', 'Rotenso Versu Mirror/Gold/Silver/Pure/Cloth', 'Rotenso Versu Mirror/Gold/Silver/Pure/Cloth 5,0 kW', 5.0, '111–140 m3', 'szt.', 4000, 250),
  ('urzadzenie', 'Rotenso Mirai', 'Rotenso Mirai 3,5 kW', 3.5, '80–100 m3', 'szt.', 3900, 260),
  ('urzadzenie', 'Rotenso Hiro (agregat multi)', 'Agregat Rotenso Hiro H50 (do 2 jednostek)', null, '2 jedn.', 'szt.', 3200, 270),
  ('urzadzenie', 'Rotenso Hiro (agregat multi)', 'Agregat Rotenso Hiro H60 (do 3 jednostek)', null, '3 jedn.', 'szt.', 3900, 280),
  ('urzadzenie', 'Rotenso Hiro (agregat multi)', 'Agregat Rotenso Hiro H70 (do 3 jednostek)', null, '3 jedn.', 'szt.', 4200, 290),
  ('urzadzenie', 'Rotenso Hiro (agregat multi)', 'Agregat Rotenso Hiro H80 (do 4 jednostek)', null, '4 jedn.', 'szt.', 4300, 300),
  ('urzadzenie', 'Rotenso Hiro (agregat multi)', 'Agregat Rotenso Hiro H100 (do 4 jednostek)', null, '4 jedn.', 'szt.', 5700, 310),
  ('urzadzenie', 'Rotenso Hiro (agregat multi)', 'Agregat Rotenso Hiro H120 (do 5 jednostek)', null, '5 jedn.', 'szt.', 6000, 320),
  ('urzadzenie', 'Rotenso Imoto (jednostka do multi)', 'Jednostka wewnętrzna Rotenso Imoto 2,1 kW (multi)', 2.1, '0–50 m3', 'szt.', 700, 330),
  ('urzadzenie', 'Rotenso Imoto (jednostka do multi)', 'Jednostka wewnętrzna Rotenso Imoto 2,6 kW (multi)', 2.6, '65–80 m3', 'szt.', 750, 340),
  ('urzadzenie', 'Rotenso Imoto (jednostka do multi)', 'Jednostka wewnętrzna Rotenso Imoto 3,5 kW (multi)', 3.5, '80–100 m3', 'szt.', 800, 350),
  ('urzadzenie', 'Rotenso Imoto (jednostka do multi)', 'Jednostka wewnętrzna Rotenso Imoto 5,3 kW (multi)', 5.3, '110–140 m3', 'szt.', 900, 360),
  ('usluga', 'Usługi', 'Montaż standardowy (do 3 mb instalacji)', null, null, 'kpl.', 1500, 370),
  ('usluga', 'Usługi', 'Wykonanie instalacji klimatyzacyjnej', null, null, 'mb', 150, 380),
  ('usluga', 'Usługi', 'Pozostały materiał', null, null, 'kpl.', 0, 390),
  ('usluga', 'Usługi', 'Robocizna', null, null, 'kpl.', 0, 400)
) as v(kind, series, name, power_kw, area, unit, price_net, sort)
where not exists (select 1 from public.quote_price_list);
