// WAWIS 15.12 — klienci po 5-letnim okresie przypomnień SMS i przedłużenie o kolejne 5 lat (od rocznicy montażu).
import { formatSmsDate, getReminderSchedule } from './sms.js';

export const SMS_REMINDER_EXTENSION_YEARS = 5;
export const SMS_REMINDER_MAX_YEARS = 10;
const ACTIVE_WINDOW_DAYS = 62;

function text(value) {
  return String(value || '').trim();
}

function isoDay(value) {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return 0;
  return Math.trunc(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / 86400000);
}

export function getWarsawTodayIso(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const read = (type) => parts.find((part) => part.type === type)?.value || '';
  return `${read('year')}-${read('month')}-${read('day')}`;
}

function hasPhone(value) {
  const digits = String(value || '').replace(/\D+/g, '');
  return digits.length === 9 || (digits.length === 11 && digits.startsWith('48')) || (digits.length === 13 && digits.startsWith('0048'));
}

/**
 * Cele SMS (urządzenia i montaże), którym skończył się okres przypomnień: ostatnie przypomnienie + 62 dni okna
 * wysyłki minęło. Przedłużenie (+5 lat, maks. 10) ma sens tylko ze zgodą SMS, telefonem i gdy w kolejnych 5 latach
 * jest jeszcze termin do wysłania (zła data montażu, np. rok 0100, go nie ma).
 */
