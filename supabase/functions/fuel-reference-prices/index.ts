// WAWIS 13.89 — urzędowe maksymalne ceny oleju napędowego (Monitor Polski, API Sejmu ELI) do zakładki
// „Oszczędności” w module paliwa. Tylko administrator. Zapis wyłącznie do public.fuel_reference_prices.
//
// POST (administrator, JWT) — dociąga brakujące obwieszczenia od początku liczenia zbiornika.
// POST z nagłówkiem x-wawis-dry: 1 (od 14.12 tylko administrator, JWT) — bez zapisu: odczyt i analiza ostatnich obwieszczeń
// (domyślnie 3, body {"limit": n} do 40; diagnostyka parsera; wyłącznie dane publiczne);
// body {"action":"market"} — podgląd średnich (AutoCentrum, zapaliwo.pl, od 15.39 biuletyn KE), też bez zapisu.
// POST z nagłówkiem x-wawis-snapshot: 1 i jednorazowym kodem z bazy (od 15.37; codzienne zadanie pg_cron) — zapis
// WYŁĄCZNIE publicznych średnich cen rynkowych do public.fuel_market_prices (zapaliwo najwyżej raz na dobę, AutoCentrum raz na 6 h).
//
// Źródła ceny „na stacji” (decyzja właściciela 30.10.2026): 1) AutoCentrum — średnia tygodniowa dla
// śląskiego, 2) zapaliwo.pl — średnia dzienna dla śląskiego, 3) urzędowa cena maksymalna (Monitor Polski).
// WAWIS 15.39 (decyzja właściciela 19.12.2026): przed ceną urzędową — średnia tygodniowa dla CAŁEJ POLSKI z biuletynu
// Komisji Europejskiej (Weekly Oil Bulletin, © UE, CC BY 4.0), przeliczona z euro po średnim kursie NBP z dnia cen.
// Zapis jako source='ec_oil_bulletin', region='polska' — nigdy jako średnia dla Śląska.
import { createClient } from "npm:@supabase/supabase-js@2";
import { extractText, getDocumentProxy } from "npm:unpdf@0.12.1";
import {
  isFuelPriceAct,
  parseDieselPrice,
  pdfUrlForAct,
  resolveValidFrom,
  parseValidFromInText,
  parsePublishedOnFromText,
  normalizePdfText,
  AUTOCENTRUM_SLASKIE_ON_URL,
  ZAPALIWO_URL,
  parseAutocentrumWeekly,
  parseZapaliwoSlaskieDiesel,
  addDays,
  EC_OIL_BULLETIN_PAGE_URL,
  EC_OIL_BULLETIN_LATEST_URL,
  EC_OIL_BULLETIN_MAX_BYTES,
  readEcOilBulletinPolandDiesel,
  pickNbpEurMid,
  ecDieselGrossPln,
  nbpEurRatesUrl,
} from "./parse.js";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-wawis-dry",
};
const ELI_SEARCH = "https://api.sejm.gov.pl/eli/acts/search";
const MAX_PDFS_PER_RUN = 40;

type EliItem = {
  ELI?: string; publisher?: string; year?: number; pos?: number; title?: string;
  promulgation?: string; announcementDate?: string; textPDF?: boolean;
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

async function fetchWithTimeout(url: string, ms = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { signal: controller.signal, headers: { "User-Agent": "WAWIS-fuel-savings/1.0" } });
  } finally {
    clearTimeout(timer);
  }
}

async function listActs(year: number): Promise<EliItem[]> {
  const url = `${ELI_SEARCH}?publisher=MP&year=${year}&title=${encodeURIComponent("maksymalnej ceny paliw")}&limit=500`;
  const response = await fetchWithTimeout(url);
  if (!response.ok) throw new Error(`ELI search ${year}: HTTP ${response.status}`);
  const body = await response.json();
  const items: EliItem[] = Array.isArray(body?.items) ? body.items : [];
  return items.filter((item) => isFuelPriceAct(item));
}

async function readPdfText(url: string): Promise<string> {
  const response = await fetchWithTimeout(url, 20000);
  if (!response.ok) throw new Error(`PDF HTTP ${response.status}`);
  const buffer = new Uint8Array(await response.arrayBuffer());
  const pdf = await getDocumentProxy(buffer);
  const { text } = await extractText(pdf, { mergePages: true });
  return Array.isArray(text) ? text.join("\n") : String(text || "");
}

