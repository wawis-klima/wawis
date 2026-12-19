// WAWIS 15.39 — średnia krajowa ceny ON z biuletynu Komisji Europejskiej (Weekly Oil Bulletin) jako zapas
// w zakładce „Oszczędności” (decyzja właściciela 19.12.2026). Kolejność: AutoCentrum (Śląsk) → zapaliwo.pl (Śląsk)
// → biuletyn KE (cała Polska, do 10 dni) → cena urzędowa. Plik testowy: oczyszczona kopia prawdziwego pliku
// „Prices with taxes — latest prices” z cenami z 12.10.2026 (bez komentarzy i danych osób z KE).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { PGlite } from '@electric-sql/pglite';
import {
  readZipTextEntries,
  readEcOilBulletinPolandDiesel,
  parseEcOilBulletinPolandDiesel,
  parseSharedStrings,
  parseSheetCells,
  excelSerialToIso,
  pickNbpEurMid,
  ecDieselGrossPln,
  nbpEurRatesUrl,
  EC_OIL_BULLETIN_LATEST_URL,
} from '../supabase/functions/fuel-reference-prices/parse.js';
import {
  findStationPrice,
  getMarketSourceStatus,
  buildWeeklyMarketSeries,
  calculateFuelSavings,
  STATION_PRICE_SOURCES,
  EC_BULLETIN_MAX_AGE_DAYS,
  EC_BULLETIN_ATTRIBUTION,
} from '../src/modules/fuel-savings.js';

const read = (file) => fs.readFileSync(file, 'utf8');

// 1. Prawdziwy plik (12.10.2026): Polska, olej napędowy 1794,69 € za 1000 l.
const fixture = new Uint8Array(fs.readFileSync('tests/fixtures/fuel-prices/ec-oil-bulletin-with-taxes-2026-10-12.xlsx'));
const poland = await readEcOilBulletinPolandDiesel(fixture);
assert.equal(poland.priceDate, '2026-10-12');
assert.ok(Math.abs(poland.eurPer1000l - 1794.6871203469439) < 1e-9);
// Kurs z historii KE dla 12.10.2026 (0,22805 € za 1 zł = 4,3850 zł za euro) — 7,87 zł/l brutto.
assert.equal(ecDieselGrossPln(poland.eurPer1000l, 4.385), 7.87);
assert.equal(ecDieselGrossPln(poland.eurPer1000l, 4385), null, 'kurs w złej skali = brak ceny, nie 7869 zł');
assert.equal(ecDieselGrossPln(1794.69 / 1000, 4.385), null, 'cena już za litr (zmiana jednostki) = brak ceny');
assert.equal(excelSerialToIso(46307), '2026-10-12');
assert.equal(excelSerialToIso(46307 - 1462, true), '2026-10-12', 'system dat 1904');
assert.match(EC_OIL_BULLETIN_LATEST_URL, /^https:\/\/energy\.ec\.europa\.eu\/document\/download\/264c2d0f-f161-4ea3-a777-78faae59bea0_en$/);

// 2. Zmieniony układ pliku = brak ceny (nie zgadujemy).
const entries = await readZipTextEntries(fixture, () => true);
const sheetXml = entries.get('xl/worksheets/sheet1.xml');
const sharedStringsXml = entries.get('xl/sharedStrings.xml');
const workbookXml = entries.get('xl/workbook.xml');
assert.deepEqual(parseEcOilBulletinPolandDiesel({ sheetXml, sharedStringsXml, workbookXml }), poland);
const strings = parseSharedStrings(sharedStringsXml);
const cells = parseSheetCells(sheetXml, strings);
assert.equal(cells.get('A23'), 'Poland');
assert.equal(cells.get('C2'), '1000 l');
const swapString = (from, to) => sharedStringsXml.replace(`<t>${from}</t>`, `<t>${to}</t>`);
assert.equal(parseEcOilBulletinPolandDiesel({ sheetXml, sharedStringsXml: swapString('in EUR', 'in national currency'), workbookXml }), null, 'inna waluta');
assert.equal(parseEcOilBulletinPolandDiesel({ sheetXml, sharedStringsXml: swapString('Poland', 'Polska'), workbookXml }), null, 'brak wiersza Polski');
assert.equal(parseEcOilBulletinPolandDiesel({ sheetXml, sharedStringsXml: sharedStringsXml.replace(/<t>1000 l<\/t>/, '<t>l</t>'), workbookXml }), null, 'inna jednostka');
assert.equal(parseEcOilBulletinPolandDiesel({ sheetXml, sharedStringsXml: swapString('GPL pour moteur LPG motor fuel', 'Automotive gas oil (B10)'), workbookXml }), null, 'dwie kolumny oleju napędowego');
assert.equal(parseEcOilBulletinPolandDiesel({ sheetXml: sheetXml.replace(/<c r="C23"([^>]*)><v>[^<]*<\/v><\/c>/, '<c r="C23"$1><v>17946.87</v></c>'), sharedStringsXml, workbookXml }), null, 'cena poza zakresem');
assert.equal(parseEcOilBulletinPolandDiesel({ sheetXml: sheetXml.replace(/<c r="A2"([^>]*)><v>46307<\/v><\/c>/, '<c r="A2"$1/>'), sharedStringsXml, workbookXml }), null, 'brak daty cen');
assert.equal(parseEcOilBulletinPolandDiesel({ sheetXml: sheetXml.replace(/<c r="C1"[^>]*>[\s\S]*?<\/c>/, ''), sharedStringsXml, workbookXml }), null, 'brak kolumny oleju napędowego');

