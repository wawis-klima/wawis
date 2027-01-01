// WAWIS 15.62 — godziny pracy: liczenie czasu, czas polski (także zmiana czasu), czytnik breloków, kolejka iPada
// i zasada właściciela: u pracownika na telefonie nic się nie zmienia. Zasady bazy: smoke-work-time-db-v1562.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  balanceParts, balanceText, signedMinutes, buildEntryTimes, buildLeave, buildMonth, buildToday, countWorkdays, countedSpan, entryMinutes, holidayName, monthNorm, shiftDate, extraMinutes, findSilentDevice, formatMinutes, isOpenNow, loadWorkTime, monthRange, nightMinutes, shiftMonth, warsawParts, warsawToIso,
} from '../src/modules/work-time.js';
import { buildCardsPrintHtml, buildMonthPrintHtml } from '../src/modules/work-time-print.js';
import { callTimeClock, createCardReader, describePunch, isCard, normalizeCard, readQueue, writeQueue } from '../src/time-clock/time-clock-api.js';
import { newPin, pinFromTail, pinToCard, similarPins } from '../src/time-clock/time-clock-pin.js';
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
assert.deepEqual(today.rows.map((row) => row.person.name), ['Ewa', 'Jan'], 'administrator i osoby, które odeszły, nie są na dzisiejszej liście');
const ewa = today.rows.find((row) => row.person.id === 'ewa');
assert.deepEqual([ewa.state, ewa.minutes], ['work', 150 + 90]);
assert.deepEqual(today.missing.map((item) => item.id), ['4']);
assert.equal(isOpenNow(overview.entries[0], new Date(at('2026-12-29', '04:59')).getTime()), true);
assert.equal(isOpenNow(overview.entries[0], new Date(at('2026-12-29', '05:00')).getTime()), false, 'po 5:00 rano to zapomniane wyjście — jak w bazie');
assert.match(read('supabase/migrations/20261228190000_work_time_v1562.sql'), /\(\(p_work_date \+ 1\) \+ time '05:00'\) at time zone 'Europe\/Warsaw'/);

const month = buildMonth(overview, '2026-12', now);
const jan = month.people.find((row) => row.person.id === 'jan');
assert.deepEqual([jan.minutes, jan.days.length, jan.missing], [480, 3, 1]);
assert.equal(month.people.find((row) => row.person.name === 'Były Pracownik').minutes, 480, 'godziny osoby bez konta zostają w ewidencji');
assert.deepEqual(monthRange('2028-02'), { from: '2028-02-01', to: '2028-02-29' });
assert.deepEqual([shiftMonth('2026-12', 1), shiftMonth('2026-01', -1)], ['2027-01', '2025-12']);
const html = buildMonthPrintHtml({ ...month, people: [{ ...jan, person: { ...jan.person, name: 'Jan <b>"X"</b>' } }] }, now);
assert.ok(html.includes('Jan &lt;b&gt;&quot;X&quot;&lt;/b&gt;') && html.includes('7:20–15:20 *') && html.includes('7:00–brak wyjścia'));
assert.doesNotMatch(html, /<script|późnieni/i, 'wydruk bez spóźnień i skryptów');

