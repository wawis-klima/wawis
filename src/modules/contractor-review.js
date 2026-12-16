// WAWIS 15.19 — „Do poprawienia” w module Kontrahenci (komputer, administrator).
// Prośba właściciela 16.12.2026 po audycie kontrahentów: jedno miejsce, gdzie widać duplikaty i błędne dane,
// z przejściem do edycji, połączeniem duplikatów albo oznaczeniem „To nie duplikat”.
//
// Kontrole (wyłącznie odczyt; zmiany robi istniejąca edycja albo „Połącz”):
//  - duplicate: ten sam numer telefonu, NIP, e-mail albo te same słowa w nazwie (np. „KITA ANDRZEJ” / „ANDRZEJ KITA”);
//  - bad_email: e-mail w złym formacie — protokół wysłany mailem nie dojdzie;
//  - bad_phone: wpisany numer, na który nie pójdzie SMS (dwa numery w polu, zła liczba cyfr, „00” przed polskim
//    numerem). Numer zagraniczny (+31…, 0031…) jest świadomym wyjątkiem — nie zgłaszamy go;
//  - name_is_address: nazwa kontrahenta to jego ulica (np. „Świerkowa 3”);
//  - missing_phone: brak numeru w karcie, choć montaż tego kontrahenta ma numer.

import { fetchAllOrderedTableRows } from './paginated-read.js';

export const CONTRACTOR_REVIEW_KINDS = [
  { key: 'duplicate', label: 'Możliwe duplikaty', hint: 'Ten sam telefon, NIP, e-mail albo te same słowa w nazwie. Połącz karty albo oznacz „To nie duplikat”.' },
  { key: 'bad_email', label: 'Błędny e-mail', hint: 'Protokół wysłany mailem do tego klienta nie dojdzie. Popraw adres w edycji.' },
  { key: 'bad_phone', label: 'Numer nie do SMS', hint: 'Na ten numer nie pójdzie przypomnienie SMS (np. dwa numery w jednym polu). Popraw numer w edycji.' },
  { key: 'name_is_address', label: 'Nazwa to adres', hint: 'Nazwą kontrahenta jest jego ulica. Wpisz imię i nazwisko albo nazwę firmy.' },
  { key: 'missing_phone', label: 'Brak telefonu w karcie', hint: 'Montaż tego klienta ma numer, a karta kontrahenta nie. Przepisz numer w edycji.' },
];

export const DISMISSED_DUPLICATES_STORAGE_KEY = 'wawis.contractorReview.notDuplicates.v1517';

function text(value) {
  return String(value ?? '').trim();
}

function digits(value) {
  return String(value ?? '').replace(/\D+/g, '');
}

/** Polski numer do porównań i SMS: 48 + 9 cyfr albo pusty ciąg. */
export function normalizeReviewPhone(value) {
  const raw = text(value);
  if (!raw || !/^[0-9+()\s.-]+$/.test(raw)) return '';
  let d = digits(raw);
  if (d.length === 13 && d.startsWith('0048')) d = d.slice(2);
  else if (d.length === 9) d = `48${d}`;
  return d.length === 11 && d.startsWith('48') ? d : '';
}

/** Numer świadomie zagraniczny (+xx… / 00xx… z kodem innym niż 48) — nie jest błędem. */
export function isForeignPhone(value) {
  const raw = text(value);
  if (!/^[0-9+()\s.-]+$/.test(raw)) return false;
  const d = digits(raw);
  if (raw.startsWith('+')) return !d.startsWith('48') && d.length >= 8;
  // „00” + 9 cyfr to polski numer z błędnym przedrostkiem (np. 00606816084), a nie numer zagraniczny.
  if (d.startsWith('00')) return !d.startsWith('0048') && d.length >= 12;
  return false;
}

export function isBadPhone(value) {
  const raw = text(value);
  if (!raw) return false;
  return !normalizeReviewPhone(raw) && !isForeignPhone(raw);
}

export function isBadEmail(value) {
  const raw = text(value);
  if (!raw) return false;
  return !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(raw);
}

function normalizeEmail(value) {
  const raw = text(value).toLowerCase();
  return raw && !isBadEmail(raw) ? raw : '';
}

function normalizeNip(value) {
  const d = digits(value);
  return d.length === 10 ? d : '';
}

