// WAWIS 15.55 — reguły bazy przy dodawaniu klienta i urządzenia, wspólne dla obu atrap (komputer i telefon).
// Jak na produkcji: wyzwalacz enforce_contractors_contact_duplicates (nazwa, e-mail, telefon, NIP; tylko nowy wpis)
// oraz unikalny numer seryjny i klucz urządzenia (devices_serial_number_key, devices_pkey).
const text = (value) => String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
function phone(value) {
  const digits = String(value ?? '').replace(/\D+/g, '');
  if (!digits) return '';
  return /^\d{9}$/.test(digits) ? `48${digits}` : digits.replace(/^00/, '');
}

export function mockContractorDuplicateError(store, payload = {}) {
  if (payload.p_id) return null;
  const rows = store.contractors || [];
  const field = [
    ['nazwa', text(payload.p_company_name), (row) => text(row.company_name)],
    ['email', text(payload.p_email), (row) => text(row.email)],
    ['telefon', phone(payload.p_phone), (row) => phone(row.phone)],
    ['NIP', String(payload.p_nip ?? '').replace(/\D+/g, ''), (row) => String(row.nip ?? '').replace(/\D+/g, '')],
  ].find(([, value, of]) => value && rows.some((row) => of(row) === value));
  return field ? { code: '23505', message: `Kontrahent już istnieje w bazie — duplikat po polu: ${field[0]}.` } : null;
}

export function mockDeviceUniqueError(store, rows = []) {
  const devices = store.devices || [];
  const conflict = (name) => ({ code: '23505', message: `duplicate key value violates unique constraint "${name}"` });
  for (const row of rows) {
    if (row.id && devices.some((item) => String(item.id) === String(row.id))) return conflict('devices_pkey');
    const serial = String(row.serial_number ?? '').trim().toLowerCase();
    if (serial && devices.some((item) => String(item.serial_number ?? '').trim().toLowerCase() === serial)) return conflict('devices_serial_number_key');
  }
  return null;
}
