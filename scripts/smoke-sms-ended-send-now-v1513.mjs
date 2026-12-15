// WAWIS 15.13 — moduł SMS: „Przedłuż i wyślij SMS teraz” (decyzja właściciela 15.12.2026).
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { buildEndedReminderRows, formatExtensionResult } from '../src/modules/sms-ended.js';

let checks = 0;
const ok = (cond, message) => { assert.ok(cond, message); checks += 1; };
const read = (path) => readFileSync(path, 'utf8');
const now = new Date('2026-12-15T09:00:00Z');
const base = { target_type: 'device', sms_consent: true, sms_reminder_enabled: true, phone: '600100200', service_reminder_years: 5, model: 'X' };

// ---------- Kolejne przypomnienie po „wyślij teraz” ----------
const rows = Object.fromEntries(buildEndedReminderRows([
  { ...base, id: 'july', client: 'Lipiec', installation_date: '2021-07-15' },    // cykl 6: 15.06.2027 (przed nami)
  { ...base, id: 'feb20', client: 'Luty 2020', installation_date: '2020-02-01' }, // cykl 6: 01.01.2026 (minął), cykl 7: 01.01.2027
], now).map((row) => [row.id, row]));
ok(rows.july.formattedNextDueAfterNow === '15.06.2027' && rows.july.formattedNextDueDate === '15.06.2027', 'lipiec: SMS teraz nie zabiera rocznicy 2027');
ok(rows.feb20.formattedNextDueAfterNow === '01.01.2027', 'przegapiona rocznica wysłana teraz, następna 01.01.2027');
ok(formatExtensionResult({ client: 'A' }, { years: 10, nextDueDate: '2027-06-15' }, { ok: true }).includes('SMS wysłany teraz. Następne przypomnienie: 15.06.2027.'), 'komunikat po wysyłce');
ok(/nie został wysłany: brak środków — jest w „Niewysłanych”/.test(formatExtensionResult({ client: 'A' }, { years: 10, nextDueDate: '' }, { ok: false, error: 'brak środków' })), 'komunikat przy nieudanej wysyłce');

// ---------- Migracja ----------
const sql = read('supabase/migrations/20261215110000_sms_reminder_extend_send_now_v1513.sql').replace(/--[^\n]*/g, '');
ok(/v_result := public\.admin_extend_service_reminders_v1512\(p_device_id, p_job_id\);/.test(sql), 'przedłużenie i uprawnienia jak w 15.12');
ok(/sms_consent is not true or v_job\.sms_reminder_enabled is not true/.test(sql) && /v_device\.sms_consent is not true/.test(sql), 'bez zgody SMS — nic nie zmienia');
ok(/if v_cycle_due <= v_today then[\s\S]*?v_cycle := v_cycle - 1;\s*v_due := v_today;/.test(sql), 'SMS teraz nie zabiera przyszłej rocznicy');
ok(/lower\(btrim\(coalesce\(l\.status, ''\)\)\) in \('pending_approval', 'not_sent'\)[\s\S]*?l\.provider_message_id is null/.test(sql), 'bez duplikatu wpisu');
ok(/'not_sent', now\(\), auth\.uid\(\)/.test(sql), 'wpis „niewysłany” do wysyłki drogą „Wyślij ponownie”');
ok(/revoke all on function public\.admin_extend_service_reminders_v1513\(uuid, uuid, boolean\) from public, anon;/.test(sql), 'bez dostępu anonimowego');
ok(JSON.parse(read('supabase/rebuild/manifest-v1089.json')).files.includes('supabase/migrations/20261215110000_sms_reminder_extend_send_now_v1513.sql'), 'migracja w manifeście odbudowy');

// ---------- Aplikacja ----------
const ended = read('src/modules/sms-ended.js');
ok(/admin_extend_service_reminders_v1513/.test(ended) && /p_send_now: sendNow === true/.test(ended), 'RPC 15.13');
const panel = read('src/components/sms/SmsPanel.jsx');
ok(/await sendUnsentSmsLog\(\{ supabase, log: result\.sendLog \}\)/.test(panel), 'wysyłka tą samą drogą co „Wyślij ponownie”');
ok(/Wysyłki nie można cofnąć/.test(panel), 'potwierdzenie przed wysyłką');
const card = read('src/components/sms/SmsEndedCard.jsx');
ok(/Przedłuż o 5 lat/.test(card) && /Przedłuż i wyślij SMS teraz/.test(card), 'dwa przyciski');
ok(/\.smsEndedActionsV1513\{display:flex;flex-direction:column/.test(read('src/components/sms/sms-ended-v1512.css')), 'przyciski jeden pod drugim');

console.log(`PASS: WAWIS 15.13 przedłużenie i SMS teraz (${checks} sprawdzeń)`);
