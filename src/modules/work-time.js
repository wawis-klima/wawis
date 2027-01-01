// WAWIS 15.62 — godziny pracy (tylko administrator). Liczenie i odczyt; zapis wyłącznie przez funkcje bazy ze śladem poprawek.
// Wszystkie godziny są w czasie polskim, bez względu na ustawienia urządzenia. Pokazujemy prawdziwe
// godziny odbić, a czas pracy liczymy co do minuty (15.85) — zasada w countedStart, ta sama co w bazie.
import { dayName, formatDayLabel, formatMinutes, showTime, warsawParts } from '../time-clock/time-clock-format.js';
import { holidayName } from './polish-holidays.js';

export { dayName, formatDayLabel, formatMinutes, holidayName, showTime, warsawParts };
export const WORK_START = '07:00'; // właściciel 28.12.2026: „zawsze zaczynają w firmie rano o 7”
export const DAY_CLOSES_AT = '05:00'; // wpis nadal otwarty po 5:00 następnego ranka = zapomniane wyjście (tak samo liczy baza)
const MONTHS = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];

export const timeToMinutes = (time) => { const [hours, minutes] = String(time).split(':').map(Number); return hours * 60 + minutes; };
export const showDate = (date) => { const [year, month, day] = String(date).split('-'); return `${day}.${month}.${year}`; };
export const isWeekday = (date) => { const day = new Date(`${date}T12:00:00Z`).getUTCDay(); return day >= 1 && day <= 5; };
export const isWorkday = (date) => isWeekday(date) && !holidayName(date);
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
 * 15.85 (właściciel 01.01.2027: „liczyć po prostu dokładnie godziny i minuty”): czas liczy się co do minuty, bez kwadransów i spóźnień.
 * Wyjątek: kto przyjdzie najwyżej 20 minut przed pełną godziną, a najpóźniej przed 7:00, zaczyna od tej godziny (6:50 → 7:00,
 * 5:50 → 6:00; 6:10 i 6:20 zostają). Godzina wpisana ręcznie liczy się zawsze tak, jak ją wpisano.
 * To samo liczy baza: private.work_time_counted_minutes_v1568 (treść z 15.85).
 */
export const EARLY_MINUTES = 20;
export const COUNT_NOTE = 'Czas liczymy co do minuty. Przyjście przed 7:00 najwyżej 20 minut przed pełną godziną liczy się od tej godziny, np. 6:50 od 7:00.';
function countedStart(entry) {
  const minute = toMinute(entry.started_at);
  if (entry.start_source !== 'card') return minute;
  const shown = timeToMinutes(warsawParts(entry.started_at).time);
  const toFullHour = 60 - (shown % 60);
  return shown < timeToMinutes(WORK_START) && toFullHour <= EARLY_MINUTES ? minute + toFullHour : minute;
}
/** Od–do, które wchodzi do czasu pracy (minuty od 1970); „to” puste, gdy nie ma jeszcze wyjścia. */
export function countedSpan(entry) {
  if (!entry?.started_at) return null;
  const from = countedStart(entry);
  return { from, to: entry.ended_at ? Math.max(from, toMinute(entry.ended_at)) : null };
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

// 15.80: pierwsze odbicie dnia roboczego dopiero od południa to prawie zawsze zapomniane odbicie rano, a nie późne przyjście.
export const NO_MORNING_FROM = '12:00';
/** Zostawia „brak odbicia rano” tylko przy pierwszym wpisie dnia. */
const keepFirstHint = (entries) => entries.forEach((entry, index) => { if (index) entry.noMorning = false; });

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
    nextDay: Boolean(end && start && end.date !== start.date),
    minutes: entryMinutes(entry),
    open: isOpenNow(entry, now),
    missingEnd: isMissingEnd(entry, now),
    corrected: Array.isArray(entry.changes) && entry.changes.length > 0,
    // 15.80: brelok przyłożony jeszcze co najmniej pół godziny po zapisanym końcu — tamten koniec mógł być pomyłką
    againTime: entry.again ? warsawParts(entry.again)?.time || '' : '',
    // 15.83: odbicie PIN-em; po ręcznej poprawce tej godziny napis znika
    pinFrom: entry.start_source === 'card' && Boolean(entry.pins?.includes('start')),
    pinTo: entry.end_source === 'card' && Boolean(entry.pins?.includes('end')),
    noMorning: entry.start_source === 'card' && Boolean(start) && start.date === entry.work_date && isWorkday(entry.work_date) && start.time >= NO_MORNING_FROM,
  };
}

