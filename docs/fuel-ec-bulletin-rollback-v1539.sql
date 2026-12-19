-- WAWIS 15.39 — wycofanie średniej krajowej z biuletynu KE (tylko na wyraźne polecenie właściciela).
-- Kolejność: najpierw wdrożyć funkcję fuel-reference-prices z wersji 15.38 (bez biuletynu), potem ten plik.
-- Usuwa WYŁĄCZNIE publiczne ceny z biuletynu KE (source = 'ec_oil_bulletin'); ceny dla Śląska i ceny urzędowe
-- zostają. Bez tych wierszy aplikacja 15.39 wraca do kolejności AutoCentrum → zapaliwo.pl → cena urzędowa.
begin;

delete from public.fuel_market_prices where source = 'ec_oil_bulletin' and region = 'polska';

alter table public.fuel_market_prices drop constraint if exists fuel_market_prices_ec_region_v1539;

alter table public.fuel_market_prices drop constraint if exists fuel_market_prices_region_check;
alter table public.fuel_market_prices add constraint fuel_market_prices_region_check
  check (region in ('slaskie'));

alter table public.fuel_market_prices drop constraint if exists fuel_market_prices_source_check;
alter table public.fuel_market_prices add constraint fuel_market_prices_source_check
  check (source in ('autocentrum', 'zapaliwo'));

comment on table public.fuel_market_prices is
  'WAWIS: średnie ceny ON dla Śląska (AutoCentrum — tygodniowe, zapaliwo.pl — dzienne). Zapis: funkcja Edge fuel-reference-prices. Odczyt: administrator.';

commit;