// ---------- 15.85: co do minuty; do 20 minut przed pełną godziną (najpóźniej przed 7:00) = od tej godziny ----------
const card = { start_source: 'card', end_source: 'card' };
const counted = (from, to, extra = card) => {
  const span = countedSpan({ started_at: at('2026-12-28', from), ended_at: to ? at('2026-12-28', to) : null, ...extra });
  return [span.from, span.to].map((minute) => (minute === null ? '' : warsawParts(new Date(minute * 60_000)).time)).join('–');
};
for (const [from, to, want] of [
  ['06:50', '15:07', '07:00–15:07'], ['06:59', '15:10', '07:00–15:10'], ['06:40', '15:00', '07:00–15:00'], ['06:39', '15:00', '06:39–15:00'],
  ['06:10', '14:10', '06:10–14:10'], ['06:20', '15:00', '06:20–15:00'], ['05:50', '14:03', '06:00–14:03'], ['05:40', '14:00', '06:00–14:00'], ['05:39', '14:00', '05:39–14:00'], ['06:00', '14:00', '06:00–14:00'],
  ['07:00', '15:00', '07:00–15:00'], ['07:03', '15:03', '07:03–15:03'], ['07:20', '15:20', '07:20–15:20'], ['07:50', '16:00', '07:50–16:00'], ['08:00', '16:00', '08:00–16:00'],
  ['06:50', '06:55', '07:00–07:00'], ['06:58', null, '07:00–'],
]) assert.equal(counted(from, to), want, `${from}–${to}`);
assert.equal(counted('06:45', '15:32', { start_source: 'admin', end_source: 'admin' }), '06:45–15:32', 'wpisane ręcznie liczy się dokładnie');
assert.equal(counted('06:58', '15:32', { start_source: 'card', end_source: 'admin' }), '07:00–15:32', 'poprawione tylko wyjście');
assert.equal(entryMinutes({ started_at: at('2026-12-28', '06:50'), ended_at: at('2026-12-28', '06:55'), ...card }), 0, 'nigdy ujemnie');
assert.equal(entryMinutes({ started_at: at('2027-03-27', '22:00'), ended_at: at('2027-03-28', '06:00'), ...card }), 7 * 60, 'noc zmiany czasu');
{
  const rounded = { people: [overview.people[0]], entries: [
    entry('r1', 'jan', '2026-12-28', '06:50', null, { start_source: 'card' }), entry('r2', 'jan', '2026-12-22', '06:50', '15:07', card), entry('r3', 'jan', '2026-12-23', '07:12', '15:10', card),
  ] };
  const live = buildToday(rounded, now).rows[0];
  assert.deepEqual([live.minutes, live.entries[0].from, live.entries[0].countedFrom], [300, '06:50', '07:00'], 'czekanie przed 7:00 się nie liczy, odbicie zostaje prawdziwe');
  const report = buildMonth(rounded, '2026-12', now);
  assert.equal(report.people[0].minutes, 487 + 478);
  const paper = buildMonthPrintHtml(report, now);
  assert.ok(paper.includes('6:50–15:07 <span>8 h 07 min') && paper.includes('Godziny według odbić. Czas liczony co do minuty.'), 'księgowa widzi odbicia i zasadę liczenia');
}

