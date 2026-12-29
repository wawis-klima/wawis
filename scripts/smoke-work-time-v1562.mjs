// WAWIS 15.62 — godziny pracy: liczenie czasu, czas polski (także zmiana czasu), czytnik breloków, kolejka iPada
// i zasada właściciela: u pracownika na telefonie nic się nie zmienia. Zasady bazy: smoke-work-time-db-v1562.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildEntryTimes, buildMonth, buildToday, countedSpan, entryMinutes, findClosePunches, findSilentDevice, formatMinutes, isOpenNow, lateMinutes, loadWorkTime, monthRange, shiftMonth, warsawParts, warsawToIso,
} from '../src/modules/work-time.js';
import { buildMonthPrintHtml } from '../src/modules/work-time-print.js';
import { callTimeClock, createCardReader, describePunch, isCard, normalizeCard, readQueue, writeQueue } from '../src/time-clock/time-clock-api.js';
import { forgetTimeClockDevice, isIpadUserAgent, readTimeClockDevice, saveTimeClockDevice } from '../src/time-clock/time-clock-device.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

// Czas polski niezależnie od ustawień urządzenia; zmiana czasu 28.03.2027 i 25.10.2026.
assert.deepEqual(warsawParts('2026-12-28T23:30:00Z'), { date: '2026-12-29', time: '00:30' });
assert.equal(warsawToIso('2026-12-28', '07:00'), '2026-12-28T06:00:00.000Z');
assert.equal(warsawToIso('2026-07-01', '07:00'), '2026-07-01T05:00:00.000Z');
assert.equal(warsawToIso('2027-03-28', '02:30'), '', 'tej godziny w noc zmiany czasu nie ma');
assert.equal(warsawToIso('2026-10-25', '07:00'), '2026-10-25T06:00:00.000Z');
assert.equal(warsawToIso('2026-12-28', ''), '');
assert.equal(buildEntryTimes({ date: '2027-03-27', from: '22:00', to: '06:00' }).minutes, 7 * 60, 'noc zmiany czasu jest o godzinę krótsza');
assert.deepEqual([buildEntryTimes({ date: '2026-12-28', from: '22:00', to: '01:30' }).nextDay, buildEntryTimes({ date: '2026-12-28', from: '22:00', to: '01:30' }).minutes], [true, 210]);
assert.equal(buildEntryTimes({ date: '2026-12-28', from: '', to: '15:00' }).error, 'Podaj datę i godzinę rozpoczęcia.');
assert.equal(formatMinutes(516), '8 h 36 min');
assert.equal(formatMinutes(480), '8 h 00 min');

// Spóźnienie: po 7:00, tylko dni robocze, tylko pierwsze wejście.
assert.equal(lateMinutes('2026-12-28', '2026-12-28T06:00:59Z'), 0, '7:00:59 to nadal 7:00');
assert.equal(lateMinutes('2026-12-28', '2026-12-28T06:12:00Z'), 12);
assert.equal(lateMinutes('2026-12-28', '2026-12-28T05:40:00Z'), 0);
assert.equal(lateMinutes('2026-12-26', '2026-12-26T09:00:00Z'), 0, 'sobota');

