import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  describeProtocolEmailState, getProtocolEmailState, loadProtocolEmailLog, PROTOCOL_EMAIL_LOG_COLUMNS, shouldAskToSendProtocol,
} from '../src/mobile791/modules/protocol-email-status.js';
import * as desktopStatus from '../src/modules/protocol-email-status.js';
import { describeProtocolEmailResult, getOrCreateProtocolEmailAttempt, sendJobProtocolEmail } from '../src/mobile791/modules/job-protocol-email.js';

// WAWIS 15.60 — pytanie o wysłanie protokołu po zakończeniu montażu i status „wysłany / niewysłany”.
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
  return { kind: state.kind, ask: shouldAskToSendProtocol({ state, job: theJob, record: theRecord }), ...describeProtocolEmailState({ state, job: theJob }) };
};

// 1. Reguły stanu i pytania.
assert.deepEqual(check([]), { kind: 'none', ask: true, tone: 'missing', text: 'niewysłany' });
assert.deepEqual(check([entry()]), { kind: 'sent', ask: false, tone: 'sent', text: 'wysłany 28.12.2026, 11:37 na klient@example.test' });
assert.equal(check([entry({ status: 'failed', sent_at: null })]).kind, 'none', 'odrzucona wysyłka to nie „wysłany”');
assert.equal(check([entry({ status: 'failed', sent_at: null })]).ask, true);
const unconfirmed = check([entry({ status: 'sending', sent_at: null })]);
assert.equal(unconfirmed.kind, 'unconfirmed');
assert.equal(unconfirmed.ask, false, 'niepotwierdzona wysyłka: bez pytania, żeby nie wysłać dwa razy');
const corrected = check([entry({ protocol_storage_path: 'job-1/stary.pdf' })]);
assert.equal(corrected.kind, 'sent');
assert.match(corrected.text, /później poprawiono PDF/);
assert.equal(corrected.ask, true);
const older = check([entry({ protocol_storage_path: 'job-1/stary.pdf', protocol_signed_at: '2026-12-01T10:00:00Z', sent_at: '2026-12-01T10:05:00Z' })]);
assert.equal(older.kind, 'older');
assert.equal(older.tone, 'missing');
assert.equal(older.ask, true);
assert.equal(check([entry({ status: 'sending', sent_at: null }), entry({ protocol_storage_path: 'job-1/stary.pdf' })]).ask, false);

// 2. Kiedy nie pytamy.
assert.deepEqual(check([], { ...job, email: '' }), { kind: 'none', ask: false, tone: 'neutral', text: 'brak adresu e-mail' });
assert.equal(check([], { ...job, email: 'zly-adres' }).ask, false);
assert.equal(check([], { ...job, status: 'W trakcie' }).ask, false, 'serwer przyjmuje tylko zakończone montaże');
assert.equal(shouldAskToSendProtocol({ state: { kind: 'none' }, job, record: null }), false);
assert.equal(shouldAskToSendProtocol({ state: { kind: 'none' }, job, record: { ...record, signed_at: null } }), false);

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

// 5. Okno: wysyła tylko kliknięcie; pytanie żyje poza kartą montażu (karta znika z listy po „Zakończ”).
const prompt = read('src/mobile791/components/modals/ProtocolEmailPrompt.jsx');
assert.equal((prompt.match(/sendJobProtocolEmail\(/g) || []).length, 1);
const effect = prompt.slice(prompt.indexOf('React.useEffect('), prompt.indexOf('async function send()'));
assert.doesNotMatch(effect, /sendJobProtocolEmail|send\(\)/, 'samo otwarcie okna niczego nie wysyła');
assert.match(prompt, /onClick=\{send\}/);
assert.match(prompt, /closeOnOverlay=\{false\}/);
const app = read('src/mobile791/App.jsx');
assert.match(app, /onJobCompleted: \(jobId\) => setProtocolEmailAskJobId/);
assert.match(app, /profile && protocolEmailAskJobId \? \(/);
const hook = read('src/mobile791/hooks/useSelectedJobActions.js');
const update = hook.slice(hook.indexOf('async function updateStatus'), hook.indexOf('async function saveAdminNote'));
assert.ok(update.indexOf('onJobCompleted?.(jobId)') > update.indexOf('await updateJobStatus('), 'pytanie dopiero po potwierdzeniu serwera');
assert.equal((update.match(/onJobCompleted/g) || []).length, 1, 'zakończenie zapisane tylko na telefonie nie pyta o mail');
for (const rel of ['src/mobile791/components/JobDetailsPanel.jsx', 'src/components/desktop/DesktopJobProtocolCard.jsx']) {
  assert.match(read(rel), /E-mail do klienta: \{/);
}
assert.match(read('src/mobile791/components/modals/ProtocolTestModal.jsx'), /!canSendEmail \|\| !protocolIsCompleted/);

console.log('smoke-protocol-email-prompt-v1560: OK');
