// WAWIS 15.12 — moduł SMS: klienci po okresie przypomnień i przedłużenie o kolejne 5 lat.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { buildEndedReminderRows, formatExtensionResult } from '../src/modules/sms-ended.js';

let checks = 0;
const ok = (cond, message) => { assert.ok(cond, message); checks += 1; };
const read = (path) => readFileSync(path, 'utf8');
const now = new Date('2026-12-15T09:00:00Z');
const base = { target_type: 'device', sms_consent: true, sms_reminder_enabled: true, phone: '600100200', service_reminder_years: 5, model: 'Ukura 2,6', city: 'Zawiercie' };

// ---------- Logika listy ----------
const rows = buildEndedReminderRows([
  { ...base, id: 'd-ended-2021', client: 'Kowalski', installation_date: '2021-03-10' },   // ostatnie 10.02.2026 → po okresie
  { ...base, id: 'd-window', client: 'W oknie', installation_date: '2021-12-20' },        // ostatnie 20.11.2026 → jeszcze w oknie 62 dni
  { ...base, id: 'd-active', client: 'Aktywny', installation_date: '2023-01-01' },
  { ...base, id: 'd-year100', client: 'Zła data', installation_date: '0100-04-17' },
  { ...base, id: 'd-noconsent', client: 'Bez zgody', installation_date: '2020-06-01', sms_consent: false },
  { ...base, id: 'd-nophone', client: 'Bez telefonu', installation_date: '2020-06-01', phone: '' },
  { ...base, id: 'd-ten', client: 'Dziesięć lat', installation_date: '2015-01-01', service_reminder_years: 10 },
  { ...base, id: 'd-2020', client: 'Rok 2020', installation_date: '2020-02-01' },
], now);
const byId = Object.fromEntries(rows.map((row) => [row.id, row]));
ok(Boolean(byId['d-ended-2021']) && Boolean(byId['d-2020']), 'po okresie: ostatnie przypomnienie + 62 dni minęło');
ok(!byId['d-window'] && !byId['d-active'], 'w oknie wysyłki albo aktywne — nie na liście');
ok(byId['d-ended-2021'].canExtend && byId['d-ended-2021'].next_due_date === '2027-02-10', 'następne przypomnienie w rocznicę (10.02.2027)');
ok(byId['d-2020'].next_due_date === '2027-01-01', 'pominięta rocznica 2026 — najbliższa możliwa 01.01.2027');
ok(byId['d-ended-2021'].formattedLastDueDate === '10.02.2026' && byId['d-ended-2021'].formattedInstallationDate === '10.03.2021', 'daty w formacie DD.MM.RRRR');
ok(!byId['d-year100'].canExtend && /datę montażu/.test(byId['d-year100'].blockReason), 'zła data montażu — bez przedłużenia');
ok(!byId['d-noconsent'].canExtend && /zgody/.test(byId['d-noconsent'].blockReason), 'bez zgody SMS — bez przedłużenia');
ok(!byId['d-nophone'].canExtend && /telefonu/.test(byId['d-nophone'].blockReason), 'bez telefonu — bez przedłużenia');
ok(!byId['d-ten'].canExtend && /10 lat/.test(byId['d-ten'].blockReason), 'najwyżej 10 lat');
ok(rows[0].last_due_date >= rows[rows.length - 1].last_due_date, 'najświeższe zakończenia na górze');
ok(/Najbliższe przypomnienie: 10\.02\.2027\./.test(formatExtensionResult({ client: 'Kowalski' }, { years: 10, nextDueDate: '2027-02-10', nextDueNow: false })), 'komunikat po przedłużeniu');
ok(/trafi teraz do kolejki/.test(formatExtensionResult({ client: 'X' }, { years: 10, nextDueDate: '2026-12-01', nextDueNow: true })), 'komunikat: przypomnienie od razu w kolejce');

// ---------- Migracja ----------
const sql = read('supabase/migrations/20261215090000_sms_reminder_extend_v1512.sql').replace(/--[^\n]*/g, '');
ok(/admin_extend_service_reminders_v1512[\s\S]*?if not public\.current_user_is_admin\(\) then/.test(sql), 'tylko administrator (z MFA)');
ok(/v_last_due \+ 62 >= v_today[\s\S]*?Okres przypomnień jeszcze trwa/.test(sql), 'tylko po zakończonym okresie');
ok(/v_new_years := v_years \+ 5;[\s\S]*?if v_new_years > 10 then/.test(sql), '+5 lat, maks. 10');
ok(/update public\.devices set service_reminder_years = v_new_years/.test(sql) && /update public\.jobs set service_reminder_years = v_new_years/.test(sql), 'urządzenie i montaż z aplikacji dostają tę samą wartość');
ok(/revoke all on function public\.admin_extend_service_reminders_v1512\(uuid, uuid\) from public, anon;/.test(sql), 'bez dostępu anonimowego');
ok(/greatest\(5, least\(coalesce\(d\.service_reminder_years, 5\), 10\)\)/.test(sql), 'edycja urządzenia nie cofa przedłużenia');
ok(!/set service_reminder_years = 5\b/.test(sql), 'zapis urządzenia nie ustawia już montażowi 5 lat');
const manifest = JSON.parse(read('supabase/rebuild/manifest-v1089.json'));
ok(manifest.files.includes('supabase/migrations/20261215090000_sms_reminder_extend_v1512.sql'), 'migracja w manifeście odbudowy');
ok(/drop function if exists public\.admin_extend_service_reminders_v1512/.test(read('docs/sms-reminder-extend-rollback-v1512.sql')), 'wycofanie');

// ---------- Moduł SMS ----------
const panel = read('src/components/sms/SmsPanel.jsx');
ok(/import '\.\/sms-ended-v1512\.css';/.test(panel), 'style 15.12 w osobnym pliku (styles.css bez zmian)');
ok(/<strong>Po okresie przypomnień<\/strong>/.test(panel) && /smsDesktopSummaryGrid4/.test(panel), 'czwarty kafelek w module SMS (15.16: „Brak telefonu” usunięty)');
ok(/activeSummaryView === 'ended' \? \(\s*<SmsEndedCard/.test(panel), 'widok listy po okresie');
// 15.23: przedłużenie przez klienta (wszystkie jego urządzenia) — `extendEndedGroup` woła `extendServiceReminders`.
ok(/window\.confirm\(question\)/.test(panel) && /extendEndedGroup\(\{ supabase, group: row(?:, sendNow)? \}\)/.test(panel), 'przedłużenie po potwierdzeniu');
ok(/extendServiceReminders\(\{ supabase, row, sendNow: wantSend \}\)/.test(read('src/modules/sms-ended.js')), 'przedłużenie urządzenia tą samą funkcją bazy');
ok(/Przedłuż o 5 lat/.test(read('src/components/sms/SmsEndedCard.jsx')), 'przycisk „Przedłuż o 5 lat”');
ok(/\.smsDesktopSummaryGrid\.smsDesktopSummaryGrid4\{grid-template-columns:repeat\(4,minmax\(0,1fr\)\)\}/.test(read('src/components/sms/sms-ended-v1512.css')), '4 kafelki w rzędzie');

console.log(`PASS: WAWIS 15.12 klienci po okresie przypomnień SMS i przedłużenie (${checks} sprawdzeń)`);
