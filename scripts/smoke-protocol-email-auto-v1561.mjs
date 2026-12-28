import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  decideProtocolEmail, describeProtocolEmailState, describeProtocolResendQuestion, getProtocolEmailState, isProtocolResend,
  loadProtocolEmailLog, PROTOCOL_EMAIL_LOG_COLUMNS,
} from '../src/mobile791/modules/protocol-email-status.js';
import * as desktopStatus from '../src/modules/protocol-email-status.js';
import { describeProtocolEmailResult, getOrCreateProtocolEmailAttempt, PROTOCOL_EMAIL_NO_CONNECTION, sendJobProtocolEmail } from '../src/mobile791/modules/job-protocol-email.js';

// WAWIS 15.61 — protokół sam idzie do klienta po zakończeniu montażu; status „wysłany / niewysłany” (z 15.60).
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const job = { id: 'job-1', status: 'Zakończone', email: 'klient@example.test' };
const record = { id: 'prot-1', job_id: 'job-1', storage_path: 'job-1/a.pdf', signed_at: '2026-12-28T10:35:00.000Z' };
const entry = (extra = {}) => ({
  status: 'sent', recipient_email: 'klient@example.test', protocol_storage_path: 'job-1/a.pdf',
  protocol_signed_at: '2026-12-28T10:35:00+00:00', sent_at: '2026-12-28T10:37:39.000Z', created_at: '2026-12-28T10:37:38.000Z', ...extra,
});
const check = (entries, theJob = job, theRecord = record) => {
  const state = getProtocolEmailState({ entries, record: theRecord });
  return { kind: state.kind, todo: decideProtocolEmail({ state, job: theJob, record: theRecord }), ...describeProtocolEmailState({ state, job: theJob }) };
};

// 1. Co zrobić z protokołem zakończonego montażu.
assert.deepEqual(check([]), { kind: 'none', todo: 'send', tone: 'missing', text: 'niewysłany' });
assert.deepEqual(check([entry()]), { kind: 'sent', todo: 'none', tone: 'sent', text: 'wysłany 28.12.2026, 11:37 na klient@example.test' });
assert.equal(check([entry({ status: 'failed', sent_at: null })]).kind, 'none', 'odrzucona wysyłka to nie „wysłany”');
assert.equal(check([entry({ status: 'failed', sent_at: null })]).todo, 'send');
const unconfirmed = check([entry({ status: 'sending', sent_at: null })]);
assert.equal(unconfirmed.kind, 'unconfirmed');
assert.equal(unconfirmed.todo, 'none', 'niepotwierdzona wysyłka: nic automatycznie, żeby nie wysłać dwa razy');
const corrected = check([entry({ protocol_storage_path: 'job-1/stary.pdf' })]);
assert.equal(corrected.kind, 'sent');
assert.match(corrected.text, /później poprawiono PDF/);
assert.equal(corrected.todo, 'ask', 'poprawka po wysyłce: decyduje człowiek');
const older = check([entry({ protocol_storage_path: 'job-1/stary.pdf', protocol_signed_at: '2026-12-01T10:00:00Z', sent_at: '2026-12-01T10:05:00Z' })]);
assert.equal(older.kind, 'older');
assert.equal(older.tone, 'missing');
assert.equal(older.todo, 'ask');
assert.equal(check([entry({ status: 'sending', sent_at: null }), entry({ protocol_storage_path: 'job-1/stary.pdf' })]).todo, 'none');

