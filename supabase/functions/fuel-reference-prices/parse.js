// WAWIS 13.89 — odczyt maksymalnej ceny oleju napędowego z obwieszczeń Ministra Energii (Monitor Polski).
// Czysty JavaScript (bez zależności): używany przez funkcję Edge i przez test node (smoke-fuel-savings-v1389).

export const FUEL_PRICE_TITLE = 'w sprawie maksymalnej ceny paliw ciekłych na stacji paliw';

const MONTHS = {
  stycznia: 1, lutego: 2, marca: 3, kwietnia: 4, maja: 5, czerwca: 6,
  lipca: 7, sierpnia: 8, 'września': 9, wrzesnia: 9, 'października': 10, pazdziernika: 10,
  listopada: 11, grudnia: 12,
};

function toNumber(value) {
  const number = Number(String(value || '').replace(/\s+/g, '').replace(',', '.'));
  return Number.isFinite(number) ? number : null;
}

export function normalizePdfText(text) {
  return String(text || '')
    .replace(/\u00a0/g, ' ')
    .replace(/-\s*\n\s*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Cena maksymalna oleju napędowego z tekstu obwieszczenia.
 * Wzór (MP 2026 poz. 974): „dla oleju napędowego (CN …): wynosi 7,22 zł za 1 dm3, powiększona o podatek
 * od towarów i usług wynosi 7,80 zł za 1 l;”
 * @returns {{ net: number, gross: number, vatRate: number } | null}
 */
export function parseDieselPrice(text) {
  const normalized = normalizePdfText(text);
  const start = normalized.search(/olej(?:u)?\s+napędow/i);
  if (start < 0) return null;
  const tail = normalized.slice(start, start + 500);
  const net = tail.match(/wynosi\s+(\d{1,2}\s*[,.]\s*\d{2})\s*zł\s*za\s*1\s*dm\s*3/i);
  const gross = tail.match(/wynosi\s+(\d{1,2}\s*[,.]\s*\d{2})\s*zł\s*za\s*1\s*l(?![a-ząćęłńóśźż])/i);
  const netValue = net ? toNumber(net[1]) : null;
  const grossValue = gross ? toNumber(gross[1]) : null;
  if (!netValue || !grossValue || netValue < 2 || netValue > 20 || grossValue < netValue) return null;
  const ratio = grossValue / netValue;
  // Stawka VAT wynika z różnicy cen (8% w programie „Ceny Paliwa Niżej”, 23% standardowo).
  const vatRate = Math.abs(ratio - 1.08) <= 0.01 ? 8 : Math.abs(ratio - 1.23) <= 0.01 ? 23 : Math.round((ratio - 1) * 1000) / 10;
  return { net: netValue, gross: grossValue, vatRate };
}

function isoDate(year, month, day) {
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return '';
  return date.toISOString().slice(0, 10);
}

export function addDays(iso, days) {
  const date = new Date(`${iso}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * Daty obowiązywania podane w treści (np. „obowiązującą w dniach 10–12 października 2026 r.”).
 * Zwraca pierwszy dzień obowiązywania albo '' gdy treść nie podaje dat.
 */
export function parseValidFromInText(text) {
  const normalized = normalizePdfText(text);
  const match = normalized.match(/obowiązując\w*\s+(?:od\s+dnia|w\s+dni(?:u|ach)|w\s+okresie(?:\s+od)?|od)\s+(\d{1,2})(?:\s*[–-]\s*\d{1,2})?\s+([a-ząćęłńóśźż]+)\s+(\d{4})/i);
  if (!match) return '';
  const month = MONTHS[match[2].toLowerCase()];
  return month ? isoDate(Number(match[3]), month, Number(match[1])) : '';
}

/**
 * Data ogłoszenia z nagłówka dokumentu („Warszawa, dnia 26 października 2026 r.”), a gdy jej brak —
 * z tytułu („z dnia …”). Metadane API Sejmu potrafią podać inną datę (MP 2026 poz. 1036: API 23.10,
 * dokument 26.10), dlatego pierwszeństwo ma treść dokumentu.
 */
export function parsePublishedOnFromText(text) {
  const normalized = normalizePdfText(text);
  const match = normalized.match(/Warszawa,\s*dnia\s+(\d{1,2})\s+([a-ząćęłńóśźż]+)\s+(\d{4})/i)
    || normalized.match(/z\s+dnia\s+(\d{1,2})\s+([a-ząćęłńóśźż]+)\s+(\d{4})/i);
  if (!match) return '';
  const month = MONTHS[match[2].toLowerCase()];
  return month ? isoDate(Number(match[3]), month, Number(match[1])) : '';
}

/**
 * Pierwszy dzień obowiązywania ceny: data z treści, a gdy jej brak — dzień po ogłoszeniu
 * (obwieszczenia publikowane w dni robocze na dzień następny; piątkowe obejmują też weekend —
 * cena obowiązuje do dnia, od którego obowiązuje następne obwieszczenie).
 */
export function resolveValidFrom({ text = '', promulgation = '' } = {}) {
  const fromText = parseValidFromInText(text);
  if (fromText) return fromText;
  const published = parsePublishedOnFromText(text) || (/^\d{4}-\d{2}-\d{2}$/.test(String(promulgation)) ? String(promulgation) : '');
  return published ? addDays(published, 1) : '';
}

export function isFuelPriceAct(item = {}) {
  return String(item?.publisher || '') === 'MP'
    && String(item?.title || '').toLowerCase().includes(FUEL_PRICE_TITLE)
    && /minist\w*\s+energii/i.test(String(item?.title || ''));
}

export function pdfUrlForAct(item = {}) {
  const year = Number(item?.year);
  const pos = Number(item?.pos);
  if (!year || !pos) return '';
  return `https://api.sejm.gov.pl/eli/acts/MP/${year}/${pos}/text/O/M${year}${String(pos).padStart(4, '0')}.pdf`;
}

// ── Średnie ceny rynkowe dla Śląska (decyzja właściciela 30.10.2026) ──────────────────────────────────────
// Kolejność źródeł ceny „na stacji”: 1) AutoCentrum — średnia tygodniowa dla województwa śląskiego (archiwum
// 3 miesięcy na stronie), 2) zapaliwo.pl — średnia dzienna dla śląskiego (bez archiwum, zapisywana codziennie),
// 3) urzędowa cena maksymalna (Monitor Polski). Obie strony pozwalają robotom czytać te adresy (robots.txt).

export const AUTOCENTRUM_SLASKIE_ON_URL = 'https://www.autocentrum.pl/paliwa/ceny-paliw/slaskie/on/';
export const ZAPALIWO_URL = 'https://zapaliwo.pl/';

function decodeHtmlAttribute(value) {
  return String(value || '')
    .replace(/&quot;/g, '"').replace(/&#039;|&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

function dayMonth(text) {
  const match = String(text || '').trim().match(/^(\d{1,2})\.(\d{1,2})$/);
  return match ? { day: Number(match[1]), month: Number(match[2]) } : null;
}

/**
 * Etykieta tygodnia z wykresu AutoCentrum („5.10 - 11.10”, „29.12 - 4.01”) → daty ISO.
 * Rok: koniec okresu nie może być późniejszy niż dzień pobrania (+1 dzień zapasu).
 */
export function resolveWeekLabel(label, fetchedOnIso) {
  const parts = String(label || '').split(/\s*[-–]\s*/);
  if (parts.length !== 2) return null;
  const start = dayMonth(parts[0]);
  const end = dayMonth(parts[1]);
  if (!start || !end || !/^\d{4}-\d{2}-\d{2}$/.test(String(fetchedOnIso))) return null;
  let endYear = Number(fetchedOnIso.slice(0, 4));
  let endIso = isoDate(endYear, end.month, end.day);
  if (endIso && endIso > addDays(fetchedOnIso, 1)) {
    endYear -= 1;
    endIso = isoDate(endYear, end.month, end.day);
  }
  const startYear = start.month > end.month ? endYear - 1 : endYear;
  const startIso = isoDate(startYear, start.month, start.day);
  if (!startIso || !endIso || startIso > endIso) return null;
  return { periodStart: startIso, periodEnd: endIso };
}

/**
 * Wykres „Średnie ceny” na stronie AutoCentrum (atrybut data-chart): tygodniowe średnie ON dla śląskiego.
 * @returns {Array<{ periodStart: string, periodEnd: string, label: string, gross: number }>}
 */
export function parseAutocentrumWeekly(html, fetchedOnIso) {
  const rows = [];
  const pattern = /data-chart='([^']*)'/g;
  let match;
  while ((match = pattern.exec(String(html || '')))) {
    let chart;
    try { chart = JSON.parse(decodeHtmlAttribute(match[1])); } catch { continue; }
    const labels = Array.isArray(chart?.labels) ? chart.labels : [];
    const dataset = (Array.isArray(chart?.datasets) ? chart.datasets : [])
      .find((item) => /śląskie/i.test(String(item?.label || '')) && /\bON\b/.test(String(item?.label || '')) && !/dolno/i.test(String(item?.label || '')));
    if (!dataset || !Array.isArray(dataset.data)) continue;
    labels.forEach((label, index) => {
      const gross = Number(dataset.data[index]);
      const period = resolveWeekLabel(label, fetchedOnIso);
      if (!period || !Number.isFinite(gross) || gross < 2 || gross > 20) return;
      rows.push({ ...period, label: String(label), gross: Math.round(gross * 100) / 100 });
    });
    if (rows.length) break;
  }
  return rows;
}

/**
 * Tabela województw na zapaliwo.pl: „Śląskie 6,44 zł 6,91 zł 7,98 zł …” przy kolumnach Pb95, Pb98, Diesel (ON).
 * Zwraca cenę ON dla śląskiego albo null, gdy układ tabeli jest inny niż oczekiwany (wtedy nie zgadujemy).
 */
export function parseZapaliwoSlaskieDiesel(html) {
  const text = String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;| /g, ' ')
    .replace(/\s+/g, ' ');
  const header = text.match(/Województwo\s*\S*\s*Pb\s?95\s*\S*\s*Pb\s?98\s*\S*\s*Diesel\s*\(ON\)/i);
  if (!header) return null;
  const row = text.match(/(?:^|[^A-Za-ząćęłńóśźżĄĆĘŁŃÓŚŹŻ])Śląskie\s+(\d{1,2},\d{2})\s*zł\D{0,6}?(\d{1,2},\d{2})\s*zł\D{0,6}?(\d{1,2},\d{2})\s*zł/);
  if (!row) return null;
  const gross = toNumber(row[3]);
  return gross && gross > 2 && gross < 20 ? gross : null;
}

// ─── WAWIS 15.39: Komisja Europejska — cotygodniowy biuletyn cen paliw (Weekly Oil Bulletin) ───────────────────────
// Decyzja właściciela 19.12.2026: zapas, gdy brak średnich dla Śląska (AutoCentrum od 26.11, zapaliwo.pl z przerwami),
// a przed urzędową ceną maksymalną. To średnia dla CAŁEJ POLSKI, tygodniowa (ceny z poniedziałku, plik w czwartek) —
// w aplikacji zawsze opisana jako „średnia krajowa (KE)”. 30.10.2026 właściciel nie chciał jej jako głównego źródła.
// Dane: © Unia Europejska, CC BY 4.0 (decyzja Komisji 2011/833/UE); w pliku: „Reproduction is authorised provided the
// source is acknowledged”. Plik podaje ceny w euro za 1000 l — przeliczamy po średnim kursie NBP z dnia cen.

export const EC_OIL_BULLETIN_PAGE_URL = 'https://energy.ec.europa.eu/data-and-analysis/weekly-oil-bulletin_en';
// Stały adres „Prices with taxes — latest prices”: plik pod nim jest podmieniany co tydzień (nazwa w ?filename= bywa stara).
export const EC_OIL_BULLETIN_LATEST_URL = 'https://energy.ec.europa.eu/document/download/264c2d0f-f161-4ea3-a777-78faae59bea0_en';
export const NBP_EUR_RATES_URL = 'https://api.nbp.pl/api/exchangerates/rates/a/eur';
export const EC_OIL_BULLETIN_MAX_BYTES = 1_000_000; // plik ma ok. 17 KB — większy oznacza zmianę formatu albo błąd
const XLSX_ENTRY_MAX_BYTES = 4_000_000; // limit po rozpakowaniu jednego pliku z archiwum (ochrona przed „bombą zip”)

function readU16(bytes, offset) {
  return bytes[offset] | (bytes[offset + 1] << 8);
}

function readU32(bytes, offset) {
  return (bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16)) + bytes[offset + 3] * 0x1000000;
}

async function inflateRawLimited(bytes, maxBytes) {
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      throw new Error('plik w archiwum za duży');
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

/**
 * Wybrane pliki z archiwum ZIP (xlsx) jako tekst. Tylko metody „stored” i „deflate”, bez szyfrowania i ZIP64.
 * @param {Uint8Array} bytes
 * @param {(name: string) => boolean} wanted
 * @returns {Promise<Map<string, string>>}
 */
export async function readZipTextEntries(bytes, wanted, { maxEntryBytes = XLSX_ENTRY_MAX_BYTES } = {}) {
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
  if (data.length < 22 || readU32(data, 0) !== 0x04034b50) throw new Error('to nie jest plik xlsx');
  let eocd = -1;
  for (let index = data.length - 22; index >= Math.max(0, data.length - 22 - 0xffff); index -= 1) {
    if (readU32(data, index) === 0x06054b50) { eocd = index; break; }
  }
  if (eocd < 0) throw new Error('uszkodzone archiwum xlsx');
  const count = readU16(data, eocd + 10);
  let pointer = readU32(data, eocd + 16);
  const decoder = new TextDecoder('utf-8');
  const result = new Map();
  for (let entry = 0; entry < count; entry += 1) {
    if (pointer + 46 > data.length || readU32(data, pointer) !== 0x02014b50) throw new Error('uszkodzony katalog archiwum xlsx');
    const flags = readU16(data, pointer + 8);
    const method = readU16(data, pointer + 10);
    const compressedSize = readU32(data, pointer + 20);
    const size = readU32(data, pointer + 24);
    const nameLength = readU16(data, pointer + 28);
    const extraLength = readU16(data, pointer + 30);
    const commentLength = readU16(data, pointer + 32);
    const localOffset = readU32(data, pointer + 42);
    const name = decoder.decode(data.subarray(pointer + 46, pointer + 46 + nameLength));
    pointer += 46 + nameLength + extraLength + commentLength;
    if (!wanted(name)) continue;
    if (flags & 1) throw new Error('zaszyfrowane archiwum xlsx');
    if (compressedSize === 0xffffffff || size === 0xffffffff || localOffset === 0xffffffff) throw new Error('nieobsługiwany ZIP64');
    if (size > maxEntryBytes) throw new Error('plik w archiwum za duży');
    if (localOffset + 30 > data.length || readU32(data, localOffset) !== 0x04034b50) throw new Error('uszkodzony nagłówek w archiwum xlsx');
    const start = localOffset + 30 + readU16(data, localOffset + 26) + readU16(data, localOffset + 28);
    const raw = data.subarray(start, start + compressedSize);
    if (raw.length !== compressedSize) throw new Error('ucięte archiwum xlsx');
    let content;
    if (method === 0) content = raw;
    else if (method === 8) content = await inflateRawLimited(raw, maxEntryBytes);
    else throw new Error(`nieobsługiwana kompresja ${method}`);
    result.set(name, decoder.decode(content));
  }
  return result;
}

function decodeXmlText(value) {
  return String(value || '')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function xmlRunsText(xml) {
  const text = [];
  const pattern = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g;
  let match;
  const clean = String(xml || '').replace(/<rPh\b[\s\S]*?<\/rPh>/g, '');
  while ((match = pattern.exec(clean))) text.push(decodeXmlText(match[1]));
  return text.join('');
}

/** Teksty wspólne arkusza (xl/sharedStrings.xml) w kolejności indeksów. */
export function parseSharedStrings(xml) {
  const strings = [];
  const pattern = /<si\b[^>]*>([\s\S]*?)<\/si>|<si\b[^>]*\/>/g;
  let match;
  while ((match = pattern.exec(String(xml || '')))) strings.push(match[1] == null ? '' : xmlRunsText(match[1]));
  return strings;
}

/**
 * Komórki arkusza: adres („C23”) → liczba albo tekst. Formuły pomijamy — bierzemy zapisany wynik (<v>).
 * @returns {Map<string, number | string>}
 */
export function parseSheetCells(sheetXml, sharedStrings = []) {
  const cells = new Map();
  const pattern = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
  let match;
  while ((match = pattern.exec(String(sheetXml || '')))) {
    const attrs = match[1] || '';
    const ref = attrs.match(/\br="([A-Z]{1,3}\d{1,7})"/)?.[1];
    if (!ref) continue;
    const type = attrs.match(/\bt="([a-zA-Z]+)"/)?.[1] || 'n';
    const inner = match[2] || '';
    const raw = inner.match(/<v>([\s\S]*?)<\/v>/)?.[1];
    if (type === 's') {
      const index = Number(raw);
      if (Number.isInteger(index) && index >= 0 && index < sharedStrings.length) cells.set(ref, sharedStrings[index]);
    } else if (type === 'inlineStr') {
      cells.set(ref, xmlRunsText(inner.match(/<is>([\s\S]*?)<\/is>/)?.[1] || ''));
    } else if (type === 'str') {
      if (raw != null) cells.set(ref, decodeXmlText(raw));
    } else if (type === 'n' && raw != null) {
      const number = Number(raw);
      if (Number.isFinite(number)) cells.set(ref, number);
    }
  }
  return cells;
}

function columnOf(ref) {
  return String(ref).match(/^[A-Z]+/)?.[0] || '';
}

function rowOf(ref) {
  return Number(String(ref).match(/\d+$/)?.[0] || 0);
}

/** Numer dnia w Excelu (system 1900 albo 1904) → data ISO. */
export function excelSerialToIso(serial, date1904 = false) {
  const number = Number(serial);
  if (!Number.isFinite(number) || number < 1) return '';
  const epoch = date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
  const date = new Date(epoch + Math.floor(number) * 86400000);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

/**
 * Średnia cena oleju napędowego dla Polski z pliku „Prices with taxes — latest prices” (arkusz 1).
 * Układ (plik z 12.10.2026): A1 „in EUR”, A2 data cen (liczba Excela), wiersz 1 nazwy paliw, wiersz 2 jednostki
 * („1000 l”), potem wiersz na kraj („Poland”). Każda niezgodność z tym układem = null (nie zgadujemy).
 * @returns {{ priceDate: string, eurPer1000l: number } | null}
 */
export function parseEcOilBulletinPolandDiesel({ sheetXml = '', sharedStringsXml = '', workbookXml = '' } = {}) {
  const cells = parseSheetCells(sheetXml, parseSharedStrings(sharedStringsXml));
  if (!/^\s*in\s+EUR\s*$/i.test(String(cells.get('A1') ?? ''))) return null;
  const date1904 = /\bdate1904="(?:1|true)"/i.test(String(workbookXml || ''));
  const rawDate = cells.get('A2');
  const priceDate = typeof rawDate === 'number'
    ? excelSerialToIso(rawDate, date1904)
    : (String(rawDate || '').match(/^(\d{4}-\d{2}-\d{2})/)?.[1] || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(priceDate)) return null;

  const dieselColumns = [...cells.entries()]
    .filter(([ref, value]) => rowOf(ref) <= 3 && typeof value === 'string'
      && /automotive\s+gas\s+oil|gas\s+oil\s+automobile|dieselkraftstoff/i.test(value)
      && !/chauffage|heating|heiz/i.test(value))
    .map(([ref]) => columnOf(ref));
  if (dieselColumns.length !== 1) return null;
  const column = dieselColumns[0];
  const unitOk = [1, 2, 3, 4].some((row) => /^\s*1000\s*l\s*$/i.test(String(cells.get(`${column}${row}`) ?? '')));
  if (!unitOk) return null;

  const polandRows = [...cells.entries()]
    .filter(([ref, value]) => columnOf(ref) === 'A' && typeof value === 'string' && /^\s*(poland|pologne|polen)\s*$/i.test(value))
    .map(([ref]) => rowOf(ref));
  if (polandRows.length !== 1) return null;
  const eurPer1000l = cells.get(`${column}${polandRows[0]}`);
  if (typeof eurPer1000l !== 'number' || eurPer1000l < 300 || eurPer1000l > 5000) return null;
  return { priceDate, eurPer1000l };
}

/** Plik xlsx z biuletynu (bajty) → cena dla Polski w euro za 1000 l albo null. */
export async function readEcOilBulletinPolandDiesel(bytes) {
  const entries = await readZipTextEntries(bytes, (name) => name === 'xl/workbook.xml'
    || name === 'xl/sharedStrings.xml'
    || /^xl\/worksheets\/sheet1\.xml$/.test(name));
  const sheetXml = entries.get('xl/worksheets/sheet1.xml');
  if (!sheetXml) return null;
  return parseEcOilBulletinPolandDiesel({
    sheetXml,
    sharedStringsXml: entries.get('xl/sharedStrings.xml') || '',
    workbookXml: entries.get('xl/workbook.xml') || '',
  });
}

/**
 * Średni kurs EUR z tabeli A NBP (odpowiedź api.nbp.pl dla zakresu dat): ostatni kurs z dnia cen albo wcześniejszy.
 * @returns {{ mid: number, effectiveDate: string, table: string } | null}
 */
export function pickNbpEurMid(body, priceDate) {
  const rates = Array.isArray(body?.rates) ? body.rates : [];
  const best = rates
    .filter((rate) => /^\d{4}-\d{2}-\d{2}$/.test(String(rate?.effectiveDate || '')) && String(rate.effectiveDate) <= String(priceDate || ''))
    .sort((a, b) => String(b.effectiveDate).localeCompare(String(a.effectiveDate)))[0];
  const mid = Number(best?.mid);
  if (!best || !Number.isFinite(mid) || mid < 3 || mid > 6) return null;
  if (addDays(String(best.effectiveDate), 7) < String(priceDate)) return null; // kurs sprzed ponad tygodnia — nie bierzemy
  return { mid, effectiveDate: String(best.effectiveDate), table: String(best.no || '') };
}

/** Cena brutto w zł za litr z ceny w euro za 1000 l. */
export function ecDieselGrossPln(eurPer1000l, eurPlnMid) {
  const gross = Math.round((Number(eurPer1000l) * Number(eurPlnMid) / 1000) * 100) / 100;
  return Number.isFinite(gross) && gross > 2 && gross < 20 ? gross : null;
}

/** Adres NBP: średnie kursy EUR z 7 dni przed dniem cen (święta, weekend) do dnia cen. */
export function nbpEurRatesUrl(priceDate) {
  return `${NBP_EUR_RATES_URL}/${addDays(priceDate, -7)}/${priceDate}/?format=json`;
}
