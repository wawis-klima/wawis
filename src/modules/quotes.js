// WAWIS 15.05 — moduł „Wyceny”, etap 1 (zgoda właściciela 06.12.2026): cennik i wyceny tylko dla administratora.
// Liczenie kwot (czyste funkcje, testowane w Node) + odczyt/zapis w Supabase. Bez strony klienta (etap 2).

export const QUOTE_STATUSES = Object.freeze([
  ['szkic', 'Szkic'],
  ['wyslana', 'Wysłana'],
  ['zaakceptowana', 'Zaakceptowana'],
  ['odrzucona', 'Odrzucona'],
]);

export const QUOTE_VAT_MODES = Object.freeze([
  ['oba', 'Dom 8% i firma 23%'],
  ['dom', 'Dom — 8%'],
  ['firma', 'Firma — 23%'],
]);

// 15.08 (decyzja właściciela 06.12.2026): trzy rodzaje oferty — jak wzory właściciela.
export const QUOTE_LAYOUTS = Object.freeze([
  ['standard', 'Zwykła (bez etapów)'],
  ['etapy', 'Z etapami (I i II)'],
  ['uproszczona', 'Uproszczona (bez cen pozycji)'],
]);

export function normalizeQuoteLayout(value) {
  return QUOTE_LAYOUTS.some(([key]) => key === value) ? value : 'standard';
}

/** Rodzaj oferty do pokazania: wyceny sprzed 15.08 z kilkoma etapami traktujemy jak „Z etapami”. */
export function effectiveQuoteLayout(layout, items = []) {
  const normalized = normalizeQuoteLayout(layout);
  const sections = new Set((items || []).map((item) => Number(item.section_index) || 0));
  return normalized === 'standard' && sections.size > 1 ? 'etapy' : normalized;
}

/** Kwota na ofercie uproszczonej: „Koszt urządzeń wraz z montażem – X zł netto + 23% VAT – Y zł brutto”. */
export function simplifiedTotalLines(model) {
  const net = `Koszt urządzeń wraz z montażem – ${formatPLN(model.totals.net)} netto`;
  if (model.vatMode === 'firma') return [`${net} + 23% VAT – ${formatPLN(model.totals.gross23)} brutto`];
  if (model.vatMode === 'dom') return [`${net} + 8% VAT – ${formatPLN(model.totals.gross8)} brutto`];
  return [net, `+ 8% VAT (dom) – ${formatPLN(model.totals.gross8)} brutto`, `+ 23% VAT (firma) – ${formatPLN(model.totals.gross23)} brutto`];
}

// Ważność wyceny: 14 dni (decyzja właściciela 06.12.2026).
export const QUOTE_VALID_DAYS = 14;

// Teksty domyślne z ofert właściciela (12.12.2024, 20.11.2026).
export const QUOTE_DEFAULT_INTRO = 'Proponowane urządzenia to klimatyzatory marki Rotenso z 5-letnią gwarancją producenta.';
export const QUOTE_DEFAULT_SCOPE = [
  'Dostawę i montaż jednostki wewnętrznej',
  'Dostawę i montaż jednostki zewnętrznej',
  'Podłączenie sterujące między jednostkami',
  'Podłączenie elektryczne (do istniejącego przyłącza)',
  'Wykonanie próżni i próbę szczelności',
  'Grawitacyjne odprowadzenie skroplin z jednostki wewnętrznej',
  'Uruchomienie i przeszkolenie z zakresu obsługi urządzenia',
].join('\n');

// Dane firmy na wycenie (papier firmowy z ofert; e-mail: decyzja właściciela 06.12.2026).
export const QUOTE_COMPANY = Object.freeze({
  name: 'WaWis Chłodnictwo i Klimatyzacja Piotr Wasik',
  street: 'ul. Rolnicza 40',
  city: '42-400 Zawiercie',
  phone: 'tel. 32 672 72 52',
  mobile: 'tel. kom. 606 553 984',
  email: 'biuro@wawis.pl',
  www: 'www.wawis.pl',
});

/** Kwota z tekstu („1 500,50”, „1500.5”) → liczba z dokładnością do groszy; puste/błędne → 0. */
export function parseAmount(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? round2(value) : 0;
  const text = String(value ?? '').replace(/\s+/g, '').replace(/zł/gi, '').replace(',', '.');
  if (!text) return 0;
  const number = Number(text);
  return Number.isFinite(number) && number >= 0 ? round2(number) : 0;
}