async function analyseAct(item: EliItem) {
  const url = pdfUrlForAct(item);
  const text = await readPdfText(url);
  const price = parseDieselPrice(text);
  const promulgation = parsePublishedOnFromText(text) || String(item.promulgation || item.announcementDate || "");
  return {
    eli: String(item.ELI || ""),
    pos: Number(item.pos || 0),
    promulgation,
    validFromText: parseValidFromInText(text),
    validFrom: resolveValidFrom({ text, promulgation }),
    price,
    url,
    excerpt: normalizePdfText(text).slice(0, 900),
  };
}

function warsawDate(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

type EcBulletinPrice = { priceDate: string; eurPer1000l: number; eurPlnMid: number; rateDate: string; rateTable: string; gross: number };

// WAWIS 15.39: biuletyn KE — plik ok. 17 KB (xlsx), ceny w euro za 1000 l; kurs EUR z tabeli A NBP z dnia cen.
async function readEcBulletinPrice(today: string): Promise<EcBulletinPrice> {
  const response = await fetchWithTimeout(EC_OIL_BULLETIN_LATEST_URL, 20000);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const declared = Number(response.headers.get("content-length") || 0);
  if (declared > EC_OIL_BULLETIN_MAX_BYTES) throw new Error("plik za duży");
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length > EC_OIL_BULLETIN_MAX_BYTES) throw new Error("plik za duży");
  const parsed = await readEcOilBulletinPolandDiesel(bytes);
  if (!parsed) throw new Error("nie znaleziono ceny oleju napędowego dla Polski (zmieniony układ pliku)");
  if (parsed.priceDate > addDays(today, 1) || parsed.priceDate < addDays(today, -60)) {
    throw new Error(`nieoczekiwana data cen ${parsed.priceDate}`);
  }
  const ratesResponse = await fetchWithTimeout(nbpEurRatesUrl(parsed.priceDate), 15000);
  if (!ratesResponse.ok) throw new Error(`kurs NBP: HTTP ${ratesResponse.status}`);
  const rate = pickNbpEurMid(await ratesResponse.json(), parsed.priceDate);
  if (!rate) throw new Error(`brak kursu EUR z NBP dla ${parsed.priceDate}`);
  const gross = ecDieselGrossPln(parsed.eurPer1000l, rate.mid);
  if (gross == null) throw new Error("cena po przeliczeniu poza zakresem");
  return { ...parsed, eurPlnMid: rate.mid, rateDate: rate.effectiveDate, rateTable: rate.table, gross };
}

async function readMarketPrices() {
  const today = warsawDate();
  const result: { autocentrum: unknown[]; zapaliwo: number | null; ecBulletin: EcBulletinPrice | null; errors: string[] } = {
    autocentrum: [], zapaliwo: null, ecBulletin: null, errors: [],
  };
  try {
    const response = await fetchWithTimeout(AUTOCENTRUM_SLASKIE_ON_URL, 20000);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    result.autocentrum = parseAutocentrumWeekly(await response.text(), today);
    if (!result.autocentrum.length) result.errors.push("AutoCentrum: nie znaleziono wykresu średnich dla śląskiego");
  } catch (error) {
    result.errors.push(`AutoCentrum: ${String((error as Error)?.message || error).slice(0, 120)}`);
  }
  try {
    const response = await fetchWithTimeout(ZAPALIWO_URL, 20000);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    result.zapaliwo = parseZapaliwoSlaskieDiesel(await response.text());
    if (result.zapaliwo == null) result.errors.push("zapaliwo.pl: nie znaleziono ceny ON dla śląskiego");
  } catch (error) {
    result.errors.push(`zapaliwo.pl: ${String((error as Error)?.message || error).slice(0, 120)}`);
  }
  try {
    result.ecBulletin = await readEcBulletinPrice(today);
  } catch (error) {
    result.errors.push(`biuletyn KE: ${String((error as Error)?.message || error).slice(0, 120)}`);
  }
  return { today, ...result };
}