const at = (date, time) => warsawToIso(date, time);
const entry = (id, person, date, from, to, extra = {}) => ({ id, profile_id: person, person_name: person, work_date: date, started_at: at(date, from), ended_at: to ? at(date, to) : null, changes: [], ...extra });
const now = new Date(at('2026-12-28', '12:00')).getTime();
const overview = {
  people: [
    { id: 'jan', name: 'Jan', role: 'Pracownik', cards: [{ id: 'c1' }] }, { id: 'ewa', name: 'Ewa', role: 'Pracownik', cards: [{ id: 'c2' }] },
    { id: 'szef', name: 'Szef', role: 'Administrator', cards: [] },
  ],
  entries: [
    entry('1', 'jan', '2026-12-28', '06:58', null), entry('2', 'ewa', '2026-12-28', '07:30', '10:00'), entry('3', 'ewa', '2026-12-28', '10:30', null),
    entry('4', 'jan', '2026-12-22', '07:00', null), entry('5', 'jan', '2026-12-21', '07:20', '15:20', { changes: [{ action: 'edit' }] }),
    { ...entry('6', null, '2026-12-21', '07:00', '15:00'), person_name: 'Były Pracownik' }, entry('7', 'jan', '2026-11-30', '07:00', '15:00'),
  ],
};
const today = buildToday(overview, now);
assert.deepEqual([today.atWork, today.expected], [2, 2]);
assert.deepEqual(today.rows.map((row) => row.person.name), ['Były Pracownik', 'Ewa', 'Jan'], 'administrator bez breloka i godzin nie jest na liście');
const ewa = today.rows.find((row) => row.person.id === 'ewa');
assert.deepEqual([ewa.state, ewa.late, ewa.minutes], ['work', 30, 150 + 90]);
assert.deepEqual(today.missing.map((item) => item.id), ['4']);
assert.equal(isOpenNow(overview.entries[0], new Date(at('2026-12-29', '04:59')).getTime()), true);
assert.equal(isOpenNow(overview.entries[0], new Date(at('2026-12-29', '05:00')).getTime()), false, 'po 5:00 rano to zapomniane wyjście — jak w bazie');
assert.match(read('supabase/migrations/20261228190000_work_time_v1562.sql'), /\(\(p_work_date \+ 1\) \+ time '05:00'\) at time zone 'Europe\/Warsaw'/);

const month = buildMonth(overview, '2026-12', now);
const jan = month.people.find((row) => row.person.id === 'jan');
assert.deepEqual([jan.minutes, jan.days.length, jan.lateDays, jan.lateMinutes, jan.missing], [480, 3, 1, 20, 1]);
assert.equal(month.people.find((row) => row.person.name === 'Były Pracownik').minutes, 480, 'godziny osoby bez konta zostają w ewidencji');
assert.deepEqual(monthRange('2028-02'), { from: '2028-02-01', to: '2028-02-29' });
assert.deepEqual([shiftMonth('2026-12', 1), shiftMonth('2026-01', -1)], ['2027-01', '2025-12']);
const html = buildMonthPrintHtml({ ...month, people: [{ ...jan, person: { ...jan.person, name: 'Jan <b>"X"</b>' } }] }, now);
assert.ok(html.includes('Jan &lt;b&gt;&quot;X&quot;&lt;/b&gt;') && html.includes('7:20–15:20 *') && html.includes('7:00–brak wyjścia'));
assert.doesNotMatch(html, /<script|późnieni/i, 'wydruk bez spóźnień i skryptów');

// ---------- 15.68: do najbliższego kwadransa; 10–20 minut przed 7:00 = od 7:00; 6:30 i wcześniej od przyjścia ----------
const card = { start_source: 'card', end_source: 'card' };
const counted = (from, to, extra = card) => {
  const span = countedSpan({ started_at: at('2026-12-28', from), ended_at: to ? at('2026-12-28', to) : null, ...extra });
  return [span.from, span.to].map((minute) => (minute === null ? '' : warsawParts(new Date(minute * 60_000)).time)).join('–');
};
for (const [from, to, want] of [
  ['06:50', '15:07', '07:00–15:00'], ['06:58', '15:10', '07:00–15:15'], ['06:45', '15:32', '07:00–15:30'], ['06:40', '15:00', '07:00–15:00'], ['06:38', '15:00', '07:00–15:00'],
  ['07:05', '15:00', '07:00–15:00'], ['07:07', '15:22', '07:00–15:15'], ['07:08', '15:23', '07:15–15:30'], ['07:12', '15:00', '07:15–15:00'],
  ['06:37', '15:00', '06:30–15:00'], ['06:30', '15:00', '06:30–15:00'], ['06:28', '15:00', '06:30–15:00'], ['06:20', '15:00', '06:15–15:00'], ['06:02', '14:00', '06:00–14:00'], ['05:00', '13:00', '05:00–13:00'],
  ['15:02', '15:06', '15:00–15:00'], ['06:58', null, '07:00–'],
]) assert.equal(counted(from, to), want, `${from}–${to}`);
assert.equal(counted('06:45', '15:32', { start_source: 'admin', end_source: 'admin' }), '06:45–15:32', 'wpisane ręcznie liczy się dokładnie');
assert.equal(counted('06:58', '15:32', { start_source: 'card', end_source: 'admin' }), '07:00–15:32', 'każda godzina osobno');
assert.equal(entryMinutes({ started_at: at('2026-12-28', '15:02'), ended_at: at('2026-12-28', '15:06'), ...card }), 0, 'nigdy ujemnie');
assert.equal(entryMinutes({ started_at: at('2027-03-27', '22:00'), ended_at: at('2027-03-28', '06:00'), ...card }), 7 * 60, 'noc zmiany czasu');
{
  const rounded = { people: [overview.people[0]], entries: [
    entry('r1', 'jan', '2026-12-28', '06:50', null, { start_source: 'card' }), entry('r2', 'jan', '2026-12-22', '06:50', '15:07', card), entry('r3', 'jan', '2026-12-23', '07:12', '15:10', card),
  ] };
  const live = buildToday(rounded, now).rows[0];
  assert.deepEqual([live.minutes, live.entries[0].from, live.entries[0].countedFrom, live.entries[0].countedTo], [300, '06:50', '07:00', ''], 'czekanie przed 7:00 się nie liczy, odbicie zostaje prawdziwe');
  const report = buildMonth(rounded, '2026-12', now);
  assert.deepEqual([report.people[0].minutes, report.people[0].lateMinutes], [480 + 480, 12], 'spóźnienie nadal co do minuty');
  const paper = buildMonthPrintHtml(report, now);
  assert.ok(paper.includes('6:50–15:07 <span>8 h 00 min') && paper.includes('Godziny według odbić. Czas liczony do najbliższego kwadransa.'), 'księgowa widzi odbicia i zasadę liczenia');
}

