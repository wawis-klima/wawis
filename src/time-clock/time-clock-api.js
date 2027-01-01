// WAWIS 15.62 — rejestrator godzin na iPadzie: klucz urządzenia, kolejka odbić i czytnik działający jak klawiatura.
// iPad nie ma konta ani hasła. W pamięci trzyma tylko klucz, imiona do wyświetlenia i odbicia czekające na internet.
import { formatMinutes, showTime, warsawParts } from './time-clock-format.js';
import { QUEUE_STORAGE_KEY, STATE_STORAGE_KEY } from './time-clock-device.js';
import { pinFromTail } from './time-clock-pin.js';

const env = typeof import.meta !== 'undefined' && import.meta?.env ? import.meta.env : {};
const MOCK = String(env.VITE_SUPABASE_MODE || '').trim().toLowerCase() === 'mock' || String(env.VITE_SUPABASE_MOCK || '') === '1';
// W trybie testowym adres jest przechwytywany przez Playwright (nie wychodzi do internetu).
const BASE = MOCK ? 'https://mock-supabase.invalid' : String(env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
export const TIME_CLOCK_ENDPOINT = `${BASE}/functions/v1/time-clock`;

const parse = (text, fallback) => { try { return JSON.parse(text) ?? fallback; } catch { return fallback; } };
const readItem = (storage, key, fallback) => { try { return parse(storage?.getItem(key), fallback); } catch { return fallback; } };

export function readQueue(storage) {
  const queue = readItem(storage, QUEUE_STORAGE_KEY, []);
  return Array.isArray(queue) ? queue.filter((item) => item?.clientId && item?.card && item?.at) : [];
}
export function writeQueue(storage, queue) {
  if (queue.length) storage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
  else storage.removeItem(QUEUE_STORAGE_KEY);
}
export const readKioskState = (storage) => readItem(storage, STATE_STORAGE_KEY, null);
export const writeKioskState = (storage, state) => storage.setItem(STATE_STORAGE_KEY, JSON.stringify(state));

export class TimeClockError extends Error {
  constructor(message, { status = 0, retry = true } = {}) { super(message); this.status = status; this.retry = retry; }
}

export async function callTimeClock(body, { fetchImpl = fetch, timeoutMs = 8000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response;
  let payload = null;
  try {
    response = await fetchImpl(TIME_CLOCK_ENDPOINT, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'omit', cache: 'no-store', signal: controller.signal,
    });
    payload = await response.json().catch(() => null);
  } catch {
    throw new TimeClockError('Brak połączenia z internetem.');
  } finally {
    clearTimeout(timer);
  }
  if (response.ok && payload && !payload.error) return payload;
  // Tylko wyraźna odmowa serwera kończy próbę; wszystko inne (przerwa, strona błędu) zostaje w kolejce.
  throw new TimeClockError(payload?.error || 'Usługa chwilowo niedostępna.', { status: response.status, retry: payload?.retry !== false });
}

export async function cardHash(deviceId, card) {
  const bytes = new TextEncoder().encode(`${deviceId}:${card}`);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}
export const normalizeCard = (value) => String(value || '').replace(/[^0-9A-Za-z]/g, '').toUpperCase();
export const isCard = (value) => /^[0-9A-Z]{4,40}$/.test(value);

/** Składa numer z klawiszy czytnika. Kończy Enter/Tab albo krótka przerwa — część czytników nie wysyła Enter. */
export function createCardReader({ onCard, idleMs = 180, setTimer = setTimeout, clearTimer = clearTimeout }) {
  let buffer = '';
  let timer = null;
  const finish = () => {
    clearTimer(timer); timer = null;
    const card = normalizeCard(buffer); buffer = '';
    if (isCard(card)) onCard(card);
  };
  return {
    key(event) {
      if (event.ctrlKey || event.metaKey || event.altKey) return false;
      if (event.key === 'Enter' || event.key === 'Tab') { if (buffer) finish(); return true; }
      // Cyfry z kodu klawisza — niezależnie od układu klawiatury ustawionego w iPadzie.
      const digit = /^(?:Digit|Numpad)([0-9])$/.exec(event.code || '')?.[1];
      const character = digit ?? event.key;
      if (!/^[0-9A-Za-z]$/.test(character || '')) return false;
      buffer += character;
      clearTimer(timer); timer = setTimer(finish, idleMs);
      return true;
    },
    dispose() { clearTimer(timer); buffer = ''; },
  };
}

/** Wynik serwera (albo zapis bez internetu) → to, co pracownik widzi na ekranie. */
// 15.84: poprzedni dzień bez wyjścia. Pracownik dowiaduje się od razu rano, a nie dopiero przy liczeniu miesiąca.
function missingEndText(result) {
  if (!result.missing_end) return '';
  const yesterday = Date.parse(warsawParts(result.at)?.date) - Date.parse(result.missing_end) === 86_400_000;
  return yesterday ? 'Wczoraj brak wyjścia. ' : `Brak wyjścia ${result.missing_end.slice(8, 10)}.${result.missing_end.slice(5, 7)}. `;
}

export function describePunch(result) {
  const missing = missingEndText(result);
  const time = showTime(warsawParts(result.at)?.time);
  // 15.80: pierwsze odbicie w dzień powszedni dopiero od południa — zwykle ktoś zapomniał odbić się rano i właśnie wychodzi.
  if (result.no_morning) {
    return result.outcome === 'start' ? { tone: 'saved', title: `${result.name}, nie było odbicia rano`, big: `Zapisane ${time}`, note: `${missing}Zgłoś to szefowi.` }
      : { tone: 'repeat', title: result.name, big: `Już zapisane ${time}`, note: 'Nie było odbicia rano. Zgłoś to szefowi.' };
  }
  if (result.outcome === 'start') return { tone: 'start', title: `Dzień dobry, ${result.name}`, big: `Start ${time}`, note: missing && `${missing}Zgłoś to szefowi.` };
  if (result.outcome === 'end') {
    return { tone: 'end', title: `Do widzenia, ${result.name}`, big: `Koniec ${time}`, note: Number.isFinite(result.day_minutes) ? `Dziś przepracowane: ${formatMinutes(result.day_minutes)}` : '' };
  }
  if (result.outcome === 'repeat') return { tone: 'repeat', title: result.name, big: `Już odbite: ${result.previous === 'end' ? 'koniec' : 'start'} ${time}`, note: result.early ? 'Wychodzisz wcześniej? Zgłoś to szefowi.' : '' };
  if (result.outcome === 'covered') return { tone: 'repeat', title: result.name, big: `Zapisane ${time}`, note: '' };
  if (result.outcome === 'saved') return { tone: 'saved', title: result.name || 'Zapisano', big: `Zapisane ${time}`, note: 'Brak internetu. Odbicie wyśle się samo.' };
  if (pinFromTail(result.card_tail)) return { tone: 'unknown', title: 'Ten PIN już nie działa', big: 'Nie zapisano', note: 'Zgłoś się do szefa.' };
  return { tone: 'unknown', title: 'Nieznany brelok', big: result.card_tail ? `Numer …${result.card_tail}` : 'Spróbuj ponownie', note: 'Zgłoś się do szefa.' };
}
