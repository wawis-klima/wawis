// WAWIS 15.51 — „Przeglądy po SMS”: co wyszło z przypomnień SMS o serwisie. Tylko administrator.
// Baza (admin_sms_followups_v1551) podaje fakty: kiedy klient dostał SMS, czym go oznaczono i czy ma przegląd
// z protokołem. Do której listy trafia, decydujemy tutaj — jedno miejsce dla telefonu i komputera.

import { groupServiceSearchResults, searchServiceDevices } from './service-visits.js';

/** Tyle dni SMS jest „świeży”. Potem klient bez odzewu sam przechodzi do „Nieumówione”. */
export const FRESH_SMS_DAYS = 14;

export const FOLLOWUP_LISTS = Object.freeze([
  { key: 'nieumowione', label: 'Nieumówione', hint: 'SMS ponad 2 tygodnie temu, bez umówionego przeglądu.' },
  { key: 'umowione', label: 'Umówione', hint: 'Po przeglądzie wystarczy „Zrobiony”.' },
  { key: 'swieze', label: 'Świeży SMS', hint: 'SMS w ostatnich 2 tygodniach — klient może jeszcze sam zadzwonić.' },
  { key: 'zakonczone', label: 'Zakończone', hint: 'Przeglądy zrobione po SMS.' },
]);

const pad = (value) => String(value).padStart(2, '0');
const toKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
/** Data z bazy („2026-12-23”) albo chwila („…T10:00:00Z”) → dzień według lokalnego zegara. */
function toDay(value) {
  if (!value) return null;
  const text = String(value);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(text) ? new Date(`${text}T00:00:00`) : new Date(text);
  if (Number.isNaN(date.getTime())) return null;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}
/** Pełne dni kalendarzowe między datami (odporne na zmianę czasu: zaokrąglenie do doby). */
function daysBetween(from, to) {
  const a = toDay(from), b = toDay(to);
  return a && b ? Math.round((b - a) / 86400000) : null;
}

export async function loadSmsFollowups({ supabase }) {
  const { data, error } = await supabase.rpc('admin_sms_followups_v1551');
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function saveSmsFollowup({ supabase, contractorId, status, date = null, week = false }) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Brak internetu. Nic nie zapisano — spróbuj ponownie po odzyskaniu połączenia.');
  }
  const { data, error } = await supabase.rpc('admin_set_sms_followup_v1551', {
    p_contractor_id: contractorId, p_status: status, p_visit_date: date || null, p_visit_week: Boolean(week && date),
  });
  if (error) throw error;
  if (data !== true) throw new Error('Serwer nie potwierdził zapisu. Odśwież listę i sprawdź klienta.');
  return true;
}

/** Lista, na której klient jest teraz. Przegląd z protokołem (visit_*) liczy się tak samo jak oznaczenie ręczne. */
export function smsFollowupState(row, now = new Date()) {
  // 15.52: klient bez SMS-a jest na listach tylko dzięki oznaczeniu; po cofnięciu nie należy do żadnej.
  if (!row?.last_sms_at && !row?.followup_status) return 'poza';
  if (row?.visit_done_at || row?.followup_status === 'zrobiony') return 'zakonczone';
  if (row?.visit_id || row?.followup_status === 'umowiony') return 'umowione';
  if (row?.followup_status === 'nie_chce') return 'nie_chce';
  const days = daysBetween(row?.last_sms_at, now);
  return days !== null && days < FRESH_SMS_DAYS ? 'swieze' : 'nieumowione';
}

/** Termin umówionego przeglądu: z karty przeglądu z protokołem albo z oznaczenia na liście (może go nie być). */
export function smsFollowupTerm(row) {
  if (row?.visit_id) return { date: row.visit_date || null, week: false, time: String(row.visit_time || '').slice(0, 5) };
  return { date: row?.followup_date || null, week: Boolean(row?.followup_week && row?.followup_date), time: '' };
}

const doneAt = (row) => row.visit_done_at || row.followup_at || '';
const byName = (a, b) => String(a.contractor_name || '').localeCompare(String(b.contractor_name || ''), 'pl');