// Błąd bazy po polsku przechodzi, techniczny i sieciowy — jedno zdanie.
await assert.rejects(loadWorkTime({ supabase: { rpc: async () => ({ error: { code: '42501', message: 'Godziny pracy widzi tylko administrator.' } }) }, from: '', to: '' }), /widzi tylko administrator/);
await assert.rejects(loadWorkTime({ supabase: { rpc: async () => ({ error: { code: '42501', message: 'permission denied for function x' } }) }, from: '', to: '' }), /Nie udało się połączyć/);
await assert.rejects(loadWorkTime({ supabase: { rpc: async () => { throw new TypeError('Failed to fetch'); } }, from: '', to: '' }), /Nie udało się połączyć/);

// ---------- Czytnik ----------
const cards = [];
let timer = null;
const reader = createCardReader({ onCard: (card) => cards.push(card), setTimer: (fn) => { timer = fn; return 1; }, clearTimer: () => { timer = null; } });
const type = (text, extra = {}) => [...text].forEach((key) => reader.key({ key, ...extra }));
type('0012345678'); reader.key({ key: 'Enter' });
type('0087654321'); timer(); // czytnik, który nie wysyła Enter
type('12'); reader.key({ key: 'Enter' }); // za krótkie — przypadkowe klawisze
reader.key({ key: 'Enter' }); reader.key({ key: 'Shift' }); reader.key({ key: 'a', ctrlKey: true });
reader.key({ key: 'ę', code: 'Digit4' }); type('5678'); reader.key({ key: 'Tab' }); // cyfra z kodu klawisza przy innym układzie
assert.deepEqual(cards, ['0012345678', '0087654321', '45678']);
assert.deepEqual([normalizeCard(' ab-12:cd '), isCard('123'), isCard('1234')], ['AB12CD', false, true]);

// ---------- Pamięć iPada ----------
const memory = new Map();
const storage = { getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, String(value)), removeItem: (key) => memory.delete(key) };
assert.equal(readTimeClockDevice(storage), null);
for (const bad of ['{', 'null', '{"key":"krótki"}']) { memory.set('wawis-time-clock-device-v1562', bad); assert.equal(readTimeClockDevice(storage), null); }
saveTimeClockDevice(storage, { key: 'a'.repeat(64), name: 'iPad' });
writeQueue(storage, [{ clientId: '1', card: '1234', at: 'x' }, { broken: true }]);
assert.deepEqual([readTimeClockDevice(storage).name, readQueue(storage).length], ['iPad', 1]);
forgetTimeClockDevice(storage);
assert.equal(memory.size, 0);