// ---------- 15.69: święta, norma, dni wolne i nadgodziny ----------
// Norma zgodna z opublikowaną tabelą na 2027 (2008 godzin) i grudniem 2026 (160 godzin, święto w sobotę 26.12).
const NORM_2027 = [152, 160, 176, 176, 144, 176, 176, 176, 176, 168, 160, 168];
assert.deepEqual(NORM_2027.map((_, index) => monthNorm(`2027-${String(index + 1).padStart(2, '0')}`).minutes / 60), NORM_2027);
assert.deepEqual([monthNorm('2026-12').minutes / 60, monthNorm('2026-12').days], [160, 20]);
assert.deepEqual(monthNorm('2027-01').holidays, [{ date: '2027-01-01', name: 'Nowy Rok' }, { date: '2027-01-06', name: 'Trzech Króli' }]);
assert.deepEqual([holidayName('2027-03-29'), holidayName('2027-05-27'), holidayName('2024-12-24'), holidayName('2025-12-24'), holidayName('2027-01-04')], ['Poniedziałek Wielkanocny', 'Boże Ciało', '', 'Wigilia', '']);
assert.equal(countWorkdays('2027-01-04', '2027-01-08'), 4, 'Trzech Króli nie jest dniem urlopu');
{
  const jan27 = { id: 'jan', name: 'Jan', role: 'Pracownik', cards: [{ id: 'c1' }], since: '2026-12-30' };
  const work = (date, from = '07:00', to = '15:00', extra = card) => entry(`w-${date}`, 'jan', date, from, to, extra);
  const off = (kind, date_from, date_to, extra = {}) => ({ id: `a-${kind}-${date_from}`, profile_id: 'jan', person_name: 'Jan', kind, date_from, date_to, note: '', ...extra });
  const balanceOf = (entries, absences, { month = '2027-01', at: when = ['2027-02-01', '12:00'], person = jan27 } = {}) =>
    buildMonth({ people: [person], entries, absences }, month, new Date(at(...when)).getTime()).people[0];
  const workdays = [];
  for (let date = '2027-01-01'; date <= '2027-01-31'; date = shiftDate(date, 1)) if (countWorkdays(date, date)) workdays.push(date);
  const all = workdays.map((date) => work(date));
  const totals = (row) => [row.balance.norm / 60, row.balance.difference, row.balance.blank.length];
  assert.deepEqual(totals(balanceOf(all, [])), [152, 0, 0], 'cały miesiąc po 8 godzin = zgodnie z normą');
  assert.equal(balanceText(balanceOf(all, []).balance), 'Norma 152 h, bez nadgodzin');
  // Godzina dłużej w dwa dni i sobota: to są nadgodziny.
  const more = all.map((item) => (['2027-01-11', '2027-01-12'].includes(item.work_date) ? work(item.work_date, '07:00', '16:00') : item)).concat(work('2027-01-16', '08:00', '12:00'));
  assert.deepEqual(totals(balanceOf(more, [])), [152, 120 + 240, 0]);
  assert.equal(balanceText(balanceOf(more, []).balance), 'Norma 152 h, nadgodziny 6 h 00 min');
  // Urlop i L4 zmniejszają normę; odbiór wolnego nie, bo zużywa nadgodziny; dzień bez niczego to 8 godzin mniej i „bez wpisu”.
  const without = (...dates) => all.filter((item) => !dates.includes(item.work_date));
  const week = ['2027-01-04', '2027-01-05', '2027-01-07', '2027-01-08'];
  const vacation = balanceOf(without(...week), [off('vacation', '2027-01-04', '2027-01-08')]);
  assert.deepEqual([...totals(vacation), vacation.absences[0].workdays, vacation.absences[0].label], [120, 0, 0, 4, 'Urlop']);
  assert.deepEqual(totals(balanceOf(without(...week), [off('sick', '2027-01-04', '2027-01-10')])), [120, 0, 0]);
  assert.deepEqual(totals(balanceOf(without('2027-01-11'), [off('time_off', '2027-01-11', '2027-01-11')])), [152, -480, 0]);
  assert.deepEqual([...totals(balanceOf(without('2027-01-11'), [])), ...balanceOf(without('2027-01-11'), []).balance.blank], [152, -480, 1, '2027-01-11']);
  assert.equal(balanceText(balanceOf(without('2027-01-11'), []).balance), 'Norma 152 h, brakuje 8 h 00 min');
  // 15.85: dni dłuższe i krótsze osobno — kto przyszedł później i został dłużej, ma równo; miesiąc z oboma ma widoczne oba.
  {
    const mixed = balanceOf([...without('2027-01-04', '2027-01-05', '2027-01-07'), work('2027-01-04', '07:20', '15:20'), work('2027-01-05', '07:00', '12:00'), work('2027-01-07', '07:00', '20:10')], []).balance;
    assert.deepEqual([mixed.difference, mixed.over, mixed.under, mixed.taken], [130, 310, 180, 0]);
    assert.deepEqual([signedMinutes(mixed.difference), balanceParts(mixed)], ['+2 h 10 min', 'nadwyżki 5 h 10 min, braki 3 h 00 min']);
    assert.deepEqual([signedMinutes(-65), signedMinutes(0), balanceParts(balanceOf(all, []).balance)], ['−1 h 05 min', '0 h', '']);
    assert.equal(balanceParts(balanceOf(without('2027-01-11'), [off('time_off', '2027-01-11', '2027-01-11')]).balance), 'odebrane wolne 8 h 00 min', 'odbiór za nadgodziny to nie brak');
    assert.equal(balanceParts(balanceOf(without(...week), [off('vacation', '2027-01-04', '2027-01-08')]).balance), '', 'urlop nie robi braków');
  }
  // Wezwany na 3 godziny w czasie urlopu: ani nadgodziny, ani brak; na 10 godzin: 2 godziny ponad 8.
  assert.equal(balanceOf([...without(...week), work('2027-01-05', '08:00', '11:00')], [off('vacation', '2027-01-04', '2027-01-08')]).balance.difference, 0);
  assert.equal(balanceOf([...without(...week), work('2027-01-05', '07:00', '17:00')], [off('vacation', '2027-01-04', '2027-01-08')]).balance.difference, 120);
  // W trakcie miesiąca: do wczoraj, a dziś dopiero po wyjściu. Zapomniane wyjście czeka na uzupełnienie i nie zaniża wyniku.
  const until = (date) => all.filter((item) => item.work_date <= date);
  assert.deepEqual([balanceOf(until('2027-01-11'), [], { at: ['2027-01-12', '10:00'] }).balance.norm / 60, balanceOf(until('2027-01-12'), [], { at: ['2027-01-12', '15:30'] }).balance.norm / 60], [40, 48]);
  const running = [...until('2027-01-11'), work('2027-01-12', '07:00', null, { start_source: 'card' })];
  assert.deepEqual(totals(balanceOf(running, [], { at: ['2027-01-12', '10:00'] })), [40, 0, 0]);
  assert.equal(balanceText(balanceOf(running, [], { at: ['2027-01-12', '10:00'] }).balance), 'Norma 40 h (01.01–12.01), bez nadgodzin');
  const forgotten = balanceOf([...without('2027-01-13'), work('2027-01-13', '07:00', null, { start_source: 'card' })], []);
  assert.deepEqual([...totals(forgotten), forgotten.missing], [144, 0, 0, 1]);
  // Nowy pracownik nie ma zaległości sprzed pierwszego dnia, a po oddaniu breloka norma się kończy.
  assert.deepEqual(totals(balanceOf(all.filter((item) => item.work_date >= '2027-01-18'), [], { person: { ...jan27, since: '2027-01-18' } })), [80, 0, 0]);
  assert.deepEqual(totals(balanceOf(until('2027-01-15'), [], { person: { ...jan27, cards: [] } })), [72, 0, 0]);
  assert.equal(balanceOf(all, [], { person: { ...jan27, role: 'Administrator' } }).balance, null, 'właściciel nie ma normy');
  assert.equal(balanceOf([], [], { person: { ...jan27, since: null } }).balance, null);
  assert.equal(balanceOf([], [off('vacation', '2027-03-01', '2027-03-05')], { month: '2027-03' }).balance, null, 'zaplanowany urlop nie jest jeszcze rozliczany');
  // Święto w sobotę: norma o 8 godzin niższa; dzień odebrany za nie bilansuje się do zera. L4 na cały miesiąc nie robi nadgodzin.
  const may = [];
  for (let date = '2027-05-01'; date <= '2027-05-31'; date = shiftDate(date, 1)) if (countWorkdays(date, date) && date !== '2027-05-28') may.push(work(date));
  const june = { month: '2027-05', at: ['2027-06-01', '12:00'] };
  assert.deepEqual(totals(balanceOf(may, [off('time_off', '2027-05-28', '2027-05-28')], june)), [144, 0, 0]);
  assert.deepEqual(totals(balanceOf([], [off('sick', '2027-05-01', '2027-05-31')], june)), [0, 0, 0]);
  // „Dziś”: osoba na urlopie i dzień świąteczny nie są „do odbicia”.
  const todayOf = (date, absences = []) => buildToday({ people: [jan27], entries: [], absences }, new Date(at(date, '09:00')).getTime());
  assert.deepEqual([todayOf('2027-01-05').rows[0].state, todayOf('2027-01-05').expected], ['none', 1]);
  assert.deepEqual([todayOf('2027-01-05', [off('sick', '2027-01-04', '2027-01-08')]).rows[0].state, todayOf('2027-01-05', [off('sick', '2027-01-04', '2027-01-08')]).expected], ['off', 0]);
  assert.deepEqual([todayOf('2027-01-06').rows[0].state, todayOf('2027-01-06').holiday, todayOf('2027-01-09').rows[0].state], ['free', 'Trzech Króli', 'free']);
  // Wydruk: święta, wolne, norma i różnica; opis innej nieobecności jest zabezpieczony.
  const paper = buildMonthPrintHtml(buildMonth({ people: [jan27], entries: without('2027-01-04', '2027-01-05', '2027-01-07'), absences: [off('vacation', '2027-01-04', '2027-01-05'), off('other', '2027-01-07', '2027-01-07', { note: 'Szkolenie <b>' })] }, '2027-01', new Date(at('2027-02-01', '12:00')).getTime()));
  for (const text of ['<td>Urlop</td>', '<td>Szkolenie &lt;b&gt;</td>', '<span>święto</span>', '<th scope="row">Norma</th><td>128 h</td>', '<th scope="row">Różnica</th><td>0 h</td>', 'Urlop: 2 dni, Szkolenie &lt;b&gt;: 1 dzień', 'Norma miesiąca: 152 h (19 dni po 8 h). Święta: 01.01 Nowy Rok, 06.01 Trzech Króli.']) assert.ok(paper.includes(text), text);
  assert.doesNotMatch(paper, /późnieni|bez wpisu/i);
}