// Osoby, których nie ma już na liście (usunięte konto, odebrany dostęp, zdjęte z listy bez konta), rozpoznajemy po nazwisku z wpisu.
const samePerson = (person, entry) => (person.removed ? entry.person_name === person.name && person.gone.includes(entry.profile_id || '') : entry.profile_id === person.id);

// ---------- 15.69: dni wolne, święta i norma (właściciel 29.12.2026) ----------
export const DAY_MINUTES = 8 * 60; // pełny etat: 8 godzin od poniedziałku do piątku
// Rodzaj, pełna nazwa, krótka nazwa do tabeli i wydruku. „time_off” nie zmniejsza normy: odbiera się godziny już przepracowane.
export const ABSENCE_KINDS = [
  ['vacation', 'Urlop', 'Urlop'], ['sick', 'L4 (zwolnienie lekarskie)', 'L4'], ['unpaid', 'Urlop bezpłatny', 'Urlop bezpłatny'],
  ['time_off', 'Wolne za nadgodziny lub święto', 'Odbiór wolnego'], ['other', 'Inna nieobecność', 'Nieobecność'],
];
export const absenceLabel = (absence) => (absence.kind === 'other' && absence.note ? absence.note : ABSENCE_KINDS.find(([kind]) => kind === absence.kind)?.[2] || 'Wolne');
const covers = (absence, date) => absence.date_from <= date && absence.date_to >= date;
export function countWorkdays(from, to) {
  let count = 0;
  for (let date = from; date <= to; date = shiftDate(date, 1)) if (isWorkday(date)) count += 1;
  return count;
}
/** Święta miesiąca i norma na pełny etat; święto w sobotę też zmniejsza normę o 8 godzin (art. 130 § 2 Kodeksu pracy). */
export function monthNorm(month) {
  const { from, to } = monthRange(month);
  const holidays = [];
  let days = 0;
  for (let date = from; date <= to; date = shiftDate(date, 1)) {
    const name = holidayName(date);
    const saturday = new Date(`${date}T12:00:00Z`).getUTCDay() === 6;
    if (name) holidays.push({ date, name });
    if (isWorkday(date)) days += 1; else if (name && saturday) days -= 1;
  }
  return { days, minutes: days * DAY_MINUTES, holidays };
}

/**
 * Norma i różnica jednej osoby w miesiącu, liczone do wczoraj (dziś dopiero po odbiciu wyjścia) i od pierwszego dnia pracownika.
 * Urlop, L4 i inna nieobecność zmniejszają normę o ten dzień. Dni z brakującym wyjściem pomijamy, dopóki nie zostaną uzupełnione.
 * Dni robocze bez godzin i bez wolnego trafiają na listę „bez wpisu” i liczą się jako brak 8 godzin.
 */
