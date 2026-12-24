// WAWIS 15.51 — „Przeglądy po SMS” w atrapach bazy (telefon i komputer), te same zasady co funkcje
// admin_sms_followups_v1551 i admin_set_sms_followup_v1551 (supabase/migrations/20261223200000_…, 20261224110000_… i 20261224164000_…). Tylko dane fikcyjne.
// Prawdziwy SQL sprawdza scripts/smoke-sms-followups-v1551.mjs.
const START = Date.parse('2026-11-01T00:00:00+01:00');
const DAY = 86400000;
// 15.52: klient bez SMS-a (lastSms puste) — oznaczenie widoczne 300 dni.
const covers = (status, decidedAt, lastSms, now) => (!lastSms ? Date.parse(decidedAt) > Date.parse(now) - 300 * DAY : lastSms <= Date.parse(decidedAt) + (status === 'zrobiony' ? 60 : 300) * DAY);
const warsawDay = (value) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Warsaw' }).format(new Date(value));

export function mockSmsFollowupRpc({ store, name, payload = {}, isAdmin, userId = null, now = new Date().toISOString() }) {
  const fail = (message, code) => ({ data: null, error: { message, code } });
  if (!isAdmin) return fail('Tylko administrator widzi przeglądy po SMS.', '42501');
  if (!Array.isArray(store.sms_service_followups)) store.sms_service_followups = [];
  const lastSms = new Map();
  (store.sms_log || []).forEach((log) => {
    const at = Date.parse(log.sent_at || '');
    if (log.sms_type !== 'service_reminder' || !['sent', 'provider_sent', 'delivered'].includes(log.status) || !(at >= START)) return;
    const device = (store.devices || []).find((item) => (log.device_id ? item.id === log.device_id : log.job_id && item.source_job_id === log.job_id));
    if (device?.contractor_id && at > (lastSms.get(device.contractor_id) || 0)) lastSms.set(device.contractor_id, at);
  });
  // 15.54: „Nie chce” obowiązuje do SMS-a za następny rok (kolejne przypomnienie dla urządzenia, które dostało już wcześniejsze).
  const sentFor = (device) => (store.sms_log || []).filter((log) => log.sms_type === 'service_reminder' && ['sent', 'provider_sent', 'delivered'].includes(log.status)
    && log.sent_at && (log.device_id ? log.device_id === device.id : log.job_id && log.job_id === device.source_job_id));
  const nextYearSms = (contractorId, decidedAt) => (store.devices || []).filter((item) => item.contractor_id === contractorId).some((device) => {
    const logs = sentFor(device);
    const at = Date.parse(decidedAt);
    return logs.some((next) => Date.parse(next.sent_at) > at && logs.some((past) => Date.parse(past.sent_at) <= at
      && (!next.reminder_due_date || !past.reminder_due_date || next.reminder_due_date > past.reminder_due_date)));
  });
  const latest = (contractorId) => store.sms_service_followups.filter((item) => item.contractor_id === contractorId).at(-1) || null;

  if (name === 'admin_set_sms_followup_v1551') {
    const { p_contractor_id: contractorId, p_status: status, p_visit_date: date = null, p_visit_week: week = false } = payload;
    if (!['umowiony', 'zrobiony', 'nie_chce', 'otwarty'].includes(status)) return fail('Nieznany stan przeglądu.', '22023');
    if (date && status !== 'umowiony') return fail('Datę podaje się tylko przy umówionym przeglądzie.', '22023');
    if (week && !date) return fail('Brakuje tygodnia przeglądu.', '22023');
    if (!(store.contractors || []).some((item) => item.id === contractorId)) return fail('Nie znaleziono klienta.', 'P0002');
    const at = lastSms.get(contractorId) || null;
    const saved = { status, visit_date: date, visit_week: Boolean(week), decided_at: now, decided_by: userId };
    const current = latest(contractorId);
    const rebooked = current?.status === 'zrobiony' && status === 'umowiony' && Date.parse(current.decided_at) < Date.parse(now) - DAY;
    if (current && covers(current.status, current.decided_at, at, now) && !rebooked) Object.assign(current, saved);
    else store.sms_service_followups.push({ contractor_id: contractorId, ...saved });
    return { data: true, error: null };
  }

  const manual = [...new Set(store.sms_service_followups.map((item) => item.contractor_id))].filter((id) => !lastSms.has(id)).map((id) => [id, null]);
  const rows = [...[...lastSms].sort((a, b) => b[1] - a[1]), ...manual].flatMap(([contractorId, at]) => {
    const client = (store.contractors || []).find((item) => item.id === contractorId);
    if (!client) return [];
    const mark = latest(contractorId);
    const active = mark && mark.status !== 'otwarty' && covers(mark.status, mark.decided_at, at, now)
      && !(mark.status === 'nie_chce' && nextYearSms(contractorId, mark.decided_at)) ? mark : null;
    if (!at && !active) return [];
    const visits = (store.service_visits || []).filter((item) => item.contractor_id === contractorId && !item.deleted_at);
    const planned = visits.filter((item) => !['wykonany', 'odwolany'].includes(item.status))
      .sort((a, b) => String(a.scheduled_date).localeCompare(String(b.scheduled_date)))[0];
    const done = visits.filter((item) => item.status === 'wykonany' && covers('zrobiony', item.performed_at, at, now)
      && (!active || warsawDay(item.performed_at) >= warsawDay(active.decided_at)))
      .sort((a, b) => String(b.performed_at).localeCompare(String(a.performed_at)))[0];
    return [{
      contractor_id: contractorId, contractor_name: client.company_name, phone: client.phone || null, city: client.city || null, street: client.street || null,
      last_sms_at: at ? new Date(at).toISOString() : null,
      devices: (store.devices || []).filter((item) => item.contractor_id === contractorId).map((item) => ({
        id: item.id, model: item.model, serial_number: item.serial_number,
        qr_code: (store.qr_stickers || []).find((sticker) => sticker.device_id === item.id)?.code || null,
      })),
      followup_status: active?.status || null, followup_date: active?.visit_date || null, followup_week: Boolean(active?.visit_week), followup_at: active?.decided_at || null,
      visit_id: planned?.id || null, visit_date: planned?.scheduled_date || null, visit_time: planned?.scheduled_time || null, visit_done_at: done?.performed_at || null,
    }];
  });
  return { data: rows, error: null };
}
