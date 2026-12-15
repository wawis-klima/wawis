// WAWIS 15.15 — klienci ze zgodą na SMS bez prawidłowego numeru telefonu (kolejka po cichu ich pomija).
import { formatSmsDate, getReminderSchedule } from './sms.js';
import { getWarsawTodayIso, resolveReminderTarget } from './sms-ended.js';

function text(value) {
  return String(value || '').trim();
}

function isoDay(value) {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return 0;
  return Math.trunc(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / 86400000);
}

/** Polski numer → 48XXXXXXXXX albo '' (jak przy wysyłce SMS: private.normalize_sms_phone). */
export function normalizeSmsPhone(value) {
  const raw = text(value);
  if (!raw || !/^[0-9+()\s.-]+$/.test(raw)) return '';
  let digits = raw.replace(/\D+/g, '');
  if (digits.length === 13 && digits.startsWith('0048')) digits = digits.slice(2);
  else if (digits.length === 9) digits = `48${digits}`;
  return digits.length === 11 && digits.startsWith('48') ? digits : '';
}

/**
 * Urządzenia i montaże ze zgodą na SMS i włączonymi przypomnieniami, którym brakuje prawidłowego numeru.
 * Pomija te, którym okres przypomnień już się skończył (dla nich jest „Po okresie przypomnień”).
 */
export function buildMissingPhoneRows(targets = [], now = new Date(), hiddenKeys = null) {
  const todayDay = isoDay(getWarsawTodayIso(now));
  const rows = [];
  for (const target of targets || []) {
    if (!target?.sms_consent || !target?.sms_reminder_enabled) continue;
    const rawPhone = text(target.sms_recipient_phone || target.phone);
    if (normalizeSmsPhone(rawPhone)) continue;
    const installationDate = text(target.installation_date);
    const years = Math.max(1, Number.parseInt(String(target.service_reminder_years ?? ''), 10) || 5);
    const schedule = getReminderSchedule(installationDate, years);
    const next = schedule.find((item) => item.expiresDay >= todayDay) || null;
    if (!next) continue;
    const key = `${target.target_type}:${target.id}`;
    if (hiddenKeys?.has(key)) continue;
    rows.push({
      ...target,
      key,
      client: text(target.client) || 'Klient',
      addressLine: [text(target.street), text(target.city)].filter(Boolean).join(', '),
      model: text(target.model) || 'Urządzenie serwisowe',
      serial_number: text(target.serial_number) || '—',
      city: text(target.city) || '—',
      currentPhone: rawPhone || '',
      phone: rawPhone || '—',
      next_due_date: next.dueDate,
      service_due_date: next.dueDate,
      formattedNextDueDate: formatSmsDate(next.dueDate),
      nextDueNow: next.dueDay <= todayDay,
      formattedInstallationDate: formatSmsDate(installationDate),
      statusLabel: next.dueDay <= todayDay ? 'Termin trwa — SMS czeka na numer' : 'Następne przypomnienie',
    });
  }
  return rows.sort((left, right) => isoDay(left.next_due_date) - isoDay(right.next_due_date)
    || left.client.localeCompare(right.client, 'pl', { sensitivity: 'base' }));
}

export async function saveSmsPhone({ supabase, row, phone }) {
  if (!normalizeSmsPhone(phone)) throw new Error('Numer telefonu powinien mieć 9 cyfr (polski numer).');
  const target = resolveReminderTarget(row);
  const { data, error } = await supabase.rpc('admin_set_sms_phone_v1515', {
    p_device_id: target.deviceId,
    p_job_id: target.jobId,
    p_phone: phone,
  });
  if (error) throw error;
  return { phone: text(data?.phone), target: text(data?.target) };
}

export function formatPhoneForDisplay(value) {
  const digits = normalizeSmsPhone(value).replace(/^48/, '');
  return digits ? `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}` : text(value);
}