export function buildBalance({ person, days, absences, month, now }) {
  if (person.role !== 'Pracownik' && !person.removed) return null;
  const range = monthRange(month);
  const today = warsawParts(new Date(now)).date;
  const known = [...days.map((day) => day.date), ...absences.map((absence) => (absence.date_to < range.to ? absence.date_to : range.to))].sort();
  const since = person.since || [...days.map((day) => day.date), ...absences.map((absence) => absence.date_from)].sort()[0];
  const until = person.cards?.length ? today : known.at(-1); // bez breloka (odszedł z firmy) norma kończy się na ostatnim wpisie
  if (!since || !until) return null;
  const from = since > range.from ? since : range.from;
  const to = [range.to, until, today].sort()[0];
  if (from > to) return null;
  let norm = 0;
  let worked = 0;
  // 15.85: z czego bierze się różnica — dni dłuższe niż 8 godzin, krótsze i odebrane wolne osobno, bo w sumie mogą się znosić.
  let over = 0;
  let under = 0;
  let taken = 0;
  const blank = [];
  for (let date = from; date <= to; date = shiftDate(date, 1)) {
    const day = days.find((item) => item.date === date);
    const absence = absences.find((item) => covers(item, date));
    if (day?.missingEnd || day?.open || (date === today && !day && !absence)) continue;
    const minutes = day?.minutes || 0;
    worked += minutes;
    const excused = Boolean(absence) && absence.kind !== 'time_off';
    const wanted = !isWorkday(date) ? 0 : excused ? Math.min(DAY_MINUTES, minutes) : DAY_MINUTES;
    over += Math.max(0, minutes - wanted);
    if (absence?.kind === 'time_off') taken += Math.max(0, wanted - minutes); else under += Math.max(0, wanted - minutes);
    if (isWorkday(date)) {
      norm += wanted;
      if (!day && !absence) blank.push(date);
    } else if (holidayName(date) && !excused && new Date(`${date}T12:00:00Z`).getUTCDay() === 6) norm -= DAY_MINUTES;
  }
  norm = Math.max(0, norm);
  return { from, to, full: from === range.from && to === range.to, norm, worked, difference: worked - norm, over, under, taken, blank };
}
// 15.80: karta pracownika. Pora nocna to 8 godzin między 21:00 a 7:00 (art. 151(7) Kodeksu pracy); przyjmujemy 22:00–6:00.
export const NIGHT = Object.freeze({ from: '22:00', to: '06:00' });
export function nightMinutes(entry) {
  const span = countedSpan(entry);
  if (!span?.to) return 0;
  let total = 0;
  for (const date of [shiftDate(entry.work_date, -1), entry.work_date, shiftDate(entry.work_date, 1)]) {
    const from = toMinute(warsawToIso(date, NIGHT.from));
    const to = toMinute(warsawToIso(shiftDate(date, 1), NIGHT.to));
    total += Math.max(0, Math.min(span.to, to) - Math.max(span.from, from));
  }
  return total;
}
/** Godziny ponad 8 w dniu roboczym, a w dzień wolny wszystkie. */
export const extraMinutes = (day) => (isWorkday(day.date) ? Math.max(0, day.minutes - DAY_MINUTES) : day.minutes);
export const formatHours = (minutes) => (minutes % 60 ? formatMinutes(minutes) : `${minutes / 60} h`);
const shortDate = (date) => showDate(date).slice(0, 5);
export const NORM_NOTE = 'Norma: pełny etat, 8 godzin w każdy dzień roboczy. Urlop, L4 i inne nieobecności ją zmniejszają, wolne za nadgodziny lub święto nie. Święto w sobotę zmniejsza ją o 8 godzin.';
export const holidaysText = (norm) => norm.holidays.map(({ date, name }) => `${shortDate(date)} ${name}`).join(', ');
/** 15.85: „+2 h 10 min”, „−1 h 05 min” albo „0 h”. */
export const signedMinutes = (minutes) => (minutes > 0 ? `+${formatMinutes(minutes)}` : minutes < 0 ? `−${formatMinutes(-minutes)}` : '0 h');
/** Z czego jest różnica: „nadwyżki 5 h 10 min, braki 3 h 00 min”. Święto w sobotę daje 8 godzin do odebrania. */
export function balanceParts(balance) {
  const holiday = balance.difference - (balance.over - balance.under - balance.taken);
  return [['nadwyżki', balance.over], ['braki', balance.under], ['odebrane wolne', balance.taken], ['święto w sobotę', holiday]]
    .filter(([, minutes]) => minutes > 0).map(([label, minutes]) => `${label} ${formatMinutes(minutes)}`).join(', ');
}
/** „Norma 40 h (22.12–28.12), nadgodziny 3 h 15 min”; zakres dat tylko wtedy, gdy nie jest to pełny miesiąc. */
export function balanceText(balance) {
  const span = balance.full ? '' : ` (${balance.from === balance.to ? '' : `${shortDate(balance.from)}–`}${shortDate(balance.to)})`;
  const difference = balance.difference > 0 ? `nadgodziny ${formatMinutes(balance.difference)}` : balance.difference < 0 ? `brakuje ${formatMinutes(-balance.difference)}` : 'bez nadgodzin';
  return `Norma ${formatHours(balance.norm)}${span}, ${difference}`;
}
/** Dni wolne w miesiącu według rodzaju: „Urlop: 4 dni, L4: 1 dzień” (tylko dni robocze). */
export function absenceTotals(absences) {
  const sums = new Map();
  for (const absence of absences) sums.set(absence.label, (sums.get(absence.label) || 0) + absence.workdays);
  return [...sums].map(([label, days]) => `${label}: ${daysText(days)}`);
}

