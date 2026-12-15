// WAWIS 15.15 — moduł SMS: „Brak telefonu”, bez zaległych lat w kolejce, akcje dla zaznaczonych (decyzja właściciela 15.12.2026).
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { buildMissingPhoneRows, normalizeSmsPhone, formatPhoneForDisplay } from '../src/modules/sms-missing-phone.js';

let checks = 0;
const ok = (cond, message) => { assert.ok(cond, message); checks += 1; };
const read = (path) => readFileSync(path, 'utf8');
const now = new Date('2026-12-15T09:00:00Z');
const base = { target_type: 'device', sms_consent: true, sms_reminder_enabled: true, service_reminder_years: 5, model: 'X' };

// ---------- „Brak telefonu” ----------
ok(normalizeSmsPhone('600 100 200') === '48600100200' && normalizeSmsPhone('+48 600-100-200') === '48600100200', 'numer polski');
ok(!normalizeSmsPhone('6665999299') && !normalizeSmsPhone('+31644827113') && !normalizeSmsPhone('00606816084'), 'zły numer (10 cyfr, zagraniczny, 00…)');
ok(formatPhoneForDisplay('48600100200') === '600 100 200', 'format wyświetlania');
const rows = Object.fromEntries(buildMissingPhoneRows([
  { ...base, id: 'empty', client: 'Pusty', installation_date: '2023-02-20', phone: '' },
  { ...base, id: 'bad', client: 'Zły', installation_date: '2024-05-01', phone: '6665999299' },
  { ...base, id: 'okphone', client: 'Dobry', installation_date: '2024-05-01', phone: '600100200' },
  { ...base, id: 'noconsent', client: 'Bez zgody', installation_date: '2024-05-01', phone: '', sms_consent: false },
  { ...base, id: 'ended', client: 'Po okresie', installation_date: '2020-01-01', phone: '' },
  { ...base, id: 'hidden', client: 'Zapisany', installation_date: '2024-05-01', phone: '' },
], now, new Set(['device:hidden'])).map((row) => [row.id, row]));
ok(rows.empty && rows.bad, 'pusty i zły numer na liście');
ok(!rows.okphone && !rows.noconsent && !rows.ended && !rows.hidden, 'dobry numer, bez zgody, po okresie, zapisany — poza listą');
ok(rows.empty.formattedNextDueDate === '20.01.2027' && !rows.empty.nextDueNow, 'najbliższy termin (bez zaległych lat)');
ok(rows.bad.currentPhone === '6665999299', 'obecny (zły) numer widoczny');

// ---------- Baza ----------
const sql = read('supabase/migrations/20261215140000_sms_missing_phone_v1515.sql').replace(/--[^\n]*/g, '');
ok(/if not public\.current_user_is_admin\(\) then/.test(sql), 'tylko administrator (z MFA)');
ok(/v_normalized := private\.normalize_sms_phone\(p_phone\);[\s\S]*?if v_normalized is null then/.test(sql), 'walidacja jak przy wysyłce');
ok(/update public\.contractors set phone = v_phone where id = v_device\.contractor_id;/.test(sql), 'starsze urządzenie → telefon klienta');
ok(/update public\.jobs set sms_recipient_phone = v_phone where id = v_job_id;/.test(sql) && !/update public\.jobs set phone\b/.test(sql), 'montaż → numer do SMS (kontakt bez zmian)');
ok(/revoke all on function public\.admin_set_sms_phone_v1515\(uuid, uuid, text\) from public, anon;/.test(sql), 'bez dostępu anonimowego');
ok(JSON.parse(read('supabase/rebuild/manifest-v1089.json')).files.includes('supabase/migrations/20261215140000_sms_missing_phone_v1515.sql'), 'migracja w manifeście odbudowy');

// ---------- Kolejka: bez nowych wpisów za minione lata ----------
const generator = read('supabase/functions/generate-service-sms-queue/index.ts');
ok(/if \(!existing && targetStatus === "not_sent"\) \{\s*skippedExpiredCount \+= 1;\s*return;\s*\}/.test(generator), 'nowe wpisy tylko dla bieżącego terminu');
ok(generator.indexOf('if (!existing && targetStatus === "not_sent")') < generator.indexOf('const reminderGroupId = await ensureServiceSmsGroup('), 'pominięcie przed utworzeniem grupy SMS');
ok(/skippedExpiredCount \}\)\);/.test(generator), 'licznik pominiętych w podsumowaniu');

// ---------- Aplikacja ----------
const panel = read('src/components/sms/SmsPanel.jsx');
ok(/<strong>Brak telefonu<\/strong>/.test(panel) && /smsDesktopSummaryGrid5/.test(panel), 'piąty kafelek „Brak telefonu”');
ok(/async function handleBulkEnded\(action\)/.test(panel) && /if \(!window\.confirm\(question\)\) return;/.test(panel), 'akcje dla zaznaczonych z jednym potwierdzeniem');
const card = read('src/components/sms/SmsEndedCard.jsx');
ok(/Usuń zaznaczone/.test(card) && /Przedłuż zaznaczone/.test(card) && /Przedłuż i wyślij zaznaczone/.test(card), 'trzy przyciski dla zaznaczonych');
ok(/\.smsDesktopSummaryGrid\.smsDesktopSummaryGrid5\{grid-template-columns:repeat\(5,minmax\(0,1fr\)\)\}/.test(read('src/components/sms/sms-ended-v1512.css')), '5 kafelków w rzędzie');

console.log(`PASS: WAWIS 15.15 SMS — brak telefonu, bez zaległych lat, zaznaczanie wielu (${checks} sprawdzeń)`);