// 3. Archiwum: tylko xlsx, limit rozmiaru po rozpakowaniu, metoda „stored”.
function zipOf(files, method = 8) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const nameBytes = Buffer.from(name, 'utf8');
    const data = Buffer.from(text, 'utf8');
    const body = method === 8 ? zlib.deflateRawSync(data) : data;
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(method, 8);
    local.writeUInt32LE(body.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(nameBytes.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(method, 10);
    central.writeUInt32LE(body.length, 20); central.writeUInt32LE(data.length, 24); central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, nameBytes, body);
    centrals.push(central, nameBytes);
    offset += local.length + nameBytes.length + body.length;
  }
  const centralDir = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(Object.keys(files).length, 8); end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(centralDir.length, 12); end.writeUInt32LE(offset, 16);
  return new Uint8Array(Buffer.concat([...locals, centralDir, end]));
}
const stored = await readZipTextEntries(zipOf({ 'xl/worksheets/sheet1.xml': sheetXml, 'xl/sharedStrings.xml': sharedStringsXml }, 0), () => true);
assert.equal(stored.get('xl/worksheets/sheet1.xml'), sheetXml, 'pliki bez kompresji');
assert.deepEqual(await readEcOilBulletinPolandDiesel(zipOf({ 'xl/worksheets/sheet1.xml': sheetXml, 'xl/sharedStrings.xml': sharedStringsXml })), poland);
await assert.rejects(readZipTextEntries(new TextEncoder().encode('<!DOCTYPE html><html>Request blocked</html>'), () => true), /to nie jest plik xlsx/, 'strona HTML zamiast pliku');
await assert.rejects(readZipTextEntries(zipOf({ 'xl/worksheets/sheet1.xml': 'x'.repeat(5_000_000) }), () => true), /za duży/, 'ochrona przed „bombą zip”');
const lying = zipOf({ 'xl/worksheets/sheet1.xml': 'y'.repeat(300_000) });
const lyingView = new DataView(lying.buffer);
const centralAt = lyingView.getUint32(lying.length - 22 + 16, true);
lyingView.setUint32(centralAt + 24, 10, true); // katalog podaje 10 bajtów, a po rozpakowaniu jest 300 000
await assert.rejects(readZipTextEntries(lying, () => true, { maxEntryBytes: 100_000 }), /za duży/, 'limit liczony przy rozpakowaniu, nie tylko z nagłówka');
assert.equal(await readEcOilBulletinPolandDiesel(zipOf({ 'xl/sharedStrings.xml': sharedStringsXml })), null, 'brak arkusza');

