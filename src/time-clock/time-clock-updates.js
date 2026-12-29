// WAWIS 15.66 — aktualizacje iPada przy wejściu. Zwykłe wydania WAWIS go nie ruszają; przeładowuje się tylko przy nowym
// numerze rejestratora. Trwające odbicie wstrzymuje przeładowanie (blockUpdateReload w TimeClockPage).
import { requestUpdateReload } from '../modules/update-reload-guard.js';
import { TIME_CLOCK_VERSION } from './time-clock-version.js';

const CHECK_MS = 30 * 60_000;
const REPEAT_MS = 15 * 60_000; // ten sam numer nie przeładowuje w kółko, gdyby strona przyszła jeszcze ze starej kopii
const MARKER_KEY = 'wawis-time-clock-reload-v1566';

export async function checkTimeClockVersion({ fetchImpl = fetch, storage = window.sessionStorage, reload = requestUpdateReload, now = Date.now() } = {}) {
  let live = '';
  try {
    const response = await fetchImpl(`/time-clock-version.json?check=${now}`, { cache: 'no-store' });
    if (!response.ok) return false;
    live = String((await response.json())?.version || '').trim();
  } catch {
    return false; // bez internetu albo przy błędzie iPad pracuje dalej na tym, co ma
  }
  if (!/^\d{1,6}$/.test(live) || live === TIME_CLOCK_VERSION) return false;
  try {
    const marker = JSON.parse(storage.getItem(MARKER_KEY) || 'null');
    if (marker?.version === live && now - Number(marker.at || 0) < REPEAT_MS) return false;
    storage.setItem(MARKER_KEY, JSON.stringify({ version: live, at: now }));
  } catch { return false; }
  reload(`time-clock:${live}`, { delayMs: 150 });
  return true;
}

export function installTimeClockUpdates() {
  const check = () => { if (document.visibilityState !== 'hidden') void checkTimeClockVersion(); };
  setInterval(check, CHECK_MS);
  window.addEventListener('online', check);
  window.addEventListener('pageshow', check);
  document.addEventListener('visibilitychange', check);
  setTimeout(check, 2000);
}
