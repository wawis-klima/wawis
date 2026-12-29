// WAWIS 15.69 — dni ustawowo wolne od pracy w Polsce (ustawa z 18.01.1951 r.; Wigilia od 2025). Liczone, nie wpisane na sztywno,
// więc nie trzeba ich co roku uzupełniać. Zgodność z opublikowaną normą godzin na 2027 sprawdza smoke-work-time-v1562.
const pad = (value) => String(value).padStart(2, '0');
const FIXED = [['01-01', 'Nowy Rok'], ['01-06', 'Trzech Króli'], ['05-01', 'Święto Pracy'], ['05-03', 'Święto Konstytucji 3 Maja'], ['08-15', 'Wniebowzięcie NMP'],
  ['11-01', 'Wszystkich Świętych'], ['11-11', 'Święto Niepodległości'], ['12-24', 'Wigilia'], ['12-25', 'Boże Narodzenie'], ['12-26', 'Drugi dzień świąt']];
const cache = new Map();

/** Niedziela wielkanocna (algorytm gregoriański) jako chwila UTC w południe. */
function easterSunday(year) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const sum = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  return Date.UTC(year, Math.floor(sum / 31) - 1, (sum % 31) + 1, 12);
}

function holidaysOf(year) {
  if (!cache.has(year)) {
    const days = new Map(FIXED.filter(([day]) => day !== '12-24' || year >= 2025).map(([day, name]) => [`${year}-${day}`, name]));
    const easter = easterSunday(year);
    for (const [offset, name] of [[0, 'Wielkanoc'], [1, 'Poniedziałek Wielkanocny'], [49, 'Zielone Świątki'], [60, 'Boże Ciało']]) {
      const date = new Date(easter + offset * 86_400_000);
      days.set(`${year}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`, name);
    }
    cache.set(year, days);
  }
  return cache.get(year);
}

/** Nazwa święta dla daty RRRR-MM-DD albo pusty tekst. */
export const holidayName = (date) => holidaysOf(Number(String(date).slice(0, 4))).get(String(date)) || '';