// 4. Kurs NBP: z dnia cen albo ostatni wcześniejszy (najwyżej 7 dni), nigdy późniejszy.
assert.equal(nbpEurRatesUrl('2026-10-12'), 'https://api.nbp.pl/api/exchangerates/rates/a/eur/2026-10-05/2026-10-12/?format=json');
const nbp = { table: 'A', currency: 'euro', code: 'EUR', rates: [
  { no: '197/A/NBP/2026', effectiveDate: '2026-10-09', mid: 4.381 },
  { no: '198/A/NBP/2026', effectiveDate: '2026-10-12', mid: 4.385 },
  { no: '199/A/NBP/2026', effectiveDate: '2026-10-13', mid: 4.39 },
] };
assert.deepEqual(pickNbpEurMid(nbp, '2026-10-12'), { mid: 4.385, effectiveDate: '2026-10-12', table: '198/A/NBP/2026' });
assert.equal(pickNbpEurMid(nbp, '2026-10-11').effectiveDate, '2026-10-09', 'niedziela — kurs z piątku');
assert.equal(pickNbpEurMid(nbp, '2026-10-20').effectiveDate, '2026-10-13', 'kurs sprzed 7 dni jeszcze tak');
assert.equal(pickNbpEurMid(nbp, '2026-10-21'), null, 'kurs sprzed ponad tygodnia');
assert.equal(pickNbpEurMid({ rates: [{ effectiveDate: '2026-10-12', mid: 438.5 }] }, '2026-10-12'), null);
assert.equal(pickNbpEurMid({}, '2026-10-12'), null);

// 5. Kolejność źródeł w aplikacji.
const ac = { source: 'autocentrum', region: 'slaskie', period_start: '2026-11-16', period_end: '2026-11-22', diesel_gross: 6.9, label: '16.11 - 22.11', source_url: 'https://www.autocentrum.pl/paliwa/ceny-paliw/slaskie/on/' };
const zap = { source: 'zapaliwo', region: 'slaskie', period_start: '2026-12-12', period_end: '2026-12-12', diesel_gross: 6.74, label: 'śląskie 2026-12-12', source_url: 'https://zapaliwo.pl/' };
const ec = { source: 'ec_oil_bulletin', region: 'polska', period_start: '2026-12-14', period_end: '2026-12-20', diesel_gross: 6.8, label: 'Polska, ceny z 2026-12-14', source_url: 'https://energy.ec.europa.eu/data-and-analysis/weekly-oil-bulletin_en' };
const ecAll = { ...ec, period_start: '2026-11-16', period_end: '2026-11-22', diesel_gross: 6.95 };
const official = [{ eli: 'MP/2026/1300', act_pos: 1300, valid_from: '2026-12-17', diesel_net: 6.6, diesel_gross: 7.13, vat_rate: 8, source_url: 'https://api.sejm.gov.pl/eli/acts/MP/2026/1300/text/O/M20261300.pdf' }];
const market = [ac, ecAll, zap, ec];
assert.equal(findStationPrice({ marketPrices: market, referencePrices: official, dateKey: '2026-11-18' }).source, 'autocentrum', 'Śląsk z AutoCentrum przed średnią krajową');
assert.equal(findStationPrice({ marketPrices: market, referencePrices: official, dateKey: '2026-12-14' }).source, 'zapaliwo', 'Śląsk z zapaliwo.pl (2 dni) przed średnią krajową');
const national = findStationPrice({ marketPrices: market, referencePrices: official, dateKey: '2026-12-18' });
assert.equal(national.source, 'ec_oil_bulletin', 'brak Śląska → średnia krajowa KE przed ceną urzędową');
assert.equal(national.gross, 6.8);
assert.ok(Math.abs(national.net - 6.8 / 1.08) < 1e-9);
assert.match(national.label, /^Polska — /, 'opis nie udaje średniej dla Śląska');
assert.match(national.periodLabel, /cała Polska/);
assert.equal(STATION_PRICE_SOURCES.ec_oil_bulletin.short, 'średnia krajowa (KE)');
assert.equal(EC_BULLETIN_MAX_AGE_DAYS, 10);
assert.equal(findStationPrice({ marketPrices: market, referencePrices: official, dateKey: '2026-12-24' }).source, 'ec_oil_bulletin', 'czwartek następnego tygodnia (10 dni) — jeszcze średnia KE');
assert.equal(findStationPrice({ marketPrices: market, referencePrices: [...official, { ...official[0], eli: 'MP/2026/1310', act_pos: 1310, valid_from: '2026-12-22' }], dateKey: '2026-12-25' }).source, 'urzedowa', '11 dni po cenach KE → cena urzędowa');
assert.equal(findStationPrice({ marketPrices: [ec], referencePrices: [], dateKey: '2026-12-13' }), null, 'średnia KE nie działa wstecz');

