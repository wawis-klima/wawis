// WAWIS 15.23 — „Po okresie przypomnień”: jeden wiersz na klienta i jeden SMS „teraz” (zgłoszenie właściciela
// 17.12.2026: ROBERT TESTOWIAK, dwa urządzenia — dwa wiersze, a drugie „Przedłuż i wyślij SMS teraz” kończyło się
// błędem, bo SMS na ten numer już dziś poszedł, i zbędną pozycją w „Niewysłanych”).
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import {
  buildEndedReminderRows, dismissEndedGroup, extendEndedGroup, formatDeviceCount, groupEndedReminderRows,
} from '../src/modules/sms-ended.js';

let checks = 0;
const ok = (cond, message) => { assert.ok(cond, message); checks += 1; };
const read = (path) => readFileSync(path, 'utf8');
const now = new Date('2026-12-17T07:30:00Z');
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const base = { target_type: 'device', sms_consent: true, sms_reminder_enabled: true, service_reminder_years: 5, city: 'Rzędkowice', street: 'Testowa 26' };

const deviceRows = buildEndedReminderRows([
  // Jak w produkcji: dwa urządzenia jednego klienta, ta sama data montażu i ten sam numer.
  { ...base, id: uuid(105), client: 'ROBERT TESTOWIAK', contractor_id: 'c-testowiak', phone: '600 100 888', model: 'Rotenso', serial_number: 'Nieznany105', installation_date: '2021-11-15' },
  { ...base, id: uuid(106), client: 'ROBERT TESTOWIAK', contractor_id: 'c-testowiak', phone: '+48600100888', model: 'Rotenso', serial_number: 'Nieznany106', installation_date: '2021-11-15' },
  // Inny klient — osobny wiersz.
  { ...base, id: uuid(200), client: 'Kowalski', contractor_id: 'c-kowalski', phone: '600200300', model: 'Ukura', serial_number: 'K1', installation_date: '2021-03-10', city: 'Zawiercie' },
  // Ten sam klient, jedno urządzenie bez zgody — wiersz klienta zostaje, przedłużane tylko to ze zgodą.
  { ...base, id: uuid(300), client: 'Nowak', contractor_id: 'c-nowak', phone: '600300400', model: 'Gree', serial_number: 'N1', installation_date: '2021-06-01' },
  { ...base, id: uuid(301), client: 'Nowak', contractor_id: 'c-nowak', phone: '600300400', model: 'Gree', serial_number: 'N2', installation_date: '2021-06-01', sms_consent: false },
  // Bez numeru: dwa urządzenia jednego kontrahenta razem, nic do przedłużenia.
  { ...base, id: uuid(400), client: 'Bez numeru', contractor_id: 'c-bez', phone: '', model: 'LG', serial_number: 'B1', installation_date: '2021-06-01' },
  { ...base, id: uuid(401), client: 'Bez numeru', contractor_id: 'c-bez', phone: '', model: 'LG', serial_number: 'B2', installation_date: '2021-06-01' },
], now);
ok(deviceRows.length === 7, 'wszystkie urządzenia po okresie przypomnień');

const groups = groupEndedReminderRows(deviceRows);
const byClient = Object.fromEntries(groups.map((group) => [group.client, group]));
ok(groups.length === 4, 'jeden wiersz na klienta (4 klientów, 7 urządzeń)');
const testowiak = byClient['ROBERT TESTOWIAK'];
ok(testowiak.deviceCount === 2 && testowiak.devices.map((row) => row.serial_number).join() === 'Nieznany105,Nieznany106', 'Testowiak: oba urządzenia w jednym wierszu (numer zapisany różnie)');
ok(testowiak.canExtend && testowiak.extendableCount === 2 && testowiak.blockedDevices.length === 0, 'Testowiak: oba do przedłużenia');
ok(testowiak.formattedInstallationDate === '15.11.2021' && testowiak.formattedLastDueDate === '15.10.2026', 'daty bez powtórzeń');
ok(testowiak.statusLabel === 'Po 5 latach przypomnień' && testowiak.addressLine === 'Testowa 26, Rzędkowice', 'status i adres bez powtórzeń');
ok(/Nieznany105/.test(testowiak.serial_number) && /Nieznany106/.test(testowiak.serial_number), 'wyszukiwanie i eksport znają oba numery seryjne');
ok(new Set(groups.map((group) => group.key)).size === groups.length && groups.every((group) => group.key.startsWith('client:')), 'klucze zaznaczania na klienta');
const nowak = byClient.Nowak;
ok(nowak.canExtend && nowak.extendableCount === 1 && nowak.blockedDevices.length === 1 && /zgody/.test(nowak.blockedDevices[0].reason), 'Nowak: urządzenie bez zgody wskazane, reszta do przedłużenia');
const noPhone = byClient['Bez numeru'];
ok(noPhone.deviceCount === 2 && !noPhone.canExtend && /telefonu/.test(noPhone.blockReason), 'bez numeru: razem po kontrahencie, bez przedłużenia');
ok(byClient.Kowalski.deviceCount === 1 && byClient.Kowalski.cities.join() === 'Zawiercie', 'pojedyncze urządzenie bez zmian');
ok(groups[0].last_due_date >= groups[groups.length - 1].last_due_date, 'najświeższe zakończenia na górze');
ok(['1 urządzenie', '2 urządzenia', '5 urządzeń', '22 urządzenia', '12 urządzeń'].join() === [1, 2, 5, 22, 12].map(formatDeviceCount).join(), 'odmiana „urządzenie”');

