-- WAWIS 15.25 — odczyt uprawnień produkcji do src/lib/supabaseProductionAccess.js (TYLKO ODCZYT, bez zmian danych).
-- Uruchamiać po każdej zmianie tabel, uprawnień, funkcji bazy lub funkcji serwera na produkcji i przepisać wynik
-- do pliku. Funkcje serwera (Edge Functions) — z listy projektu Supabase (panel albo list_edge_functions).
select
 (select string_agg(c.relname || ':' ||
   case when has_table_privilege('authenticated', c.oid, 'SELECT') then 'S' when has_any_column_privilege('authenticated', c.oid, 'SELECT') then 's' else '-' end ||
   case when has_table_privilege('authenticated', c.oid, 'INSERT') then 'I' when has_any_column_privilege('authenticated', c.oid, 'INSERT') then 'i' else '-' end ||
   case when has_table_privilege('authenticated', c.oid, 'UPDATE') then 'U' when has_any_column_privilege('authenticated', c.oid, 'UPDATE') then 'u' else '-' end ||
   case when has_table_privilege('authenticated', c.oid, 'DELETE') then 'D' else '-' end, ' ' order by c.relname)
   from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'v', 'm', 'p')) as tables,
 (select string_agg(distinct p.proname, ' ') from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.prokind = 'f' and has_function_privilege('authenticated', p.oid, 'EXECUTE')) as fn_authenticated,
 (select string_agg(distinct p.proname, ' ') from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.prokind = 'f' and has_function_privilege('anon', p.oid, 'EXECUTE')) as fn_anon,
 (select string_agg(id, ' ' order by id) from storage.buckets) as buckets;

-- Kolumny z prawem zmiany dla tabel z małą literą „u” (PRODUCTION_UPDATABLE_COLUMNS):
select table_name, string_agg(column_name, ', ' order by column_name) as update_columns
  from information_schema.column_privileges
 where grantee = 'authenticated' and table_schema = 'public' and privilege_type = 'UPDATE'
   and table_name in (
     select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and not has_table_privilege('authenticated', c.oid, 'UPDATE')
        and has_any_column_privilege('authenticated', c.oid, 'UPDATE'))
 group by table_name;
