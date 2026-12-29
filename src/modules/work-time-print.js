// WAWIS 15.62 — wydruk miesiąca dla księgowej. Osobny dokument w ukrytej ramce: zawsze jasny, bez menu aplikacji i bez
// spóźnień (te widzi tylko administrator na ekranie). Nie otwiera nowego okna, więc nie zatrzyma go blokada reklam.
import { COUNT_NOTE, dayName, formatMinutes, monthLabel, monthRange, shiftDate, showDate, showTime, warsawParts } from './work-time.js';

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

export function buildMonthPrintHtml(report, now = Date.now()) {
  const { from, to } = monthRange(report.month);
  const rows = [];
  let corrected = false;
  for (let date = from; date <= to; date = shiftDate(date, 1)) {
    const weekend = [0, 6].includes(new Date(`${date}T12:00:00Z`).getUTCDay());
    const cells = report.people.map((row) => {
      const day = row.days.find((item) => item.date === date);
      if (!day) return '<td></td>';
      const times = day.entries.map((entry) => {
        if (entry.corrected) corrected = true;
        return `${showTime(entry.from)}–${entry.to ? showTime(entry.to) : entry.open ? 'w pracy' : 'brak wyjścia'}${entry.nextDay ? ' (nast. dnia)' : ''}${entry.corrected ? ' *' : ''}`;
      }).join(', ');
      return `<td>${escapeHtml(times)}${day.minutes ? ` <span>${formatMinutes(day.minutes)}</span>` : ''}</td>`;
    });
    rows.push(`<tr${weekend ? ' class="weekend"' : ''}><th scope="row">${Number(date.slice(8))} <span>${dayName(date).slice(0, 3)}.</span></th>${cells.join('')}</tr>`);
  }
  const title = `Ewidencja czasu pracy: ${monthLabel(report.month)}`;
  return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>
@page { size: A4 ${report.people.length > 5 ? 'landscape' : 'portrait'}; margin: 10mm; }
body { margin: 0; font: 9pt/1.25 Arial, sans-serif; color: black; background: white; }
h1 { margin: 0 0 3mm; font-size: 13pt; }
table { width: 100%; border-collapse: collapse; table-layout: fixed; }
th, td { border: 1px solid gray; padding: .9mm 1.5mm; text-align: left; vertical-align: middle; font-variant-numeric: tabular-nums; }
th:first-child { width: 15mm; white-space: nowrap; }
tr { break-inside: avoid; }
.weekend th, .weekend td { background: whitesmoke; }
span { font-weight: normal; font-size: 8pt; color: dimgray; white-space: nowrap; }
tfoot td, tfoot th { padding: 1.6mm 1.5mm; font-weight: bold; }
p { margin: 2mm 0 0; font-size: 8pt; }
</style></head><body><h1>${escapeHtml(title)}</h1><table><thead><tr><th scope="col">Dzień</th>${report.people.map((row) => `<th scope="col">${escapeHtml(row.person.name)}</th>`).join('')}</tr></thead>
<tbody>${rows.join('')}</tbody><tfoot><tr><th scope="row">Razem</th>${report.people.map((row) => `<td>${formatMinutes(row.minutes)} <span>${row.days.length} ${row.days.length === 1 ? 'dzień' : 'dni'}${row.missing ? `, brak wyjścia: ${row.missing}` : ''}</span></td>`).join('')}</tr></tfoot></table>
<p>Godziny według odbić. ${COUNT_NOTE.replace('liczymy', 'liczony')}${corrected ? ' * godziny poprawione ręcznie.' : ''} Wydrukowano ${showDate(warsawParts(new Date(now)).date)}.</p></body></html>`;
}

export function printMonth(report, doc = document) {
  doc.getElementById('work-time-print')?.remove();
  const frame = doc.createElement('iframe');
  frame.id = 'work-time-print';
  frame.title = 'Wydruk godzin';
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
  frame.addEventListener('load', () => { frame.contentWindow?.focus(); frame.contentWindow?.print(); }, { once: true });
  frame.srcdoc = buildMonthPrintHtml(report);
  doc.body.appendChild(frame);
}
