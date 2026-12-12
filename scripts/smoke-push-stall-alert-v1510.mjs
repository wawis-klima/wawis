// WAWIS 15.10 — SMS do administratora, gdy PUSH na jego telefonie się zatnie (brak potwierdzenia odbioru 15 min).
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';

const read = (path) => readFileSync(path, 'utf8');
let checks = 0;
const ok = (cond, message) => { assert.ok(cond, message); checks += 1; };

// ---------- Migracja ----------
const sql = read('supabase/migrations/20261211140000_push_stall_alert_v1510.sql').replace(/--[^\n]*/g, '');
ok(/l\.status = 'sent'[\s\S]*?l\.received_at is null/.test(sql), 'tylko wysłane PUSH bez potwierdzenia odbioru');
ok(/l\.created_at <= p_now - interval '15 minutes'/.test(sql), 'próg 15 minut');
ok(/l\.created_at > p_now - interval '3 hours'/.test(sql), 'tylko świeże zdarzenia (3 h)');
ok(/in \('administrator', 'admin'\)/.test(sql), 'tylko administratorzy');
ok(/max\(s\.created_at\) from public\.push_subscriptions s[\s\S]*?s\.is_active = true/.test(sql), 'po ponownym włączeniu PUSH stare wpisy się nie liczą');
ok(/a\.created_at > p_now - interval '6 hours' or a\.created_at >= l\.created_at/.test(sql), 'najwyżej 1 SMS na 6 h, tylko nowe zacięcia');
ok(/v_hour < 6 or v_hour >= 22/.test(sql), '15.10: bez SMS w nocy (22:00–5:59)');
// 15.11: tylko godziny pracy 7:00–16:59 (decyzja właściciela 12.12.2026) — najnowsza definicja zadania.
const sql1511 = read('supabase/migrations/20261212090000_push_stall_work_hours_v1511.sql').replace(/--[^\n]*/g, '');
ok(/create or replace function private\.run_push_stall_check_v1510\(\)/.test(sql1511) && /v_hour < 7 or v_hour >= 17/.test(sql1511), '15.11: SMS tylko 7:00–16:59');
ok(/revoke all on function private\.run_push_stall_check_v1510\(\) from public, anon, authenticated;/.test(sql1511), '15.11: zadanie bez dostępu z aplikacji');
ok(/claim_push_stall_alert_v1510[\s\S]*?auth\.role\(\), ''\) <> 'service_role'/.test(sql), 'przyjęcie zadania tylko service_role');
ok(/processed_at is null[\s\S]*?created_at > now\(\) - interval '15 minutes'/.test(sql), 'kod jednorazowy i krótko ważny');
ok(/grant execute on function public\.claim_push_stall_alert_v1510\(uuid, text\) to service_role;/.test(sql), 'claim: grant tylko service_role');
ok(/revoke all on function public\.claim_push_stall_alert_v1510\(uuid, text\) from public, anon, authenticated;/.test(sql), 'claim: bez dostępu z aplikacji');
ok(/revoke all on private\.push_stall_alerts_v1510 from public, anon, authenticated;/.test(sql), 'historia ostrzeżeń niedostępna z aplikacji');
ok(/cron\.schedule\('wawis-push-stall-v1510', '\*\/5 \* \* \* \*'/.test(sql), 'zadanie co 5 minut');
ok(/functions\/v1\/push-stall-alert/.test(sql), 'zadanie wywołuje push-stall-alert');
ok(!/\b(update|delete from|alter table)\s+public\./i.test(sql), 'bez zmian w istniejących tabelach i danych');
const manifest = JSON.parse(read('supabase/rebuild/manifest-v1089.json'));
ok(manifest.files.includes('supabase/migrations/20261211140000_push_stall_alert_v1510.sql'), 'migracja w manifeście odbudowy');
ok(manifest.files.includes('supabase/migrations/20261212090000_push_stall_work_hours_v1511.sql'), 'migracja 15.11 w manifeście odbudowy');
const rollback = read('docs/push-stall-alert-rollback-v1510.sql');
ok(/cron\.unschedule\('wawis-push-stall-v1510'\)/.test(rollback), 'wycofanie wyłącza zadanie');
ok(/\[functions\.push-stall-alert\]\s*\nverify_jwt = false/.test(read('supabase/config.toml')), 'config: funkcja bez JWT (kod zadania)');

// ---------- Funkcja Edge ----------
const edge = read('supabase/functions/push-stall-alert/index.ts');
ok(/claim_push_stall_alert_v1510/.test(edge) && /finish_push_stall_alert_v1510/.test(edge), 'funkcja przyjmuje zadanie przez bazę');
ok(/https:\/\/api\.smsapi\.pl\/sms\.do/.test(edge) && /SMSAPI_ACCESS_TOKEN/.test(edge), 'SMS przez SMSAPI, bez nowych sekretów');
ok(/service_phone/.test(edge) && !/sms_log/.test(edge), 'SMS na numer serwisowy, poza kolejką SMS klientów');
const logicSrc = stripTypeScriptTypes(read('supabase/functions/push-stall-alert/logic.ts'), { mode: 'transform' }).replace(/^export /gm, '');
const ctx = { Intl, Date, String, Number, Math, JSON, RegExp, Object };
vm.createContext(ctx);
vm.runInContext(`${logicSrc}\nglobalThis.__l = { parsePushStallRun, normalizePhone, buildPushStallSms, DEFAULT_ALERT_PHONE };`, ctx);
const l = ctx.__l;
ok(l.normalizePhone('606 553 984') === '48606553984' && l.normalizePhone(l.DEFAULT_ALERT_PHONE) === '48606553984', 'numer 606 553 984');
ok(l.normalizePhone('abc') === '', 'zły numer odrzucony');
const one = l.buildPushStallSms({ oldestPushAt: '2026-12-11T10:05:14Z', stalledCount: 1 });
ok(one === 'WAWIS: PUSH na Twoim telefonie nie dochodza od 11:05 (1 powiadomienie). Otworz WAWIS i przelacz PUSH na OFF, potem na ON.', `treść SMS: ${one}`);
const many = l.buildPushStallSms({ oldestPushAt: '2026-12-11T10:05:14Z', stalledCount: 4 });
ok(/\(4 powiadomien\)/.test(many) && many.length <= 160 && /^[\x20-\x7E]+$/.test(many), `SMS 1 część, bez polskich znaków (${many.length})`);
ok(l.parsePushStallRun({ eventType: 'push_stall_v1510', runId: '00000000-0000-4000-8000-000000000001', token: 'a'.repeat(64) }) !== null, 'zadanie poprawne');
ok(l.parsePushStallRun({ eventType: 'push_stall_v1510', runId: 'x', token: 'a'.repeat(64) }) === null, 'zadanie bez UUID odrzucone');
ok(l.parsePushStallRun({ eventType: 'other', runId: '00000000-0000-4000-8000-000000000001', token: 'a'.repeat(64) }) === null, 'inne zdarzenie odrzucone');
ok(l.parsePushStallRun(null) === null, 'puste żądanie odrzucone');

console.log(`PASS: WAWIS 15.10 ostrzeżenie SMS o zaciętych PUSH (${checks} sprawdzeń)`);