const status = getMarketSourceStatus(market, '2026-12-19');
assert.equal(status.ecLast, '2026-12-14');
assert.equal(status.ecStale, false);
assert.equal(getMarketSourceStatus(market, '2027-01-05').ecStale, true);
assert.equal(getMarketSourceStatus([ac, zap], '2026-12-19').ecLast, null);

const series = buildWeeklyMarketSeries(market, '2026-11-01');
assert.deepEqual(series.map((row) => [row.key, row.source]), [
  ['2026-11-16', 'autocentrum'],
  ['2026-12-07', 'zapaliwo'],
  ['2026-12-14', 'ec_oil_bulletin'],
], 'średnia krajowa tylko w tygodniu bez AutoCentrum i zapaliwo.pl');

const savings = calculateFuelSavings({
  movements: [
    { id: 'open', movement_type: 'opening', delta_liters: 1000, happened_at: '2026-12-01T07:00:00Z', purchase_gross_per_liter: 6.2, purchase_vat_rate: 8, purchase_net_per_liter: 5.7407 },
    { id: 'r1', movement_type: 'refuel', delta_liters: -50, happened_at: '2026-12-18T09:00:00Z' },
  ],
  referencePrices: official,
  marketPrices: market,
  now: new Date('2026-12-19T10:00:00Z'),
});
assert.equal(savings.refuels[0].reference.source, 'ec_oil_bulletin');
assert.equal(savings.refuels[0].reference.sourceUrl, 'https://energy.ec.europa.eu/data-and-analysis/weekly-oil-bulletin_en');
assert.equal(savings.refuels[0].savingsNet, Math.round((50 * 6.8 / 1.08 - 50 * 5.7407) * 100) / 100);

