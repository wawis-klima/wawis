// WAWIS 15.38 (audyt 19.12.2026): układ trzech ekranów na laptopie i źródła cen paliwa.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildWeeklyMarketSeries, getMarketSourceStatus, AUTOCENTRUM_STALE_DAYS } from '../src/modules/fuel-savings.js';

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

// ---------- CSS ----------
const css = read('src/styles/desktop-laptop-fit-v1538.css');
assert.match(read('src/components/layout/AppAuthenticatedLayout.jsx'), /import "\.\.\/\.\.\/styles\/desktop-laptop-fit-v1538\.css";/);
// Diagnostyka: kolumna tytułu ma minimum, przyciski nie zabierają całej szerokości.
assert.match(css, /\.diagnosticsPage \.diagnosticsActionsCard\{\s*grid-template-columns:minmax\(240px,1fr\) minmax\(0,max-content\);/);
assert.match(css, /@media \(max-width:1100px\)\{\s*\.diagnosticsPage \.diagnosticsActionsCard\{grid-template-columns:1fr\}/);
assert.match(css, /\.diagnosticsPage \.diagnosticsHeaderCard \.smsDesktopHeaderCopy\{\s*flex-direction:column;/);
// Urządzenia: stała szerokość (max()/calc() z % w tabeli fixed = „auto”) i tylko w widoku listy na całą szerokość.
assert.match(css, /\.devicesSplitWorkspace\.isListOnly \.devicesTable col\.devicesColStatus\{width:136px\}/);
assert.doesNotMatch(css, /devicesColStatus\{width:(max|calc)\(/);
// Centrum 360: zapytanie kontenera dla wąskiej karty.
assert.match(css, /\.centrum360Panel\.centrum360StatusPanel\{container-type:inline-size\}/);
assert.match(css, /@container \(max-width:399px\)\{[^]*\.centrum360StatusPanel \.centrum360Donut\{width:112px;height:112px\}/);
// Bez kolorów i bez zmian wielkości liter (decyzja właściciela 20.11.2026).
assert.doesNotMatch(css, /color|background|#[0-9a-f]{3,6}\b|rgba?\(|font-size|font:/i);

// ---------- ceny paliwa ----------
const ac = (start, end, gross) => ({ source: 'autocentrum', region: 'slaskie', period_start: start, period_end: end, diesel_gross: gross });
const zp = (day, gross) => ({ source: 'zapaliwo', region: 'slaskie', period_start: day, period_end: day, diesel_gross: gross });
// Jak na produkcji: tygodnie AutoCentrum (poniedziałek–niedziela) do listopada, potem tylko zapaliwo.pl codziennie.
const market = [
  ac('2026-11-09', '2026-11-15', 6.2), ac('2026-11-16', '2026-11-22', 6.1),
  zp('2026-11-20', 9.99), // dzień w tygodniu AutoCentrum — pomijany w linii wykresu
  zp('2026-11-24', 6.0), zp('2026-11-25', 6.1), zp('2026-12-01', 5.9), zp('2026-12-02', 6.1), zp('2026-12-18', 5.8),
];
const series = buildWeeklyMarketSeries(market, '2026-11-01');
assert.deepEqual(series.map((point) => [point.key, point.source]), [
  ['2026-11-09', 'autocentrum'], ['2026-11-16', 'autocentrum'],
  ['2026-11-23', 'zapaliwo'], // 24–25.11 (wtorek, środa) → tydzień od poniedziałku 23.11
  ['2026-11-30', 'zapaliwo'], ['2026-12-14', 'zapaliwo'],
]);
assert.equal(series[2].gross, 6.05, 'średnia dzienna z tygodnia (6,00 i 6,10)');
assert.equal(series[3].gross, 6, 'średnia 5,90 i 6,10');
assert.ok(series.every((point) => point.gross < 9), 'dzień z tygodnia AutoCentrum nie wchodzi do linii');
assert.deepEqual(buildWeeklyMarketSeries(market, '2026-12-01').map((point) => point.key), ['2026-11-30', '2026-12-14'], 'od daty startu zbiornika');
assert.deepEqual(buildWeeklyMarketSeries([], ''), []);

const stale = getMarketSourceStatus(market, '2026-12-19');
assert.equal(AUTOCENTRUM_STALE_DAYS, 14);
// 15.39: + ecLast / ecStale (średnia krajowa z biuletynu KE) — tu brak wierszy KE.
assert.deepEqual({ ...stale }, { autocentrumLast: '2026-11-22', autocentrumStale: true, zapaliwoLast: '2026-12-18', zapaliwoStale: false, ecLast: null, ecStale: true });
assert.equal(getMarketSourceStatus(market, '2026-12-06').autocentrumStale, false, '14 dni po końcu tygodnia — jeszcze aktualne');
assert.equal(getMarketSourceStatus(market, '2026-12-07').autocentrumStale, true);
assert.equal(getMarketSourceStatus(market, '2026-12-22').zapaliwoStale, true, 'zapaliwo.pl starsze niż 3 dni');
assert.deepEqual({ ...getMarketSourceStatus([], '2026-12-19') }, { autocentrumLast: null, autocentrumStale: true, zapaliwoLast: null, zapaliwoStale: true, ecLast: null, ecStale: true });

const panel = read('src/components/fuel/FuelSavingsPanel.jsx');
assert.match(panel, /buildWeeklyMarketSeries\(marketPrices, sinceKey\)/, 'wykres: tygodnie AutoCentrum + zapaliwo.pl');
assert.doesNotMatch(panel, /row\.source === 'autocentrum' && String\(row\.period_end\)/, 'wykres nie kończy się na ostatnim tygodniu AutoCentrum');
assert.match(panel, /data-testid="fuel-savings-source-stale"/);

console.log('OK smoke-audit-fixes-v1538: Diagnostyka/Urządzenia/Centrum 360 na laptopie; ceny paliwa — linia z zapaliwo.pl i informacja o braku AutoCentrum');
