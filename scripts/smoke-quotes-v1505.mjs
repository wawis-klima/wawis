// WAWIS 15.05 — wyceny: liczenie kwot, etapy, stany, walidacja, migracja (bez przeglądarki).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  addDaysIso, emptyQuoteDraft, formatPLN, groupQuoteSections, itemNet, parseAmount, quoteDisplayStatus, quotePayload,
  quotePdfFileName, quoteTotals, validateQuoteDraft, QUOTE_VALID_DAYS,
} from '../src/modules/quotes.js';

assert.equal(parseAmount('1 500,50'), 1500.5);
assert.equal(parseAmount('2150'), 2150);
assert.equal(parseAmount('10.005'), 10.01);
assert.equal(parseAmount('-5'), 0);
assert.equal(parseAmount('abc'), 0);
assert.equal(itemNet({ quantity: 2, price_net: 2150 }), 4300);
assert.equal(itemNet({ quantity: '20', price_net: '150' }), 3000);
assert.equal(itemNet({ quantity: '1,5', price_net: '33,33' }), 50);

// Oferta właściciela z 20.11.2026: etap I 4 400 zł netto, etap II 12 800 zł netto.
const items = [
  { section_index: 0, section_title: 'PIERWSZY ETAP INSTALACJA', name: 'Wykonanie instalacji klimatyzacyjnej', quantity: 20, unit: 'mb', price_net: 150 },
  { section_index: 0, name: 'Pozostały materiał', quantity: 1, price_net: 400 },
  { section_index: 0, name: 'Robocizna', quantity: 1, price_net: 1000 },
  { section_index: 1, section_title: 'DRUGI ETAP MONTAŻ URZĄDZEŃ', name: 'Urządzenia po rabacie', quantity: 1, price_net: 11400 },
  { section_index: 1, name: 'Montaż urządzeń', quantity: 1, price_net: 1000 },
  { section_index: 1, name: 'Pozostały materiał', quantity: 1, price_net: 400 },
];
const sections = groupQuoteSections(items);
assert.deepEqual(sections.map((s) => [s.title, s.net]), [['PIERWSZY ETAP INSTALACJA', 4400], ['DRUGI ETAP MONTAŻ URZĄDZEŃ', 12800]]);
const totals = quoteTotals(items);
assert.deepEqual(totals, { net: 17200, vat8: 1376, gross8: 18576, vat23: 3956, gross23: 21156 });
assert.equal(formatPLN(17200), '17 200,00 zł');
assert.equal(formatPLN(0.5), '0,50 zł');

assert.equal(addDaysIso('2026-12-06', QUOTE_VALID_DAYS), '2026-12-20');
assert.equal(addDaysIso('2026-12-25', 14), '2027-01-08');
assert.equal(quoteDisplayStatus({ status: 'wyslana', valid_until: '2026-12-01' }, '2026-12-06'), 'wygasla');
assert.equal(quoteDisplayStatus({ status: 'zaakceptowana', valid_until: '2026-12-01' }, '2026-12-06'), 'zaakceptowana');
assert.equal(quoteDisplayStatus({ status: 'szkic', valid_until: '2026-12-20' }, '2026-12-06'), 'szkic');

const draft = emptyQuoteDraft('2026-12-06');
assert.equal(draft.valid_until, '2026-12-20');
assert.equal(draft.vat_mode, 'oba');
assert.match(draft.scope, /próżni/);
assert.equal(validateQuoteDraft(draft), 'Wpisz klienta.');
assert.equal(validateQuoteDraft({ ...draft, client_name: 'Jan' }), 'Dodaj co najmniej jedną pozycję.');
assert.equal(validateQuoteDraft({ ...draft, client_name: 'Jan', items: [{ name: ' ' }] }), 'Każda pozycja musi mieć nazwę.');
assert.equal(validateQuoteDraft({ ...draft, client_name: 'Jan', items: [{ name: 'X' }] }), '');
const payload = quotePayload({ ...draft, client_name: ' Jan ', sectionTitles: { 0: 'ETAP I' }, items: [{ name: 'X', quantity: '2', price_net: '1 000,5' }] });
assert.equal(payload.quote.client_name, 'Jan');
assert.deepEqual(payload.items[0], { section_index: 0, section_title: 'ETAP I', name: 'X', quantity: 2, unit: 'szt.', price_net: 1000.5, price_list_id: null });
assert.equal(quotePdfFileName({ number: 'W/12/2026/07', client_name: 'Łukasz Żółć' }), 'wycena-w-12-2026-07-lukasz-zolc.pdf');

