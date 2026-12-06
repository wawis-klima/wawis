-- WAWIS 15.08 — wyceny: trzy rodzaje oferty (decyzja właściciela 06.12.2026, wzory: bez etapów, z etapami I i II,
-- uproszczona „OSP Parkoszowice” — pozycje bez cen, jedna kwota „urządzenia wraz z montażem”).
-- Nowa kolumna public.quotes.layout (domyślnie 'standard' — istniejące wyceny bez zmian) i zapis jej w quote_save_v1505
-- (ta sama sygnatura; bez pola layout w żądaniu kolumna zostaje bez zmian — zgodność ze starszą aplikacją).
-- Można uruchomić ponownie. Wycofanie: definicja funkcji z 20261206100000 + alter table public.quotes drop column layout.

alter table public.quotes add column if not exists layout text not null default 'standard';
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'quotes_layout_check') then
    alter table public.quotes add constraint quotes_layout_check check (layout in ('standard', 'etapy', 'uproszczona'));
  end if;
end $$;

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
    layout = case when p_quote ? 'layout' then coalesce(nullif(p_quote->>'layout', ''), 'standard') else q.layout end,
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
