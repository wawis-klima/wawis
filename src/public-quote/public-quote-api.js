// WAWIS 15.07 — strona wyceny dla klienta: wywołania funkcji quote-public (bez logowania).
import { hasStoredWawisSession } from '../public-qr/public-qr-api.js';

const env = typeof import.meta !== 'undefined' && import.meta?.env ? import.meta.env : {};
const MOCK = String(env.VITE_SUPABASE_MODE || '').trim().toLowerCase() === 'mock' || String(env.VITE_SUPABASE_MOCK || '') === '1';
// W trybie testowym adres jest przechwytywany przez Playwright (nie wychodzi do internetu).
const BASE = MOCK ? 'https://mock-supabase.invalid' : String(env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
export const PUBLIC_QUOTE_ENDPOINT = `${BASE}/functions/v1/quote-public`;

/** Kod wyceny z adresu: ?w=<kod> (link z SMS-a / e-maila). */
export function readQuoteTokenFromLocation(location = typeof window !== 'undefined' ? window.location : null) {
  if (!location) return '';
  try {
    const token = new URLSearchParams(String(location.search || '')).get('w') || '';
    return /^[A-Za-z0-9_-]{32,64}$/.test(token) ? token : '';
  } catch {
    return '';
  }
}

/** Podgląd przez pracownika (sesja WAWIS na tym urządzeniu) — nie liczy się jako otwarcie przez klienta. */
export function isStaffPreview({ storage, session } = {}) {
  return hasStoredWawisSession(storage) || hasStoredWawisSession(session);
}

async function call(body, { fetchImpl = fetch, timeoutMs = 15000 } = {}) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const response = await fetchImpl(PUBLIC_QUOTE_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      credentials: 'omit',
      cache: 'no-store',
      signal: controller?.signal,
    });
    let payload = null;
    try { payload = await response.json(); } catch { payload = null; }
    if (!response.ok) {
      const error = new Error(payload?.error || 'Nie udało się połączyć. Spróbuj ponownie albo zadzwoń.');
      error.status = response.status;
      error.field = payload?.field || '';
      throw error;
    }
    return payload || {};
  } catch (error) {
    if (error?.name === 'AbortError' || !error?.status) {
      const wrapped = new Error(error?.status ? error.message : 'Brak połączenia z internetem. Spróbuj ponownie albo zadzwoń.');
      wrapped.status = error?.status || 0;
      wrapped.field = error?.field || '';
      throw wrapped;
    }
    throw error;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function fetchPublicQuote(token, { preview = false } = {}, options) {
  return call({ action: 'info', token, preview }, options);
}

export function acceptPublicQuote({ token, note = '', website = '' }, options) {
  return call({ action: 'accept', token, note, website }, options);
}

export function askPublicQuote({ token, text, phone = '', website = '' }, options) {
  return call({ action: 'question', token, text, phone, website }, options);
}