// Tylko wyraźna odmowa naszej funkcji kończy próbę; każdy inny błąd zostawia odbicie w kolejce.
const answer = (status, body) => async () => ({ ok: status < 400, status, json: async () => { if (body === undefined) throw new Error('html'); return body; } });
const failure = (fetchImpl) => callTimeClock({}, { fetchImpl }).then(() => assert.fail('powinien być błąd'), (error) => [error.status, error.retry]);
assert.deepEqual(await callTimeClock({}, { fetchImpl: answer(200, { outcome: 'start' }) }), { outcome: 'start' });
assert.deepEqual(await failure(answer(401, { error: 'x', retry: false })), [401, false]);
assert.deepEqual(await failure(answer(401, { message: 'Missing authorization header' })), [401, true]);
assert.deepEqual(await failure(answer(502, undefined)), [502, true]);
assert.deepEqual(await failure(answer(200, undefined)), [200, true]);
assert.deepEqual(await failure(async () => { throw new TypeError('offline'); }), [0, true]);
assert.equal(describePunch({ outcome: 'end', name: 'Jan', at: '2026-12-28T14:32:00Z', day_minutes: 514 }).note, 'Dziś 8 h 34 min');
assert.equal(describePunch({ outcome: 'saved', name: '', at: '2026-12-28T14:32:00Z' }).title, 'Zapisano');
// 15.67: pomyłkowe przyłożenie rano mówi, że start już jest, i co zrobić, gdy ktoś naprawdę wychodzi.
assert.deepEqual(describePunch({ outcome: 'repeat', name: 'Jan', at: '2026-12-28T05:58:00Z', previous: 'start', early: true }), { tone: 'repeat', title: 'Jan', big: 'Już odbite: start 6:58', note: 'Wychodzisz wcześniej? Zgłoś to szefowi.' });
assert.equal(describePunch({ outcome: 'repeat', name: 'Jan', at: '2026-12-28T05:58:00Z', previous: 'start' }).note, '');

// ---------- 15.67: iPad milczy ----------
const seenAt = (last, extra = {}) => ({ server_time: '2026-12-29T07:40:00Z', devices: [{ id: 'd', name: 'iPad przy wejściu', created_at: '2026-12-28T07:00:00Z', last_seen_at: last }], ...extra });
assert.equal(findSilentDevice(seenAt('2026-12-29T07:36:00Z')), null, 'łączy się co 5 minut');
assert.equal(findSilentDevice(seenAt('2026-12-29T07:26:00Z')), null, 'dwa pominięte połączenia to jeszcze nie awaria');
assert.deepEqual(findSilentDevice(seenAt('2026-12-29T07:16:51Z')), { name: 'iPad przy wejściu', lastSeenAt: '2026-12-29T07:16:51Z' });
assert.deepEqual(findSilentDevice(seenAt(null)), { name: 'iPad przy wejściu', lastSeenAt: null });
assert.equal(findSilentDevice({ server_time: '2026-12-29T07:40:00Z', devices: [] }), null, 'bez uruchomionego iPada nie ma ostrzeżenia');
assert.equal(findSilentDevice({ server_time: '2026-12-29T07:40:00Z', devices: [...seenAt('2026-12-28T05:00:00Z').devices, { id: 'e', name: 'nowy', created_at: '2026-12-29T07:00:00Z', last_seen_at: '2026-12-29T07:39:00Z' }] }), null, 'stary nieodłączony wpis nie straszy');
assert.equal(findSilentDevice(undefined), null);