export function round2(value) {
  const number = Number(value) || 0;
  return Math.round((number + Number.EPSILON) * 100) / 100;
}

export function itemNet(item = {}) {
  return round2(parseAmount(item.quantity) * parseAmount(item.price_net));
}

/** Sekcje (etapy) w kolejności, każda z pozycjami i sumą netto. */
export function groupQuoteSections(items = []) {
  const sections = [];
  for (const item of items) {
    const index = Number(item.section_index) || 0;
    let section = sections.find((entry) => entry.index === index);
    if (!section) {
      section = { index, title: '', items: [], net: 0 };
      sections.push(section);
    }
    if (!section.title && item.section_title) section.title = String(item.section_title);
    section.items.push(item);
    section.net = round2(section.net + itemNet(item));
  }
  return sections.sort((a, b) => a.index - b.index);
}

/** Podsumowanie: netto, VAT 8% i 23% liczony od sumy netto, brutto. */
export function quoteTotals(items = []) {
  const net = round2(items.reduce((sum, item) => sum + itemNet(item), 0));
  const vat8 = round2(net * 0.08);
  const vat23 = round2(net * 0.23);
  return { net, vat8, gross8: round2(net + vat8), vat23, gross23: round2(net + vat23) };
}

export function formatPLN(value) {
  const number = round2(value);
  const [whole, cents] = number.toFixed(2).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${grouped},${cents} zł`;
}

export function formatQuoteDate(value) {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[3]}.${match[2]}.${match[1]}` : '';
}

export function todayIso(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const get = (type) => parts.find((part) => part.type === type)?.value || '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function addDaysIso(iso, days) {
  const match = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return '';
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + days));
  return date.toISOString().slice(0, 10);
}

/** Stan do wyświetlenia: szkic/wysłana po terminie ważności = „wygasła” (nie zapisujemy tego w bazie). */
export function quoteDisplayStatus(quote = {}, today = todayIso()) {
  const status = String(quote.status || 'szkic');
  if ((status === 'szkic' || status === 'wyslana') && quote.valid_until && String(quote.valid_until) < today) return 'wygasla';
  return status;
}

export function quoteStatusLabel(status) {
  if (status === 'wygasla') return 'Wygasła';
  return QUOTE_STATUSES.find(([key]) => key === status)?.[1] || 'Szkic';
}

export function emptyQuoteDraft(today = todayIso()) {
  return {
    id: null,
    number: '',
    status: 'szkic',
    contractor_id: null,
    client_name: '',
    client_street: '',
    client_city: '',
    client_phone: '',
    client_email: '',
    client_nip: '',
    issue_date: today,
    valid_until: addDaysIso(today, QUOTE_VALID_DAYS),
    vat_mode: 'oba',
    layout: 'standard',
    intro: QUOTE_DEFAULT_INTRO,
    scope: QUOTE_DEFAULT_SCOPE,
    discount_note: '',
    client_notes: '',
    internal_note: '',
    items: [],
    sectionTitles: { 0: '' },
  };
}

export function validateQuoteDraft(draft = {}) {
  if (!String(draft.client_name || '').trim()) return 'Wpisz klienta.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(draft.issue_date || ''))) return 'Wpisz datę wyceny.';
  const items = Array.isArray(draft.items) ? draft.items : [];
  if (!items.length) return 'Dodaj co najmniej jedną pozycję.';
  if (items.some((item) => !String(item.name || '').trim())) return 'Każda pozycja musi mieć nazwę.';
  return '';
}

function quoteError(error) {
  const message = String(error?.message || '');
  if (/quote_|PGRST202|schema cache|does not exist|Could not find|PGRST205/i.test(message) && !/admin_only|42501/.test(message)) {
    return new Error('Wyceny nie są jeszcze włączone w bazie (brak migracji 15.05).');
  }
  if (/admin_only|42501|permission denied/i.test(message)) return new Error('Wyceny widzi tylko administrator.');
  return new Error(message || 'Nie udało się wczytać wycen.');
}

export async function loadQuotes({ supabase }) {
  const { data, error } = await supabase.from('quotes')
    .select('id, number, number_year, number_seq, status, client_name, client_city, issue_date, valid_until, vat_mode, total_net, updated_at, sent_at, opened_at, accepted_at, question_at, last_reminder_at')
    .order('number_year', { ascending: false }).order('number_seq', { ascending: false });
  if (error) throw quoteError(error);
  return Array.isArray(data) ? data : [];
}

