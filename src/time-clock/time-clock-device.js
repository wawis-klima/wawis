// WAWIS 15.62 — klucz rejestratora zapisany na iPadzie. Osobny, mały plik: czyta go start aplikacji na każdym urządzeniu.
export const DEVICE_STORAGE_KEY = 'wawis-time-clock-device-v1562';
export const QUEUE_STORAGE_KEY = 'wawis-time-clock-queue-v1562';
export const STATE_STORAGE_KEY = 'wawis-time-clock-state-v1562';

export function readTimeClockDevice(storage) {
  let device = null;
  try { device = JSON.parse(storage?.getItem(DEVICE_STORAGE_KEY) || 'null'); } catch { device = null; }
  return device && /^[0-9a-f]{64}$/.test(String(device.key || '')) ? { key: device.key, name: String(device.name || '') } : null;
}
export function saveTimeClockDevice(storage, { key, name }) { storage.setItem(DEVICE_STORAGE_KEY, JSON.stringify({ key, name })); }
export function forgetTimeClockDevice(storage) { for (const key of [DEVICE_STORAGE_KEY, STATE_STORAGE_KEY, QUEUE_STORAGE_KEY]) storage.removeItem(key); }

/** 15.63: iPad mini podaje się stronom jak telefon („iPad … Mobile”); większe iPady podają się za komputer Mac i ich tu nie rozpoznajemy. */
export const isIpadUserAgent = (userAgent) => /iPad/i.test(String(userAgent || ''));
