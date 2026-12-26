// WAWIS 15.56 — atrapa admin_set_device_sms_plan_v1556 (wspólna dla komputera i telefonu); zgodność z prawdziwą funkcją
// sprawdza scripts/smoke-device-sms-plan-v1556.mjs.
const text = (value) => String(value ?? '').trim();
const PENDING = ['pending_approval', 'not_sent', 'error'];
function validPhone(value) {
  const raw = text(value);
  if (!raw || !/^[0-9+()\s.-]+$/.test(raw)) return false;
  const digits = raw.replace(/\D/g, '');
  return digits.length === 9 || (digits.length === 11 && digits.startsWith('48')) || (digits.length === 13 && digits.startsWith('0048'));
}
const warsawToday = (now) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date(now));
function yearBefore(key) {
  const [year, month, day] = key.split('-').map(Number);
  return `${year - 1}-${String(month).padStart(2, '0')}-${String(month === 2 && day === 29 ? 28 : day).padStart(2, '0')}`;
}

export function mockSetDeviceSmsPlan({ store, payload = {}, isAdmin, now = new Date().toISOString() }) {
  const fail = (message, code = '22023') => ({ data: null, error: { message, code } });
  if (!isAdmin) return fail('Tylko administrator może ustawiać przypomnienia SMS.', '42501');
  const device = (store.devices || []).find((item) => String(item.id) === String(payload.p_device_id));
  if (!device) return fail('Nie znaleziono urządzenia.', 'P0002');
  if (device.source_kind !== 'manual' || text(device.source_job_id)) return fail('Ten wybór dotyczy tylko urządzeń, których nie montowała firma.');
  const years = Number(payload.p_years) || 0;
  const base = payload.p_last_service || null;
  if (years) {
    const today = warsawToday(now);
    if (years < 1 || years > 10) return fail('Wybierz od 1 do 10 lat.');
    if (!base) return fail('Podaj datę ostatniego serwisu.');
    if (base > today || base < yearBefore(today)) return fail('Data ostatniego serwisu musi być z ostatnich 12 miesięcy.');
    const client = (store.contractors || []).find((item) => String(item.id) === String(device.contractor_id));
    if (!client || !validPhone(client.phone)) return fail('Klient nie ma prawidłowego polskiego numeru telefonu.');
  }
  const logs = (store.sms_log || []).filter((log) => String(log.device_id || '') === String(device.id) && log.sms_type === 'service_reminder');
  const sameBase = Boolean(years) && (device.sms_plan_base_date || null) === base;
  logs.forEach((log) => {
    if (!PENDING.includes(text(log.status).toLowerCase()) || log.provider_message_id || log.sent_at || log.delivered_at) return;
    if (sameBase && !(log.reminder_cycle > device.sms_plan_first_cycle + years - 1)) return;
    Object.assign(log, { status: 'deleted', reminder_group_primary: false, error_message: 'Zmieniono przypomnienia SMS tego urządzenia.' });
  });
  if (!years) {
    Object.assign(device, { sms_consent: false, sms_reminder_enabled: false, sms_plan_base_date: null, sms_plan_first_cycle: null, sms_plan_years: null });
    return { data: { enabled: false }, error: null };
  }
  const first = sameBase ? device.sms_plan_first_cycle : Math.max(0, ...logs.map((log) => Number(log.reminder_cycle) || 0)) + 1;
  Object.assign(device, { sms_consent: true, sms_reminder_enabled: true, sms_plan_base_date: base, sms_plan_first_cycle: first, sms_plan_years: years });
  return { data: { enabled: true, base_date: base, first_cycle: first, years }, error: null };
}
