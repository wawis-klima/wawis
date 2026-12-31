// WAWIS 15.62 — wydruk miesiąca dla księgowej. Osobny dokument w ukrytej ramce: zawsze jasny, bez menu aplikacji i bez
// spóźnień (te widzi tylko administrator na ekranie). Nie otwiera nowego okna, więc nie zatrzyma go blokada reklam.
// 15.80: karta ewidencji osobno dla każdego pracownika (§ 6 rozporządzenia o dokumentacji pracowniczej), a wspólna tabela to zestawienie.
import { COUNT_NOTE, NIGHT, NORM_NOTE, absenceTotals, dayName, extraMinutes, formatHours, formatMinutes, holidayName, holidaysText, monthLabel, monthRange, nightMinutes, shiftDate, showDate, showTime, warsawParts } from './work-time.js';

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const isWeekend = (date) => [0, 6].includes(new Date(`${date}T12:00:00Z`).getUTCDay());
const entryRange = (entry) => `${showTime(entry.from)}–${entry.to ? showTime(entry.to) : entry.open ? 'w pracy' : 'brak wyjścia'}${entry.nextDay ? ' (nast. dnia)' : ''}${entry.corrected ? ' *' : ''}`;
const isCorrected = (days) => days.some((day) => day.entries.some((entry) => entry.corrected));
const sign = (minutes) => (minutes > 0 ? `+${formatMinutes(minutes)}` : minutes < 0 ? `−${formatMinutes(-minutes)}` : '0 h');
const daysCount = (row) => `${row.days.length} ${row.days.length === 1 ? 'dzień' : 'dni'}${row.missing ? `, brak wyjścia: ${row.missing}` : ''}`;
// Przy niepełnym miesiącu widać, za jakie dni liczona jest norma.
const partial = (balance) => (balance.full ? '' : ` <span>${showDate(balance.from).slice(0, 5)}–${showDate(balance.to).slice(0, 5)}</span>`);
const printedOn = (now) => `Wydrukowano ${showDate(warsawParts(new Date(now)).date)}.`;
const countNote = (corrected) => `Godziny według odbić. ${COUNT_NOTE.replace('liczymy', 'liczony')}${corrected ? ' * godziny poprawione ręcznie.' : ''}`;
const dayHead = (date) => `<th scope="row">${Number(date.slice(8))} <span>${dayName(date).slice(0, 3)}.</span></th>`;
const absenceOn = (row, date) => (isWeekend(date) || holidayName(date) ? null : row.absences.find((item) => item.from <= date && item.to >= date));

const page = (title, css, body) => `<!doctype html><html lang="pl"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>
body { margin: 0; font: 9pt/1.25 Arial, sans-serif; color: black; background: white; }
h1 { margin: 0 0 3mm; font-size: 13pt; }
table { width: 100%; border-collapse: collapse; table-layout: fixed; }
th, td { border: 1px solid gray; padding: .9mm 1.5mm; text-align: left; vertical-align: middle; font-variant-numeric: tabular-nums; }
th:first-child { width: 15mm; white-space: nowrap; }
tr { break-inside: avoid; }
.weekend th, .weekend td { background: whitesmoke; }
span { font-weight: normal; font-size: 8pt; color: dimgray; white-space: nowrap; }
tfoot { display: table-row-group; }
tfoot td, tfoot th { padding: 1.1mm 1.5mm; font-weight: bold; }
p { margin: 2mm 0 0; font-size: 8pt; }
${css}</style></head><body>${body}</body></html>`;

/** Zestawienie: wszyscy w jednej tabeli. Do 4 osób pionowo, 5–7 poziomo i ciaśniej, żeby cały miesiąc był na jednej stronie. */
export function buildMonthPrintHtml(report, now = Date.now()) {
  const { from, to } = monthRange(report.month);
  const rows = [];
  for (let date = from; date <= to; date = shiftDate(date, 1)) {
    const holiday = holidayName(date);
    const cells = report.people.map((row) => {
      const day = row.days.find((item) => item.date === date);
      const absence = absenceOn(row, date);
      const off = absence ? escapeHtml(absence.label) : '';
      if (!day) return `<td>${off || (holiday ? '<span>święto</span>' : row.balance?.blank.includes(date) ? '<span>bez wpisu</span>' : '')}</td>`;
      return `<td>${escapeHtml(day.entries.map(entryRange).join(', '))}${day.minutes ? ` <span>${formatMinutes(day.minutes)}</span>` : ''}${off ? `, ${off}` : ''}</td>`;
    });
    rows.push(`<tr${isWeekend(date) || holiday ? ' class="weekend"' : ''}>${dayHead(date)}${cells.join('')}</tr>`);
  }
  // 15.69: norma, różnica i dni wolne każdej osoby.
  const summary = [
    ['Norma', (row) => (row.balance ? `${formatHours(row.balance.norm)}${partial(row.balance)}` : '')],
    ['Różnica', (row) => (row.balance ? sign(row.balance.difference) : '')],
    ['Wolne', (row) => escapeHtml(absenceTotals(row.absences).join(', '))],
  ].map(([label, cell]) => `<tr><th scope="row">${label}</th>${report.people.map((row) => `<td>${cell(row)}</td>`).join('')}</tr>`).join('');
  const title = `Zestawienie godzin: ${monthLabel(report.month)}`;
  const css = report.people.length > 4
    ? '@page { size: A4 landscape; margin: 8mm; }\nbody { line-height: 1.12; }\nh1 { margin-bottom: 2mm; }\nth, td { padding: .3mm 1.2mm; }\ntfoot td, tfoot th { padding: .4mm 1.2mm; }\np { margin-top: 1.2mm; }\n'
    : '@page { size: A4 portrait; margin: 10mm; }\n';
  return page(title, css, `<h1>${escapeHtml(title)}</h1><table><thead><tr><th scope="col">Dzień</th>${report.people.map((row) => `<th scope="col">${escapeHtml(row.person.name)}</th>`).join('')}</tr></thead>
<tbody>${rows.join('')}</tbody><tfoot><tr><th scope="row">Razem</th>${report.people.map((row) => `<td>${formatMinutes(row.minutes)} <span>${daysCount(row)}</span></td>`).join('')}</tr>${summary}</tfoot></table>
<p>Norma miesiąca: ${formatHours(report.norm.minutes)} (${report.norm.days} dni po 8 h).${report.norm.holidays.length ? ` Święta: ${escapeHtml(holidaysText(report.norm))}.` : ''} ${NORM_NOTE}</p>
<p>${countNote(report.people.some((row) => isCorrected(row.days)))} ${printedOn(now)}</p>`);
}

