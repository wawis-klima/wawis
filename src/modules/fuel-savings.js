// WAWIS — oszczędności na paliwie ze zbiornika (tylko administrator, tylko wersja na komputer).
//
// Dla każdego tankowania ze zbiornika: koszt litrów z dostaw (kolejka FIFO — najpierw najstarsza dostawa)
// porównany z ceną, jaką firma zapłaciłaby na stacji tego dnia. Wszystko NETTO (firma odlicza VAT).
// Cena na stacji (decyzja właściciela 30.10.2026) — pierwsze dostępne źródło dla dnia tankowania:
//   1) AutoCentrum — średnia tygodniowa ON dla województwa śląskiego,
//   2) zapaliwo.pl — średnia dzienna ON dla śląskiego (ten sam dzień albo do 3 dni wcześniej),
//   3) od 15.39 (decyzja właściciela 19.12.2026) — średnia tygodniowa dla CAŁEJ POLSKI z biuletynu Komisji Europejskiej
//      (Weekly Oil Bulletin, ceny z poniedziałku, do 10 dni wstecz), przeliczona z euro po średnim kursie NBP,
//   4) urzędowa cena maksymalna (obwieszczenie Ministra Energii, Monitor Polski) — ostatnie zabezpieczenie.
// Średnie rynkowe są brutto; netto = brutto / (1 + VAT). VAT z obwieszczenia na ten dzień (program
// „Ceny Paliwa Niżej”: 8%), a gdy go brak — znane okresy programu, poza nimi 23%.

const DAY_MS = 86400000;
export const FUEL_REFERENCE_MAX_AGE_DAYS = 7;

function round2(value) {
  return Math.round(Number(value || 0) * 100) / 100;
}

function round4(value) {
  return Math.round(Number(value || 0) * 10000) / 10000;
}