function normalizeWords(value) {
  return text(value)
    .toLocaleLowerCase('pl-PL')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .split(' ')
    .filter(Boolean);
}

/** Klucz nazwy niezależny od kolejności słów i interpunkcji („Beza, paulina szota” = „Beza Paulina Szota”). */
export function nameKey(value) {
  return normalizeWords(value).sort((a, b) => a.localeCompare(b, 'pl')).join(' ');
}

export function isNameAnAddress(contractor = {}) {
  const name = normalizeWords(contractor.company_name).join(' ');
  const street = normalizeWords(contractor.street).join(' ');
  return Boolean(name) && Boolean(street) && name === street;
}

export function duplicatePairKey(idA, idB) {
  return [text(idA), text(idB)].sort().join('|');
}

/** Łączy kontrahentów w grupy (union-find) po wspólnym telefonie, NIP, e-mailu albo kluczu nazwy. */
function buildDuplicateGroups(contractors, dismissedPairs) {
  const parent = new Map();
  const find = (id) => {
    let root = id;
    while (parent.get(root) !== root) root = parent.get(root);
    let node = id;
    while (parent.get(node) !== root) { const next = parent.get(node); parent.set(node, root); node = next; }
    return root;
  };
  const reasonsByPair = new Map();
  for (const contractor of contractors) parent.set(contractor.id, contractor.id);

  const indexes = [
    ['telefon', (c) => normalizeReviewPhone(c.phone)],
    ['NIP', (c) => normalizeNip(c.nip || c.tax_id)],
    ['e-mail', (c) => normalizeEmail(c.email)],
    ['nazwa', (c) => { const key = nameKey(c.company_name); return key.includes(' ') ? key : ''; }],
  ];
  for (const [reason, keyOf] of indexes) {
    const buckets = new Map();
    for (const contractor of contractors) {
      const key = keyOf(contractor);
      if (!key) continue;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(contractor.id);
    }
    for (const ids of buckets.values()) {
      for (let i = 0; i < ids.length; i += 1) {
        for (let j = i + 1; j < ids.length; j += 1) {
          const pair = duplicatePairKey(ids[i], ids[j]);
          if (dismissedPairs.has(pair)) continue;
          if (!reasonsByPair.has(pair)) reasonsByPair.set(pair, new Set());
          reasonsByPair.get(pair).add(reason);
          const a = find(ids[i]);
          const b = find(ids[j]);
          if (a !== b) parent.set(a, b);
        }
      }
    }
  }

  const groups = new Map();
  for (const contractor of contractors) {
    const root = find(contractor.id);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(contractor);
  }
  return [...groups.values()]
    .filter((members) => members.length > 1)
    .map((members) => {
      const reasons = new Set();
      for (let i = 0; i < members.length; i += 1) {
        for (let j = i + 1; j < members.length; j += 1) {
          for (const reason of reasonsByPair.get(duplicatePairKey(members[i].id, members[j].id)) || []) reasons.add(reason);
        }
      }
      const sorted = [...members].sort((a, b) => text(a.company_name).localeCompare(text(b.company_name), 'pl'));
      return { key: sorted.map((member) => member.id).join('|'), members: sorted, reasons: [...reasons] };
    })
    .sort((a, b) => text(a.members[0].company_name).localeCompare(text(b.members[0].company_name), 'pl'));
}

/**
 * Lista rzeczy do poprawienia.
 * @param {object} params
 * @param {Array} params.contractors — kontrahenci z bazy (bez wpisów „z montażu” bez kontrahenta).
 * @param {Array} params.jobs — montaże (numer telefonu dla „Brak telefonu w karcie”).
 * @param {Iterable<string>} params.dismissedPairs — pary oznaczone „To nie duplikat”.
 */