export async function loadQuote({ supabase, id }) {
  const [{ data: quote, error }, { data: items, error: itemsError }] = await Promise.all([
    supabase.from('quotes').select('*').eq('id', id).maybeSingle(),
    supabase.from('quote_items').select('*').eq('quote_id', id).order('position', { ascending: true }),
  ]);
  if (error || itemsError) throw quoteError(error || itemsError);
  if (!quote) throw new Error('Nie znaleziono wyceny.');
  const sorted = (Array.isArray(items) ? items : []).sort((a, b) => Number(a.position) - Number(b.position));
  const sectionTitles = {};
  for (const item of sorted) {
    const index = Number(item.section_index) || 0;
    if (!(index in sectionTitles) || (!sectionTitles[index] && item.section_title)) sectionTitles[index] = item.section_title || '';
  }
  if (!Object.keys(sectionTitles).length) sectionTitles[0] = '';
  return { ...quote, layout: effectiveQuoteLayout(quote.layout, sorted), items: sorted.map((item) => ({ ...item, key: item.id })), sectionTitles };
}

export function quotePayload(draft) {
  const titles = draft.sectionTitles || {};
  return {
    quote: {
      id: draft.id || null,
      contractor_id: draft.contractor_id || null,
      client_name: String(draft.client_name || '').trim(),
      client_street: String(draft.client_street || '').trim(),
      client_city: String(draft.client_city || '').trim(),
      client_phone: String(draft.client_phone || '').trim(),
      client_email: String(draft.client_email || '').trim(),
      client_nip: String(draft.client_nip || '').trim(),
      issue_date: draft.issue_date,
      valid_until: draft.valid_until || null,
      vat_mode: draft.vat_mode || 'oba',
      layout: normalizeQuoteLayout(draft.layout),
      intro: draft.intro || '',
      scope: draft.scope || '',
      discount_note: draft.discount_note || '',
      client_notes: draft.client_notes || '',
      internal_note: draft.internal_note || '',
    },
    items: (draft.items || []).map((item) => ({
      section_index: Number(item.section_index) || 0,
      section_title: titles[Number(item.section_index) || 0] || '',
      name: String(item.name || '').trim(),
      quantity: parseAmount(item.quantity),
      unit: String(item.unit || 'szt.').trim() || 'szt.',
      price_net: parseAmount(item.price_net),
      price_list_id: item.price_list_id || null,
    })),
  };
}

export async function saveQuote({ supabase, draft }) {
  const { quote, items } = quotePayload(draft);
  const { data, error } = await supabase.rpc('quote_save_v1505', { p_quote: quote, p_items: items });
  if (error) throw quoteError(error);
  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.id) throw new Error('Nie udało się zapisać wyceny.');
  return { id: row.id, number: row.number };
}