export function warsawDateKey(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

function netPurchasePrice(movement = {}) {
  const net = Number(movement.purchase_net_per_liter);
  if (Number.isFinite(net) && net > 0) return net;
  const gross = Number(movement.purchase_gross_per_liter);
  const vat = Number(movement.purchase_vat_rate);
  if (Number.isFinite(gross) && gross > 0 && Number.isFinite(vat)) return round4(gross / (1 + vat / 100));
  return null;
}

/**
 * Cena urzędowa obowiązująca w danym dniu: najnowsze obwieszczenie z valid_from <= dzień
 * (przy dwóch z tym samym dniem — późniejsza pozycja). Starsza niż 7 dni = brak (luka w danych).
 */
export function findReferencePrice(referencePrices = [], dateKey = '') {
  if (!dateKey) return null;
  let best = null;
  for (const price of Array.isArray(referencePrices) ? referencePrices : []) {
    const validFrom = String(price?.valid_from || '');
    if (!validFrom || validFrom > dateKey) continue;
    if (!best
      || validFrom > best.valid_from
      || (validFrom === best.valid_from && Number(price.act_pos || 0) > Number(best.act_pos || 0))) {
      best = price;
    }
  }
  if (!best) return null;
  const ageDays = (Date.parse(`${dateKey}T12:00:00Z`) - Date.parse(`${best.valid_from}T12:00:00Z`)) / DAY_MS;
  return ageDays > FUEL_REFERENCE_MAX_AGE_DAYS ? null : best;
}

// Okresy obniżonego VAT na paliwa (program „Ceny Paliwa Niżej”) — gdy brak obwieszczenia na dany dzień.
const REDUCED_FUEL_VAT_PERIODS = Object.freeze([
  ['2026-08-17', '2026-08-31'],
  ['2026-10-03', '2026-12-31'],
]);

export function fuelVatRateForDate(dateKey = '', referencePrices = []) {
  const official = findReferencePrice(referencePrices, dateKey);
  if (official && Number.isFinite(Number(official.vat_rate))) return Number(official.vat_rate);
  return REDUCED_FUEL_VAT_PERIODS.some(([from, to]) => dateKey >= from && dateKey <= to) ? 8 : 23;
}

export const STATION_PRICE_SOURCES = Object.freeze({
  autocentrum: { label: 'Śląsk — średnia tygodniowa (AutoCentrum)', short: 'AutoCentrum' },
  zapaliwo: { label: 'Śląsk — średnia dzienna (zapaliwo.pl)', short: 'zapaliwo.pl' },
  ec_oil_bulletin: { label: 'Polska — średnia tygodniowa (Komisja Europejska)', short: 'średnia krajowa (KE)' },
  urzedowa: { label: 'Cena maksymalna (Monitor Polski)', short: 'cena urzędowa' },
});

const ZAPALIWO_MAX_AGE_DAYS = 3;
// Biuletyn KE: ceny z poniedziałku, plik w czwartek — do czasu nowego pliku liczymy cenami sprzed nawet 10 dni.
export const EC_BULLETIN_MAX_AGE_DAYS = 10;
export const EC_BULLETIN_ATTRIBUTION = 'Biuletyn cen paliw Komisji Europejskiej (Weekly Oil Bulletin), © Unia Europejska, licencja CC BY 4.0; ceny w euro za 1000 l przeliczone na zł za litr po średnim kursie NBP z dnia cen.';

/**
 * Cena na stacji dla dnia tankowania: AutoCentrum (tydzień) → zapaliwo.pl (dzień, do 3 dni wstecz)
 * → średnia krajowa KE (tydzień, do 10 dni wstecz) → urzędowa.
 * @returns {{ source, label, gross, net, vatRate, url, periodLabel, eli? } | null}
 */
export function findStationPrice({ marketPrices = [], referencePrices = [], dateKey = '' } = {}) {
  if (!dateKey) return null;
  const market = Array.isArray(marketPrices) ? marketPrices : [];
  const vatRate = fuelVatRateForDate(dateKey, referencePrices);
  const toResult = (source, row, periodLabel) => {
    const gross = Number(row.diesel_gross);
    return {
      source,
      label: STATION_PRICE_SOURCES[source].label,
      gross,
      net: gross / (1 + vatRate / 100), // bez zaokrąglania — zaokrąglamy dopiero kwoty
      vatRate,
      url: row.source_url || '',
      periodLabel,
    };
  };

  const week = market
    .filter((row) => row?.source === 'autocentrum' && String(row.period_start) <= dateKey && String(row.period_end) >= dateKey)
    .sort((a, b) => String(b.fetched_at || '').localeCompare(String(a.fetched_at || '')))[0];
  if (week && Number(week.diesel_gross) > 0) return toResult('autocentrum', week, `tydzień ${week.label || `${week.period_start} – ${week.period_end}`}`);

  const day = market
    .filter((row) => row?.source === 'zapaliwo' && String(row.period_start) <= dateKey)
    .sort((a, b) => String(b.period_start).localeCompare(String(a.period_start)))[0];
  if (day && Number(day.diesel_gross) > 0) {
    const ageDays = (Date.parse(`${dateKey}T12:00:00Z`) - Date.parse(`${day.period_start}T12:00:00Z`)) / DAY_MS;
    if (ageDays <= ZAPALIWO_MAX_AGE_DAYS) return toResult('zapaliwo', day, `dzień ${day.period_start}`);
  }

  // WAWIS 15.39: średnia dla całej Polski (nie dla Śląska) — tylko gdy brak obu źródeł dla Śląska.
  const national = market
    .filter((row) => row?.source === 'ec_oil_bulletin' && String(row.period_start) <= dateKey)
    .sort((a, b) => String(b.period_start).localeCompare(String(a.period_start)))[0];
  if (national && Number(national.diesel_gross) > 0 && daysBetween(String(national.period_start), dateKey) <= EC_BULLETIN_MAX_AGE_DAYS) {
    return toResult('ec_oil_bulletin', national, `cała Polska, ceny z ${national.period_start}`);
  }

  const official = findReferencePrice(referencePrices, dateKey);
  if (!official) return null;
  return {
    source: 'urzedowa',
    label: STATION_PRICE_SOURCES.urzedowa.label,
    gross: Number(official.diesel_gross),
    net: Number(official.diesel_net),
    vatRate: Number(official.vat_rate) || vatRate,
    url: official.source_url || '',
    periodLabel: `obwieszczenie ${official.eli}, od ${official.valid_from}`,
    eli: official.eli,
  };
}

function mondayKey(dateKey) {
  const time = Date.parse(`${dateKey}T12:00:00Z`);
  if (!Number.isFinite(time)) return '';
  const weekday = (new Date(time).getUTCDay() + 6) % 7; // poniedziałek = 0
  return new Date(time - weekday * DAY_MS).toISOString().slice(0, 10);
}

function daysBetween(fromKey, toKey) {
  return Math.round((Date.parse(`${toKey}T12:00:00Z`) - Date.parse(`${fromKey}T12:00:00Z`)) / DAY_MS);
}

export const AUTOCENTRUM_STALE_DAYS = 14;

/**
 * WAWIS 15.38 (audyt 19.12.2026): od 26.11.2026 AutoCentrum nie podaje średnich ON dla śląskiego (strona pokazuje „ON -”),
 * a zakładka liczyła dalej z zapaliwo.pl bez słowa. Stan źródeł: kiedy ostatnio był okres z każdego z nich i czy
 * jest nieaktualny (AutoCentrum — tydzień skończony ponad 14 dni temu; zapaliwo.pl — dzień starszy niż 3 dni).
 */
export function getMarketSourceStatus(marketPrices = [], todayKey = '') {
  const rows = Array.isArray(marketPrices) ? marketPrices : [];
  const last = (source, field) => rows
    .filter((row) => row?.source === source && Number(row.diesel_gross) > 0)
    .map((row) => String(row[field] || ''))
    .filter(Boolean)
    .sort()
    .pop() || null;
  const autocentrumLast = last('autocentrum', 'period_end');
  const zapaliwoLast = last('zapaliwo', 'period_start');
  const ecLast = last('ec_oil_bulletin', 'period_start');
  return {
    autocentrumLast,
    autocentrumStale: Boolean(todayKey) && (!autocentrumLast || daysBetween(autocentrumLast, todayKey) > AUTOCENTRUM_STALE_DAYS),
    zapaliwoLast,
    zapaliwoStale: Boolean(todayKey) && (!zapaliwoLast || daysBetween(zapaliwoLast, todayKey) > ZAPALIWO_MAX_AGE_DAYS),
    ecLast,
    ecStale: Boolean(todayKey) && (!ecLast || daysBetween(ecLast, todayKey) > EC_BULLETIN_MAX_AGE_DAYS),
  };
}

/**
 * WAWIS 15.38: linia „średnia na stacjach” na wykresie. Dotąd tylko tygodnie AutoCentrum — po 23.11.2026 wykres stanął.
 * Teraz tygodnie AutoCentrum, a tygodnie bez AutoCentrum — średnia z dziennych cen zapaliwo.pl z tego tygodnia
 * (to samo źródło, z którego liczone są tankowania). Cena brutto; klucz = poniedziałek tygodnia.
 * 15.39: tygodnie bez obu źródeł dla Śląska — średnia krajowa z biuletynu KE (source 'ec_oil_bulletin').
 * @returns {Array<{ key: string, gross: number, source: 'autocentrum' | 'zapaliwo' | 'ec_oil_bulletin' }>}
 */
export function buildWeeklyMarketSeries(marketPrices = [], sinceKey = '') {
  const rows = Array.isArray(marketPrices) ? marketPrices : [];
  const weeks = rows
    .filter((row) => row?.source === 'autocentrum' && Number(row.diesel_gross) > 0 && String(row.period_end) >= String(sinceKey || ''))
    .map((row) => ({ key: String(row.period_start), end: String(row.period_end), gross: Number(row.diesel_gross), source: 'autocentrum' }));
  const coveredByWeek = (dateKey) => weeks.some((week) => week.key <= dateKey && week.end >= dateKey);
  const dailyByWeek = new Map();
  for (const row of rows) {
    if (row?.source !== 'zapaliwo' || !(Number(row.diesel_gross) > 0)) continue;
    const dateKey = String(row.period_start);
    if (dateKey < String(sinceKey || '') || coveredByWeek(dateKey)) continue;
    const key = mondayKey(dateKey);
    if (!key) continue;
    const bucket = dailyByWeek.get(key) || [];
    bucket.push(Number(row.diesel_gross));
    dailyByWeek.set(key, bucket);
  }
  const fromDaily = [...dailyByWeek.entries()].map(([key, values]) => ({
    key,
    gross: values.reduce((sum, value) => sum + value, 0) / values.length,
    source: 'zapaliwo',
  }));
  const usedKeys = new Set([...weeks.map((week) => mondayKey(week.key)), ...fromDaily.map((week) => week.key)]);
  const national = new Map();
  for (const row of rows) {
    if (row?.source !== 'ec_oil_bulletin' || !(Number(row.diesel_gross) > 0)) continue;
    const key = mondayKey(String(row.period_start));
    if (!key || String(row.period_end || row.period_start) < String(sinceKey || '') || usedKeys.has(key) || national.has(key)) continue;
    national.set(key, { key, gross: Number(row.diesel_gross), source: 'ec_oil_bulletin' });
  }
  return [...weeks.map(({ key, gross, source }) => ({ key, gross, source })), ...fromDaily, ...national.values()]
    .sort((a, b) => a.key.localeCompare(b.key));
}

/**
 * @param {{ movements: Array, referencePrices: Array, marketPrices?: Array, entries?: Array, vehicles?: Array, now?: Date }} input
 */
export function calculateFuelSavings({ movements = [], referencePrices = [], marketPrices = [], entries = [], vehicles = [], now = new Date() } = {}) {
  const ordered = (Array.isArray(movements) ? movements : [])
    .filter((movement) => movement && Number.isFinite(Number(movement.delta_liters)))
    .slice()
    .sort((a, b) => Date.parse(a.happened_at) - Date.parse(b.happened_at) || String(a.id).localeCompare(String(b.id)));

  const entriesById = new Map((Array.isArray(entries) ? entries : []).map((entry) => [String(entry.id), entry]));
  const vehiclesById = new Map((Array.isArray(vehicles) ? vehicles : []).map((vehicle) => [String(vehicle.id), vehicle]));

  const batches = [];
  const refuels = [];
  const deliveriesWithoutPrice = [];

  for (const movement of ordered) {
    const liters = Number(movement.delta_liters);
    const type = String(movement.movement_type || '');
    if (type === 'opening' || type === 'delivery') {
      const price = netPurchasePrice(movement);
      batches.push({ id: movement.id, happenedAt: movement.happened_at, liters, remaining: liters, netPrice: price, grossPrice: Number(movement.purchase_gross_per_liter) || null, vatRate: Number(movement.purchase_vat_rate) || null, note: movement.note || '' });
      if (price == null) deliveriesWithoutPrice.push({ id: movement.id, happenedAt: movement.happened_at, liters });
      continue;
    }
    if (type === 'adjustment' && liters > 0) {
      // Dodatnia korekta (np. pomiar) — litry trafiają do bieżącej partii, w jej cenie.
      const current = batches.find((batch) => batch.remaining > 0.0001) || batches[batches.length - 1];
      if (current) current.remaining = round4(current.remaining + liters);
      continue;
    }

    // Tankowanie albo ujemna korekta — pobieramy z najstarszych partii.
    let toTake = Math.abs(liters);
    let cost = 0;
    let unpriced = 0;
    const parts = [];
    for (const batch of batches) {
      if (toTake <= 0.0001) break;
      if (batch.remaining <= 0.0001) continue;
      const take = Math.min(batch.remaining, toTake);
      batch.remaining = round4(batch.remaining - take);
      toTake = round4(toTake - take);
      if (batch.netPrice == null) unpriced += take;
      else cost += take * batch.netPrice;
      parts.push({ batchId: batch.id, liters: round2(take), netPrice: batch.netPrice });
    }
    if (type !== 'refuel') continue;

    const dateKey = warsawDateKey(movement.happened_at);
    const reference = findStationPrice({ marketPrices, referencePrices, dateKey });
    const pricedLiters = Math.abs(liters) - unpriced - toTake;
    const tankNetPerLiter = pricedLiters > 0.0001 ? cost / pricedLiters : null;
    const stationNetPerLiter = reference ? Number(reference.net) : null;
    const complete = reference != null && unpriced <= 0.0001 && toTake <= 0.0001 && tankNetPerLiter != null;
    const entry = entriesById.get(String(movement.fuel_entry_id || '')) || null;
    const vehicle = entry ? vehiclesById.get(String(entry.vehicle_id || '')) || null : null;

    refuels.push({
      id: movement.id,
      happenedAt: movement.happened_at,
      dateKey,
      monthKey: dateKey.slice(0, 7),
      liters: round2(Math.abs(liters)),
      vehicleLabel: vehicle ? (vehicle.registration_number || vehicle.vehicle_name || 'Samochód') : 'Samochód',
      tankNetPerLiter: tankNetPerLiter == null ? null : round4(tankNetPerLiter),
      tankCostNet: round2(cost),
      stationNetPerLiter,
      stationGrossPerLiter: reference ? Number(reference.gross) : null,
      stationCostNet: reference ? round2(Math.abs(liters) * stationNetPerLiter) : null,
      savingsNet: complete ? round2(Math.abs(liters) * stationNetPerLiter - cost) : null,
      reference: reference ? { source: reference.source, label: reference.label, periodLabel: reference.periodLabel, sourceUrl: reference.url, vatRate: reference.vatRate } : null,
      missingReason: complete ? '' : (!reference ? 'Brak ceny ze stacji z tego dnia' : 'Brak ceny zakupu dostawy'),
      parts,
    });
  }

  const counted = refuels.filter((row) => row.savingsNet != null);
  const totalSavings = round2(counted.reduce((sum, row) => sum + row.savingsNet, 0));
  const countedLiters = round2(counted.reduce((sum, row) => sum + row.liters, 0));
  const monthKey = warsawDateKey(now).slice(0, 7);
  const monthRows = counted.filter((row) => row.monthKey === monthKey);

  const byMonth = new Map();
  for (const row of counted) {
    const current = byMonth.get(row.monthKey) || { monthKey: row.monthKey, liters: 0, savingsNet: 0, refuels: 0 };
    current.liters = round2(current.liters + row.liters);
    current.savingsNet = round2(current.savingsNet + row.savingsNet);
    current.refuels += 1;
    byMonth.set(row.monthKey, current);
  }

  // Co zostało w zbiorniku i ile jest warte w porównaniu z dzisiejszą ceną na stacji.
  const todayReference = findStationPrice({ marketPrices, referencePrices, dateKey: warsawDateKey(now) });
  const remainingLiters = round2(batches.reduce((sum, batch) => sum + Math.max(0, batch.remaining), 0));
  const remainingPriced = batches.filter((batch) => batch.remaining > 0.0001 && batch.netPrice != null);
  const remainingCost = remainingPriced.reduce((sum, batch) => sum + batch.remaining * batch.netPrice, 0);
  const remainingPricedLiters = remainingPriced.reduce((sum, batch) => sum + batch.remaining, 0);
  const potentialSavings = todayReference && remainingPricedLiters > 0
    ? round2(remainingPricedLiters * Number(todayReference.net) - remainingCost)
    : null;

  return {
    refuels: refuels.slice().reverse(),
    totalSavingsNet: totalSavings,
    countedLiters,
    averageSavingsPerLiter: countedLiters > 0 ? round4(totalSavings / countedLiters) : null,
    monthSavingsNet: round2(monthRows.reduce((sum, row) => sum + row.savingsNet, 0)),
    monthLiters: round2(monthRows.reduce((sum, row) => sum + row.liters, 0)),
    months: [...byMonth.values()].sort((a, b) => b.monthKey.localeCompare(a.monthKey)),
    uncountedRefuels: refuels.filter((row) => row.savingsNet == null).length,
    deliveriesWithoutPrice,
    batches: batches.map((batch) => ({ ...batch, remaining: round2(Math.max(0, batch.remaining)) })),
    remainingLiters,
    todayReference,
    potentialSavingsNet: potentialSavings,
  };
}

function assertAdmin({ supabase, isAdmin }) {
  if (!supabase) throw new Error('Brak połączenia z bazą.');
  if (!isAdmin) throw new Error('Oszczędności na paliwie widzi tylko administrator.');
}

/** Dociąga brakujące ceny urzędowe (funkcja Edge). Błąd nie blokuje widoku — zwraca opis. */
export async function syncFuelReferencePrices({ supabase, isAdmin }) {
  assertAdmin({ supabase, isAdmin });
  try {
    const { data, error } = await supabase.functions.invoke('fuel-reference-prices', { body: {} });
    if (error) return { ok: false, error: error.message || String(error) };
    return { ok: true, ...(data || {}) };
  } catch (error) {
    return { ok: false, error: error?.message || String(error) };
  }
}

export async function loadFuelSavingsData({ supabase, isAdmin }) {
  assertAdmin({ supabase, isAdmin });
  const [movementsResult, pricesResult, marketResult] = await Promise.all([
    supabase
      .from('fuel_tank_movements')
      .select('id, movement_type, delta_liters, fuel_entry_id, note, happened_at, purchase_gross_per_liter, purchase_vat_rate, purchase_net_per_liter')
      .order('happened_at', { ascending: true })
      .limit(5000),
    supabase
      .from('fuel_reference_prices')
      .select('eli, act_pos, promulgated_on, valid_from, diesel_net, diesel_gross, vat_rate, source_url')
      .order('valid_from', { ascending: true })
      .limit(5000),
    supabase
      .from('fuel_market_prices')
      .select('source, region, period_start, period_end, diesel_gross, label, source_url, fetched_at')
      .in('region', ['slaskie', 'polska']) // 15.39: + średnia krajowa z biuletynu KE
      .order('period_start', { ascending: true })
      .limit(5000),
  ]);
  if (movementsResult.error) throw movementsResult.error;
  if (pricesResult.error) throw pricesResult.error;
  // Brak tabeli średnich (przed migracją) albo chwilowy błąd — liczymy dalej na cenach urzędowych.
  if (marketResult.error) console.warn('Średnie ceny paliwa dla Śląska niedostępne:', marketResult.error.message || marketResult.error);
  return {
    movements: Array.isArray(movementsResult.data) ? movementsResult.data : [],
    referencePrices: Array.isArray(pricesResult.data) ? pricesResult.data : [],
    marketPrices: !marketResult.error && Array.isArray(marketResult.data) ? marketResult.data : [],
  };
}

export function normalizeFuelPricePerLiter(value) {
  const parsed = Number(String(value ?? '').trim().replace(',', '.'));
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed >= 50) {
    throw new Error('Podaj cenę za litr brutto, np. 7,25.');
  }
  return Math.round(parsed * 10000) / 10000;
}

export async function setFuelDeliveryPrice({ supabase, isAdmin, movementId, grossPerLiter, vatRate = 8 }) {
  assertAdmin({ supabase, isAdmin });
  const { data, error } = await supabase.rpc('admin_set_fuel_purchase_price_v1389', {
    p_movement_id: movementId,
    p_gross_per_liter: normalizeFuelPricePerLiter(grossPerLiter),
    p_vat_rate: Number(vatRate),
  });
  if (error) throw error;
  return data;
}