// 2. Kiedy nic nie wychodzi.
assert.deepEqual(check([], { ...job, email: '' }), { kind: 'none', todo: 'no-address', tone: 'neutral', text: 'brak adresu e-mail' });
assert.equal(check([], { ...job, email: 'zly-adres' }).todo, 'no-address');
const inProgress = { ...job, status: 'W trakcie' };
assert.deepEqual(check([], inProgress), { kind: 'none', todo: 'none', tone: 'neutral', text: 'wyjdzie sam po zakończeniu montażu na klient@example.test' }, 'sam podpis niczego nie wysyła');
assert.match(check([], { ...inProgress, email: '' }).text, /brak adresu/);
for (const badRecord of [null, { ...record, signed_at: null }, { ...record, storage_path: '' }]) {
  assert.equal(decideProtocolEmail({ state: { kind: 'none' }, job, record: badRecord }), 'none', 'bez podpisanego protokołu nic nie wychodzi');
}
assert.equal(isProtocolResend({ kind: 'sent', pdfChanged: false }), true);
for (const state of [null, { kind: 'none' }, { kind: 'older' }, { kind: 'unconfirmed' }, { kind: 'sent', pdfChanged: true }]) assert.equal(isProtocolResend(state), false);
assert.match(describeProtocolResendQuestion({ state: getProtocolEmailState({ entries: [entry()], record }), job }), /wysłano już 28\.12\.2026, 11:37 na klient@example\.test\.[\s\S]*jeszcze raz na klient@example\.test\?/);

// 3. Nieudany odczyt dziennika to błąd, a nie pusta lista (pusta lista znaczyłaby „niewysłany”).
const failing = { from: () => ({ select: () => ({ eq: () => ({ order: () => ({ limit: async () => ({ data: null, error: new Error('brak sieci') }) }) }) }) }) };
await assert.rejects(loadProtocolEmailLog({ supabase: failing, jobId: 'job-1' }), /brak sieci/);
for (const column of ['status', 'sent_at', 'protocol_storage_path', 'protocol_signed_at']) assert.ok(PROTOCOL_EMAIL_LOG_COLUMNS.includes(column));
assert.equal(desktopStatus.getProtocolEmailState, getProtocolEmailState, 'komputer i telefon liczą status tą samą funkcją');

// 4. Odrzucona próba nie blokuje następnej; wysłana — nie wysyła drugi raz i mówi o tym wprost.
const keys = [];
const makeClient = (answers) => ({
  auth: { getSession: async () => ({ data: { session: { user: { id: 'user-1' } } } }) },
  functions: { invoke: async (_name, { body }) => { keys.push(body.requestKey); return answers.shift()(body.requestKey); } },
});
const http = (payload) => ({ data: null, error: { message: 'non-2xx', context: { clone: () => ({ json: async () => payload }) } } });
const client = makeClient([
  (requestKey) => http({ error: 'Serwer pocztowy odrzucił wysyłkę (422).', definitive: true, requestKey }),
  (requestKey) => http({ error: 'Wynik niepotwierdzony.', pending: true, providerResultUnknown: true, requestKey }),
  (requestKey) => ({ data: { ok: true, requestKey, sentAt: '2026-12-28T10:37:39Z' }, error: null }),
  (requestKey) => ({ data: { ok: true, reconciled: true, requestKey, sentAt: '2026-12-28T10:37:39Z' }, error: null }),
]);
await assert.rejects(sendJobProtocolEmail({ supabase: client, job, record }), /odrzucił wysyłkę/);
await assert.rejects(sendJobProtocolEmail({ supabase: client, job, record }), (error) => error.code === 'PROTOCOL_EMAIL_PENDING');
const sent = await sendJobProtocolEmail({ supabase: client, job, record });
const again = await sendJobProtocolEmail({ supabase: client, job, record });
assert.notEqual(keys[0], keys[1], 'po odrzuceniu nowa próba ma nowy klucz');
assert.equal(keys[1], keys[2], 'niepotwierdzona próba zachowuje klucz — serwer nie wyśle drugi raz');
assert.equal(keys[2], keys[3]);
assert.equal(describeProtocolEmailResult(sent), 'Protokół został wysłany z biuro@wawis.pl do klient@example.test.');
assert.equal(describeProtocolEmailResult(again), 'Ten protokół był już wysłany do klient@example.test (28.12.2026, 11:37). Nie wysłano go drugi raz.');
assert.equal(getOrCreateProtocolEmailAttempt({ userId: 'user-1', job, record, recipientEmail: job.email }).requestKey, keys[3]);
// „Wyślij ponownie” (świadomie) — nowy klucz, więc serwer naprawdę wysyła; zerwane połączenie zachowuje klucz.
const offlineClient = makeClient([
  () => ({ data: null, error: { name: 'FunctionsFetchError', message: 'Failed to send a request to the Edge Function' } }),
  (requestKey) => ({ data: { ok: true, requestKey, sentAt: '2026-12-28T12:00:00Z' }, error: null }),
]);
await assert.rejects(sendJobProtocolEmail({ supabase: offlineClient, job, record, forceNewAttempt: true }),
  (error) => error.code === PROTOCOL_EMAIL_NO_CONNECTION && !/edge function/i.test(error.message));
