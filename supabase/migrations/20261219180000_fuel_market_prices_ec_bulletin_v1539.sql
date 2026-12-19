-- WAWIS 15.39 — średnia krajowa ceny oleju napędowego z biuletynu Komisji Europejskiej (Weekly Oil Bulletin)
-- jako zapas w zakładce „Oszczędności” (decyzja właściciela 19.12.2026: AutoCentrum nie podaje średnich dla Śląska
-- od 26.11.2026, zapaliwo.pl ma przerwy — dotąd zostawała wtedy tylko urzędowa cena maksymalna).
--
-- Tylko poszerzenie dozwolonych wartości w public.fuel_market_prices:
--   source: + 'ec_oil_bulletin' (zapisuje wyłącznie funkcja Edge fuel-reference-prices, service_role),
--   region: + 'polska' (średnia dla całego kraju — NIE dla Śląska),
--   nowy warunek: 'ec_oil_bulletin' wyłącznie z region = 'polska', a 'polska' wyłącznie z 'ec_oil_bulletin'.
-- Bez zmian: RLS (odczyt tylko administrator), uprawnienia, istniejące wiersze, zadania pg_cron.
-- Nic nie jest usuwane. Wycofanie: docs/fuel-ec-bulletin-rollback-v1539.sql.
begin;

alter table public.fuel_market_prices drop constraint if exists fuel_market_prices_source_check;
alter table public.fuel_market_prices add constraint fuel_market_prices_source_check
  check (source in ('autocentrum', 'zapaliwo', 'ec_oil_bulletin'));

alter table public.fuel_market_prices drop constraint if exists fuel_market_prices_region_check;
alter table public.fuel_market_prices add constraint fuel_market_prices_region_check
  check (region in ('slaskie', 'polska'));

alter table public.fuel_market_prices drop constraint if exists fuel_market_prices_ec_region_v1539;
alter table public.fuel_market_prices add constraint fuel_market_prices_ec_region_v1539
  check ((source = 'ec_oil_bulletin') = (region = 'polska'));

comment on table public.fuel_market_prices is
  'WAWIS: średnie ceny ON — Śląsk (AutoCentrum tygodniowe, zapaliwo.pl dzienne) i od 15.39 Polska (biuletyn KE, tygodniowe, przeliczone kursem NBP). Zapis: funkcja Edge fuel-reference-prices. Odczyt: administrator.';

commit;