export function buildSmsFollowupLists(rows = [], now = new Date()) {
  const lists = { nieumowione: [], umowione: [], swieze: [], zakonczone: [], nie_chce: [] };
  rows.forEach((row) => lists[smsFollowupState(row, now)]?.push(row));
  // Najdłużej czekający na górze; umówione według terminu (bez terminu na końcu); zakończone od najnowszych.
  lists.nieumowione.sort((a, b) => String(a.last_sms_at).localeCompare(String(b.last_sms_at)) || byName(a, b));
  lists.swieze.sort((a, b) => String(a.last_sms_at).localeCompare(String(b.last_sms_at)) || byName(a, b));
  lists.umowione.sort((a, b) => {
    const left = smsFollowupTerm(a).date || '9999-12-31', right = smsFollowupTerm(b).date || '9999-12-31';
    return left.localeCompare(right) || byName(a, b);
  });
  lists.zakonczone.sort((a, b) => String(doneAt(b)).localeCompare(String(doneAt(a))) || byName(a, b));
  lists.nie_chce.sort(byName);
  return lists;
}

export function filterSmsFollowups(rows = [], query = '') {
  const words = String(query || '').trim().toLocaleLowerCase('pl').split(/\s+/).filter(Boolean);
  if (!words.length) return rows;
  return rows.filter((row) => {
    const text = [row.contractor_name, row.phone, String(row.phone || '').replace(/\D/g, ''), row.city, row.street]
      .filter(Boolean).join(' ').toLocaleLowerCase('pl');
    return words.every((word) => text.includes(word));
  });
}

// ---------- 15.53: jedno wyszukiwanie — wszyscy klienci z urządzeniem, razem z ich stanem na listach ----------
export const MIN_CLIENT_QUERY = 2;

/** Frazy do serwera (szuka ciągłego tekstu): wpisana, a dla kilku słów także najdłuższe z nich; numer telefonu
 * w zapisie ze spacjami i bez, bo w bazie są oba. */
export function clientSearchTerms(query = '') {
  const text = String(query || '').trim().replace(/\s+/g, ' ');
  if (text.length < MIN_CLIENT_QUERY) return [];
  if (/^[+\d][\d\s-]*$/.test(text)) {
    const all = text.replace(/\D/g, '');
    const digits = /^(\+|00)/.test(text) || all.length > 9 ? all.replace(/^(00)?48/, '') : all;
    if (digits.length < MIN_CLIENT_QUERY) return [text];
    return [...new Set([digits, digits.match(/.{1,3}/g).join(' '), text])];
  }
  const longest = text.split(' ').sort((a, b) => b.length - a.length)[0];
  return [...new Set([text, longest])].filter((term) => term.length >= MIN_CLIENT_QUERY);
}

export async function searchServiceClients({ supabase, query }) {
  const terms = clientSearchTerms(query);
  if (!terms.length) return [];
  const groups = groupServiceSearchResults((await Promise.all(terms.map((term) => searchServiceDevices({ supabase, query: term })))).flat());
  const text = String(query).trim().toLocaleLowerCase('pl').replace(/\s+/g, ' ');
  if (/^[+\d][\d\s-]*$/.test(text) || !text.includes(' ')) return groups;
  // Kilka słów w dowolnej kolejności („Kowalski Częstochowa”): każde musi pasować do klienta albo urządzenia.
  const words = text.split(' ');
  return groups.filter((group) => {
    const all = [group.name, group.contact, group.phone, group.email, group.city, group.street,
      ...group.devices.flatMap((device) => [device.model, device.serial_number])].filter(Boolean).join(' ').toLocaleLowerCase('pl').replace(/\s+/g, ' ');
    return all.includes(text) || words.every((word) => all.includes(word));
  });
}