// deno-lint-ignore no-explicit-any
async function syncMarketPrices(admin: any, { respectRateLimit = false } = {}) {
  const today = warsawDate();
  if (respectRateLimit) {
    const { data: recent } = await admin.from("fuel_market_prices").select("source, period_start, fetched_at")
      .gte("fetched_at", new Date(Date.now() - 6 * 3600000).toISOString());
    const hasZapaliwoToday = (recent || []).some((row: { source: string; period_start: string }) => row.source === "zapaliwo" && row.period_start === today);
    const hasAutocentrumRecent = (recent || []).some((row: { source: string }) => row.source === "autocentrum");
    if (hasZapaliwoToday && hasAutocentrumRecent) return { added: 0, skipped: "rate-limit", errors: [] as string[] };
  }
  const market = await readMarketPrices();
  const rows = [
    ...(market.autocentrum as Array<{ periodStart: string; periodEnd: string; label: string; gross: number }>).map((row) => ({
      source: "autocentrum", region: "slaskie", period_start: row.periodStart, period_end: row.periodEnd,
      diesel_gross: row.gross, label: row.label, source_url: AUTOCENTRUM_SLASKIE_ON_URL, fetched_at: new Date().toISOString(),
    })),
    ...(market.zapaliwo == null ? [] : [{
      source: "zapaliwo", region: "slaskie", period_start: market.today, period_end: market.today,
      diesel_gross: market.zapaliwo, label: `śląskie ${market.today}`, source_url: ZAPALIWO_URL, fetched_at: new Date().toISOString(),
    }]),
  ];
  if (rows.length) {
    const { error } = await admin.from("fuel_market_prices").upsert(rows, { onConflict: "source,region,period_start" });
    if (error) throw error;
  }
  // WAWIS 15.39: średnia krajowa KE osobnym zapisem — jej błąd (np. baza jeszcze bez źródła ec_oil_bulletin)
  // nie może zablokować zapisu cen dla Śląska.
  let added = rows.length;
  if (market.ecBulletin) {
    const ec = market.ecBulletin;
    const { error } = await admin.from("fuel_market_prices").upsert([{
      source: "ec_oil_bulletin", region: "polska", period_start: ec.priceDate, period_end: addDays(ec.priceDate, 6),
      diesel_gross: ec.gross,
      label: `Polska, ceny z ${ec.priceDate}: ${ec.eurPer1000l.toFixed(2)} € za 1000 l, kurs NBP ${ec.eurPlnMid.toFixed(4)} z ${ec.rateDate}`,
      source_url: EC_OIL_BULLETIN_PAGE_URL, fetched_at: new Date().toISOString(),
    }], { onConflict: "source,region,period_start" });
    if (error) market.errors.push(`biuletyn KE: zapis ${String(error.message || error).slice(0, 120)}`);
    else added += 1;
  }
  if (market.errors.length) console.warn("fuel market prices", market.errors);
  return { added, errors: market.errors };
}