// Urlop na rok (właściciel 29.12.2026: „ile mu zostało z zeszłego roku urlopu i ile ma dni urlopu na dany rok”). Zmniejsza go tylko
// rodzaj „Urlop”, wyłącznie o dni robocze. Zaległe dni schodzą pierwsze; termin 30.09 wynika z art. 168 Kodeksu pracy.
export const daysText = (count) => `${count} ${Math.abs(count) === 1 ? 'dzień' : 'dni'}`;
export function buildLeave(people, leave, now = Date.now()) {
  const { year } = leave;
  const today = warsawParts(new Date(now)).date;
  const inYear = (absence, wanted) => {
    const from = absence.date_from > `${wanted}-01-01` ? absence.date_from : `${wanted}-01-01`;
    const to = absence.date_to < `${wanted}-12-31` ? absence.date_to : `${wanted}-12-31`;
    if (from > to) return null;
    const past = to < today ? to : today;
    return { ...absence, from, to, label: absenceLabel(absence), workdays: countWorkdays(from, to), taken: countWorkdays(from, past) };
  };
  // 15.80: kto odszedł (miał godziny, a nie ma już breloka), zostaje tylko w latach, w których ma urlop, wolne albo limit.
  const listed = (row) => stillHere(row.person) || row.limit || row.vacations.length || row.others.length;
  return people.filter((person) => person.role === 'Pracownik').sort((left, right) => left.name.localeCompare(right.name, 'pl')).map((person) => {
    const own = (leave.absences || []).filter((absence) => absence.profile_id === person.id);
    const limitOf = (wanted) => (leave.limits || []).find((limit) => limit.profile_id === person.id && limit.year === wanted) || null;
    const used = (wanted) => own.map((absence) => inYear(absence, wanted)).filter((absence) => absence?.kind === 'vacation').reduce((sum, absence) => sum + absence.workdays, 0);
    const absences = own.map((absence) => inYear(absence, year)).filter(Boolean);
    const vacations = absences.filter((absence) => absence.kind === 'vacation');
    const limit = limitOf(year);
    const before = limitOf(year - 1);
    const total = vacations.reduce((sum, absence) => sum + absence.workdays, 0);
    const taken = vacations.reduce((sum, absence) => sum + absence.taken, 0);
    return {
      person, limit, vacations, taken, planned: total - taken,
      others: absences.filter((absence) => absence.kind !== 'vacation'),
      left: limit ? limit.carried + limit.days - total : null,
      overdue: limit ? Math.max(0, limit.carried - total) : 0,
      suggested: { carried: before ? Math.max(0, before.carried + before.days - used(year - 1)) : null, days: before ? before.days : null },
    };
  }).filter(listed);
}