// Migracja: tylko nowe tabele, dostęp tylko administratora, MFA jak w pozostałych tabelach, 36 urządzeń z cennika.
const sql = readFileSync(new URL('../supabase/migrations/20261206100000_quotes_v1505.sql', import.meta.url), 'utf8');
assert.ok(!/\b(alter|drop)\s+table\s+(?!if exists\s+)?public\.(jobs|contractors|profiles|devices)\b/i.test(sql), 'migracja nie zmienia istniejących tabel');
assert.ok(!/\bdelete\s+from\s+public\.(jobs|contractors|profiles|devices)/i.test(sql));
for (const table of ['quote_price_list', 'quotes', 'quote_items']) {
  assert.match(sql, new RegExp(`alter table public\\.${table} enable row level security`));
  assert.match(sql, new RegExp(`create policy mfa_aal2_required_v1474 on public\\.${table} as restrictive`));
}
assert.match(sql, /revoke all on public\.quote_price_list, public\.quotes, public\.quote_items from public, anon, authenticated/);
assert.match(sql, /if not public\.current_user_is_admin\(\) then/);
assert.equal((sql.match(/\('urzadzenie', 'Rotenso/g) || []).length, 36);
assert.match(sql, /'Montaż standardowy \(do 3 mb instalacji\)', null, null, 'kpl\.', 1500/);
assert.match(sql, /where not exists \(select 1 from public\.quote_price_list\)/);

// 15.06: kolumny PDF — „j.m.” (do 4 znaków, ok. 22 pt) i cena do prawej (do „100 000,00 zł”, ok. 72 pt) z odstępem ≥ 15 pt.
const pdfSource = readFileSync(new URL('../src/modules/quote-pdf.js', import.meta.url), 'utf8');
const columns = pdfSource.match(/QUOTE_PDF_COLUMNS = Object\.freeze\(\{\s*lp: LEFT, name: LEFT \+ (\d+), qty: RIGHT - (\d+), unit: RIGHT - (\d+), price: RIGHT - (\d+), value: RIGHT/);
assert.ok(columns, 'kolumny PDF wyceny');
const [, nameOff, qtyOff, unitOff, priceOff] = columns.map(Number);
const unitEnd = -unitOff + 22;
const priceStart = -priceOff - 72;
assert.ok(priceStart - unitEnd >= 15, `j.m. i cena netto za blisko (${priceStart - unitEnd} pt)`);
assert.ok(-priceOff + 0 <= -72 - 15, 'cena netto i wartość za blisko');
assert.ok(qtyOff - unitOff >= 10, 'ilość i j.m. za blisko');
assert.ok(595.28 - 100 - qtyOff - nameOff >= 180, 'za wąska kolumna nazwy');
assert.ok(!/toLowerCase\(\)\}/.test(pdfSource), 'nazwa etapu bez zmiany wielkości liter');

console.log('smoke-quotes-v1505: OK');

// ---------- 15.08: trzy rodzaje oferty ----------
{
  const { QUOTE_LAYOUTS, normalizeQuoteLayout, effectiveQuoteLayout, simplifiedTotalLines } = await import('../src/modules/quotes.js');
  assert.deepEqual(QUOTE_LAYOUTS.map(([key]) => key), ['standard', 'etapy', 'uproszczona']);
  assert.equal(normalizeQuoteLayout('zle'), 'standard');
  assert.equal(effectiveQuoteLayout('standard', [{ section_index: 0 }, { section_index: 1 }]), 'etapy', 'starsze wyceny z etapami');
  assert.equal(effectiveQuoteLayout('uproszczona', [{ section_index: 0 }]), 'uproszczona');
  assert.equal(emptyQuoteDraft('2026-12-06').layout, 'standard');
  assert.equal(quotePayload({ ...emptyQuoteDraft('2026-12-06'), layout: 'uproszczona' }).quote.layout, 'uproszczona');
  // Wzór „OSP Parkoszowice”: 5 235 zł netto + 23% VAT.
  const totals = quoteTotals([{ quantity: 1, price_net: 5235 }]);
  assert.deepEqual(simplifiedTotalLines({ vatMode: 'firma', totals }), ['Koszt urządzeń wraz z montażem – 5 235,00 zł netto + 23% VAT – 6 439,05 zł brutto']);
  assert.equal(simplifiedTotalLines({ vatMode: 'dom', totals })[0], 'Koszt urządzeń wraz z montażem – 5 235,00 zł netto + 8% VAT – 5 653,80 zł brutto');
  assert.equal(simplifiedTotalLines({ vatMode: 'oba', totals }).length, 3);
  const layoutSql = readFileSync(new URL('../supabase/migrations/20261206170000_quote_layout_v1508.sql', import.meta.url), 'utf8');
  assert.match(layoutSql, /check \(layout in \('standard', 'etapy', 'uproszczona'\)\)/);
  assert.match(layoutSql, /layout = case when p_quote \? 'layout' then/);
  assert.match(pdfSource, /model\.layout === 'uproszczona'/);
  console.log('smoke-quotes-v1505 (15.08 rodzaje oferty): OK');
}