function cardSection(report, row, now) {
  const { from, to } = monthRange(report.month);
  const rows = [];
  let night = 0;
  let extra = 0;
  for (let date = from; date <= to; date = shiftDate(date, 1)) {
    const holiday = holidayName(date);
    const day = row.days.find((item) => item.date === date);
    const absence = absenceOn(row, date);
    const dayNight = day ? day.entries.reduce((sum, entry) => sum + nightMinutes(entry), 0) : 0;
    const dayExtra = day ? extraMinutes(day) : 0;
    night += dayNight;
    extra += dayExtra;
    const notes = [holiday, absence?.label || '', row.balance?.blank.includes(date) ? 'bez wpisu' : ''].filter(Boolean).join(', ');
    const time = (minutes) => (minutes ? formatMinutes(minutes) : '');
    rows.push(`<tr${isWeekend(date) || holiday ? ' class="weekend"' : ''}>${dayHead(date)}<td>${day ? escapeHtml(day.entries.map(entryRange).join(', ')) : ''}</td><td>${time(day?.minutes)}</td><td>${time(dayExtra)}</td><td>${time(dayNight)}</td><td>${escapeHtml(notes)}</td></tr>`);
  }
  const { balance } = row;
  const facts = [
    balance ? `Norma ${formatHours(balance.norm)}${partial(balance)}, różnica ${sign(balance.difference)}.` : '',
    row.absences.length ? `Dni wolne: ${escapeHtml(absenceTotals(row.absences).join(', '))}.` : '',
    balance?.blank.length ? `Dni robocze bez wpisu: ${balance.blank.length}.` : '',
  ].filter(Boolean).join(' ');
  return `<section><h1>Karta ewidencji czasu pracy: ${escapeHtml(monthLabel(report.month))}</h1><h2>${escapeHtml(row.person.name)}</h2>
<table><thead><tr><th scope="col">Dzień</th><th scope="col">Od–do</th><th scope="col">Czas pracy</th><th scope="col">Ponad 8 h</th><th scope="col">W nocy</th><th scope="col">Dni wolne i uwagi</th></tr></thead>
<tbody>${rows.join('')}</tbody><tfoot><tr><th scope="row">Razem</th><td>${daysCount(row)}</td><td>${formatMinutes(row.minutes)}</td><td>${formatMinutes(extra)}</td><td>${formatMinutes(night)}</td><td></td></tr></tfoot></table>
${facts ? `<p class="facts">${facts}</p>` : ''}
<p>„Ponad 8 h” to godziny ponad 8 w dniu roboczym, a w dzień wolny cały czas pracy. W nocy: ${showTime(NIGHT.from)}–${showTime(NIGHT.to)}. ${NORM_NOTE}</p>
<p>${countNote(isCorrected(row.days))} ${printedOn(now)}</p></section>`;
}

/** Karty: jedna osoba na stronę. Każdy pracownik może dostać swoją kartę bez godzin pozostałych. */
export function buildCardsPrintHtml(report, people = report.people, now = Date.now()) {
  return page(`Karty ewidencji: ${monthLabel(report.month)}`, `@page { size: A4 portrait; margin: 10mm; }
section + section { break-before: page; }
h1 { margin-bottom: 1mm; }
h2 { margin: 0 0 3mm; font-size: 12pt; }
th:nth-child(2) { width: 48mm; }
th:nth-child(3), th:nth-child(4), th:nth-child(5) { width: 25mm; }
.facts { font-size: 9pt; font-weight: bold; }
`, people.map((row) => cardSection(report, row, now)).join('\n'));
}

function printHtml(html, doc) {
  doc.getElementById('work-time-print')?.remove();
  const frame = doc.createElement('iframe');
  frame.id = 'work-time-print';
  frame.title = 'Wydruk godzin';
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
  frame.addEventListener('load', () => { frame.contentWindow?.focus(); frame.contentWindow?.print(); }, { once: true });
  frame.srcdoc = html;
  doc.body.appendChild(frame);
}
export const printMonth = (report, doc = document) => printHtml(buildMonthPrintHtml(report), doc);
export const printCards = (report, people = report.people, doc = document) => printHtml(buildCardsPrintHtml(report, people), doc);