export function buildEndedReminderRows(targets = [], now = new Date(), dismissed = null) {
  const todayDay = isoDay(getWarsawTodayIso(now));
  const rows = [];
  for (const target of targets || []) {
    // 15.14: pozycje zamknięte przyciskiem „Usuń” nie wracają na listę.
    if (dismissed && isDismissedTarget(target, dismissed)) continue;
    // 15.56: przy urządzeniu spoza montaży o kolejnych latach decyduje się na karcie klienta w „Serwisach”.
    if (target.sms_plan) continue;
    const installationDate = text(target.installation_date);
    const years = Math.max(1, Number.parseInt(String(target.service_reminder_years ?? ''), 10) || 5);
    const schedule = getReminderSchedule(installationDate, years);
    const last = schedule[schedule.length - 1];
    if (!last || !todayDay || todayDay <= last.expiresDay) continue;

    const extended = getReminderSchedule(installationDate, years + SMS_REMINDER_EXTENSION_YEARS).slice(years);
    const next = extended.find((item) => item.expiresDay >= todayDay) || null;
    // 15.13: po „wyślij SMS teraz” kolejne przypomnienie to pierwsza rocznica, która jeszcze nie nadeszła.
    const nextAfterNow = extended.find((item) => item.dueDay > todayDay) || null;
    const phone = text(target.sms_recipient_phone || target.phone);
    let blockReason = '';
    if (years + SMS_REMINDER_EXTENSION_YEARS > SMS_REMINDER_MAX_YEARS) blockReason = `Przedłużono już do ${years} lat.`;
    else if (!target.sms_consent || !target.sms_reminder_enabled) blockReason = 'Brak zgody na SMS.';
    else if (!hasPhone(phone)) blockReason = 'Brak numeru telefonu.';
    else if (!next) blockReason = 'Sprawdź datę montażu.';

    const key = `${target.target_type}:${target.id}`;
    rows.push({
      ...target,
      key,
      selectionKey: `ended:${key}`,
      client: text(target.client) || 'Klient',
      addressLine: [text(target.street), text(target.city)].filter(Boolean).join(', '),
      model: text(target.model) || 'Urządzenie serwisowe',
      serial_number: text(target.serial_number) || '—',
      city: text(target.city) || '—',
      phone: phone || '—',
      reminder_years: years,
      last_due_date: last.dueDate,
      formattedInstallationDate: formatSmsDate(installationDate),
      formattedLastDueDate: formatSmsDate(last.dueDate),
      service_due_date: last.dueDate,
      next_due_date: next?.dueDate || '',
      formattedNextDueDate: next ? formatSmsDate(next.dueDate) : '',
      next_due_after_now: nextAfterNow?.dueDate || '',
      formattedNextDueAfterNow: nextAfterNow ? formatSmsDate(nextAfterNow.dueDate) : '',
      statusLabel: `Po ${years} latach przypomnień`,
      canExtend: !blockReason,
      blockReason,
    });
  }
  return rows.sort((left, right) => isoDay(right.last_due_date) - isoDay(left.last_due_date)
    || left.client.localeCompare(right.client, 'pl', { sensitivity: 'base' }));
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function baseJobId(row) {
  return text(row?.source_job_id || row?.job_id).split('::')[0];
}

/** Urządzenie z katalogu → po id urządzenia; wiersz zastępczy z montażu (katalog niedostępny) → po montażu. */
export function resolveReminderTarget(row) {
  const useDevice = row?.target_type === 'device' && UUID_PATTERN.test(text(row.id)) && row.source_kind !== 'job_fallback';
  const jobId = row?.target_type === 'job' ? text(row.id) : baseJobId(row);
  if (!useDevice && !jobId) throw new Error('Nie rozpoznano urządzenia — odśwież listę i spróbuj ponownie.');
  return { deviceId: useDevice ? text(row.id) : null, jobId: useDevice ? null : jobId };
}

export function isDismissedTarget(target, dismissed) {
  if (!dismissed || !target) return false;
  if (target.target_type === 'device' && dismissed.has(`device:${text(target.id)}`)) return true;
  if (target.target_type === 'job' && dismissed.has(`job:${text(target.id)}`)) return true;
  return target.source_kind === 'job_fallback' && dismissed.has(`job:${baseJobId(target)}`);
}

export async function loadEndedReminderDismissals({ supabase }) {
  if (!supabase) return new Set();
  const { data, error } = await supabase.rpc('admin_list_ended_reminder_dismissals_v1514');
  if (error) throw error;
  const keys = new Set();
  for (const item of Array.isArray(data) ? data : []) {
    if (item?.device_id) keys.add(`device:${item.device_id}`);
    if (item?.job_id) keys.add(`job:${item.job_id}`);
  }
  return keys;
}

/** 15.14: „Usuń” — bez przedłużenia i bez SMS; urządzenie, klient i historia zostają. Zwraca klucz do ukrycia. */
export async function dismissEndedReminder({ supabase, row }) {
  if (!supabase || !row) throw new Error('Brak danych do usunięcia z listy.');
  const target = resolveReminderTarget(row);
  const { error } = await supabase.rpc('admin_dismiss_ended_reminder_v1514', { p_device_id: target.deviceId, p_job_id: target.jobId });
  if (error) throw error;
  return target.deviceId ? `device:${target.deviceId}` : `job:${target.jobId}`;
}

export async function extendServiceReminders({ supabase, row, sendNow = false }) {
  if (!supabase || !row) throw new Error('Brak danych do przedłużenia przypomnień.');
  const target = resolveReminderTarget(row);
  const { data, error } = await supabase.rpc('admin_extend_service_reminders_v1513', {
    p_device_id: target.deviceId,
    p_job_id: target.jobId,
    p_send_now: sendNow === true,
  });
  if (error) throw error;
  return {
    years: Number(data?.years) || null,
    nextDueDate: text(data?.nextDueDate),
    nextDueNow: data?.nextDueNow === true,
    sendLog: data?.sendLogId ? { id: text(data.sendLogId), status: text(data.sendLogStatus) || 'not_sent' } : null,
  };
}

export function formatExtensionResult(row, result, sent = null) {
  const next = result?.nextDueDate ? formatSmsDate(result.nextDueDate) : '';
  const base = `Przedłużono przypomnienia SMS dla: ${row?.client || 'klient'} (do ${result?.years || SMS_REMINDER_MAX_YEARS} lat od montażu).`;
  if (sent) {
    const sms = sent.ok
      ? ' SMS wysłany teraz.'
      : ` SMS nie został wysłany${sent.error ? `: ${sent.error}` : ''} — jest w „Niewysłanych”.`;
    return `${base}${sms}${next ? ` Następne przypomnienie: ${next}.` : ''}`;
  }
  if (!next) return base;
  return result?.nextDueNow
    ? `${base} Najbliższe przypomnienie (${next}) trafi teraz do kolejki do zatwierdzenia.`
    : `${base} Najbliższe przypomnienie: ${next}.`;
}

// ---------- 15.23: jeden wiersz na klienta ----------
// Zgłoszenie właściciela 17.12.2026: klient z dwoma urządzeniami (ROBERT TESTOWIAK) miał dwa wiersze, a drugie
// „Przedłuż i wyślij SMS teraz” kończyło się błędem (SMS na ten numer już poszedł — grupa po numerze i dacie)
// i zbędną pozycją w „Niewysłanych”. Teraz wiersze łączymy tak jak wysyłkę: po numerze telefonu (bez numeru —
// po kontrahencie), jedno kliknięcie przedłuża wszystkie urządzenia klienta i wysyła najwyżej jeden SMS.

function phoneGroupKey(value) {
  const digits = String(value || '').replace(/\D+/g, '');
  return hasPhone(digits) ? digits.slice(-9) : '';
}

function uniqueTexts(values) {
  const seen = new Set();
  const list = [];
  for (const value of values) {
    const item = text(value);
    if (!item || item === '—') continue;
    const comparable = item.toLocaleLowerCase('pl');
    if (seen.has(comparable)) continue;
    seen.add(comparable);
    list.push(item);
  }
  return list;
}

function earliest(values) {
  return values.filter(Boolean).sort((left, right) => isoDay(left) - isoDay(right))[0] || '';
}

export function formatDeviceCount(count) {
  const n = Number(count) || 0;
  if (n === 1) return '1 urządzenie';
  const lastTwo = n % 100;
  const last = n % 10;
  return `${n} ${last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? 'urządzenia' : 'urządzeń'}`;
}

/** Wiersze urządzeń z `buildEndedReminderRows` → jeden wiersz na klienta (kolejność: najświeższe zakończenia). */
export function groupEndedReminderRows(rows = []) {
  const groups = new Map();
  for (const row of rows || []) {
    const phone = phoneGroupKey(row.phone);
    const contractor = text(row.contractor_id);
    const groupKey = phone ? `phone:${phone}` : contractor ? `contractor:${contractor}` : `single:${row.key}`;
    if (!groups.has(groupKey)) groups.set(groupKey, []);
    groups.get(groupKey).push(row);
  }
  return [...groups.entries()].map(([groupKey, devices]) => {
    const first = devices[0];
    const extendable = devices.filter((row) => row.canExtend);
    const blocked = devices.filter((row) => !row.canExtend);
    const lastDue = devices.map((row) => row.last_due_date).sort((left, right) => isoDay(right) - isoDay(left))[0] || '';
    const nextDue = earliest(extendable.map((row) => row.next_due_date));
    const nextAfterNow = earliest(extendable.map((row) => row.next_due_after_now));
    return {
      key: `client:${groupKey}`,
      selectionKey: `ended:client:${groupKey}`,
      devices,
      deviceCount: devices.length,
      client: uniqueTexts(devices.map((row) => row.client)).join(', ') || 'Klient',
      addressLine: uniqueTexts(devices.map((row) => row.addressLine)).join('; '),
      city: first.city,
      cities: uniqueTexts(devices.map((row) => row.city)),
      phone: first.phone,
      contractor_id: first.contractor_id || null,
      model: devices.map((row) => row.model).join(', '),
      serial_number: devices.map((row) => row.serial_number).join(', '),
      formattedInstallationDate: uniqueTexts(devices.map((row) => row.formattedInstallationDate)).join(', '),
      last_due_date: lastDue,
      service_due_date: lastDue,
      formattedLastDueDate: formatSmsDate(lastDue),
      statusLabel: uniqueTexts(devices.map((row) => row.statusLabel)).join(', '),
      next_due_date: nextDue,
      formattedNextDueDate: nextDue ? formatSmsDate(nextDue) : '',
      next_due_after_now: nextAfterNow,
      formattedNextDueAfterNow: nextAfterNow ? formatSmsDate(nextAfterNow) : '',
      canExtend: extendable.length > 0,
      extendableCount: extendable.length,
      blockReason: extendable.length ? '' : uniqueTexts(blocked.map((row) => row.blockReason)).join(' '),
      blockedDevices: extendable.length ? blocked.map((row) => ({ key: row.key, label: `${row.model} ${row.serial_number !== '—' ? row.serial_number : ''}`.trim(), reason: row.blockReason })) : [],
    };
  });
}

/**
 * Przedłuża wszystkie urządzenia klienta, które da się przedłużyć. Przy `sendNow` SMS „teraz” zamawia tylko
 * pierwsze udane przedłużenie (jeden SMS na klienta), pozostałe urządzenia są przedłużane bez wysyłki.
 */
export async function extendEndedGroup({ supabase, group, sendNow = false }) {
  const devices = (group?.devices || []).filter((row) => row.canExtend);
  if (!supabase || !devices.length) throw new Error(group?.blockReason || 'Brak urządzeń do przedłużenia.');
  const extended = [];
  const failed = [];
  let sendLog = null;
  let years = null;
  let nextDueNow = false;
  const nextDates = [];
  for (const row of devices) {
    const wantSend = sendNow === true && !sendLog;
    try {
      const result = await extendServiceReminders({ supabase, row, sendNow: wantSend });
      extended.push(row);
      if (wantSend && result.sendLog) sendLog = result.sendLog;
      years = Math.max(years || 0, result.years || 0) || years;
      nextDueNow = nextDueNow || result.nextDueNow === true;
      if (result.nextDueDate) nextDates.push(result.nextDueDate);
    } catch (error) {
      failed.push({ row, error });
    }
  }
  return { extended, failed, sendLog, years, nextDueNow, nextDueDate: earliest(nextDates) };
}

/** „Usuń” dla klienta — wszystkie jego urządzenia znikają z listy (bez przedłużenia i bez SMS). */
export async function dismissEndedGroup({ supabase, group }) {
  const keys = [];
  const failed = [];
  for (const row of group?.devices || []) {
    try {
      keys.push(await dismissEndedReminder({ supabase, row }));
    } catch (error) {
      failed.push({ row, error });
    }
  }
  return { keys, failed };
}

export function describeEndedGroup(group) {
  if (!group) return 'klient';
  return group.deviceCount > 1 ? `${group.client} (${formatDeviceCount(group.deviceCount)})` : `${group.client} (${group.model})`;
}