export function buildContractorReview({ contractors = [], jobs = [], dismissedPairs = [] } = {}) {
  const real = (Array.isArray(contractors) ? contractors : []).filter((c) => text(c?.id) && !c?.is_job_derived);
  const dismissed = new Set([...dismissedPairs].map(text).filter(Boolean));

  const jobPhoneByContractor = new Map();
  for (const job of Array.isArray(jobs) ? jobs : []) {
    const contractorId = text(job?.contractor_id);
    const phone = normalizeReviewPhone(job?.sms_recipient_phone) ? text(job.sms_recipient_phone) : normalizeReviewPhone(job?.phone) ? text(job.phone) : '';
    if (contractorId && phone && !jobPhoneByContractor.has(contractorId)) jobPhoneByContractor.set(contractorId, phone);
  }

  const duplicates = buildDuplicateGroups(real, dismissed);
  const single = { bad_email: [], bad_phone: [], name_is_address: [], missing_phone: [] };
  for (const contractor of real) {
    if (isBadEmail(contractor.email)) single.bad_email.push({ contractor, detail: text(contractor.email) });
    if (isBadPhone(contractor.phone)) single.bad_phone.push({ contractor, detail: text(contractor.phone) });
    if (isNameAnAddress(contractor)) single.name_is_address.push({ contractor, detail: text(contractor.street) });
    const jobPhone = jobPhoneByContractor.get(text(contractor.id));
    if (!text(contractor.phone) && jobPhone) single.missing_phone.push({ contractor, detail: jobPhone });
  }
  for (const list of Object.values(single)) {
    list.sort((a, b) => text(a.contractor.company_name).localeCompare(text(b.contractor.company_name), 'pl'));
  }

  const counts = {
    duplicate: duplicates.length,
    bad_email: single.bad_email.length,
    bad_phone: single.bad_phone.length,
    name_is_address: single.name_is_address.length,
    missing_phone: single.missing_phone.length,
  };
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  return { duplicates, ...single, counts, total };
}

