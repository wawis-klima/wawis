// WAWIS 15.14 — moduł SMS, „Po okresie przypomnień”: „Usuń” bez przedłużenia i bez SMS (decyzja właściciela 15.12.2026).
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { buildEndedReminderRows, isDismissedTarget } from '../src/modules/sms-ended.js';

let checks = 0;
const ok = (cond, message) => { assert.ok(cond, message); checks += 1; };
const read = (path) => readFileSync(path, 'utf8');
const now = new Date('2026-12-15T09:00:00Z');
const base = { sms_consent: true, sms_reminder_enabled: true, phone: '600100200', service_reminder_years: 5, model: 'X', installation_date: '2021-03-10' };
const targets = [
  { ...base, target_type: 'device', id: 'dev-1', client: 'Urządzenie' },
  { ...base, target_type: 'device', id: 'dev-2', client: 'Zostaje' },
  { ...base, target_type: 'job', id: 'job-1', client: 'Montaż' },
  { ...base, target_type: 'device', id: 'job-2', source_job_id: 'job-2', source_kind: 'job_fallback', client: 'Zastępczy' },
];
const dismissed = new Set(['device:dev-1', 'job:job-1', 'job:job-2']);
const rows = buildEndedReminderRows(targets, now, dismissed);
ok(rows.length === 1 && rows[0].id === 'dev-2', 'usunięte pozycje (urządzenie, montaż, wiersz zastępczy) nie wracają na listę');
ok(buildEndedReminderRows(targets, now).length === 4, 'bez usuniętych — pełna lista');
ok(!isDismissedTarget({ target_type: 'device', id: 'dev-2' }, dismissed), 'inne urządzenia bez zmian');

const sql = read('supabase/migrations/20261215130000_sms_reminder_dismiss_v1514.sql').replace(/--[^\n]*/g, '');
ok(/create table if not exists private\.sms_reminder_dismissals_v1514/.test(sql), 'osobna tabela w private');
ok(!/\b(update|delete from)\s+public\./i.test(sql), 'bez zmian urządzeń, klientów, montaży i SMS');
ok((sql.match(/if not public\.current_user_is_admin\(\) then/g) || []).length === 2, 'tylko administrator (z MFA)');
ok(/revoke all on private\.sms_reminder_dismissals_v1514 from public, anon, authenticated;/.test(sql), 'tabela niedostępna z aplikacji');
ok(/on conflict \(device_id\) where device_id is not null do nothing/.test(sql), 'ponowne „Usuń” bez błędu');
ok(JSON.parse(read('supabase/rebuild/manifest-v1089.json')).files.includes('supabase/migrations/20261215130000_sms_reminder_dismiss_v1514.sql'), 'migracja w manifeście odbudowy');
ok(/drop table if exists private\.sms_reminder_dismissals_v1514/.test(read('docs/sms-reminder-dismiss-rollback-v1514.sql')), 'wycofanie');

const panel = read('src/components/sms/SmsPanel.jsx');
ok(/Bez przedłużenia i bez SMS\. Urządzenie, klient i historia SMS zostają w aplikacji\./.test(panel), 'potwierdzenie przed usunięciem');
ok(/onDismiss=\{handleDismissEnded\}/.test(panel) && /loadEndedReminderDismissals\(\{ supabase \}\)/.test(panel), 'lista pamięta usunięte pozycje');
ok(/'Usuń'/.test(read('src/components/sms/SmsEndedCard.jsx')), 'przycisk „Usuń”');

console.log(`PASS: WAWIS 15.14 „Usuń” w „Po okresie przypomnień” (${checks} sprawdzeń)`);
