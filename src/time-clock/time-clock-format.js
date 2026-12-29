// WAWIS 15.66 — czas polski i napisy wspólne dla ekranu iPada i „Godzin”. Plik należy do rejestratora: zmiana tutaj
// zmienia iPada przy wejściu, więc wymaga podniesienia TIME_CLOCK_VERSION (pilnuje smoke-time-clock-freeze-v1566).
const ZONE = 'Europe/Warsaw';
const MONTHS_OF = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
const DAYS = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];

const partsFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONE, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
});

export function warsawParts(value) {
  const date = value instanceof Date ? value : new Date(value ?? NaN);
  if (Number.isNaN(date.getTime())) return null;
  const parts = Object.fromEntries(partsFormat.formatToParts(date).map((part) => [part.type, part.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

export const showTime = (time) => String(time || '').replace(/^0/, '');
export const dayName = (date) => DAYS[new Date(`${date}T12:00:00Z`).getUTCDay()];
export const formatDayLabel = (date) => `${dayName(date)}, ${Number(date.slice(8, 10))} ${MONTHS_OF[Number(date.slice(5, 7)) - 1]}`;

export function formatMinutes(minutes) {
  const total = Math.max(0, Math.round(Number(minutes) || 0));
  return `${Math.floor(total / 60)} h ${String(total % 60).padStart(2, '0')} min`;
}