// ---------- Przedłużenie: jedno „teraz”, reszta bez wysyłki ----------
function fakeDb({ failFor = new Set() } = {}) {
  const calls = [];
  return {
    calls,
    async rpc(name, payload) {
      calls.push({ name, ...payload });
      if (failFor.has(payload.p_device_id)) return { data: null, error: { message: 'Klient nie ma zgody na SMS — nic nie zmieniono.' } };
      if (name === 'admin_dismiss_ended_reminder_v1514') return { data: true, error: null };
      const send = payload.p_send_now === true;
      return { data: { years: 10, nextDueDate: '2027-10-15', nextDueNow: false, ...(send ? { sendLogId: `log-${payload.p_device_id}`, sendLogStatus: 'not_sent' } : {}) }, error: null };
    },
  };
}

let db = fakeDb();
let result = await extendEndedGroup({ supabase: db, group: testowiak, sendNow: true });
ok(db.calls.length === 2 && db.calls.every((call) => call.name === 'admin_extend_service_reminders_v1513'), 'przedłużone oba urządzenia');
ok(db.calls.filter((call) => call.p_send_now).length === 1 && db.calls[0].p_send_now === true && db.calls[1].p_send_now === false, 'SMS „teraz” zamówiony tylko raz');
ok(result.sendLog?.id === `log-${uuid(105)}` && result.extended.length === 2 && result.failed.length === 0, 'jeden wpis do wysyłki, oba przedłużone');
ok(result.years === 10 && result.nextDueDate === '2027-10-15', 'wynik do komunikatu');

db = fakeDb();
result = await extendEndedGroup({ supabase: db, group: testowiak, sendNow: false });
ok(db.calls.length === 2 && db.calls.every((call) => call.p_send_now === false) && !result.sendLog, '„Przedłuż o 5 lat” — oba, bez SMS');

// Pierwsze urządzenie odrzucone przez bazę → SMS zamawia następne (klient i tak dostaje jeden SMS).
db = fakeDb({ failFor: new Set([uuid(105)]) });
result = await extendEndedGroup({ supabase: db, group: testowiak, sendNow: true });
ok(db.calls[0].p_send_now === true && db.calls[1].p_send_now === true && result.sendLog?.id === `log-${uuid(106)}`, 'przy odrzuceniu pierwszego SMS zamawia drugie');
ok(result.extended.length === 1 && result.failed.length === 1 && result.failed[0].row.id === uuid(105), 'odrzucone urządzenie zgłoszone, nie przemilczane');

db = fakeDb();
result = await extendEndedGroup({ supabase: db, group: nowak, sendNow: true });
ok(db.calls.length === 1 && db.calls[0].p_device_id === uuid(300), 'urządzenie bez zgody nie jest wysyłane do bazy');

await assert.rejects(() => extendEndedGroup({ supabase: fakeDb(), group: noPhone, sendNow: true }), /telefonu/);
checks += 1;

db = fakeDb();
const dismissed = await dismissEndedGroup({ supabase: db, group: testowiak });
ok(dismissed.keys.join() === `device:${uuid(105)},device:${uuid(106)}` && db.calls.every((call) => call.name === 'admin_dismiss_ended_reminder_v1514'), '„Usuń” — wszystkie urządzenia klienta, bez przedłużenia');

// ---------- Panel i karta ----------
const panel = read('src/components/sms/SmsPanel.jsx');
ok(/groupEndedReminderRows\(buildEndedReminderRows\(/.test(panel), 'panel pokazuje klientów, nie urządzenia');
ok(/extendEndedGroup\(\{ supabase, group: row, sendNow \}\)/.test(panel) && /await sendUnsentSmsLog\(\{ supabase, log: result\.sendLog \}\)/.test(panel), 'wysyłka tą samą drogą, jeden wpis');
ok(/klient dostanie jeden SMS/.test(panel) && /Każdy klient dostanie jeden SMS/.test(panel), 'potwierdzenie mówi o jednym SMS');
ok(!/extendServiceReminders\(|dismissEndedReminder\(/.test(panel), 'panel nie przedłuża pojedynczych urządzeń z pominięciem klienta');
const card = read('src/components/sms/SmsEndedCard.jsx');
ok(/\(row\.devices \|\| \[row\]\)\.map/.test(card) && /Bez przedłużenia: /.test(card), 'karta: lista urządzeń klienta i urządzenia bez przedłużenia');

console.log(`PASS: WAWIS 15.23 „Po okresie przypomnień” — jeden wiersz i jeden SMS na klienta (${checks} sprawdzeń)`);