/** Wyniki wyszukiwania: klient z list ma swój stan, pozostali — wiersz bez stanu (`outside`). Alfabetycznie. */
export function mergeClientSearch({ groups = [], rows = [], query = '' }) {
  const known = new Map(rows.map((row) => [row.contractor_id, row]));
  const results = new Map(filterSmsFollowups(rows, query).map((row) => [row.contractor_id, row]));
  groups.forEach((group) => results.set(group.id, known.get(group.id) || {
    contractor_id: group.id, contractor_name: group.name, phone: group.phone, city: group.city, street: group.street,
    last_sms_at: null, devices: group.devices, followup_status: null, visit_id: null, visit_done_at: null, outside: true,
  }));
  // 15.55: klienci bez urządzenia w katalogu na końcu — najpierw ci, u których jest co serwisować.
  const withoutDevice = (row) => (row.devices || []).length === 0;
  return [...results.values()].sort((a, b) => withoutDevice(a) - withoutDevice(b) || byName(a, b));
}

export function daysLabel(count) { return count === 1 ? '1 dzień' : `${count} dni`; }
export function devicesLabel(count) {
  const few = count % 10 >= 2 && count % 10 <= 4 && !(count % 100 >= 12 && count % 100 <= 14);
  return `${count} ${count === 1 ? 'urządzenie' : few ? 'urządzenia' : 'urządzeń'}`;
}
export function smsAgeLabel(row, now = new Date()) {
  const days = daysBetween(row?.last_sms_at, now);
  if (days === null) return 'Dodany ręcznie'; // 15.52: oznaczony z karty klienta, bez SMS-a od 1.11.2026
  if (days <= 0) return 'SMS dzisiaj';
  return days === 1 ? 'SMS wczoraj' : `SMS ${daysLabel(days)} temu`;
}

const shortDate = (value) => { const day = toDay(value); return day ? `${pad(day.getDate())}.${pad(day.getMonth() + 1)}.${day.getFullYear()}` : ''; };

/** Opis terminu na karcie „Umówione”; `late` = termin minął, trzeba kliknąć „Zrobiony” albo zmienić termin. */
export function smsFollowupTermLabel(row, now = new Date()) {
  const { date, week, time } = smsFollowupTerm(row);
  if (!date) return { text: 'Umówiony, bez terminu', late: false };
  const days = daysBetween(now, date);
  const hour = time ? `, godz. ${time}` : '';
  if (days < 0) return { text: `Termin minął ${days === -1 ? 'wczoraj' : `${daysLabel(-days)} temu`} (${shortDate(date)})`, late: true };
  if (week) return { text: days < 7 ? `W tym tygodniu (do ${shortDate(date)})` : `Tydzień do ${shortDate(date)}`, late: false };
  if (days === 0) return { text: `Dzisiaj${hour}`, late: false };
  if (days === 1) return { text: `Jutro, ${shortDate(date)}${hour}`, late: false };
  return { text: `${shortDate(date)}${hour}`, late: false };
}
/** Krótki opis zapisanego umówienia, np. do paska „Zapisano”. */
export function bookedLabel(date, week) {
  return !date ? 'umówiony, bez terminu' : week ? 'umówiony w tym tygodniu' : `umówiony na ${shortDate(date)}`;
}
export function smsFollowupDoneLabel(row) {
  return row?.visit_done_at ? `Zrobiony ${shortDate(row.visit_done_at)} · z protokołem` : `Zrobiony ${shortDate(row?.followup_at)} · bez protokołu`;
}

/** Naklejki QR klienta: ile urządzeń jest bez naklejki i które. */
export function qrStickerSummary(devices = []) {
  const list = Array.isArray(devices) ? devices : [];
  const missing = list.filter((device) => !device.qr_code);
  if (!list.length) return { text: 'Naklejka QR: brak urządzenia', missing, complete: false };
  if (!missing.length) return { text: list.length === 1 ? 'Naklejka QR: jest' : 'Naklejki QR: wszystkie', missing, complete: true };
  return { text: missing.length === list.length ? 'Naklejka QR: brak' : `Naklejki QR: ${list.length - missing.length} z ${list.length}`, missing, complete: false };
}

/** Szybkie terminy: jutro i niedziela bieżącego tygodnia (koniec „w tym tygodniu”). */
export function tomorrowKey(now = new Date()) { return toKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)); }
export function weekEndKey(now = new Date()) {
  return toKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + ((7 - now.getDay()) % 7)));
}
export function todayKey(now = new Date()) { return toKey(now); }
