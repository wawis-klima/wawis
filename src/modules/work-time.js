// WAWIS 15.62 — godziny pracy (tylko administrator). Liczenie i odczyt; zapis wyłącznie przez funkcje bazy ze śladem poprawek.
// Wszystkie godziny są w czasie polskim, bez względu na ustawienia urządzenia. Pokazujemy prawdziwe
// godziny odbić, a czas pracy liczymy do najbliższego kwadransa (15.68) — zasada w countedSpan, ta sama co w bazie.
import { dayName, formatDayLabel, formatMinutes, showTime, warsawParts } from '../time-clock/time-clock-format.js';

export { dayName, formatDayLabel, formatMinutes, showTime, warsawParts };
export const WORK_START = '07:00'; // właściciel 28.12.2026: „zawsze zaczynają w firmie rano o 7”
export const DAY_CLOSES_AT = '05:00'; // wpis nadal otwarty po 5:00 następnego ranka = zapomniane wyjście (tak samo liczy baza)
const MONTHS = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];

export const timeToMinutes = (time) => { const [hours, minutes] = String(time).split(':').map(Number); return hours * 60 + minutes; };
export const showDate = (date) => { const [year, month, day] = String(date).split('-'); return `${day}.${month}.${year}`; };
export const isWeekday = (date) => { const day = new Date(`${date}T12:00:00Z`).getUTCDay(); return day >= 1 && day <= 5; };
export function shiftDate(date, days) {
  const next = new Date(`${date}T12:00:00Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

/** Data i godzina w Polsce → chwila ISO (z uwzględnieniem czasu letniego). */
export function warsawToIso(date, time) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date)) || !/^\d{2}:\d{2}$/.test(String(time))) return '';
  for (const offset of ['+01:00', '+02:00']) {
    const candidate = new Date(`${date}T${time}:00${offset}`);
    const parts = warsawParts(candidate);
    if (parts && parts.date === date && parts.time === time) return candidate.toISOString();
  }
  return '';
}

/** Koniec o godzinie nie późniejszej niż początek oznacza następny dzień. */
export function buildEntryTimes({ date, from, to }) {
  const startedAt = warsawToIso(date, from);
  if (!startedAt) return { error: 'Podaj datę i godzinę rozpoczęcia.' };
  if (!to) return { startedAt, endedAt: null, nextDay: false, minutes: 0 };
  const nextDay = timeToMinutes(to) <= timeToMinutes(from);
  const endedAt = warsawToIso(nextDay ? shiftDate(date, 1) : date, to);
  if (!endedAt) return { error: 'Podaj prawidłową godzinę zakończenia.' };
  return { startedAt, endedAt, nextDay, minutes: entryMinutes({ started_at: startedAt, ended_at: endedAt }) };
}

const toMinute = (value) => Math.floor(new Date(value).getTime() / 60_000);

/**
 * 15.68 (właściciel 29.12.2026): odbicie z breloka liczy się do najbliższego kwadransa. Przyjście 10–20 minut przed 7:00
 * liczy się od 7:00, a o 6:30, 6:00 i wcześniej — od przyjścia. Godzina wpisana ręcznie liczy się dokładnie, więc
 * administrator zawsze może ustalić inaczej. To samo liczy baza: private.work_time_counted_minutes_v1568.
 */
export const ROUND_MINUTES = 15;
export const EARLY_FREE_MINUTES = 30;
export const COUNT_NOTE = 'Czas liczymy do najbliższego kwadransa. Przyjście do 20 minut przed 7:00 liczy się od 7:00, wcześniejsze od przyjścia. Godziny wpisane ręcznie liczą się dokładnie.';
function countedMinute(value, source, isStart) {
  const minute = toMinute(value);
  if (source !== 'card') return minute;
  const shown = timeToMinutes(warsawParts(value).time);
  const workStart = timeToMinutes(WORK_START);
  let rounded = Math.round(shown / ROUND_MINUTES) * ROUND_MINUTES;
  if (isStart && rounded < workStart && rounded > workStart - EARLY_FREE_MINUTES) rounded = workStart;
  return minute + rounded - shown;
}
/** Od–do, które wchodzi do czasu pracy (minuty od 1970); „to” puste, gdy nie ma jeszcze wyjścia. */
export function countedSpan(entry) {
  if (!entry?.started_at) return null;
  const from = countedMinute(entry.started_at, entry.start_source, true);
  return { from, to: entry.ended_at ? Math.max(from, countedMinute(entry.ended_at, entry.end_source, false)) : null };
}
export function entryMinutes(entry) {
  const span = countedSpan(entry);
  return span?.to ? span.to - span.from : 0;
}
const minuteTime = (minute) => warsawParts(new Date(minute * 60_000)).time;

export function isOpenNow(entry, now = Date.now()) {
  if (!entry || entry.ended_at) return false;
  return now < new Date(warsawToIso(shiftDate(entry.work_date, 1), DAY_CLOSES_AT)).getTime();
}
export const isMissingEnd = (entry, now = Date.now()) => Boolean(entry) && !entry.ended_at && !isOpenNow(entry, now);

/** Minuty spóźnienia pierwszego wejścia w dzień roboczy (0 = o czasie). */
export function lateMinutes(date, firstStart) {
  if (!isWeekday(date)) return 0;
  const start = warsawParts(firstStart);
  return start && start.date === date ? Math.max(0, timeToMinutes(start.time) - timeToMinutes(WORK_START)) : 0;
}

function describeEntry(entry, now) {
  const start = warsawParts(entry.started_at);
  const end = entry.ended_at ? warsawParts(entry.ended_at) : null;
  const span = countedSpan(entry);
  return {
    ...entry,
    from: start?.time || '',
    to: end?.time || '',
    countedStart: span?.from ?? 0,
    countedFrom: span ? minuteTime(span.from) : '',
    countedTo: span?.to ? minuteTime(span.to) : '',
    nextDay: Boolean(end && start && end.date !== start.date),
    minutes: entryMinutes(entry),
    open: isOpenNow(entry, now),
    missingEnd: isMissingEnd(entry, now),
    corrected: Array.isArray(entry.changes) && entry.changes.length > 0,
  };
}

const samePerson = (person, entry) => (entry.profile_id ? entry.profile_id === person.id : person.id === `name:${entry.person_name}`);

/** Pracownicy z brelokiem albo z godzinami; osoby po usunięciu konta zostają pod nazwiskiem z wpisu. */
export function listPeople(overview) {
  const entries = overview?.entries || [];
  const known = overview?.people || [];
  const removed = [...new Set(entries.filter((entry) => !entry.profile_id || !known.some((person) => person.id === entry.profile_id)).map((entry) => entry.person_name))]
    .map((name) => ({ id: `name:${name}`, name, role: '', cards: [], removed: true }));
  return [...known, ...removed]
    .filter((person) => person.role === 'Pracownik' || person.cards?.length || entries.some((entry) => samePerson(person, entry)))
    .sort((left, right) => left.name.localeCompare(right.name, 'pl'));
}

/**
 * 15.67: iPad przy wejściu łączy się co 5 minut. Gdy milczy ponad 15 minut, administrator widzi to w „Dziś”
 * (właściciel 29.12.2026). Liczy się ostatnio używany iPad i czas serwera, więc telefon bez internetu nie wywoła fałszywego alarmu.
 */
export const DEVICE_SILENT_MINUTES = 15;
export function findSilentDevice(overview) {
  const seen = (device) => new Date(device.last_seen_at || device.created_at).getTime();
  const device = (overview?.devices || []).slice().sort((left, right) => seen(right) - seen(left))[0];
  if (!device || !overview.server_time) return null;
  const silent = new Date(overview.server_time).getTime() - seen(device) > DEVICE_SILENT_MINUTES * 60_000;
  return silent ? { name: device.name, lastSeenAt: device.last_seen_at || null } : null;
}

export function buildToday(overview, now = Date.now()) {
  const today = warsawParts(new Date(now)).date;
  const rows = listPeople(overview).map((person) => {
    const own = (overview?.entries || []).filter((entry) => samePerson(person, entry)).map((entry) => describeEntry(entry, now));
    const entries = own.filter((entry) => entry.work_date === today || entry.open);
    const open = entries.find((entry) => entry.open) || null;
    const first = entries.find((entry) => entry.work_date === today);
    return {
      person, entries,
      state: open ? 'work' : entries.length ? 'done' : 'none',
      late: first ? lateMinutes(today, first.started_at) : 0,
      minutes: entries.reduce((sum, entry) => sum + (entry.open ? Math.max(0, toMinute(now) - entry.countedStart) : entry.minutes), 0),
      hasCard: Boolean(person.cards?.length),
    };
  });
  const expected = rows.filter((row) => row.hasCard);
  const missing = (overview?.entries || []).map((entry) => describeEntry(entry, now)).filter((entry) => entry.missingEnd)
    .sort((left, right) => String(left.started_at).localeCompare(String(right.started_at)));
  return { date: today, rows, atWork: rows.filter((row) => row.state === 'work').length, expected: expected.length, missing, close: findClosePunches(overview, (date) => date === today), silentDevice: findSilentDevice(overview) };
}

/**
 * 15.65: breloki dwóch osób odbite niemal jednocześnie (właściciel 29.12.2026). To tylko wskazówka dla administratora:
 * rano wszyscy przychodzą na 7:00, więc para mogła po prostu wejść razem. Liczą się wyłącznie odbicia z breloka,
 * nie godziny wpisane ręcznie. Bez kamery i bez danych biometrycznych (art. 22(1b) Kodeksu pracy, stanowisko UODO).
 */
export const CLOSE_PUNCH_SECONDS = 5;
export function findClosePunches(overview, matches = () => true) {
  const punches = [];
  for (const entry of overview?.entries || []) {
    const person = entry.profile_id || `name:${entry.person_name}`;
    const name = (overview?.people || []).find((item) => item.id === entry.profile_id)?.name || entry.person_name;
    if (entry.start_source === 'card' && entry.started_at) punches.push({ person, name, at: new Date(entry.started_at).getTime() });
    if (entry.end_source === 'card' && entry.ended_at) punches.push({ person, name, at: new Date(entry.ended_at).getTime() });
  }
  punches.sort((left, right) => left.at - right.at);
  const pairs = [];
  punches.forEach((first, index) => {
    for (let next = index + 1; next < punches.length && punches[next].at - first.at <= CLOSE_PUNCH_SECONDS * 1000; next += 1) {
      const second = punches[next];
      const moment = warsawParts(first.at);
      if (second.person === first.person || !moment || !matches(moment.date)) continue;
      const [one, two] = [first, second].sort((left, right) => left.name.localeCompare(right.name, 'pl') || left.person.localeCompare(right.person));
      pairs.push({ key: `${one.person}|${two.person}`, names: `${one.name} i ${two.name}`, date: moment.date, time: moment.time, seconds: Math.round((second.at - first.at) / 1000) });
    }
  });
  return pairs;
}

/** Te same pary razem, najczęstsze pierwsze — dopiero powtarzanie się pary coś mówi. */
export function groupClosePunches(pairs) {
  const groups = new Map();
  for (const pair of pairs) {
    if (!groups.has(pair.key)) groups.set(pair.key, { key: pair.key, names: pair.names, moments: [] });
    groups.get(pair.key).moments.push(pair);
  }
  return [...groups.values()].sort((left, right) => right.moments.length - left.moments.length || left.names.localeCompare(right.names, 'pl'));
}

export const monthOf = (value = Date.now()) => warsawParts(new Date(value)).date.slice(0, 7);
export function shiftMonth(month, delta) {
  const [year, number] = month.split('-').map(Number);
  const index = year * 12 + number - 1 + delta;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
}
export function monthRange(month) {
  const [year, number] = month.split('-').map(Number);
  return { from: `${month}-01`, to: `${month}-${String(new Date(Date.UTC(year, number, 0)).getUTCDate()).padStart(2, '0')}` };
}
export const monthLabel = (month) => { const [year, number] = month.split('-').map(Number); return `${MONTHS[number - 1]} ${year}`; };

export function buildMonth(overview, month, now = Date.now()) {
  const people = listPeople(overview).map((person) => {
    const entries = (overview?.entries || [])
      .filter((entry) => samePerson(person, entry) && String(entry.work_date).startsWith(month))
      .map((entry) => describeEntry(entry, now))
      .sort((left, right) => String(left.started_at).localeCompare(String(right.started_at)));
    const days = [];
    for (const entry of entries) {
      let day = days.at(-1);
      if (!day || day.date !== entry.work_date) {
        day = { date: entry.work_date, entries: [], minutes: 0, late: lateMinutes(entry.work_date, entry.started_at), missingEnd: false, open: false };
        days.push(day);
      }
      day.entries.push(entry);
      day.minutes += entry.minutes;
      day.missingEnd ||= entry.missingEnd;
      day.open ||= entry.open;
    }
    return {
      person, days,
      minutes: days.reduce((sum, day) => sum + day.minutes, 0),
      lateDays: days.filter((day) => day.late > 0).length,
      lateMinutes: days.reduce((sum, day) => sum + day.late, 0),
      missing: days.filter((day) => day.missingEnd).length,
    };
  }).filter((row) => row.days.length || (!row.person.removed && (row.person.role === 'Pracownik' || row.person.cards?.length)));
  return { month, people, minutes: people.reduce((sum, row) => sum + row.minutes, 0), close: groupClosePunches(findClosePunches(overview, (date) => date.startsWith(month))) };
}

// ---------- Baza ----------
export class WorkTimeError extends Error {}
async function call(request) {
  let result;
  try { result = await request(); } catch (error) { result = { error }; }
  if (!result?.error) return result?.data;
  const message = String(result.error.message || '');
  // Nasze komunikaty z bazy są po polsku i mówią, co poprawić; techniczne i sieciowe zamieniamy na jedno zdanie.
  const readable = ['22023', '42501', '23505', 'P0002'].includes(result.error.code) && !/^(permission denied|duplicate key|invalid |null value)/i.test(message);
  const failure = new WorkTimeError(readable ? message : 'Nie udało się połączyć z bazą. Sprawdź internet i spróbuj ponownie.');
  failure.cause = result.error;
  throw failure;
}

export const loadWorkTime = ({ supabase, from, to }) => call(() => supabase.rpc('admin_work_time_overview_v1562', { p_from: from, p_to: to }));
export const loadWorkTimeStatus = async ({ supabase }) => Number((await call(() => supabase.rpc('admin_work_time_status_v1562', {})))?.at_work || 0);
export const saveWorkTimeEntry = ({ supabase, entryId = null, profileId = null, startedAt, endedAt = null, reason }) => call(() => supabase.rpc('admin_work_time_save_entry_v1562', {
  p_entry_id: entryId, p_profile_id: profileId, p_started_at: startedAt, p_ended_at: endedAt, p_reason: reason,
}));
export const cancelWorkTimeEntry = ({ supabase, entryId, reason }) => call(() => supabase.rpc('admin_work_time_cancel_entry_v1562', { p_entry_id: entryId, p_reason: reason }));
export const assignWorkTimeCard = ({ supabase, profileId, card }) => call(() => supabase.rpc('admin_work_time_assign_card_v1562', { p_profile_id: profileId, p_card: card }));
export const revokeWorkTimeCard = ({ supabase, cardId }) => call(() => supabase.rpc('admin_work_time_revoke_card_v1562', { p_card_id: cardId }));
export const createWorkTimeDevice = ({ supabase, name }) => call(() => supabase.rpc('admin_work_time_create_device_v1562', { p_name: name }));
export const revokeWorkTimeDevice = ({ supabase, deviceId }) => call(() => supabase.rpc('admin_work_time_revoke_device_v1562', { p_device_id: deviceId }));