export async function setQuoteStatus({ supabase, id, status }) {
  if (!QUOTE_STATUSES.some(([key]) => key === status)) throw new Error('Nieznany stan wyceny.');
  const { data, error } = await supabase.from('quotes')
    .update({ status, status_changed_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq('id', id).select('id, status').maybeSingle();
  if (error) throw quoteError(error);
  if (!data) throw new Error('Nie udało się zmienić stanu wyceny.');
  return data;
}

export async function deleteQuote({ supabase, id }) {
  const { data, error } = await supabase.from('quotes').delete().eq('id', id).select('id');
  if (error) throw quoteError(error);
  if (!Array.isArray(data) || !data.length) throw new Error('Nie udało się usunąć wyceny.');
  return true;
}

export async function loadPriceList({ supabase, includeInactive = false }) {
  const { data, error } = await supabase.from('quote_price_list').select('*').order('sort', { ascending: true });
  if (error) throw quoteError(error);
  const rows = Array.isArray(data) ? data : [];
  return (includeInactive ? rows : rows.filter((row) => row.active !== false))
    .sort((a, b) => (Number(a.sort) || 0) - (Number(b.sort) || 0));
}

export async function savePriceListItem({ supabase, item }) {
  const name = String(item.name || '').trim();
  if (!name) throw new Error('Wpisz nazwę pozycji.');
  const row = {
    kind: item.kind === 'usluga' ? 'usluga' : 'urzadzenie',
    series: String(item.series || '').trim(),
    name,
    unit: String(item.unit || 'szt.').trim() || 'szt.',
    price_net: parseAmount(item.price_net),
    active: item.active !== false,
    sort: Number(item.sort) || 0,
    updated_at: new Date().toISOString(),
  };
  const query = item.id
    ? supabase.from('quote_price_list').update(row).eq('id', item.id).select('*').maybeSingle()
    : supabase.from('quote_price_list').insert(row).select('*').maybeSingle();
  const { data, error } = await query;
  if (error) throw quoteError(error);
  const saved = Array.isArray(data) ? data[0] : data;
  if (!saved) throw new Error('Nie udało się zapisać pozycji cennika.');
  return saved;
}

export async function loadQuoteContractors({ supabase }) {
  const { data, error } = await supabase.from('contractors')
    .select('id, company_name, contact_person, phone, email, city, street, nip, is_active')
    .order('company_name', { ascending: true });
  if (error) return [];
  return (Array.isArray(data) ? data : []).filter((row) => row.is_active !== false);
}

export function quotePdfFileName(quote = {}) {
  const slug = String(quote.client_name || 'klient')
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L')
    .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'klient';
  const number = String(quote.number || 'szkic').replace(/\//g, '-');
  return `wycena-${number}-${slug}.pdf`.toLowerCase();
}

// ---------- 15.07: etap 2 — link dla klienta, wysyłka SMS/e-mail, przypomnienia, historia ----------

// Przypomnienie: wycena wysłana bez odpowiedzi od 3 dni (decyzja właściciela 06.12.2026: lista + ręczny SMS).
export const QUOTE_REMINDER_DAYS = 3;
export const QUOTE_PUBLIC_BASE_URL = 'https://serwis.wawis.pl';

export function quotePublicLink(token, base = QUOTE_PUBLIC_BASE_URL) {
  return token ? `${String(base).replace(/\/$/, '')}/?w=${encodeURIComponent(token)}` : '';
}

/** Czy wycena czeka na przypomnienie: wysłana, ważna, bez akceptacji, 3 dni od wysyłki / ostatniego przypomnienia. */
export function quoteNeedsReminder(quote = {}, now = new Date(), today = todayIso(now)) {
  if (quoteDisplayStatus(quote, today) !== 'wyslana') return false;
  const last = quote.last_reminder_at || quote.sent_at;
  if (!last) return false;
  const lastTime = new Date(last).getTime();
  if (!Number.isFinite(lastTime)) return false;
  return now.getTime() - lastTime >= QUOTE_REMINDER_DAYS * 24 * 3600 * 1000;
}

const EVENT_LABELS = {
  sent: 'Wysłano',
  reminder: 'Przypomnienie',
  opened: 'Klient otworzył wycenę',
  accepted: 'Klient zaakceptował',
  question: 'Pytanie klienta',
};

export function quoteEventLabel(event = {}) {
  const base = EVENT_LABELS[event.kind] || 'Zdarzenie';
  const channel = event.channel === 'sms' ? ' — SMS' : event.channel === 'email' ? ' — e-mail' : '';
  if ((event.kind === 'sent' || event.kind === 'reminder') && event.ok === false) return `${base}${channel}: nie wysłano`;
  return `${base}${channel}`;
}

export function formatQuoteDateTime(value) {
  const date = new Date(value || '');
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('pl-PL', { timeZone: 'Europe/Warsaw', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(date);
}

export async function loadQuoteEvents({ supabase, quoteId }) {
  const { data, error } = await supabase.from('quote_events').select('*').eq('quote_id', quoteId).order('created_at', { ascending: false });
  if (error) return [];
  return (Array.isArray(data) ? data : []).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
}

export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || '').replace(/^data:[^,]*,/, ''));
    reader.onerror = () => reject(new Error('Nie udało się przygotować PDF.'));
    reader.readAsDataURL(blob);
  });
}

async function functionError(error, fallback) {
  try {
    const body = typeof error?.context?.json === 'function' ? await error.context.json() : null;
    if (body) return body;
  } catch {
    // brak treści odpowiedzi
  }
  return { error: error?.message || fallback };
}

/** Wysyłka (send) albo przypomnienie (reminder) przez funkcję serwera quote-send. Zwraca wyniki dla SMS i e-maila. */
export async function sendQuoteToClient({ supabase, quoteId, kind = 'send', channels, pdfBase64 = '', pdfFileName = '' }) {
  const { data, error } = await supabase.functions.invoke('quote-send', {
    body: { quoteId, kind, channels, pdfBase64, pdfFileName },
  });
  const payload = error ? await functionError(error, 'Nie udało się wysłać wyceny.') : (data || {});
  if (!payload.results) throw new Error(payload.error || 'Nie udało się wysłać wyceny.');
  return payload;
}