function warsawYear(date = new Date()) {
  return Number(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw", year: "numeric" }).format(date));
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Metoda niedozwolona." }, 405);

  try {
    if (request.headers.get("x-wawis-dry") === "1") {
      // WAWIS 14.12: tryb diagnostyczny tylko dla administratora — wcześniej działał bez logowania
      // i pozwalał każdemu zlecić pobranie do 40 PDF-ów z API Sejmu oraz stron z cenami.
      const dryUrl = Deno.env.get("SUPABASE_URL") || "";
      const dryAnonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
      if (!dryUrl || !dryAnonKey) return json({ error: "Brakuje konfiguracji Supabase." }, 500);
      const dryUser = createClient(dryUrl, dryAnonKey, { global: { headers: { Authorization: request.headers.get("Authorization") || "" } } });
      const { data: dryIsAdmin, error: dryAdminError } = await dryUser.rpc("current_user_is_admin");
      if (dryAdminError || dryIsAdmin !== true) return json({ error: "Tryb diagnostyczny cen paliwa jest dostępny tylko dla administratora." }, 403);
      const body = await request.json().catch(() => ({}));
      if (body?.action === "market") return json({ ok: true, dry: true, market: await readMarketPrices() });
      const limit = Math.min(Math.max(Number(body?.limit) || 3, 1), MAX_PDFS_PER_RUN);
      const acts = (await listActs(warsawYear()))
        .filter((item) => item.textPDF)
        .sort((a, b) => Number(b.pos || 0) - Number(a.pos || 0))
        .slice(0, limit);
      const analysed = [];
      for (const act of acts) {
        try { analysed.push(await analyseAct(act)); } catch (error) { analysed.push({ eli: act.ELI, error: String((error as Error)?.message || error) }); }
      }
      return json({ ok: true, dry: true, analysed });
    }

    if (request.headers.get("x-wawis-snapshot") === "1") {
      // WAWIS 15.37: tylko z jednorazowym kodem wystawionym przez bazę (private.run_fuel_snapshot_v1537 →
      // claim_fuel_snapshot_v1537). Wcześniej wystarczał sam nagłówek — każdy znający adres mógł uruchomić zapis.
      const url = Deno.env.get("SUPABASE_URL") || "";
      const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
      if (!url || !key) return json({ error: "Brakuje konfiguracji Supabase." }, 500);
      const run = await request.json().catch(() => ({}));
      const runId = String(run?.runId || "");
      const token = String(run?.token || "");
      if (!/^[0-9a-f-]{36}$/i.test(runId) || !/^[0-9a-f]{64}$/.test(token)) {
        return json({ error: "Zadanie bez ważnego kodu." }, 403);
      }
      const admin = createClient(url, key);
      const { data: claimed, error: claimError } = await admin.rpc("claim_fuel_snapshot_v1537", { p_run_id: runId, p_token: token });
      if (claimError || claimed !== true) return json({ error: "Kod zadania nieważny albo już użyty." }, 403);
      const result = await syncMarketPrices(admin, { respectRateLimit: true });
      return json({ ok: true, snapshot: true, ...result });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    if (!supabaseUrl || !anonKey || !serviceKey) return json({ error: "Brakuje konfiguracji Supabase." }, 500);

    const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: request.headers.get("Authorization") || "" } } });
    const { data: isAdmin, error: adminError } = await userClient.rpc("current_user_is_admin");
    if (adminError || isAdmin !== true) return json({ error: "Tylko administrator może pobierać ceny paliw." }, 403);

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: opening } = await admin.from("fuel_tank_movements")
      .select("happened_at").in("movement_type", ["opening", "delivery"])
      .order("happened_at", { ascending: true }).limit(1).maybeSingle();
    if (!opening?.happened_at) return json({ ok: true, added: 0, reason: "Brak dostaw do zbiornika." });

    // Obwieszczenie z dnia poprzedzającego start obowiązuje już w dniu startu — bierzemy 5 dni zapasu.
    const sinceIso = new Date(new Date(opening.happened_at).getTime() - 5 * 86400000).toISOString().slice(0, 10);
    const startYear = Number(sinceIso.slice(0, 4));
    const endYear = warsawYear();

    const { data: stored, error: storedError } = await admin.from("fuel_reference_prices").select("eli");
    if (storedError) throw storedError;
    const storedEli = new Set((stored || []).map((row: { eli: string }) => row.eli));

    const candidates: EliItem[] = [];
    for (let year = startYear; year <= endYear; year += 1) {
      for (const item of await listActs(year)) {
        const promulgation = String(item.promulgation || item.announcementDate || "");
        if (promulgation >= sinceIso && item.textPDF && !storedEli.has(String(item.ELI || ""))) candidates.push(item);
      }
    }
    candidates.sort((a, b) => Number(a.year || 0) - Number(b.year || 0) || Number(a.pos || 0) - Number(b.pos || 0));

    const rows = [];
    const failures: string[] = [];
    for (const item of candidates.slice(0, MAX_PDFS_PER_RUN)) {
      try {
        const result = await analyseAct(item);
        if (!result.price || !result.validFrom) {
          failures.push(`${result.eli}: nie odczytano ceny lub daty`);
          continue;
        }
        rows.push({
          eli: result.eli,
          act_year: Number(item.year || 0),
          act_pos: result.pos,
          promulgated_on: result.promulgation,
          valid_from: result.validFrom,
          diesel_net: result.price.net,
          diesel_gross: result.price.gross,
          vat_rate: result.price.vatRate,
          source_url: result.url,
          title: String(item.title || "").slice(0, 300),
        });
      } catch (error) {
        failures.push(`${item.ELI}: ${String((error as Error)?.message || error).slice(0, 160)}`);
      }
    }

    if (rows.length) {
      const { error: upsertError } = await admin.from("fuel_reference_prices").upsert(rows, { onConflict: "eli" });
      if (upsertError) throw upsertError;
    }
    if (failures.length) console.warn("fuel-reference-prices failures", failures);

    // Średnie dla Śląska — błąd nie przerywa (zostają ceny urzędowe jako zabezpieczenie).
    let market: { added: number; errors: string[] } = { added: 0, errors: [] };
    try {
      market = await syncMarketPrices(admin);
    } catch (error) {
      market = { added: 0, errors: [String((error as Error)?.message || error).slice(0, 160)] };
    }

    return json({
      ok: true,
      added: rows.length,
      pending: Math.max(0, candidates.length - MAX_PDFS_PER_RUN),
      failures,
      market,
    });
  } catch (error) {
    console.error("fuel-reference-prices error", error);
    return json({ error: "Nie udało się pobrać cen paliw z Monitora Polskiego." }, 502);
  }
});