// ---------- Pracownik bez zmian, administrator z zegarem ----------
const layout = read('src/mobile791/components/jobs/MobileJobsLayout.jsx');
assert.match(layout, /\{isAdmin \? \(\s*<WorkTimeClockButton[\s\S]{0,120}\) : \(\s*<button[\s\S]{0,120}wawisThemeToggle/, 'pracownik: księżyc w pasku');
assert.match(layout, /\{isAdmin \? \(\s*<AdminUserMenu[\s\S]{0,220}\) : \(\s*<button[\s\S]{0,300}onClick=\{logout\}/, 'pracownik: inicjały wylogowują od razu');
const mobileApp = read('src/mobile791/App.jsx');
assert.match(mobileApp, /activeModule === "worktime" && isAdmin \?/);
assert.match(mobileApp, /!isAdmin && !\["jobs", "fuel", "pricelist"\]\.includes\(activeModule\)/);
// Ekran iPada: tylko odbijanie — bez klienta bazy, montaży i kontrahentów.
for (const file of ['TimeClockPage.jsx', 'time-clock-api.js', 'time-clock-device.js']) assert.doesNotMatch(read(`src/time-clock/${file}`), /supabase\.js|supabase-js|contractors|jobs/, file);
assert.match(read('src/main.jsx'), /if \(timeClockDevice\) return bootTimeClock\(\)/);

// ---------- 15.65: dwa breloki prawie jednocześnie ----------
const second = (time, extra) => new Date(new Date(at('2026-12-28', time)).getTime() + extra * 1000).toISOString();
const punched = (person, started_at, ended_at, extra = {}) => ({ id: `${person}${started_at}`, profile_id: person, person_name: person, work_date: '2026-12-28', started_at, ended_at, start_source: 'card', end_source: ended_at ? 'card' : null, changes: [], ...extra });
const crowd = { people: overview.people, entries: [
  punched('jan', second('06:58', 10), second('15:30', 0)), punched('ewa', second('06:58', 13), second('15:30', 6)),
  punched('szef', second('06:58', 18), null),
] };
assert.deepEqual(findClosePunches(crowd).map((pair) => [pair.names, pair.time, pair.seconds]), [['Ewa i Jan', '06:58', 3], ['Ewa i Szef', '06:58', 5]], 'do 5 sekund; 6 i 8 sekund już nie');
assert.deepEqual(findClosePunches({ people: [], entries: [punched('jan', second('06:58', 0), second('06:58', 4))] }), [], 'ta sama osoba to nie para');
assert.deepEqual(findClosePunches({ people: [], entries: [punched('jan', second('06:58', 0), null), punched('ewa', second('06:58', 1), null, { start_source: 'admin' })] }), [], 'godziny wpisane ręcznie się nie liczą');
assert.deepEqual(findClosePunches({ people: [], entries: [punched('jan', second('06:58', 0), second('15:30', 0)), punched('ewa', second('07:20', 0), second('15:30', 2))] }).map((pair) => pair.time), ['15:30'], 'wyjścia też');
const crowdToday = buildToday(crowd, now);
assert.equal(crowdToday.close.length, 2);
assert.equal(buildToday(overview, now).close.length, 0);
const crowdMonth = buildMonth(crowd, '2026-12', now);
assert.deepEqual(crowdMonth.close.map((group) => [group.names, group.moments.length]), [['Ewa i Jan', 1], ['Ewa i Szef', 1]]);
assert.deepEqual(buildMonth(crowd, '2026-11', now).close, []);
assert.doesNotMatch(buildMonthPrintHtml(crowdMonth, now), /jednocześnie|odstęp/, 'księgowa tego nie widzi');
// Nigdy kamera ani rozpoznawanie twarzy (UODO: danych biometrycznych nie wolno używać do ewidencji czasu pracy).
for (const file of ['src/time-clock/TimeClockPage.jsx', 'src/time-clock/time-clock-api.js', 'src/modules/work-time.js']) assert.doesNotMatch(read(file), /getUserMedia|FaceDetector|mediaDevices/, file);
assert.doesNotMatch(read('src/time-clock/TimeClockPage.jsx') + read('src/mobile791/components/jobs/WorkTimeClockButton.jsx'), /ClosePunch/, 'na iPadzie i przy zegarze nic nie pokazujemy');

// ---------- 15.63: iPad mini podaje się za telefon ----------
assert.equal(isIpadUserAgent('Mozilla/5.0 (iPad; CPU OS 15_8_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'), true);
assert.equal(isIpadUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'), false);
assert.equal(isIpadUserAgent(undefined), false);
assert.match(read('src/main.jsx'), /if \(isIpadUserAgent\(userAgent\)\) return widthLooksMobile\s+return widthLooksMobile \|\| phoneUserAgent \|\| iPhoneLike/, 'iPad nie dostaje układu telefonu; iPhone bez zmian');
assert.match(read('src/App.jsx'), /if \(isAdmin && isIpadUserAgent\(navigator\.userAgent\)\) \{\s+return \(/, '15.64: na iPadzie tylko rejestrator');
for (const file of ['TimeClockSetup.jsx', 'start-time-clock.js']) assert.doesNotMatch(read(`src/time-clock/${file}`), /password|signIn/, file);
console.log('smoke-work-time-v1562: OK');