// ---------- 15.70: godziny osoby, której nie ma już na liście (odebrany dostęp, zdjęta z listy, usunięte konto), nie znikają ----------
{
  const gone = [entry('g1', 'dawny', '2026-12-22', '07:00', '15:00', card), entry('g2', null, '2026-12-23', '07:00', '15:00', { ...card, person_name: 'Bez Konta' }), entry('g3', 'jan', '2026-12-23', '07:00', '15:00', card)];
  gone[0].person_name = 'Dawny Pracownik';
  const report = buildMonth({ people: [{ id: 'jan', name: 'Jan', role: 'Pracownik', cards: [{ id: 'c' }] }], entries: gone, absences: [] }, '2026-12', now);
  assert.deepEqual(report.people.map((row) => [row.person.name, row.minutes, Boolean(row.person.removed)]), [['Bez Konta', 480, true], ['Dawny Pracownik', 480, true], ['Jan', 480, false]]);
  // Ta sama osoba dodana od nowa pod tym samym nazwiskiem nie przejmuje starych godzin po cichu.
  const again = buildMonth({ people: [{ id: 'nowy', name: 'Dawny Pracownik', role: 'Pracownik', cards: [] }], entries: gone.slice(0, 1), absences: [] }, '2026-12', now);
  assert.deepEqual(again.people.map((row) => [row.minutes, Boolean(row.person.removed)]), [[480, true]], 'nowa osoba bez breloka i godzin pojawi się z pierwszym wpisem (15.80)');
}

