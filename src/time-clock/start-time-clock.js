// WAWIS 15.63 — uruchomienie rejestratora na tym urządzeniu: nowy klucz w bazie, zapis na iPadzie, wylogowanie, ekran odbijania.
import { createWorkTimeDevice, revokeWorkTimeDevice } from '../modules/work-time.js';
import { saveTimeClockDevice } from './time-clock-device.js';

export async function startTimeClock({ supabase, onLogout, storage = window.localStorage, open = () => window.location.replace('/') }) {
  const device = await createWorkTimeDevice({ supabase, name: 'iPad przy wejściu' });
  try {
    saveTimeClockDevice(storage, device);
  } catch {
    // Klucza nie dało się zapisać na iPadzie — od razu unieważniamy go w bazie.
    await revokeWorkTimeDevice({ supabase, deviceId: device.id }).catch(() => {});
    throw new Error('Ta przeglądarka nie pozwala zapisać danych. Wyłącz kartę prywatną i spróbuj ponownie.');
  }
  // Na iPadzie nie zostaje konto administratora: najpierw wylogowanie, potem ekran odbijania.
  try { await onLogout?.(); } finally { open(); }
}