await sendJobProtocolEmail({ supabase: offlineClient, job, record, forceNewAttempt: true });
assert.notEqual(keys[4], keys[3]);
assert.equal(keys[5], keys[4], 'ponowienie po zerwanym połączeniu nie tworzy drugiej wysyłki');

// 5. Podłączenie: każde zakończenie montażu (telefon, komputer, „Edytuj”, bez internetu) zgłasza montaż do wysyłki po zapisie w bazie.
const hooks = { telefon: read('src/mobile791/hooks/useSelectedJobActions.js'), komputer: read('src/hooks/useSelectedJobActions.js') };
for (const [name, hook] of Object.entries(hooks)) {
  const update = hook.slice(hook.indexOf('async function updateStatus'), hook.indexOf('async function saveAdminNote'));
  assert.ok(update.indexOf('if (completingNow) onJobCompleted?.(jobId)') > update.indexOf('await updateJobStatus('), `${name}: dopiero po potwierdzeniu serwera`);
  assert.equal((update.match(/onJobCompleted/g) || []).length, 1, `${name}: zakończenie zapisane tylko na telefonie nie wysyła`);
  const edit = hook.slice(hook.indexOf('async function saveEditedJob'), hook.indexOf('async function updateStatus'));
  assert.ok(edit.indexOf('onJobCompleted?.(editingJobId)') > edit.indexOf('saveEditedJobRecord({'), `${name}: zakończenie w „Edytuj” po zapisie`);
}
const sync = read('src/mobile791/modules/job-offline-sync.js');
assert.equal((sync.match(/onJobCompleted\?\.\(operation\.job_id\)/g) || []).length, 2);
for (const rel of ['src/App.jsx', 'src/mobile791/App.jsx']) {
  const app = read(rel);
  assert.match(app, /useProtocolEmailQueue\(profile\?\.id\)/, `${rel}: kolejka osobna dla użytkownika`);
  assert.match(app, /profile && protocolEmailQueue\.current \? \(/);
  assert.match(app, /import ProtocolEmailWindow from/, `${rel}: okno w głównym pliku — nieudane pobranie nie może zgubić maila`);
}
const windowSource = read('src/mobile791/components/modals/ProtocolEmailWindow.jsx');
assert.equal((windowSource.match(/await send\(next\)/g) || []).length, 1);
assert.match(windowSource, /next\.decision === "ask" && !confirmed/);
for (const rel of ['src/mobile791/components/JobDetailsPanel.jsx', 'src/components/desktop/DesktopJobProtocolCard.jsx']) {
  assert.match(read(rel), /E-mail do klienta: \{/);
}
// Przed zakończeniem w protokole jest samo „Drukuj”.
const protocolModal = read('src/mobile791/components/modals/ProtocolTestModal.jsx');
assert.match(protocolModal, /\{protocolIsCompleted \? \(\s*<div className="protocolEmailAction">/);
assert.equal((protocolModal.match(/protocolIsCompleted \? "Drukuj lub wyślij" : "Drukuj"/g) || []).length, 2);

console.log('smoke-protocol-email-auto-v1561: OK');