export function readDismissedDuplicatePairs(storage) {
  try {
    const raw = storage?.getItem?.(DISMISSED_DUPLICATES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(text).filter(Boolean) : [];
  } catch {
    return [];
  }
}

/** „To nie duplikat” — zapamiętane w tej przeglądarce (wszystkie pary w grupie). */
export function dismissDuplicateGroup(storage, members = []) {
  const current = new Set(readDismissedDuplicatePairs(storage));
  for (let i = 0; i < members.length; i += 1) {
    for (let j = i + 1; j < members.length; j += 1) current.add(duplicatePairKey(members[i].id, members[j].id));
  }
  const next = [...current];
  try { storage?.setItem?.(DISMISSED_DUPLICATES_STORAGE_KEY, JSON.stringify(next)); } catch { /* bez zapisu */ }
  return next;
}

/** Liczba urządzeń każdego kontrahenta (do podpowiedzi przy łączeniu). */
export async function loadDeviceCountsByContractor({ supabase }) {
  const result = await fetchAllOrderedTableRows({ supabase, table: 'devices', fields: 'id, contractor_id', pageSize: 1000, orderBy: 'id', ascending: true });
  if (result.error) throw new Error(`Nie udało się wczytać urządzeń: ${result.error.message || result.error}`);
  const counts = new Map();
  for (const row of result.data || []) {
    const id = text(row.contractor_id);
    if (id) counts.set(id, (counts.get(id) || 0) + 1);
  }
  return counts;
}

// Tabele, w których aplikacja (administrator) może przepiąć kontrahenta. Wizyt serwisowych konto aplikacji nie może
// zmieniać, a zgłoszeń (QR) nawet czytać bezpośrednio — przy nich łączenie jest blokowane (15.20).
const MERGE_TABLES = [
  { table: 'devices', label: 'urządzenia' },
  { table: 'jobs', label: 'montaże' },
  { table: 'quotes', label: 'wyceny' },
];
const SERVICE_REQUESTS_LIST_LIMIT = 500;

async function assertNoBlockingLinks(supabase, removeId) {
  // Zgłoszenia klientów tylko przez funkcję bazy (jak moduł Zgłoszenia) — bezpośredni odczyt tabeli jest zabroniony.
  const requests = await supabase.rpc('service_requests_list_v1420', { p_limit: SERVICE_REQUESTS_LIST_LIMIT });
  if (requests.error) throw new Error(`Nie udało się sprawdzić zgłoszeń klientów: ${requests.error.message}`);
  const requestRows = Array.isArray(requests.data) ? requests.data : [];
  if (requestRows.length >= SERVICE_REQUESTS_LIST_LIMIT) {
    throw new Error('Za dużo zgłoszeń klientów, żeby sprawdzić je przed łączeniem — nic nie zmieniono.');
  }
  if (requestRows.some((row) => text(row?.contractor_id) === removeId)) {
    throw new Error('Ten duplikat ma zgłoszenia klienta (QR) — nie da się go połączyć w aplikacji. Nic nie zmieniono.');
  }
  const visits = await supabase.from('service_visits').select('id').eq('contractor_id', removeId);
  if (visits.error) throw new Error(`Nie udało się sprawdzić wizyt serwisowych: ${visits.error.message}`);
  if ((visits.data || []).length) {
    throw new Error('Ten duplikat ma wizyty serwisowe — nie da się go połączyć w aplikacji. Nic nie zmieniono.');
  }
}

/**
 * Łączy duplikat z kartą, która zostaje: przepina urządzenia, montaże i wyceny, uzupełnia puste pola
 * (telefon, e-mail, NIP) i dopiero po sprawdzeniu, że przy duplikacie nic nie zostało, usuwa duplikat.
 * Każdy krok można bezpiecznie powtórzyć — po przerwie wystarczy kliknąć „Połącz” jeszcze raz.
 */
export async function mergeContractors({ supabase, keep, remove, removeContractor }) {
  const keepId = text(keep?.id);
  const removeId = text(remove?.id);
  if (!supabase || !keepId || !removeId || keepId === removeId) throw new Error('Wybierz dwie różne karty kontrahenta.');

  await assertNoBlockingLinks(supabase, removeId);

  const moved = {};
  for (const { table } of MERGE_TABLES) {
    const result = await supabase.from(table).update({ contractor_id: keepId }).eq('contractor_id', removeId).select('id');
    if (result.error) throw new Error(`Nie udało się przenieść (${table}): ${result.error.message}`);
    moved[table] = (result.data || []).length;
  }

  const patch = {};
  if (!text(keep.phone) && text(remove.phone)) patch.phone = text(remove.phone);
  if (!text(keep.email) && text(remove.email)) patch.email = text(remove.email);
  if (!text(keep.nip) && text(remove.nip)) patch.nip = text(remove.nip);
  if (Object.keys(patch).length) {
    const result = await supabase.from('contractors').update(patch).eq('id', keepId).select('id');
    if (result.error) throw new Error(`Nie udało się uzupełnić danych karty: ${result.error.message}`);
  }

  for (const { table, label } of MERGE_TABLES) {
    const check = await supabase.from(table).select('id').eq('contractor_id', removeId);
    if (check.error) throw new Error(`Nie udało się sprawdzić przeniesienia (${table}): ${check.error.message}`);
    if ((check.data || []).length) throw new Error(`Przy duplikacie zostały ${label} — nic nie usunięto. Spróbuj ponownie.`);
  }
  // Ostatnia kontrola tuż przed usunięciem (zgłoszenie mogło wpłynąć w trakcie łączenia).
  await assertNoBlockingLinks(supabase, removeId);

  await removeContractor({ supabase, contractorId: removeId });
  return { moved, filled: Object.keys(patch) };
}

/**
 * 15.20: „Usuń” w grupie duplikatów — tylko pusta karta (bez urządzeń, montaży, wycen, wizyt i zgłoszeń).
 * Kartę z powiązaniami trzeba połączyć: samo usunięcie odpięłoby urządzenia od klienta (ON DELETE SET NULL),
 * a urządzenia ze starej bazy bez kontrahenta wypadają z przypomnień SMS.
 */
export async function deleteUnusedContractor({ supabase, contractor, removeContractor }) {
  const contractorId = text(contractor?.id);
  if (!supabase || !contractorId) throw new Error('Brak karty kontrahenta do usunięcia.');
  await assertNoBlockingLinks(supabase, contractorId);
  const used = [];
  for (const { table, label } of MERGE_TABLES) {
    const check = await supabase.from(table).select('id').eq('contractor_id', contractorId);
    if (check.error) throw new Error(`Nie udało się sprawdzić (${table}): ${check.error.message}`);
    if ((check.data || []).length) used.push(`${label}: ${(check.data || []).length}`);
  }
  if (used.length) {
    throw new Error(`Ta karta ma ${used.join(', ')} — nie usuwam. Użyj „Zostaw tę, połącz resztę” na karcie, która ma zostać.`);
  }
  await removeContractor({ supabase, contractorId });
  return true;
}
