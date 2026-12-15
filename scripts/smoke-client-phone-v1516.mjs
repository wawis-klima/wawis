// WAWIS 15.16 — numer telefonu obowiązkowy przy nowym kliencie i montażu; bez kafelka „Brak telefonu”
// (decyzja właściciela 15.12.2026). Zostaje zmiana kolejki z 15.15: bez nowych wpisów za minione lata.
import { existsSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { analyzeContractorImportRows, hasClientPhone, requireClientPhone } from '../src/modules/contractors.js';
import * as mobileContractors from '../src/mobile791/modules/contractors.js';
import { saveContractor } from '../src/modules/contractors-fetch.js';

let checks = 0;
const ok = (cond, message) => { assert.ok(cond, message); checks += 1; };
const read = (path) => readFileSync(path, 'utf8');

// ---------- Numer telefonu ----------
ok(hasClientPhone('600 100 200') && hasClientPhone('+48 600-100-200') && hasClientPhone('+31644827113'), 'polski i zagraniczny numer');
ok(!hasClientPhone('') && !hasClientPhone('   ') && !hasClientPhone('12345') && !hasClientPhone('brak') && !hasClientPhone(null), 'pusty, za krótki, tekst');
assert.throws(() => requireClientPhone(''), /Podaj numer telefonu klienta/); checks += 1;
ok(mobileContractors.hasClientPhone('600100200') && !mobileContractors.hasClientPhone('123'), 'to samo sprawdzenie na telefonie');
ok(read('src/modules/contractors.js') === read('src/mobile791/modules/contractors.js'), 'contractors.js identyczny na komputerze i telefonie');

// Import XLSX: wiersz bez numeru trafia do błędnych (nie przerywa importu w połowie).
const analysis = analyzeContractorImportRows([], [
  { company_name: 'Z numerem', phone: '600100200', city: 'Zawiercie' },
  { company_name: 'Bez numeru', phone: '', city: 'Zawiercie' },
]);
ok(analysis.accepted.length === 1 && analysis.invalidRows.length === 1 && analysis.invalidRows[0].reason === 'Brak numeru telefonu', 'import: wiersz bez numeru odrzucony');

// Nowy klient bez numeru — bez zapisu; edycja starego klienta bez numeru — jak dotąd.
let calls = 0;
const supabase = { async rpc(name, payload) { calls += 1; return { data: { id: payload.p_id || 'new-id', company_name: payload.p_company_name }, error: null }; } };
await assert.rejects(() => saveContractor({ supabase, contractor: { company_name: 'Nowy', phone: '' }, isAdmin: true }), /Podaj numer telefonu klienta/); checks += 1;
ok(calls === 0, 'nowy klient bez numeru nie dochodzi do bazy');
await saveContractor({ supabase, contractor: { id: '11111111-1111-4111-8111-111111111111', company_name: 'Stary z importu', phone: '' }, isAdmin: true });
ok(calls === 1, 'edycja starego klienta bez numeru działa');
await saveContractor({ supabase, contractor: { company_name: 'Nowy', phone: '600 100 200' }, isAdmin: true });
ok(calls === 2, 'nowy klient z numerem zapisany');
ok(/requireNewContractorPhone\(payload\.p_phone\)/.test(read('src/mobile791/modules/contractors-fetch.js')), 'telefon: nowy klient tylko z numerem');

// Nowy montaż (komputer i telefon): sprawdzenie przed utworzeniem klienta i montażu.
for (const path of ['src/modules/jobs-form.js', 'src/mobile791/modules/jobs-form.js']) {
  const source = read(path);
  const add = source.slice(source.indexOf('export async function addJobRecord('));
  ok(/form = withRequiredClientPhone\(form, contractors, isAdmin\);/.test(add)
    && add.indexOf('withRequiredClientPhone(') < add.indexOf('const resolvedForm = await'), `${path}: numer sprawdzany przed zapisem`);
  ok(/function withRequiredClientPhone\(form = \{\}, contractors = \[\], isAdmin = false\)/.test(source) && /throw new Error\(CLIENT_PHONE_REQUIRED_MESSAGE\);/.test(source), `${path}: brak numeru zatrzymuje zapis`);
  const edit = source.slice(source.indexOf('export async function saveEditedJobRecord('));
  ok(!/withRequiredClientPhone/.test(edit.slice(0, 1500)), `${path}: edycja montażu bez zmian`);
}

// ---------- Moduł SMS: bez kafelka „Brak telefonu” ----------
const panel = read('src/components/sms/SmsPanel.jsx');
ok(!/Brak telefonu|missingPhone|SmsMissingPhoneCard/.test(panel) && /smsDesktopSummaryGrid4/.test(panel), 'cztery kafelki, bez „Brak telefonu”');
ok(!existsSync('src/components/sms/SmsMissingPhoneCard.jsx') && !existsSync('src/modules/sms-missing-phone.js'), 'pliki listy usunięte');
ok(!/smsDesktopSummaryGrid5|smsMissingPhone/.test(read('src/components/sms/sms-ended-v1512.css')), 'style listy usunięte');

// ---------- Kolejka SMS (15.15, bez zmian): bez nowych wpisów za minione lata ----------
const generator = read('supabase/functions/generate-service-sms-queue/index.ts');
ok(/if \(!existing && targetStatus === "not_sent"\) \{\s*skippedExpiredCount \+= 1;\s*return;\s*\}/.test(generator), 'nowe wpisy tylko dla bieżącego terminu');
ok(generator.indexOf('if (!existing && targetStatus === "not_sent")') < generator.indexOf('const reminderGroupId = await ensureServiceSmsGroup('), 'pominięcie przed utworzeniem grupy SMS');

console.log(`PASS: WAWIS 15.16 — numer telefonu obowiązkowy, bez kafelka „Brak telefonu” (${checks} sprawdzeń)`);