// 6. Funkcja Edge: średnia KE osobnym zapisem (jej błąd nie blokuje Śląska), zawsze region „polska”.
const fn = read('supabase/functions/fuel-reference-prices/index.ts');
const sync = fn.slice(fn.indexOf('async function syncMarketPrices'), fn.indexOf('function warsawYear'));
const firstUpsert = sync.indexOf('from("fuel_market_prices").upsert(rows');
const ecUpsert = sync.indexOf('source: "ec_oil_bulletin", region: "polska"');
assert.ok(firstUpsert > 0 && ecUpsert > firstUpsert, 'najpierw zapis Śląska, potem osobno średnia KE');
assert.match(sync.slice(ecUpsert), /if \(error\) market\.errors\.push\(`biuletyn KE: zapis/, 'błąd zapisu KE tylko do listy błędów');
assert.doesNotMatch(sync.slice(0, firstUpsert), /ec_oil_bulletin/, 'średnia KE nie trafia do wspólnego zapisu ze Śląskiem');
assert.match(fn, /result\.ecBulletin = await readEcBulletinPrice\(today\);[\s\S]{0,80}catch/, 'błąd biuletynu nie przerywa pobierania');
assert.match(fn, /bytes\.length > EC_OIL_BULLETIN_MAX_BYTES/);
assert.doesNotMatch(fn, /npm:(?:xlsx|exceljs|sheetjs)/i, 'bez bibliotek xlsx (podatności) — własny czytnik w parse.js');
const parse = read('supabase/functions/fuel-reference-prices/parse.js');
assert.doesNotMatch(parse, /^import\s/m, 'parse.js bez zależności (test node i funkcja Edge)');
const snapshot = fn.slice(fn.indexOf('if (request.headers.get("x-wawis-snapshot") === "1")'), fn.indexOf('const supabaseUrl = Deno.env.get("SUPABASE_URL")'));
assert.match(snapshot, /rpc\("claim_fuel_snapshot_v1537"[^]*syncMarketPrices\(admin, \{ respectRateLimit: true \}\)/, 'jednorazowy kod z 15.37 bez zmian');

// 7. Migracja: tylko poszerzenie dozwolonych wartości, KE wyłącznie jako „polska”.
const migrationFile = 'supabase/migrations/20261219180000_fuel_market_prices_ec_bulletin_v1539.sql';
const migration = read(migrationFile);
assert.match(migration, /check \(source in \('autocentrum', 'zapaliwo', 'ec_oil_bulletin'\)\)/);
assert.match(migration, /check \(region in \('slaskie', 'polska'\)\)/);
assert.match(migration, /check \(\(source = 'ec_oil_bulletin'\) = \(region = 'polska'\)\)/);
assert.doesNotMatch(migration.replace(/^--.*$/gm, ''), /\b(delete|truncate|drop table|drop policy|create policy|grant|revoke|cron\.)/i, 'bez usuwania danych i zmian uprawnień');
assert.ok(read('supabase/rebuild/manifest-v1089.json').includes('20261219180000_fuel_market_prices_ec_bulletin_v1539.sql'));
// Prawdziwy SQL migracji i wycofania na bazie testowej (PGlite): stare wiersze przechodzą, KE tylko jako „polska”.
{
  const db = new PGlite();
  const created = read('supabase/migrations/20261030102441_fuel_market_prices_slaskie.sql');
  const table = created.slice(created.indexOf('create table if not exists public.fuel_market_prices'), created.indexOf('create index'));
  await db.exec(table);
  const insert = (source, region, start = '2026-12-14', end = start) => db.query(
    'insert into public.fuel_market_prices (source, region, period_start, period_end, diesel_gross, source_url) values ($1, $2, $3, $4, 6.8, $5)',
    [source, region, start, end, 'https://example.test/'],
  );
  await insert('zapaliwo', 'slaskie', '2026-12-12');
  await insert('autocentrum', 'slaskie', '2026-11-16', '2026-11-22');
  await assert.rejects(insert('ec_oil_bulletin', 'polska'), /check constraint/, 'przed migracją baza nie przyjmuje źródła KE');
  await db.exec(migration.replace(/^comment on table[\s\S]*?;$/m, ''));
  await insert('ec_oil_bulletin', 'polska', '2026-12-14', '2026-12-20');
  await assert.rejects(insert('ec_oil_bulletin', 'slaskie', '2026-12-07'), /fuel_market_prices_ec_region_v1539/, 'średnia KE nigdy jako Śląsk');
  await assert.rejects(insert('zapaliwo', 'polska', '2026-12-13'), /fuel_market_prices_ec_region_v1539/, 'Śląsk nigdy jako „polska”');
  await assert.rejects(insert('inne', 'slaskie', '2026-12-13'), /fuel_market_prices_source_check/);
  await assert.rejects(insert('ec_oil_bulletin', 'polska', '2026-12-21', '2026-12-30'), /check constraint/, 'okres najwyżej 7 dni (bez zmian)');
  assert.equal((await db.query('select count(*)::int as n from public.fuel_market_prices')).rows[0].n, 3);
  await db.exec(read('docs/fuel-ec-bulletin-rollback-v1539.sql').replace(/^comment on table[\s\S]*?;$/m, ''));
  assert.deepEqual((await db.query('select source from public.fuel_market_prices order by source')).rows.map((row) => row.source), ['autocentrum', 'zapaliwo'], 'wycofanie usuwa tylko ceny KE');
  await assert.rejects(insert('ec_oil_bulletin', 'polska'), /check constraint/);
  await db.close();
}
const rollback = read('docs/fuel-ec-bulletin-rollback-v1539.sql');
assert.match(rollback, /delete from public\.fuel_market_prices where source = 'ec_oil_bulletin' and region = 'polska';/);
assert.match(rollback, /check \(region in \('slaskie'\)\)/);

// 8. Aplikacja: odczyt obu regionów, opis i źródło danych (CC BY 4.0 wymaga podania źródła).
const loader = read('src/modules/fuel-savings.js');
assert.match(loader, /\.in\('region', \['slaskie', 'polska'\]\)/);
assert.match(EC_BULLETIN_ATTRIBUTION, /Komisji Europejskiej[\s\S]*CC BY 4\.0[\s\S]*kursie NBP/);
const panel = read('src/components/fuel/FuelSavingsPanel.jsx');
assert.match(panel, /data-testid="fuel-savings-ec-attribution"/);
assert.match(panel, /średniej dla całej Polski z biuletynu Komisji Europejskiej \(nie dla Śląska\)/);
assert.match(panel, /3\) gdy i jej brak — średnia tygodniowa dla całej Polski z biuletynu Komisji Europejskiej, 4\) na końcu urzędowa cena maksymalna/);

console.log('OK smoke-fuel-ec-bulletin-v1539: plik KE 12.10 → Polska 1794,69 €/1000 l = 7,87 zł/l; AutoCentrum → zapaliwo.pl → KE (kraj, 10 dni) → urzędowa; osobny zapis; migracja bez usuwania');