/** Pracownik z brelokiem albo nowy, który jeszcze go nie dostał. Kto miał godziny, a nie ma breloka, już nie pracuje (15.80). */
const stillHere = (person) => person.role === 'Pracownik' && !person.removed && (Boolean(person.cards?.length) || !person.since);

/** Pracownicy z brelokiem, godzinami albo wolnym; osoby po usunięciu konta zostają pod nazwiskiem z wpisu. */
export function listPeople(overview) {
  const entries = [...(overview?.entries || []), ...(overview?.absences || [])];
  const known = overview?.people || [];
  const lost = entries.filter((entry) => !entry.profile_id || !known.some((person) => person.id === entry.profile_id));
  const removed = [...new Set(lost.map((entry) => entry.person_name))]
    .map((name) => ({ id: `name:${name}`, name, role: '', cards: [], removed: true, gone: lost.filter((entry) => entry.person_name === name).map((entry) => entry.profile_id || '') }));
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

export const NOBODY_AFTER = '07:30';
export function buildToday(overview, now = Date.now()) {
  const today = warsawParts(new Date(now)).date;
  const rows = listPeople(overview).map((person) => {
    const own = (overview?.entries || []).filter((entry) => samePerson(person, entry)).map((entry) => describeEntry(entry, now));
    const entries = own.filter((entry) => entry.work_date === today || entry.open);
    const open = entries.find((entry) => entry.open) || null;
    keepFirstHint(entries.filter((entry) => entry.work_date === today));
    const absence = (overview?.absences || []).find((item) => samePerson(person, item) && covers(item, today)) || null;
    return {
      person, entries, absence,
      state: open ? 'work' : entries.length ? 'done' : absence ? 'off' : isWorkday(today) ? 'none' : 'free',
      minutes: entries.reduce((sum, entry) => sum + (entry.open ? Math.max(0, toMinute(now) - entry.countedStart) : entry.minutes), 0),
      hasCard: Boolean(person.cards?.length),
    };
  }).filter((row) => row.entries.length || row.absence || stillHere(row.person)); // 15.80: bez administratora i osób, które odeszły
  const expected = rows.filter((row) => (row.hasCard && row.state === 'none') || row.entries.length); // urlop, L4 i dzień wolny nie są „do odbicia”
  const missing = (overview?.entries || []).map((entry) => describeEntry(entry, now)).filter((entry) => entry.missingEnd)
    .sort((left, right) => String(left.started_at).localeCompare(String(right.started_at)));
  const silentDevice = findSilentDevice(overview);
  // 15.80: iPad się łączy, ale do 7:30 nikt się nie odbił — czytnik mógł stracić zasilanie, a iPad tego nie zgłasza (30.12.2026).
  const nobodyYet = !silentDevice && isWorkday(today) && warsawParts(new Date(now)).time >= NOBODY_AFTER
    && rows.some((row) => row.hasCard && row.state === 'none') && !rows.some((row) => row.entries.length);
  return { date: today, holiday: holidayName(today), rows, atWork: rows.filter((row) => row.state === 'work').length, expected: expected.length, missing, silentDevice, nobodyYet, lostPins: overview?.lost_pins || [] };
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
  const range = monthRange(month);
  const people = listPeople(overview).map((person) => {
    const entries = (overview?.entries || [])
      .filter((entry) => samePerson(person, entry) && String(entry.work_date).startsWith(month))
      .map((entry) => describeEntry(entry, now))
      .sort((left, right) => String(left.started_at).localeCompare(String(right.started_at)));
    const days = [];
    for (const entry of entries) {
      let day = days.at(-1);
      if (!day || day.date !== entry.work_date) {
        day = { date: entry.work_date, entries: [], minutes: 0, missingEnd: false, open: false };
        days.push(day);
      }
      day.entries.push(entry);
      day.minutes += entry.minutes;
      day.missingEnd ||= entry.missingEnd;
      day.open ||= entry.open;
    }
    for (const day of days) keepFirstHint(day.entries);
    const absences = (overview?.absences || []).filter((absence) => samePerson(person, absence) && absence.date_from <= range.to && absence.date_to >= range.from)
      .map((absence) => {
        const from = absence.date_from > range.from ? absence.date_from : range.from;
        const to = absence.date_to < range.to ? absence.date_to : range.to;
        return { ...absence, from, to, label: absenceLabel(absence), workdays: countWorkdays(from, to) };
      })
      .sort((left, right) => left.from.localeCompare(right.from));
    return {
      person, days, absences, balance: buildBalance({ person, days, absences, month, now }),
      minutes: days.reduce((sum, day) => sum + day.minutes, 0),
      missing: days.filter((day) => day.missingEnd).length,
    };
  }).filter((row) => row.days.length || row.absences.length || (row.person.role === 'Pracownik' && row.person.cards?.length)); // 15.80: bez pustych kolumn
  return { month, norm: monthNorm(month), people, minutes: people.reduce((sum, row) => sum + row.minutes, 0) };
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
export const saveWorkTimeAbsence = ({ supabase, absenceId = null, profileId = null, kind, from, to, note = '' }) => call(() => supabase.rpc('admin_work_time_save_absence_v1569', {
  p_absence_id: absenceId, p_profile_id: profileId, p_kind: kind, p_from: from, p_to: to, p_note: note,
}));
export const cancelWorkTimeAbsence = ({ supabase, absenceId }) => call(() => supabase.rpc('admin_work_time_cancel_absence_v1569', { p_absence_id: absenceId }));
export const loadWorkTimeLeave = ({ supabase, year }) => call(() => supabase.rpc('admin_work_time_leave_v1569', { p_year: year }));
export const saveWorkTimeLeave = ({ supabase, profileId, year, carried, days }) => call(() => supabase.rpc('admin_work_time_save_leave_v1569', { p_profile_id: profileId, p_year: year, p_carried: carried, p_days: days }));
export const saveWorkTimePerson = ({ supabase, personId = null, name }) => call(() => supabase.rpc('admin_work_time_save_person_v1570', { p_person_id: personId, p_name: name }));
export const archiveWorkTimePerson = ({ supabase, personId }) => call(() => supabase.rpc('admin_work_time_archive_person_v1570', { p_person_id: personId }));
export const linkWorkTimePerson = ({ supabase, personId, profileId }) => call(() => supabase.rpc('admin_work_time_link_person_v1570', { p_person_id: personId, p_profile_id: profileId }));
export const assignWorkTimeCard = ({ supabase, profileId, card }) => call(() => supabase.rpc('admin_work_time_assign_card_v1562', { p_profile_id: profileId, p_card: card }));
export const revokeWorkTimeCard = ({ supabase, cardId }) => call(() => supabase.rpc('admin_work_time_revoke_card_v1562', { p_card_id: cardId }));
export const createWorkTimeDevice = ({ supabase, name }) => call(() => supabase.rpc('admin_work_time_create_device_v1562', { p_name: name }));
// 15.75: zdjęcia przy odbiciu — wyłącznik na iPadzie i odnośniki ważne 5 minut (plik widzi tylko administrator).
export const setWorkTimePhotos = ({ supabase, deviceId, enabled }) => call(() => supabase.rpc('admin_work_time_set_photos_v1575', { p_device_id: deviceId, p_enabled: enabled }));
export const WORK_TIME_PHOTO_BUCKET = 'work-time-photos';
export async function loadWorkTimePhotos({ supabase, photos }) {
  const { data, error } = await supabase.storage.from(WORK_TIME_PHOTO_BUCKET).createSignedUrls(photos.map((photo) => photo.path), 300);
  if (error) throw new Error('Nie udało się wczytać zdjęć.');
  return photos.map((photo, index) => ({ ...photo, url: data?.[index]?.error ? '' : data?.[index]?.signedUrl || '' }));
}
export const revokeWorkTimeDevice = ({ supabase, deviceId }) => call(() => supabase.rpc('admin_work_time_revoke_device_v1562', { p_device_id: deviceId }));