// ---------- 15.69: limit urlopu ----------
{
  const people = [{ id: 'jan', name: 'Jan', role: 'Pracownik' }, { id: 'ewa', name: 'Ewa', role: 'Pracownik' }, { id: 'szef', name: 'Szef', role: 'Administrator' }];
  const off = (person, kind, date_from, date_to) => ({ id: `${person}-${date_from}`, profile_id: person, person_name: person, kind, date_from, date_to, note: '' });
  const leave = { year: 2027, limits: [{ profile_id: 'jan', year: 2027, carried: 3, days: 26 }, { profile_id: 'ewa', year: 2026, carried: 2, days: 20 }],
    absences: [off('ewa', 'vacation', '2026-07-06', '2026-07-17'), off('ewa', 'vacation', '2026-12-28', '2027-01-05'), off('jan', 'vacation', '2027-01-04', '2027-01-08'), off('jan', 'sick', '2027-02-01', '2027-02-05'), off('jan', 'time_off', '2027-02-08', '2027-02-08'), off('jan', 'vacation', '2027-07-12', '2027-07-23')] };
  const view = (when) => buildLeave(people, leave, new Date(at(when, '12:00')).getTime());
  const [ewa, jan] = view('2027-01-05'); // alfabetycznie
  assert.equal(view('2027-01-05').length, 2, 'właściciel nie ma limitu urlopu');
  assert.deepEqual([jan.left, jan.taken, jan.planned, jan.overdue], [29 - 4 - 10, 2, 12, 0], 'L4 i odbiór wolnego nie zmniejszają urlopu; święto w środku też nie');
  assert.deepEqual([view('2027-12-31')[1].taken, view('2027-12-31')[1].planned, view('2027-12-31')[1].left], [14, 0, 15]);
  // Urlop na przełomie roku dzieli się między lata: 28–31.12 to 2026, 4–5.01 to 2027 (1.01 święto, 2–3.01 weekend).
  assert.deepEqual([ewa.limit, ewa.left, ewa.taken + ewa.planned], [null, null, 2]);
  assert.deepEqual(ewa.suggested, { carried: 22 - 10 - 4, days: 20 }, 'podpowiedź: ile przeszło z poprzedniego roku');
  const fresh = buildLeave(people, { year: 2027, limits: [{ profile_id: 'jan', year: 2027, carried: 3, days: 2 }], absences: [off('jan', 'vacation', '2027-01-04', '2027-01-04')] }, now)[1];
  assert.deepEqual([fresh.overdue, fresh.left, fresh.suggested.carried], [2, 4, null], 'zaległe dni schodzą pierwsze');
  assert.equal(buildLeave(people, { year: 2027, limits: [{ profile_id: 'jan', year: 2027, carried: 0, days: 2 }], absences: [off('jan', 'vacation', '2027-01-11', '2027-01-15')] }, now)[1].left, -3, 'przekroczenie widać, nie znika');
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
assert.equal(describePunch({ outcome: 'end', name: 'Jan', at: '2026-12-28T14:32:00Z', day_minutes: 514 }).note, 'Dziś przepracowane: 8 h 34 min');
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

// ---------- 15.80: podpowiedzi o pomyłkach, puste kolumny i karta pracownika ----------
{
  const team = [
    { id: 'jan', name: 'Jan', role: 'Pracownik', since: '2027-01-04', cards: [{ id: 'c1' }] }, { id: 'ewa', name: 'Ewa', role: 'Pracownik', since: '2027-01-04', cards: [{ id: 'c2' }] },
    { id: 'szef', name: 'Szef', role: 'Administrator', since: '2027-01-04', cards: [{ id: 'c3' }] }, { id: 'ola', name: 'Ola Odeszła', role: 'Pracownik', since: '2026-12-01', cards: [] },
    { id: 'nowy', name: 'Nowy', role: 'Pracownik', since: null, cards: [] },
  ];
  const view = (date, time, entries, extra = {}) => buildToday({ people: team, entries, absences: [], ...extra }, new Date(at(date, time)).getTime());
  const rowOf = (report, name) => report.rows.find((row) => row.person.name === name);
  // Lista: bez szefa i osoby, która odeszła; nowy pracownik bez breloka zostaje. Szef pojawia się dopiero ze swoim odbiciem.
  assert.deepEqual(view('2027-01-05', '07:10', []).rows.map((row) => row.person.name), ['Ewa', 'Jan', 'Nowy']);
  assert.deepEqual([view('2027-01-05', '07:10', []).expected, view('2027-01-05', '08:00', [entry('s', 'szef', '2027-01-05', '07:40', null, card)]).rows.map((row) => row.person.name)], [2, ['Ewa', 'Jan', 'Nowy', 'Szef']]);
  // Nikt się nie odbił: od 7:30 w dzień roboczy, gdy iPad się łączy.
  const silent = { server_time: at('2027-01-05', '08:00'), devices: [{ name: 'iPad', created_at: at('2027-01-04', '07:00'), last_seen_at: at('2027-01-05', '06:00') }] };
  assert.deepEqual([view('2027-01-05', '07:29', []), view('2027-01-05', '07:30', []), view('2027-01-05', '08:00', [entry('a', 'jan', '2027-01-05', '06:58', null, card)]), view('2027-01-06', '08:00', []), view('2027-01-09', '08:00', []), view('2027-01-05', '08:00', [], silent)].map((report) => report.nobodyYet),
    [false, true, false, false, false, false], 'przed 7:30, po 7:30, ktoś jest, święto, sobota, iPad milczy (osobne ostrzeżenie)');
  const off = (id) => ({ id, profile_id: id, person_name: id, kind: 'vacation', date_from: '2027-01-05', date_to: '2027-01-05', note: '' });
  assert.equal(view('2027-01-05', '08:00', [], { absences: [off('jan'), off('ewa')] }).nobodyYet, false, 'wszyscy na urlopie');
  // Zapomniane rano: podpowiedź zamiast samej późnej godziny; po poprawce znika.
  const evening = rowOf(view('2027-01-05', '16:00', [entry('e', 'jan', '2027-01-05', '15:32', null, card)]), 'Jan');
  assert.equal(evening.entries[0].noMorning, true);
  const flags = (date, from, extra = card) => { const row = buildMonth({ people: team, entries: [entry('e', 'jan', date, from, '18:00', extra)], absences: [] }, '2027-01', new Date(at('2027-02-01', '12:00')).getTime()).people.find((item) => item.person.id === 'jan'); return row.days[0].entries[0].noMorning; };
  assert.deepEqual([flags('2027-01-05', '11:59'), flags('2027-01-05', '12:00'), flags('2027-01-05', '15:32', { start_source: 'admin', end_source: 'card' }), flags('2027-01-09', '13:00')], [false, true, false, false], 'rano, od południa, wpisane ręcznie, sobota');
  const second = buildMonth({ people: team, entries: [entry('e1', 'jan', '2027-01-05', '07:20', '11:00', card), entry('e2', 'jan', '2027-01-05', '13:00', '16:00', card)], absences: [] }, '2027-01', now).people.find((row) => row.person.id === 'jan').days[0];
  assert.deepEqual(second.entries.map((item) => item.noMorning), [false, false], 'tylko pierwsze wejście dnia');
  // Pomyłkowy koniec: godzina późniejszego przyłożenia z bazy.
  const mistake = rowOf(view('2027-01-05', '16:00', [entry('e', 'jan', '2027-01-05', '06:58', '11:00', { ...card, again: at('2027-01-05', '15:32') })]), 'Jan').entries[0];
  assert.deepEqual([mistake.againTime, mistake.to], ['15:32', '11:00']);
  // Miesiąc i wydruki: bez pustych kolumn szefa, osoby, która odeszła, i nowego bez godzin.
  const january = buildMonth({ people: team, entries: [entry('e', 'jan', '2027-01-05', '14:00', '23:30', card), entry('f', 'jan', '2027-01-09', '05:00', '09:00', card), entry('g', 'jan', '2027-01-11', '21:00', '07:00', card)].map((item) => (item.id === 'g' ? { ...item, ended_at: at('2027-01-12', '07:00') } : item)), absences: [] }, '2027-01', new Date(at('2027-02-01', '12:00')).getTime());
  assert.deepEqual(january.people.map((row) => row.person.name), ['Ewa', 'Jan']);
  const own = january.people[1];
  assert.deepEqual(own.days.map((day) => [day.minutes, extraMinutes(day), day.entries.reduce((sum, item) => sum + nightMinutes(item), 0)]), [[570, 90, 90], [240, 240, 60], [600, 120, 480]], 'po południu do 23:30, sobota od 5:00, cała noc');
  assert.equal(nightMinutes({ ...entry('z', 'jan', '2027-03-27', '21:00', null, card), ended_at: at('2027-03-28', '07:00') }), 7 * 60, 'noc zmiany czasu');
  assert.equal(nightMinutes(entry('o', 'jan', '2027-01-05', '22:00', null, card)), 0, 'bez wyjścia nie liczymy');
  const cards = buildCardsPrintHtml(january, [{ ...own, person: { ...own.person, name: 'Jan <b>' } }], now);
  for (const text of ['<h2>Jan &lt;b&gt;</h2>', 'Karta ewidencji czasu pracy: styczeń 2027', '<td>14:00–23:30</td><td>9 h 30 min</td><td>1 h 30 min</td><td>1 h 30 min</td>', '<td>23 h 30 min</td><td>7 h 30 min</td><td>10 h 30 min</td>', 'Trzech Króli', 'W nocy: 22:00–6:00.', '<td>bez wpisu</td>']) assert.ok(cards.includes(text), text);
  assert.doesNotMatch(cards, /Ewa|<script|późnieni/i, 'na karcie tylko jedna osoba i bez spóźnień');
  assert.equal(buildCardsPrintHtml(january).match(/<section>/g).length, 2);
  // iPad: zapomniane rano mówi, co zrobić, zamiast „Dzień dobry”.
  assert.deepEqual(describePunch({ outcome: 'start', name: 'Jan', at: '2027-01-05T14:32:00Z', no_morning: true }), { tone: 'saved', title: 'Jan, nie było odbicia rano', big: 'Zapisane 15:32', note: 'Zgłoś to szefowi.' });
  assert.deepEqual(describePunch({ outcome: 'repeat', name: 'Jan', at: '2027-01-05T14:32:00Z', previous: 'start', early: true, no_morning: true }), { tone: 'repeat', title: 'Jan', big: 'Już zapisane 15:32', note: 'Nie było odbicia rano. Zgłoś to szefowi.' });
  // Urlopy: kto odszedł, zostaje tylko w roku, w którym ma limit albo wolne.
  const leave = (year, limits) => buildLeave(team, { year, limits, absences: [] }, now).map((row) => row.person.name);
  assert.deepEqual([leave(2027, []), leave(2027, [{ profile_id: 'ola', year: 2027, carried: 0, days: 20 }])], [['Ewa', 'Jan', 'Nowy'], ['Ewa', 'Jan', 'Nowy', 'Ola Odeszła']]);
}
// Nigdy kamera ani rozpoznawanie twarzy (UODO: danych biometrycznych nie wolno używać do ewidencji czasu pracy).
for (const file of ['src/time-clock/TimeClockPage.jsx', 'src/time-clock/time-clock-api.js', 'src/modules/work-time.js']) assert.doesNotMatch(read(file), /getUserMedia|FaceDetector|mediaDevices/, file);
assert.doesNotMatch(read('src/modules/work-time.js') + read('src/components/work-time/WorkTimePanel.jsx'), /ClosePunch|prawie jednocześnie/, '15.80: zwykła kolejka rano to nie podejrzenie — zostały zdjęcia');

// ---------- 15.63: iPad mini podaje się za telefon ----------
assert.equal(isIpadUserAgent('Mozilla/5.0 (iPad; CPU OS 15_8_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'), true);
assert.equal(isIpadUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'), false);
assert.equal(isIpadUserAgent(undefined), false);
assert.match(read('src/main.jsx'), /if \(isIpadUserAgent\(userAgent\)\) return widthLooksMobile\s+return widthLooksMobile \|\| phoneUserAgent \|\| iPhoneLike/, 'iPad nie dostaje układu telefonu; iPhone bez zmian');
assert.match(read('src/App.jsx'), /if \(isAdmin && isIpadUserAgent\(navigator\.userAgent\)\) \{\s+return \(/, '15.64: na iPadzie tylko rejestrator');
for (const file of ['TimeClockSetup.jsx', 'start-time-clock.js']) assert.doesNotMatch(read(`src/time-clock/${file}`), /password|signIn/, file);
// ---------- 15.81: awaryjny PIN jest w bazie drugim numerem osoby i nie myli się z prawdziwym brelokiem ----------
for (let number = 0; number < 10_000; number += 1) {
  const pin = String(number).padStart(4, '0');
  const uid = pinToCard(pin);
  assert.ok(isCard(uid) && normalizeCard(uid) === uid, `baza i serwer przyjmą ${uid}`);
  assert.equal(pinFromTail(uid.slice(-4)), pin);
}
for (const tail of ['0780', 'AB12', 'FFFF', 'CD34', '', null, 'GHI', 'GHIJK']) assert.equal(pinFromTail(tail), '', `brelok …${tail} to nie PIN`);
const draws = [1234, 7777, 4321, 7890, 5207, 5208, 2507, 9031];
assert.equal(newPin(['5207'], () => draws.shift()), '9031', 'bez łatwych, zajętych i podobnych PIN-ów');
for (const [left, right, near] of [['1985', '1985', true], ['1985', '1986', true], ['1985', '2985', true], ['1985', '9185', true], ['1985', '1958', true], ['1985', '5981', false], ['1985', '1976', false], ['1212', '2121', false]]) assert.equal(similarPins(left, right), near, `${left} i ${right}`);
assert.match(newPin(), /^\d{4}$/);
assert.equal(describePunch({ outcome: 'unknown', at: '2026-12-28T06:00:00Z', card_tail: 'HJLN' }).title, 'Ten PIN już nie działa');
assert.equal(describePunch({ outcome: 'unknown', at: '2026-12-28T06:00:00Z', card_tail: '0780' }).title, 'Nieznany brelok');

// ---------- 15.84: zapomniane wyjście z poprzedniego dnia ----------
{
  const start = (at, missing_end, more = {}) => describePunch({ outcome: 'start', name: 'Jan', at, missing_end, ...more });
  assert.deepEqual(start('2027-01-05T05:58:00Z', '2027-01-04'), { tone: 'start', title: 'Dzień dobry, Jan', big: 'Start 6:58', note: 'Wczoraj brak wyjścia. Zgłoś to szefowi.' });
  assert.equal(start('2027-01-11T05:58:00Z', '2027-01-08').note, 'Brak wyjścia 08.01. Zgłoś to szefowi.', 'w poniedziałek o piątku');
  assert.equal(start('2027-03-29T04:58:00Z', '2027-03-28').note, 'Wczoraj brak wyjścia. Zgłoś to szefowi.', 'zmiana czasu');
  assert.equal(start('2027-01-05T14:58:00Z', '2027-01-04', { no_morning: true }).note, 'Wczoraj brak wyjścia. Zgłoś to szefowi.');
  assert.equal(start('2027-01-05T05:58:00Z').note, '');
}

console.log('smoke-work-time-v1562: OK');
